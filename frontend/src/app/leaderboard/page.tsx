"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Flame, Shield, Trophy } from "lucide-react";
import { api } from "@/lib/api";
import type { LeaderboardEntry, UserState } from "@/types";
import { AppShell } from "@/components/AppShell";

const LEAGUES = ["Bronze", "Silver", "Gold", "Sapphire", "Ruby", "Emerald", "Amethyst", "Pearl", "Obsidian", "Diamond"];

export default function LeaderboardPage() {
  const [user, setUser] = useState<UserState | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    Promise.all([api.getUserState(), api.getLeaderboard()])
      .then(([u, lb]) => {
        setUser(u);
        setEntries(lb);
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell user={user} onUserUpdate={setUser}>
      <div className="max-w-[620px] mx-auto px-4 pt-8 pb-16 space-y-6">
        {/* League Header */}
        <div className="text-center space-y-3 border-b-2 border-[#E5E5E5] dark:border-[#37464F] pb-6">
          <div className="flex items-center justify-center gap-2 overflow-x-auto py-2">
            {LEAGUES.map((lg) => {
              const active = lg === "Emerald";
              return (
                <div
                  key={lg}
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center border-2 shrink-0 ${
                    active
                      ? "w-14 h-14 bg-[#00CD9C] border-[#00A37C] text-white shadow-lg scale-110"
                      : "bg-[#F7F7F7] dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] text-[#AFAFAF]"
                  }`}
                  title={`${lg} League`}
                >
                  <Shield className={active ? "w-7 h-7 fill-white/25" : "w-5 h-5"} />
                </div>
              );
            })}
          </div>
          <h1 className="text-2xl font-black">{user?.league_name || "Emerald League"}</h1>
          <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF]">
            Top 3 advance to the Amethyst League! Complete lessons to climb the board.
          </p>
        </div>

        {/* Standings */}
        <div className="space-y-1.5">
          {entries.map((entry, idx) => {
            const showDemotionDivider = idx > 0 && entries[idx - 1].zone !== "demotion" && entry.zone === "demotion";
            const showPromotionDivider = idx === 3;
            return (
              <React.Fragment key={entry.user_id}>
                {showPromotionDivider && (
                  <div className="flex items-center justify-center gap-2 py-2 text-xs font-black uppercase tracking-wider text-[#58CC02]">
                    <ArrowUp className="w-4 h-4" />
                    <span>Promotion Zone (Top 3)</span>
                    <ArrowUp className="w-4 h-4" />
                  </div>
                )}
                {showDemotionDivider && (
                  <div className="flex items-center justify-center gap-2 py-2 text-xs font-black uppercase tracking-wider text-[#FF4B4B]">
                    <ArrowDown className="w-4 h-4" />
                    <span>Demotion Zone</span>
                    <ArrowDown className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl border-2 transition ${
                    entry.is_current_user
                      ? "bg-[#D7FFB8]/60 border-[#58CC02] dark:bg-[#1D3B16]"
                      : "border-transparent hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33]"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-8 text-center font-black text-base">
                      {entry.rank === 1 ? (
                        <Trophy className="w-6 h-6 text-[#FFC800] mx-auto fill-[#FFC800]" />
                      ) : entry.rank === 2 ? (
                        <Trophy className="w-6 h-6 text-[#AFAFAF] mx-auto fill-[#E5E5E5]" />
                      ) : entry.rank === 3 ? (
                        <Trophy className="w-6 h-6 text-[#FF9600] mx-auto fill-[#FF9600]" />
                      ) : (
                        <span className="text-[#777777] dark:text-[#AFAFAF]">{entry.rank}</span>
                      )}
                    </div>

                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-xl border-2 border-white shadow-sm shrink-0"
                      style={{ backgroundColor: entry.avatar_color }}
                    >
                      {entry.avatar_emoji}
                    </div>

                    <div className="min-w-0">
                      <div className="font-extrabold text-base truncate flex items-center gap-2">
                        <span>{entry.display_name}</span>
                        {entry.is_current_user && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#58CC02] text-white">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF] flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-[#FF9600] fill-[#FF9600]" />
                        <span>{entry.streak_count} day streak</span>
                      </div>
                    </div>
                  </div>

                  <div className="font-black text-sm text-[#4B4B4B] dark:text-white shrink-0">
                    {entry.weekly_xp} XP
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
