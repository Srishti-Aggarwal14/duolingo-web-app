import type {
  CheckAnswerResponse,
  CompleteLessonResponse,
  CoursePath,
  LeaderboardEntry,
  LessonDetail,
  UserState,
} from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) message = String(body.detail);
    } catch {
      // ignore non-json errors
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getCoursePath: () => request<CoursePath>("/api/course/path"),
  getUserState: () => request<UserState>("/api/user"),
  getLesson: (lessonId: number, legendary = false) =>
    request<LessonDetail>(`/api/lessons/${lessonId}${legendary ? "?legendary=true" : ""}`),
  getPracticeLesson: () => request<LessonDetail>("/api/lessons/practice"),
  checkAnswer: (exerciseId: number, answer: unknown, isPractice = false) =>
    request<CheckAnswerResponse>("/api/lessons/check-answer", {
      method: "POST",
      body: JSON.stringify({ exercise_id: exerciseId, answer, is_practice: isPractice }),
    }),
  completeLesson: (payload: {
    lesson_id: number | null;
    correct_count: number;
    total_count: number;
    duration_seconds: number;
    is_practice: boolean;
    is_legendary: boolean;
  }) =>
    request<CompleteLessonResponse>("/api/lessons/complete", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  openChest: (skillId: number) =>
    request<{ gems_earned: number; total_gems: number; already_opened: boolean }>(
      `/api/skills/${skillId}/open-chest`,
      { method: "POST" }
    ),
  refillHearts: (method: "gems" | "practice") =>
    request<{ hearts: number; max_hearts: number; gems: number; message: string }>(
      "/api/user/hearts/refill",
      {
        method: "POST",
        body: JSON.stringify({ method }),
      }
    ),
  updateSettings: (payload: {
    display_name?: string;
    daily_goal?: number;
    sound_enabled?: boolean;
    dark_mode?: boolean;
  }) =>
    request<UserState>("/api/user/settings", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  simulateNextDay: () =>
    request<{
      simulated_date: string;
      previous_date: string;
      daily_xp: number;
      streak_count: number;
      message: string;
    }>("/api/user/simulate-next-day", { method: "POST" }),
  resetProgress: () =>
    request<UserState>("/api/user/reset-progress", { method: "POST" }),
  getLeaderboard: () => request<LeaderboardEntry[]>("/api/leaderboard"),
};
