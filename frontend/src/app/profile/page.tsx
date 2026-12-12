"use client";

import React, { useEffect, useState } from "react";
import { Award, Crown, Edit3, Flame, Shield, Users, Zap, Check } from "lucide-react";
import { api } from "@/lib/api";
import type { UserState } from "@/types";
import { AppShell } from "@/components/AppShell";

export default function ProfilePage() {
  const [user, setUser] = useState<UserState | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    api
      .getUserState()
      .then((u) => {
        setUser(u);
        setNameInput(u.display_name);
      })
      .catch(() => {});
  }, []);

  const handleSaveName = async () => {
    if (!nameInput.trim()) return;
    const updated = await api.updateSettings({ display_name: nameInput.trim() });
    setUser(updated);
    setEditingName(false);
  };

  const maxChartXp = user ? Math.max(30, ...user.xp_history.map((d) => d.xp)) : 30;

  return (
    <AppShell user={user} onUserUpdate={setUser}>
      {user && (
        <div className="max-w-[640px] mx-auto px-4 pt-8 pb-16 space-y-8">
          {/* Profile Banner */}
          <div className="rounded-3xl border-2 border-[#E5E5E5] dark:border-[#37464F] p-6 bg-white dark:bg-[#1B2B33] flex flex-col sm:flex-row items-center gap-5">
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center text-5xl border-4 border-white shadow-md shrink-0"
              style={{ backgroundColor: user.avatar_color }}
            >
              {user.avatar_emoji}
            </div>
            <div className="flex-1 text-center sm:text-left">
              {editingName ? (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border-2 border-[#1CB0F6] bg-white dark:bg-[#131F24] font-black text-lg"
                  />
                  <button onClick={handleSaveName} className="p-2 rounded-xl bg-[#58CC02] text-white">
                    <Check className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl font-black">{user.display_name}</h1>
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-[#AFAFAF] hover:text-[#1CB0F6]"
                    title="Edit name"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              )}
              <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF]">@{user.username}</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-3 text-xs font-extrabold">
                <span className="px-3 py-1 rounded-full bg-[#D7FFB8] text-[#46A302]">🇪🇸 Learning Spanish</span>
                <span className="px-3 py-1 rounded-full bg-[#F7F7F7] dark:bg-[#131F24] text-[#777777] dark:text-[#AFAFAF]">
                  Longest Streak: {user.longest_streak} days
                </span>
              </div>
            </div>
          </div>

          {/* Statistics Grid */}
          <section>
            <h2 className="text-xl font-black mb-3">Statistics</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-3.5">
                <Flame className="w-8 h-8 text-[#FF9600] fill-[#FF9600] shrink-0" />
                <div>
                  <div className="text-xl font-black">{user.streak_count}</div>
                  <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">Day streak</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-3.5">
                <Zap className="w-8 h-8 text-[#FFC800] fill-[#FFC800] shrink-0" />
                <div>
                  <div className="text-xl font-black">{user.total_xp}</div>
                  <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">Total XP</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-3.5">
                <Shield className="w-8 h-8 text-[#00CD9C] fill-[#00CD9C]/20 shrink-0" />
                <div>
                  <div className="text-xl font-black">{user.league_name.replace(" League", "")}</div>
                  <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">Current league</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-3.5">
                <Crown className="w-8 h-8 text-[#FFC800] fill-[#FFC800] shrink-0" />
                <div>
                  <div className="text-xl font-black">{user.total_crowns}</div>
                  <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                    Crowns ({user.lessons_completed} lessons)
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 7-Day XP Activity Chart */}
          <section className="rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] p-5 bg-white dark:bg-[#1B2B33]">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black">Weekly XP Activity</h2>
              <span className="text-xs font-black text-[#58CC02]">{user.weekly_xp} XP this week</span>
            </div>
            <div className="grid grid-cols-7 gap-3 items-end h-32 pt-4">
              {user.xp_history.map((day) => {
                const heightPct = Math.max(8, Math.round((day.xp / maxChartXp) * 100));
                const label = new Date(day.date + "T12:00:00").toLocaleDateString("en-US", {
                  weekday: "short",
                });
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-black text-[#777777] dark:text-[#AFAFAF]">
                      {day.xp}
                    </span>
                    <div
                      className={`w-full max-w-[32px] rounded-t-xl transition-all ${
                        day.xp > 0 ? "bg-[#58CC02]" : "bg-[#E5E5E5] dark:bg-[#37464F]"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">{label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Achievements */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Award className="w-6 h-6 text-[#FFC800]" />
              <h2 className="text-xl font-black">Achievements</h2>
            </div>
            <div className="space-y-3">
              {user.achievements.map((ach) => {
                const pct = Math.min(100, Math.round((ach.progress / ach.target) * 100));
                return (
                  <div
                    key={ach.achievement_key}
                    className="p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex items-center gap-4"
                  >
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border-b-4"
                      style={{
                        backgroundColor: ach.unlocked ? ach.color_hex : "#E5E5E5",
                        borderBottomColor: ach.unlocked ? "#00000025" : "#CECECE",
                      }}
                    >
                      {ach.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-black text-base flex items-center gap-2">
                          <span>{ach.title}</span>
                          {ach.unlocked && (
                            <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-[#D7FFB8] text-[#46A302]">
                              Unlocked
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-extrabold text-[#777777] dark:text-[#AFAFAF]">
                          {Math.min(ach.progress, ach.target)} / {ach.target}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF] mb-2">
                        {ach.description}
                      </p>
                      <div className="h-2.5 bg-[#E5E5E5] dark:bg-[#37464F] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: ach.unlocked ? "#58CC02" : "#FFC800",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Friends Placeholder */}
          <section className="rounded-2xl border-2 border-dashed border-[#E5E5E5] dark:border-[#37464F] p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Users className="w-7 h-7 text-[#1CB0F6]" />
              <div>
                <div className="font-black">Friends & Social Quests</div>
                <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Follow friends and share streak celebrations
                </div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#DDF4FF] text-[#1899D6] text-xs font-black uppercase">
              Coming Soon
            </span>
          </section>
        </div>
      )}
    </AppShell>
  );
}
