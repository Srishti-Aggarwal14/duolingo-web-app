"""SQLAlchemy ORM models for the Duolingo clone SQLite schema."""

from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Course(Base):
    """A language course (e.g., Spanish for English speakers)."""

    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(50), unique=True, nullable=False, index=True)
    title = Column(String(100), nullable=False)
    language_code = Column(String(10), nullable=False)
    flag_emoji = Column(String(16), nullable=False, default="🇪🇸")
    description = Column(Text, nullable=False, default="")

    units = relationship("Unit", back_populates="course", order_by="Unit.order_index", cascade="all, delete-orphan")


class Unit(Base):
    """A thematic unit in the learning path (e.g., Unit 1: Form basic sentences)."""

    __tablename__ = "units"

    id = Column(Integer, primary_key=True, index=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index = Column(Integer, nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    color_hex = Column(String(16), nullable=False, default="#58CC02")
    shadow_hex = Column(String(16), nullable=False, default="#46A302")
    guidebook_json = Column(Text, nullable=False, default="{}")

    course = relationship("Course", back_populates="units")
    skills = relationship("Skill", back_populates="unit", order_by="Skill.order_index", cascade="all, delete-orphan")


class Skill(Base):
    """A circular node on the Duolingo learning path (lesson group, chest, or unit trophy)."""

    __tablename__ = "skills"

    id = Column(Integer, primary_key=True, index=True)
    unit_id = Column(Integer, ForeignKey("units.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index = Column(Integer, nullable=False)
    title = Column(String(120), nullable=False)
    description = Column(Text, nullable=False, default="")
    icon_name = Column(String(40), nullable=False, default="star")
    node_type = Column(String(20), nullable=False, default="lesson")  # lesson | chest | trophy
    total_lessons = Column(Integer, nullable=False, default=2)
    xp_reward = Column(Integer, nullable=False, default=15)

    unit = relationship("Unit", back_populates="skills")
    lessons = relationship("Lesson", back_populates="skill", order_by="Lesson.lesson_index", cascade="all, delete-orphan")
    progress_records = relationship("UserSkillProgress", back_populates="skill", cascade="all, delete-orphan")


class Lesson(Base):
    """An individual playable lesson belonging to a skill."""

    __tablename__ = "lessons"

    id = Column(Integer, primary_key=True, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)
    lesson_index = Column(Integer, nullable=False)
    title = Column(String(150), nullable=False)
    xp_reward = Column(Integer, nullable=False, default=15)

    skill = relationship("Skill", back_populates="lessons")
    exercises = relationship("Exercise", back_populates="lesson", order_by="Exercise.order_index", cascade="all, delete-orphan")
    completions = relationship("UserLessonCompletion", back_populates="lesson", cascade="all, delete-orphan")


class Exercise(Base):
    """A single interactive exercise inside a lesson."""

    __tablename__ = "exercises"

    id = Column(Integer, primary_key=True, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False, index=True)
    order_index = Column(Integer, nullable=False)
    # multiple_choice | word_bank | match_pairs | fill_blank | type_answer
    exercise_type = Column(String(30), nullable=False)
    prompt = Column(Text, nullable=False)
    target_text = Column(Text, nullable=False, default="")
    speech_text = Column(Text, nullable=False, default="")
    character_name = Column(String(40), nullable=False, default="duo")
    hint_tokens_json = Column(Text, nullable=False, default="[]")
    options_json = Column(Text, nullable=False, default="{}")
    correct_answer_json = Column(Text, nullable=False, default="{}")
    explanation = Column(Text, nullable=False, default="")

    lesson = relationship("Lesson", back_populates="exercises")


class User(Base):
    """Learner profile and gamification state (default learner + seeded leaderboard peers)."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(60), unique=True, nullable=False, index=True)
    display_name = Column(String(100), nullable=False)
    avatar_emoji = Column(String(16), nullable=False, default="🦉")
    avatar_color = Column(String(16), nullable=False, default="#58CC02")
    is_default = Column(Boolean, nullable=False, default=False)
    total_xp = Column(Integer, nullable=False, default=0)
    weekly_xp = Column(Integer, nullable=False, default=0)
    daily_xp = Column(Integer, nullable=False, default=0)
    daily_goal = Column(Integer, nullable=False, default=30)
    streak_count = Column(Integer, nullable=False, default=0)
    longest_streak = Column(Integer, nullable=False, default=0)
    last_active_date = Column(String(10), nullable=True)  # YYYY-MM-DD
    simulated_date = Column(String(10), nullable=False, default="2026-12-12")
    hearts = Column(Integer, nullable=False, default=5)
    max_hearts = Column(Integer, nullable=False, default=5)
    hearts_updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    gems = Column(Integer, nullable=False, default=500)
    league_name = Column(String(40), nullable=False, default="Emerald League")
    sound_enabled = Column(Boolean, nullable=False, default=True)
    dark_mode = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    skill_progress = relationship("UserSkillProgress", back_populates="user", cascade="all, delete-orphan")
    lesson_completions = relationship("UserLessonCompletion", back_populates="user", cascade="all, delete-orphan")
    achievements = relationship("UserAchievement", back_populates="user", cascade="all, delete-orphan")
    xp_logs = relationship("XPLog", back_populates="user", cascade="all, delete-orphan")


class UserSkillProgress(Base):
    """Per-user progress on each skill node (lessons completed, crowns, legendary, chest)."""

    __tablename__ = "user_skill_progress"
    __table_args__ = (UniqueConstraint("user_id", "skill_id", name="uq_user_skill"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(Integer, ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)
    completed_lessons = Column(Integer, nullable=False, default=0)
    crowns = Column(Integer, nullable=False, default=0)
    is_legendary = Column(Boolean, nullable=False, default=False)
    chest_opened = Column(Boolean, nullable=False, default=False)
    updated_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="skill_progress")
    skill = relationship("Skill", back_populates="progress_records")


class UserLessonCompletion(Base):
    """History of completed lessons with accuracy and XP awarded."""

    __tablename__ = "user_lesson_completions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    lesson_id = Column(Integer, ForeignKey("lessons.id", ondelete="CASCADE"), nullable=False, index=True)
    xp_earned = Column(Integer, nullable=False, default=15)
    accuracy_percent = Column(Integer, nullable=False, default=100)
    duration_seconds = Column(Integer, nullable=False, default=45)
    is_legendary = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="lesson_completions")
    lesson = relationship("Lesson", back_populates="completions")


class UserAchievement(Base):
    """Unlocked and in-progress achievements/badges per user."""

    __tablename__ = "user_achievements"
    __table_args__ = (UniqueConstraint("user_id", "achievement_key", name="uq_user_achievement"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    achievement_key = Column(String(60), nullable=False)
    title = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    icon = Column(String(20), nullable=False)
    color_hex = Column(String(16), nullable=False, default="#FFC800")
    level = Column(Integer, nullable=False, default=1)
    progress = Column(Integer, nullable=False, default=0)
    target = Column(Integer, nullable=False, default=1)
    unlocked_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", back_populates="achievements")


class XPLog(Base):
    """Daily XP entries for streak calendar and weekly XP graphs."""

    __tablename__ = "xp_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(String(10), nullable=False, index=True)
    xp_earned = Column(Integer, nullable=False, default=0)
    source = Column(String(30), nullable=False, default="lesson")
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    user = relationship("User", back_populates="xp_logs")
