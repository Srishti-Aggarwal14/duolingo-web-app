"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Gem, Target } from "lucide-react";
import { api } from "@/lib/api";
import type { UserState } from "@/types";
import { AppShell } from "@/components/AppShell";
import { DuoMascot } from "@/components/DuoMascot";

export default function QuestsPage() {
  const [user, setUser] = useState<UserState | null>(null);

  useEffect(() => {
    api.getUserState().then(setUser).catch(() => {});
  }, []);

  return (
    <AppShell user={user} onUserUpdate={setUser}>
      <div className="max-w-[620px] mx-auto px-4 pt-8 pb-16 space-y-6">
        <div className="rounded-3xl p-6 bg-gradient-to-r from-[#A560E8] to-[#CE82FF] text-white flex items-center justify-between gap-4 border-b-4 border-[#8438D0]">
          <div>
            <div className="text-xs font-black uppercase tracking-widest opacity-90">
              December Challenge
            </div>
            <h1 className="text-2xl font-black mt-1">Duo&apos;s Winter Quest</h1>
            <p className="text-sm font-bold opacity-90 mt-1">
              Complete daily quests to earn bonus gems and monthly badges!
            </p>
          </div>
          <DuoMascot mood="fire" className="w-24 h-24 shrink-0" />
        </div>

        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-6 h-6 text-[#FF9600]" />
            <h2 className="text-xl font-black">Daily Quests</h2>
          </div>

          {user?.quests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            return (
              <div
                key={q.id}
                className="p-5 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-4"
              >
                <div className="w-14 h-14 rounded-2xl bg-[#FFF3CD] dark:bg-[#2A3B44] flex items-center justify-center text-3xl shrink-0">
                  {q.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-black text-base">{q.title}</h3>
                    {q.completed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-[#58CC02]">
                        <CheckCircle2 className="w-4 h-4" /> Completed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-[#1CB0F6]">
                        <Gem className="w-3.5 h-3.5 fill-[#1CB0F6]" /> +{q.reward_gems}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF] mb-2.5">
                    {q.description}
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3.5 bg-[#E5E5E5] dark:bg-[#37464F] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          q.completed ? "bg-[#58CC02]" : "bg-[#FFC800]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-black text-[#777777] dark:text-[#AFAFAF]">
                      {q.progress} / {q.target}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
