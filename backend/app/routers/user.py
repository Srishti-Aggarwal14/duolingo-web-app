"""Router for user profile, gamification state, hearts, settings, leaderboard, and day simulation."""

from datetime import date, datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    Course,
    User,
    UserAchievement,
    UserLessonCompletion,
    UserSkillProgress,
    XPLog,
)
from app.schemas import (
    AchievementOut,
    DailyQuestOut,
    LeaderboardEntryOut,
    RefillHeartsRequest,
    RefillHeartsResponse,
    SimulateDayResponse,
    UpdateSettingsRequest,
    UserStateOut,
    XPLogDayOut,
)
from app.seed import seed_database
from app.services import (
    HEART_REFILL_GEM_COST,
    build_daily_quests,
    sync_user_hearts,
)

router = APIRouter(prefix="/api", tags=["User & Gamification"])


def _get_default_user(db: Session) -> User:
    user = db.query(User).filter(User.is_default == True).first()  # noqa: E712
    if not user:
        raise HTTPException(status_code=404, detail="Default learner not found")
    return user


def _build_user_state(db: Session, user: User) -> UserStateOut:
    next_heart_sec = sync_user_hearts(db, user)
    progress_rows = db.query(UserSkillProgress).filter(UserSkillProgress.user_id == user.id).all()
    total_crowns = sum(p.crowns for p in progress_rows)
    lessons_completed = db.query(UserLessonCompletion).filter(UserLessonCompletion.user_id == user.id).count()

    achievements_rows = (
        db.query(UserAchievement)
        .filter(UserAchievement.user_id == user.id)
        .order_by(UserAchievement.id)
        .all()
    )
    achievements = [
        AchievementOut(
            achievement_key=a.achievement_key,
            title=a.title,
            description=a.description,
            icon=a.icon,
            color_hex=a.color_hex,
            level=a.level,
            progress=a.progress,
            target=a.target,
            unlocked=a.unlocked_at is not None,
            unlocked_at=a.unlocked_at,
        )
        for a in achievements_rows
    ]

    # Build 7-day XP history ending at simulated_date
    sim_day = date.fromisoformat(user.simulated_date)
    logs = db.query(XPLog).filter(XPLog.user_id == user.id).all()
    xp_by_day: dict[str, int] = {}
    for log in logs:
        xp_by_day[log.date] = xp_by_day.get(log.date, 0) + log.xp_earned

    xp_history = []
    for offset in range(6, -1, -1):
        day_str = (sim_day - timedelta(days=offset)).isoformat()
        xp_history.append(XPLogDayOut(date=day_str, xp=xp_by_day.get(day_str, 0)))

    quests = [DailyQuestOut(**q) for q in build_daily_quests(db, user)]

    return UserStateOut(
        id=user.id,
        username=user.username,
        display_name=user.display_name,
        avatar_emoji=user.avatar_emoji,
        avatar_color=user.avatar_color,
        total_xp=user.total_xp,
        weekly_xp=user.weekly_xp,
        daily_xp=user.daily_xp,
        daily_goal=user.daily_goal,
        streak_count=user.streak_count,
        longest_streak=user.longest_streak,
        last_active_date=user.last_active_date,
        simulated_date=user.simulated_date,
        hearts=user.hearts,
        max_hearts=user.max_hearts,
        next_heart_in_seconds=next_heart_sec,
        gems=user.gems,
        league_name=user.league_name,
        sound_enabled=user.sound_enabled,
        dark_mode=user.dark_mode,
        total_crowns=total_crowns,
        lessons_completed=lessons_completed,
        quests=quests,
        achievements=achievements,
        xp_history=xp_history,
    )


@router.get("/user", response_model=UserStateOut)
def get_user_state(db: Session = Depends(get_db)):
    """Get the active learner's profile, stats, hearts, streak, quests, and achievements."""
    user = _get_default_user(db)
    return _build_user_state(db, user)


@router.post("/user/hearts/refill", response_model=RefillHeartsResponse)
def refill_hearts(payload: RefillHeartsRequest, db: Session = Depends(get_db)):
    """Refill hearts with Gems or via quick practice."""
    user = _get_default_user(db)
    sync_user_hearts(db, user)

    if user.hearts >= user.max_hearts:
        return RefillHeartsResponse(
            hearts=user.hearts,
            max_hearts=user.max_hearts,
            gems=user.gems,
            message="Your hearts are already full!",
        )

    if payload.method == "gems":
        if user.gems < HEART_REFILL_GEM_COST:
            raise HTTPException(
                status_code=400,
                detail=f"Not enough gems. Need {HEART_REFILL_GEM_COST} gems.",
            )
        user.gems -= HEART_REFILL_GEM_COST
        user.hearts = user.max_hearts
        user.hearts_updated_at = datetime.now(timezone.utc)
        db.commit()
        return RefillHeartsResponse(
            hearts=user.hearts,
            max_hearts=user.max_hearts,
            gems=user.gems,
            message="Hearts refilled to full!",
        )

    # Practice refill grants +1 heart directly
    user.hearts = min(user.max_hearts, user.hearts + 1)
    if user.hearts >= user.max_hearts:
        user.hearts_updated_at = datetime.now(timezone.utc)
    db.commit()
    return RefillHeartsResponse(
        hearts=user.hearts,
        max_hearts=user.max_hearts,
        gems=user.gems,
        message="You earned +1 heart!",
    )


@router.patch("/user/settings", response_model=UserStateOut)
def update_user_settings(payload: UpdateSettingsRequest, db: Session = Depends(get_db)):
    """Update learner display name, daily XP goal, sound toggle, or dark mode."""
    user = _get_default_user(db)
    if payload.display_name is not None:
        user.display_name = payload.display_name.strip()
    if payload.daily_goal is not None:
        user.daily_goal = payload.daily_goal
    if payload.sound_enabled is not None:
        user.sound_enabled = payload.sound_enabled
    if payload.dark_mode is not None:
        user.dark_mode = payload.dark_mode
    db.commit()
    return _build_user_state(db, user)


@router.post("/user/simulate-next-day", response_model=SimulateDayResponse)
def simulate_next_day(db: Session = Depends(get_db)):
    """Advance the learner's simulated date by 1 day so streak progression can be tested immediately."""
    user = _get_default_user(db)
    prev = user.simulated_date
    next_date = (date.fromisoformat(prev) + timedelta(days=1)).isoformat()

    # If the learner missed yesterday before advancing, check streak break
    if user.last_active_date:
        days_since_active = (date.fromisoformat(next_date) - date.fromisoformat(user.last_active_date)).days
        if days_since_active > 1:
            user.streak_count = 0

    user.simulated_date = next_date
    user.daily_xp = 0
    db.commit()

    return SimulateDayResponse(
        simulated_date=next_date,
        previous_date=prev,
        daily_xp=user.daily_xp,
        streak_count=user.streak_count,
        message=f"Simulated date advanced to {next_date}. Complete a lesson today to extend your streak!",
    )


@router.post("/user/reset-progress", response_model=UserStateOut)
def reset_progress(db: Session = Depends(get_db)):
    """Reset all data back to the initial seeded demo state."""
    db.query(Course).delete()
    db.query(User).delete()
    db.commit()
    seed_database(db)
    user = _get_default_user(db)
    return _build_user_state(db, user)


@router.get("/leaderboard", response_model=list[LeaderboardEntryOut])
def get_leaderboard(db: Session = Depends(get_db)):
    """Return Emerald League standings sorted by weekly XP."""
    users = db.query(User).order_by(User.weekly_xp.desc(), User.total_xp.desc()).all()
    total = len(users)
    entries: list[LeaderboardEntryOut] = []

    for idx, u in enumerate(users, start=1):
        if idx <= 3:
            zone = "promotion"
        elif idx > max(3, total - 3):
            zone = "demotion"
        else:
            zone = "safe"

        entries.append(
            LeaderboardEntryOut(
                rank=idx,
                user_id=u.id,
                username=u.username,
                display_name=u.display_name,
                avatar_emoji=u.avatar_emoji,
                avatar_color=u.avatar_color,
                weekly_xp=u.weekly_xp,
                total_xp=u.total_xp,
                streak_count=u.streak_count,
                is_current_user=u.is_default,
                zone=zone,  # type: ignore[arg-type]
            )
        )
    return entries
