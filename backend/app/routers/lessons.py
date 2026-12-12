"""Router for Lesson Player, Practice sessions, answer checking, and completion."""

import json
import random
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Exercise,
    Lesson,
    User,
    UserLessonCompletion,
    UserSkillProgress,
    XPLog,
)
from app.schemas import (
    CheckAnswerRequest,
    CheckAnswerResponse,
    CompleteLessonRequest,
    CompleteLessonResponse,
    ExerciseOut,
    HintToken,
    LessonDetailOut,
    UnlockedAchievementOut,
)
from app.services import (
    apply_activity_streak,
    evaluate_exercise_answer,
    sync_user_hearts,
    update_achievements,
)

router = APIRouter(prefix="/api/lessons", tags=["Lessons & Exercises"])


def _get_default_user(db: Session) -> User:
    user = db.query(User).filter(User.is_default == True).first()  # noqa: E712
    if not user:
        raise HTTPException(status_code=404, detail="Default learner not found")
    return user


def _serialize_exercise(ex: Exercise) -> ExerciseOut:
    hints = [HintToken(**h) for h in json.loads(ex.hint_tokens_json or "[]")]
    options = json.loads(ex.options_json or "{}")
    # Shuffle match_pairs right side order cleanly for presentation
    if ex.exercise_type == "match_pairs" and "pairs" in options:
        pairs = options["pairs"]
        left_items = [p["left"] for p in pairs]
        right_items = [p["right"] for p in pairs]
        random.shuffle(right_items)
        options = {"left": left_items, "right": right_items}
    elif ex.exercise_type == "word_bank" and "words" in options:
        words = list(options["words"])
        random.shuffle(words)
        options = {"words": words}

    return ExerciseOut(
        id=ex.id,
        lesson_id=ex.lesson_id,
        order_index=ex.order_index,
        exercise_type=ex.exercise_type,  # type: ignore[arg-type]
        prompt=ex.prompt,
        target_text=ex.target_text,
        speech_text=ex.speech_text,
        character_name=ex.character_name,
        hint_tokens=hints,
        options=options,
        explanation=ex.explanation,
    )


@router.get("/practice", response_model=LessonDetailOut)
def get_practice_lesson(db: Session = Depends(get_db)):
    """Build a 5-exercise personalized practice session to earn XP and regain 1 heart."""
    all_exercises = db.query(Exercise).all()
    if not all_exercises:
        raise HTTPException(status_code=404, detail="No exercises available for practice")

    sample_size = min(5, len(all_exercises))
    selected = random.sample(all_exercises, sample_size)
    return LessonDetailOut(
        id=0,
        skill_id=0,
        skill_title="Heart Practice",
        unit_title="Daily Review",
        unit_color="#1CB0F6",
        lesson_index=1,
        total_lessons_in_skill=1,
        title="Practice to Earn a Heart",
        xp_reward=10,
        is_practice=True,
        is_legendary=False,
        exercises=[_serialize_exercise(ex) for ex in selected],
    )


@router.get("/{lesson_id}", response_model=LessonDetailOut)
def get_lesson_detail(
    lesson_id: int,
    legendary: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    """Fetch a lesson and its ordered interactive exercises."""
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")

    skill = lesson.skill
    unit = skill.unit
    exercises = sorted(lesson.exercises, key=lambda e: e.order_index)

    return LessonDetailOut(
        id=lesson.id,
        skill_id=skill.id,
        skill_title=skill.title,
        unit_title=unit.title,
        unit_color="#FFC800" if legendary else unit.color_hex,
        lesson_index=lesson.lesson_index,
        total_lessons_in_skill=skill.total_lessons,
        title=f"{skill.title} — Legendary" if legendary else lesson.title,
        xp_reward=40 if legendary else lesson.xp_reward,
        is_practice=False,
        is_legendary=legendary,
        exercises=[_serialize_exercise(ex) for ex in exercises],
    )


@router.post("/check-answer", response_model=CheckAnswerResponse)
def check_exercise_answer(payload: CheckAnswerRequest, db: Session = Depends(get_db)):
    """Validate an exercise answer and deduct a heart if incorrect."""
    exercise = db.query(Exercise).filter(Exercise.id == payload.exercise_id).first()
    if not exercise:
        raise HTTPException(status_code=404, detail="Exercise not found")

    user = _get_default_user(db)
    next_heart_sec = sync_user_hearts(db, user)

    is_correct, display_answer = evaluate_exercise_answer(exercise, payload.answer)

    if not is_correct and not payload.is_practice:
        if user.hearts > 0:
            was_full = user.hearts >= user.max_hearts
            user.hearts -= 1
            if was_full:
                user.hearts_updated_at = datetime.now(timezone.utc)
            db.commit()
            next_heart_sec = sync_user_hearts(db, user)

    return CheckAnswerResponse(
        is_correct=is_correct,
        correct_answer_display=display_answer,
        explanation=exercise.explanation,
        hearts_remaining=user.hearts,
        max_hearts=user.max_hearts,
        out_of_hearts=(user.hearts <= 0 and not payload.is_practice),
        next_heart_in_seconds=next_heart_sec,
    )


@router.post("/complete", response_model=CompleteLessonResponse)
def complete_lesson(payload: CompleteLessonRequest, db: Session = Depends(get_db)):
    """Finalize a lesson or practice session, award XP/gems/crowns, and update streak."""
    user = _get_default_user(db)
    sync_user_hearts(db, user)

    accuracy = int(round((payload.correct_count / payload.total_count) * 100))
    accuracy = max(0, min(100, accuracy))

    base_xp = 10
    bonus_xp = 5 if accuracy >= 90 else (2 if accuracy >= 70 else 0)
    gems_earned = 10
    crowns_earned = 0
    heart_regained = False

    if payload.is_practice:
        if user.hearts < user.max_hearts:
            user.hearts += 1
            heart_regained = True
            if user.hearts >= user.max_hearts:
                user.hearts_updated_at = datetime.now(timezone.utc)
        source = "practice"
    else:
        if not payload.lesson_id:
            raise HTTPException(status_code=400, detail="lesson_id is required for standard lessons")
        lesson = db.query(Lesson).filter(Lesson.id == payload.lesson_id).first()
        if not lesson:
            raise HTTPException(status_code=404, detail="Lesson not found")

        base_xp = 40 if payload.is_legendary else lesson.xp_reward
        gems_earned = 25 if payload.is_legendary else 15
        source = "legendary" if payload.is_legendary else "lesson"

        db.add(
            UserLessonCompletion(
                user_id=user.id,
                lesson_id=lesson.id,
                xp_earned=base_xp + bonus_xp,
                accuracy_percent=accuracy,
                duration_seconds=payload.duration_seconds,
                is_legendary=payload.is_legendary,
            )
        )

        skill = lesson.skill
        prog = (
            db.query(UserSkillProgress)
            .filter(UserSkillProgress.user_id == user.id, UserSkillProgress.skill_id == skill.id)
            .first()
        )
        if not prog:
            prog = UserSkillProgress(
                user_id=user.id,
                skill_id=skill.id,
                completed_lessons=1,
                crowns=0,
                is_legendary=False,
            )
            db.add(prog)
        else:
            if prog.completed_lessons < skill.total_lessons:
                prog.completed_lessons = max(prog.completed_lessons, lesson.lesson_index)

        if prog.completed_lessons >= skill.total_lessons and prog.crowns == 0:
            prog.crowns = 1
            crowns_earned = 1

        if payload.is_legendary:
            prog.is_legendary = True
            if prog.crowns < 2:
                prog.crowns = 2
                crowns_earned = 1

        prog.updated_at = datetime.now(timezone.utc)

    total_awarded_xp = base_xp + bonus_xp
    user.total_xp += total_awarded_xp
    user.weekly_xp += total_awarded_xp
    user.daily_xp += total_awarded_xp
    user.gems += gems_earned

    streak_extended = apply_activity_streak(user)

    db.add(
        XPLog(
            user_id=user.id,
            date=user.simulated_date,
            xp_earned=total_awarded_xp,
            source=source,
        )
    )
    db.flush()

    newly_unlocked = update_achievements(db, user, accuracy)
    db.commit()

    return CompleteLessonResponse(
        xp_earned=base_xp,
        bonus_xp=bonus_xp,
        gems_earned=gems_earned,
        accuracy_percent=accuracy,
        streak_count=user.streak_count,
        streak_extended=streak_extended,
        daily_xp=user.daily_xp,
        daily_goal=user.daily_goal,
        total_xp=user.total_xp,
        hearts=user.hearts,
        heart_regained=heart_regained,
        crowns_earned=crowns_earned,
        newly_unlocked_achievements=[
            UnlockedAchievementOut(
                achievement_key=a.achievement_key,
                title=a.title,
                description=a.description,
                icon=a.icon,
                level=a.level,
            )
            for a in newly_unlocked
        ],
    )
