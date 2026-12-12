"""Pydantic schemas for FastAPI request and response models."""

from datetime import datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


class HintToken(BaseModel):
    word: str
    hint: str


class ExerciseOut(BaseModel):
    id: int
    lesson_id: int
    order_index: int
    exercise_type: Literal["multiple_choice", "word_bank", "match_pairs", "fill_blank", "type_answer"]
    prompt: str
    target_text: str
    speech_text: str
    character_name: str
    hint_tokens: list[HintToken]
    options: dict[str, Any]
    explanation: str


class LessonSummaryOut(BaseModel):
    id: int
    skill_id: int
    lesson_index: int
    title: str
    xp_reward: int
    completed_count: int = 0


class SkillOut(BaseModel):
    id: int
    unit_id: int
    order_index: int
    title: str
    description: str
    icon_name: str
    node_type: Literal["lesson", "chest", "trophy"]
    total_lessons: int
    xp_reward: int
    completed_lessons: int
    crowns: int
    is_legendary: bool
    chest_opened: bool
    status: Literal["completed", "available", "locked"]
    next_lesson_id: Optional[int] = None
    lessons: list[LessonSummaryOut] = []


class GuidebookPhrase(BaseModel):
    spanish: str
    english: str
    note: Optional[str] = None


class GuidebookOut(BaseModel):
    summary: str
    tips: list[str]
    key_phrases: list[GuidebookPhrase]


class UnitOut(BaseModel):
    id: int
    course_id: int
    order_index: int
    title: str
    description: str
    color_hex: str
    shadow_hex: str
    guidebook: GuidebookOut
    skills: list[SkillOut]


class CoursePathOut(BaseModel):
    id: int
    slug: str
    title: str
    language_code: str
    flag_emoji: str
    description: str
    units: list[UnitOut]


class LessonDetailOut(BaseModel):
    id: int
    skill_id: int
    skill_title: str
    unit_title: str
    unit_color: str
    lesson_index: int
    total_lessons_in_skill: int
    title: str
    xp_reward: int
    is_practice: bool = False
    is_legendary: bool = False
    exercises: list[ExerciseOut]


class CheckAnswerRequest(BaseModel):
    exercise_id: int
    answer: Any
    is_practice: bool = False


class CheckAnswerResponse(BaseModel):
    is_correct: bool
    correct_answer_display: str
    explanation: str
    hearts_remaining: int
    max_hearts: int
    out_of_hearts: bool
    next_heart_in_seconds: Optional[int] = None


class CompleteLessonRequest(BaseModel):
    lesson_id: Optional[int] = None
    correct_count: int = Field(ge=0)
    total_count: int = Field(gt=0)
    duration_seconds: int = Field(default=45, ge=1)
    is_practice: bool = False
    is_legendary: bool = False


class UnlockedAchievementOut(BaseModel):
    achievement_key: str
    title: str
    description: str
    icon: str
    level: int


class CompleteLessonResponse(BaseModel):
    xp_earned: int
    bonus_xp: int
    gems_earned: int
    accuracy_percent: int
    streak_count: int
    streak_extended: bool
    daily_xp: int
    daily_goal: int
    total_xp: int
    hearts: int
    heart_regained: bool
    crowns_earned: int
    newly_unlocked_achievements: list[UnlockedAchievementOut]


class OpenChestResponse(BaseModel):
    gems_earned: int
    total_gems: int
    already_opened: bool


class AchievementOut(BaseModel):
    achievement_key: str
    title: str
    description: str
    icon: str
    color_hex: str
    level: int
    progress: int
    target: int
    unlocked: bool
    unlocked_at: Optional[datetime] = None


class DailyQuestOut(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    progress: int
    target: int
    reward_gems: int
    completed: bool


class XPLogDayOut(BaseModel):
    date: str
    xp: int


class UserStateOut(BaseModel):
    id: int
    username: str
    display_name: str
    avatar_emoji: str
    avatar_color: str
    total_xp: int
    weekly_xp: int
    daily_xp: int
    daily_goal: int
    streak_count: int
    longest_streak: int
    last_active_date: Optional[str]
    simulated_date: str
    hearts: int
    max_hearts: int
    next_heart_in_seconds: Optional[int]
    gems: int
    league_name: str
    sound_enabled: bool
    dark_mode: bool
    total_crowns: int
    lessons_completed: int
    quests: list[DailyQuestOut]
    achievements: list[AchievementOut]
    xp_history: list[XPLogDayOut]


class RefillHeartsRequest(BaseModel):
    method: Literal["gems", "practice"]


class RefillHeartsResponse(BaseModel):
    hearts: int
    max_hearts: int
    gems: int
    message: str


class UpdateSettingsRequest(BaseModel):
    display_name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    daily_goal: Optional[int] = Field(default=None, ge=10, le=200)
    sound_enabled: Optional[bool] = None
    dark_mode: Optional[bool] = None


class SimulateDayResponse(BaseModel):
    simulated_date: str
    previous_date: str
    daily_xp: int
    streak_count: int
    message: str


class LeaderboardEntryOut(BaseModel):
    rank: int
    user_id: int
    username: str
    display_name: str
    avatar_emoji: str
    avatar_color: str
    weekly_xp: int
    total_xp: int
    streak_count: int
    is_current_user: bool
    zone: Literal["promotion", "safe", "demotion"]
