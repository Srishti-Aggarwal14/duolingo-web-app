"""Router for learning path, units, skills, guidebooks, and treasure chests."""

import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Course, Skill, User, UserLessonCompletion, UserSkillProgress
from app.schemas import (
    CoursePathOut,
    GuidebookOut,
    LessonSummaryOut,
    OpenChestResponse,
    SkillOut,
    UnitOut,
)
from app.services import get_ordered_skills

router = APIRouter(prefix="/api", tags=["Course & Path"])


def _get_default_user(db: Session) -> User:
    user = db.query(User).filter(User.is_default == True).first()  # noqa: E712
    if not user:
        raise HTTPException(status_code=404, detail="Default learner not found")
    return user


@router.get("/course/path", response_model=CoursePathOut)
def get_course_path(db: Session = Depends(get_db)):
    """Return the full learning path with unit/skill lock progression for the learner."""
    course = db.query(Course).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    user = _get_default_user(db)
    progress_rows = (
        db.query(UserSkillProgress)
        .filter(UserSkillProgress.user_id == user.id)
        .all()
    )
    progress_by_skill = {p.skill_id: p for p in progress_rows}

    completion_rows = (
        db.query(UserLessonCompletion.lesson_id)
        .filter(UserLessonCompletion.user_id == user.id)
        .all()
    )
    completed_lesson_counts: dict[int, int] = {}
    for (lid,) in completion_rows:
        completed_lesson_counts[lid] = completed_lesson_counts.get(lid, 0) + 1

    ordered = get_ordered_skills(db, course.id)
    # Determine unlock status sequentially across the whole path
    skill_status_map: dict[int, str] = {}
    previous_completed = True  # First skill is always available

    for _unit, skill in ordered:
        prog = progress_by_skill.get(skill.id)
        if skill.node_type == "chest":
            is_done = bool(prog and prog.chest_opened)
        else:
            is_done = bool(prog and prog.completed_lessons >= skill.total_lessons)

        if is_done:
            skill_status_map[skill.id] = "completed"
            previous_completed = True
        elif previous_completed:
            skill_status_map[skill.id] = "available"
            # A chest shouldn't block progression if user wants to skip or open it,
            # though opening it is a fun click! Let's require chest open or allow next?
            # In Duolingo, chests unlock the next node once tapped, so keep sequential.
            previous_completed = False
        else:
            skill_status_map[skill.id] = "locked"
            previous_completed = False

    units_out: list[UnitOut] = []
    for unit in sorted(course.units, key=lambda u: u.order_index):
        guidebook_raw = json.loads(unit.guidebook_json or "{}")
        guidebook = GuidebookOut(
            summary=guidebook_raw.get("summary", ""),
            tips=guidebook_raw.get("tips", []),
            key_phrases=guidebook_raw.get("key_phrases", []),
        )
        skills_out: list[SkillOut] = []
        for skill in sorted(unit.skills, key=lambda s: s.order_index):
            prog = progress_by_skill.get(skill.id)
            completed_lessons = prog.completed_lessons if prog else 0
            lessons_sorted = sorted(skill.lessons, key=lambda l: l.lesson_index)
            lesson_summaries = [
                LessonSummaryOut(
                    id=l.id,
                    skill_id=l.skill_id,
                    lesson_index=l.lesson_index,
                    title=l.title,
                    xp_reward=l.xp_reward,
                    completed_count=completed_lesson_counts.get(l.id, 0),
                )
                for l in lessons_sorted
            ]
            next_lesson_id = None
            if lessons_sorted:
                idx = min(completed_lessons, len(lessons_sorted) - 1)
                next_lesson_id = lessons_sorted[idx].id

            skills_out.append(
                SkillOut(
                    id=skill.id,
                    unit_id=skill.unit_id,
                    order_index=skill.order_index,
                    title=skill.title,
                    description=skill.description,
                    icon_name=skill.icon_name,
                    node_type=skill.node_type,  # type: ignore[arg-type]
                    total_lessons=skill.total_lessons,
                    xp_reward=skill.xp_reward,
                    completed_lessons=completed_lessons,
                    crowns=prog.crowns if prog else 0,
                    is_legendary=prog.is_legendary if prog else False,
                    chest_opened=prog.chest_opened if prog else False,
                    status=skill_status_map.get(skill.id, "locked"),  # type: ignore[arg-type]
                    next_lesson_id=next_lesson_id,
                    lessons=lesson_summaries,
                )
            )
        units_out.append(
            UnitOut(
                id=unit.id,
                course_id=unit.course_id,
                order_index=unit.order_index,
                title=unit.title,
                description=unit.description,
                color_hex=unit.color_hex,
                shadow_hex=unit.shadow_hex,
                guidebook=guidebook,
                skills=skills_out,
            )
        )

    return CoursePathOut(
        id=course.id,
        slug=course.slug,
        title=course.title,
        language_code=course.language_code,
        flag_emoji=course.flag_emoji,
        description=course.description,
        units=units_out,
    )


@router.post("/skills/{skill_id}/open-chest", response_model=OpenChestResponse)
def open_treasure_chest(skill_id: int, db: Session = Depends(get_db)):
    """Open an unlocked treasure chest node on the path to collect bonus gems."""
    skill = db.query(Skill).filter(Skill.id == skill_id).first()
    if not skill or skill.node_type != "chest":
        raise HTTPException(status_code=404, detail="Treasure chest not found")

    user = _get_default_user(db)
    prog = (
        db.query(UserSkillProgress)
        .filter(UserSkillProgress.user_id == user.id, UserSkillProgress.skill_id == skill.id)
        .first()
    )
    if prog and prog.chest_opened:
        return OpenChestResponse(gems_earned=0, total_gems=user.gems, already_opened=True)

    gems_earned = 40
    if not prog:
        prog = UserSkillProgress(
            user_id=user.id,
            skill_id=skill.id,
            completed_lessons=1,
            crowns=0,
            chest_opened=True,
        )
        db.add(prog)
    else:
        prog.chest_opened = True
        prog.completed_lessons = 1

    user.gems += gems_earned
    db.commit()

    return OpenChestResponse(gems_earned=gems_earned, total_gems=user.gems, already_opened=False)
