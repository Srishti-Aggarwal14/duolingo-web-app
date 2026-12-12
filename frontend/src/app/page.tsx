"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { CoursePath, UserState } from "@/types";
import { AppShell } from "@/components/AppShell";
import { LearningPath } from "@/components/LearningPath";
import { DuoMascot } from "@/components/DuoMascot";

export default function HomePage() {
  const [course, setCourse] = useState<CoursePath | null>(null);
  const [user, setUser] = useState<UserState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [courseData, userData] = await Promise.all([api.getCoursePath(), api.getUserState()]);
      setCourse(courseData);
      setUser(userData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to connect to backend API.");
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <AppShell user={user} onUserUpdate={setUser} onRefreshAll={loadData}>
      {error ? (
        <div className="max-w-md mx-auto mt-16 p-6 rounded-3xl border-2 border-[#FF4B4B] bg-[#FFDFE0] text-center">
          <DuoMascot mood="sad" className="w-20 h-20 mx-auto mb-3" />
          <h2 className="text-lg font-black text-[#EA2B2B] mb-2">Backend Unavailable</h2>
          <p className="text-sm font-bold text-[#4B4B4B] mb-4">{error}</p>
          <button onClick={loadData} className="px-6 py-2.5 duo-btn-red text-xs">
            Retry
          </button>
        </div>
      ) : !course || !user ? (
        <div className="max-w-md mx-auto mt-24 text-center space-y-3">
          <DuoMascot mood="happy" className="w-24 h-24 mx-auto animate-floatBounce" />
          <p className="font-extrabold text-[#AFAFAF] uppercase tracking-wider text-sm">
            Loading your Spanish path...
          </p>
        </div>
      ) : (
        <LearningPath
          course={course}
          soundEnabled={user.sound_enabled}
          hearts={user.hearts}
          onRefresh={loadData}
        />
      )}
    </AppShell>
  );
}
