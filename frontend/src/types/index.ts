export interface HintToken {
  word: string;
  hint: string;
}

export interface ExerciseChoice {
  id: string;
  text: string;
  icon?: string;
  translation?: string;
}

export interface Exercise {
  id: number;
  lesson_id: number;
  order_index: number;
  exercise_type: "multiple_choice" | "word_bank" | "match_pairs" | "fill_blank" | "type_answer";
  prompt: string;
  target_text: string;
  speech_text: string;
  character_name: string;
  hint_tokens: HintToken[];
  options: {
    choices?: ExerciseChoice[] | string[];
    words?: string[];
    left?: string[];
    right?: string[];
    placeholder?: string;
  };
  explanation: string;
}

export interface LessonSummary {
  id: number;
  skill_id: number;
  lesson_index: number;
  title: string;
  xp_reward: number;
  completed_count: number;
}

export interface SkillNode {
  id: number;
  unit_id: number;
  order_index: number;
  title: string;
  description: string;
  icon_name: string;
  node_type: "lesson" | "chest" | "trophy";
  total_lessons: number;
  xp_reward: number;
  completed_lessons: number;
  crowns: number;
  is_legendary: boolean;
  chest_opened: boolean;
  status: "completed" | "available" | "locked";
  next_lesson_id: number | null;
  lessons: LessonSummary[];
}

export interface GuidebookPhrase {
  spanish: string;
  english: string;
  note?: string;
}

export interface Unit {
  id: number;
  course_id: number;
  order_index: number;
  title: string;
  description: string;
  color_hex: string;
  shadow_hex: string;
  guidebook: {
    summary: string;
    tips: string[];
    key_phrases: GuidebookPhrase[];
  };
  skills: SkillNode[];
}

export interface CoursePath {
  id: number;
  slug: string;
  title: string;
  language_code: string;
  flag_emoji: string;
  description: string;
  units: Unit[];
}

export interface LessonDetail {
  id: number;
  skill_id: number;
  skill_title: string;
  unit_title: string;
  unit_color: string;
  lesson_index: number;
  total_lessons_in_skill: number;
  title: string;
  xp_reward: number;
  is_practice: boolean;
  is_legendary: boolean;
  exercises: Exercise[];
}

export interface CheckAnswerResponse {
  is_correct: boolean;
  correct_answer_display: string;
  explanation: string;
  hearts_remaining: number;
  max_hearts: number;
  out_of_hearts: boolean;
  next_heart_in_seconds: number | null;
}

export interface UnlockedAchievement {
  achievement_key: string;
  title: string;
  description: string;
  icon: string;
  level: number;
}

export interface CompleteLessonResponse {
  xp_earned: number;
  bonus_xp: number;
  gems_earned: number;
  accuracy_percent: number;
  streak_count: number;
  streak_extended: boolean;
  daily_xp: number;
  daily_goal: number;
  total_xp: number;
  hearts: number;
  heart_regained: boolean;
  crowns_earned: number;
  newly_unlocked_achievements: UnlockedAchievement[];
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  icon: string;
  progress: number;
  target: number;
  reward_gems: number;
  completed: boolean;
}

export interface Achievement {
  achievement_key: string;
  title: string;
  description: string;
  icon: string;
  color_hex: string;
  level: number;
  progress: number;
  target: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface XPLogDay {
  date: string;
  xp: number;
}

export interface UserState {
  id: number;
  username: string;
  display_name: string;
  avatar_emoji: string;
  avatar_color: string;
  total_xp: number;
  weekly_xp: number;
  daily_xp: number;
  daily_goal: number;
  streak_count: number;
  longest_streak: number;
  last_active_date: string | null;
  simulated_date: string;
  hearts: number;
  max_hearts: number;
  next_heart_in_seconds: number | null;
  gems: number;
  league_name: string;
  sound_enabled: boolean;
  dark_mode: boolean;
  total_crowns: number;
  lessons_completed: number;
  quests: DailyQuest[];
  achievements: Achievement[];
  xp_history: XPLogDay[];
}

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  username: string;
  display_name: string;
  avatar_emoji: string;
  avatar_color: string;
  weekly_xp: number;
  total_xp: number;
  streak_count: number;
  is_current_user: boolean;
  zone: "promotion" | "safe" | "demotion";
}
