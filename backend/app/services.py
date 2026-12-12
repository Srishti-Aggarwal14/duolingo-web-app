"""Core gamification, heart regeneration, answer validation, and streak services."""

import json
import re
import unicodedata
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy.orm import Session

from app.models import (
    Exercise,
    Lesson,
    Skill,
    Unit,
    User,
    UserAchievement,
    UserLessonCompletion,
    UserSkillProgress,
    XPLog,
)

HEART_REGEN_SECONDS = 300  # 5 minutes per heart for responsive testing/demo
HEART_REFILL_GEM_COST = 350


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def sync_user_hearts(db: Session, user: User) -> Optional[int]:
    """Regenerate hearts based on elapsed time since hearts_updated_at.

    Returns seconds until the next heart regenerates, or None if already full.
    """
    now = datetime.now(timezone.utc)
    if user.hearts >= user.max_hearts:
        user.hearts = user.max_hearts
        user.hearts_updated_at = now
        return None

    last_updated = ensure_utc(user.hearts_updated_at)
    elapsed = int((now - last_updated).total_seconds())
    if elapsed < 0:
        elapsed = 0

    gained = elapsed // HEART_REGEN_SECONDS
    if gained > 0:
        user.hearts = min(user.max_hearts, user.hearts + gained)
        if user.hearts >= user.max_hearts:
            user.hearts_updated_at = now
            db.commit()
            return None
        remainder = elapsed % HEART_REGEN_SECONDS
        user.hearts_updated_at = now - timedelta(seconds=remainder)
        db.commit()
        return HEART_REGEN_SECONDS - remainder

    db.commit()
    return HEART_REGEN_SECONDS - elapsed


def normalize_text(text: str, ignore_accents: bool = True) -> str:
    """Normalize learner answers for forgiving yet accurate evaluation."""
    cleaned = text.strip().lower()
    if ignore_accents:
        cleaned = "".join(
            ch for ch in unicodedata.normalize("NFD", cleaned) if unicodedata.category(ch) != "Mn"
        )
    # Remove punctuation like ¿ ¡ ? ! . , ' "
    cleaned = re.sub(r"[¿¡?!.,;:\"'()\-]", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def evaluate_exercise_answer(exercise: Exercise, submitted: Any) -> tuple[bool, str]:
    """Check user answer against exercise canonical answer(s).

    Returns (is_correct, correct_answer_display).
    """
    correct_data = json.loads(exercise.correct_answer_json)
    ex_type = exercise.exercise_type

    if ex_type == "multiple_choice":
        expected_id = str(correct_data.get("answer_id", ""))
        display = str(correct_data.get("display", expected_id))
        return str(submitted).strip() == expected_id, display

    if ex_type == "fill_blank":
        expected = str(correct_data.get("answer", ""))
        display = str(correct_data.get("display", expected))
        return normalize_text(str(submitted)) == normalize_text(expected), display

    if ex_type == "word_bank":
        accepted_list: list[str] = correct_data.get("accepted", [])
        display = str(correct_data.get("display", accepted_list[0] if accepted_list else ""))
        if isinstance(submitted, list):
            submitted_str = " ".join(str(tok) for tok in submitted)
        else:
            submitted_str = str(submitted)
        norm_sub = normalize_text(submitted_str)
        is_match = any(norm_sub == normalize_text(ans) for ans in accepted_list)
        return is_match, display

    if ex_type == "type_answer":
        accepted_list = correct_data.get("accepted", [])
        display = str(correct_data.get("display", accepted_list[0] if accepted_list else ""))
        norm_sub = normalize_text(str(submitted), ignore_accents=True)
        is_match = any(norm_sub == normalize_text(ans, ignore_accents=True) for ans in accepted_list)
        return is_match, display

    if ex_type == "match_pairs":
        expected_pairs: dict[str, str] = correct_data.get("pairs", {})
        display = ", ".join(f"{k} = {v}" for k, v in expected_pairs.items())
        if isinstance(submitted, dict):
            if len(submitted) == len(expected_pairs) and all(
                submitted.get(k) == v for k, v in expected_pairs.items()
            ):
                return True, display
        elif isinstance(submitted, bool) and submitted:
            # Frontend reports all pairs matched interactively
            return True, display
        return False, display

    return False, ""


def apply_activity_streak(user: User) -> bool:
    """Update streak based on user's simulated_date and last_active_date.

    Returns True if streak was incremented/started today.
    """
    today_str = user.simulated_date
    today = date.fromisoformat(today_str)

    if user.last_active_date == today_str:
        return False

    if user.last_active_date:
        last_date = date.fromisoformat(user.last_active_date)
        delta_days = (today - last_date).days
        if delta_days == 1:
            user.streak_count += 1
        elif delta_days > 1:
            user.streak_count = 1
        # If delta_days < 0 (time went backwards), keep streak
    else:
        user.streak_count = 1

    user.last_active_date = today_str
    if user.streak_count > user.longest_streak:
        user.longest_streak = user.streak_count
    return True


def update_achievements(
    db: Session,
    user: User,
    accuracy_percent: int,
) -> list[UserAchievement]:
    """Recompute progress on all learner achievements and return newly unlocked ones."""
    lessons_count = db.query(UserLessonCompletion).filter(UserLessonCompletion.user_id == user.id).count()
    crowns_count = (
        db.query(UserSkillProgress)
        .filter(UserSkillProgress.user_id == user.id)
        .all()
    )
    total_crowns = sum(p.crowns for p in crowns_count)
    perfect_count = (
        db.query(UserLessonCompletion)
        .filter(UserLessonCompletion.user_id == user.id, UserLessonCompletion.accuracy_percent == 100)
        .count()
    )

    progress_map = {
        "wildfire": user.streak_count,
        "sage": user.total_xp,
        "scholar": lessons_count,
        "sharpshooter": perfect_count,
        "royalty": total_crowns,
    }

    achievements = db.query(UserAchievement).filter(UserAchievement.user_id == user.id).all()
    newly_unlocked: list[UserAchievement] = []
    now = datetime.now(timezone.utc)

    for ach in achievements:
        new_prog = progress_map.get(ach.achievement_key, ach.progress)
        ach.progress = new_prog
        if ach.unlocked_at is None and ach.progress >= ach.target:
            ach.unlocked_at = now
            newly_unlocked.append(ach)

    return newly_unlocked


def build_daily_quests(db: Session, user: User) -> list[dict[str, Any]]:
    """Compute today's 3 Duolingo-style daily quests from persisted activity."""
    today = user.simulated_date
    today_logs = (
        db.query(XPLog)
        .filter(XPLog.user_id == user.id, XPLog.date == today)
        .all()
    )
    lessons_today = sum(1 for log in today_logs if log.source in ("lesson", "legendary"))
    practice_today = sum(1 for log in today_logs if log.source == "practice")

    return [
        {
            "id": "quest-xp",
            "title": "Earn 30 XP",
            "description": "Complete lessons or practice sessions today",
            "icon": "⚡",
            "progress": min(user.daily_xp, 30),
            "target": 30,
            "reward_gems": 20,
            "completed": user.daily_xp >= 30,
        },
        {
            "id": "quest-lessons",
            "title": "Complete 2 Lessons",
            "description": "Finish two path lessons today",
            "icon": "🦉",
            "progress": min(lessons_today, 2),
            "target": 2,
            "reward_gems": 30,
            "completed": lessons_today >= 2,
        },
        {
            "id": "quest-review",
            "title": "Perfect Practice",
            "description": "Complete 1 heart practice or reach 50 XP",
            "icon": "🎯",
            "progress": 1 if (practice_today >= 1 or user.daily_xp >= 50) else 0,
            "target": 1,
            "reward_gems": 25,
            "completed": practice_today >= 1 or user.daily_xp >= 50,
        },
    ]


def get_ordered_skills(db: Session, course_id: int) -> list[tuple[Unit, Skill]]:
    """Return all skills in a course ordered sequentially by unit then skill order_index."""
    units = (
        db.query(Unit)
        .filter(Unit.course_id == course_id)
        .order_by(Unit.order_index)
        .all()
    )
    ordered: list[tuple[Unit, Skill]] = []
    for unit in units:
        skills = sorted(unit.skills, key=lambda s: s.order_index)
        for skill in skills:
            ordered.append((unit, skill))
    return ordered
