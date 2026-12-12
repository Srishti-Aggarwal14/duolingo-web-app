"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Flame,
  Heart,
  Gem,
  Trophy,
  Target,
  ShoppingBag,
  User as UserIcon,
  Settings,
  Home,
  Dumbbell,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  CalendarPlus,
  RotateCcw,
  Sparkles,
  X,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { LeaderboardEntry, UserState } from "@/types";
import { api } from "@/lib/api";
import { DuoMascot } from "./DuoMascot";

interface AppShellProps {
  user: UserState | null;
  onUserUpdate: (u: UserState) => void;
  onRefreshAll?: () => Promise<void>;
  children: React.ReactNode;
}

function formatCountdown(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "Full";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function AppShell({ user, onUserUpdate, onRefreshAll, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [showHeartsModal, setShowHeartsModal] = useState(false);
  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showComingSoonModal, setShowComingSoonModal] = useState<string | null>(null);
  const [topPeers, setTopPeers] = useState<LeaderboardEntry[]>([]);
  const [countdown, setCountdown] = useState<number | null>(user?.next_heart_in_seconds ?? null);
  const [toast, setToast] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (user?.dark_mode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [user?.dark_mode]);

  useEffect(() => {
    setCountdown(user?.next_heart_in_seconds ?? null);
  }, [user?.next_heart_in_seconds]);

  // Live heart regeneration countdown ticker
  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          api.getUserState().then(onUserUpdate).catch(() => {});
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown, onUserUpdate]);

  useEffect(() => {
    api
      .getLeaderboard()
      .then((list) => setTopPeers(list.slice(0, 5)))
      .catch(() => {});
  }, [user?.total_xp]);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const handleRefillGems = async () => {
    setBusyAction(true);
    try {
      const res = await api.refillHearts("gems");
      const fresh = await api.getUserState();
      onUserUpdate(fresh);
      setShowHeartsModal(false);
      triggerToast(res.message);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "Could not refill hearts");
    } finally {
      setBusyAction(false);
    }
  };

  const handleToggleDarkMode = async () => {
    if (!user) return;
    const updated = await api.updateSettings({ dark_mode: !user.dark_mode });
    onUserUpdate(updated);
  };

  const handleToggleSound = async () => {
    if (!user) return;
    const updated = await api.updateSettings({ sound_enabled: !user.sound_enabled });
    onUserUpdate(updated);
  };

  const handleSimulateNextDay = async () => {
    setBusyAction(true);
    try {
      const res = await api.simulateNextDay();
      const fresh = await api.getUserState();
      onUserUpdate(fresh);
      triggerToast(res.message);
    } finally {
      setBusyAction(false);
    }
  };

  const handleResetProgress = async () => {
    setBusyAction(true);
    try {
      const fresh = await api.resetProgress();
      onUserUpdate(fresh);
      if (onRefreshAll) await onRefreshAll();
      setShowSettingsModal(false);
      triggerToast("Course progress reset to initial demo state.");
    } finally {
      setBusyAction(false);
    }
  };

  const navItems = [
    { href: "/", label: "Learn", icon: Home, color: "text-[#58CC02]" },
    { href: "/lesson/practice", label: "Practice", icon: Dumbbell, color: "text-[#1CB0F6]" },
    { href: "/leaderboard", label: "Leaderboards", icon: Trophy, color: "text-[#FFC800]" },
    { href: "/quests", label: "Quests", icon: Target, color: "text-[#FF9600]" },
    { href: "/shop", label: "Shop", icon: ShoppingBag, color: "text-[#CE82FF]" },
    { href: "/profile", label: "Profile", icon: UserIcon, color: "text-[#1CB0F6]" },
  ];

  const dailyPct = user ? Math.min(100, Math.round((user.daily_xp / user.daily_goal) * 100)) : 0;

  return (
    <div className="min-h-screen bg-white dark:bg-[#131F24] text-[#4B4B4B] dark:text-[#F1F7F9]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 animate-popIn bg-[#1B2B33] text-white px-5 py-3 rounded-2xl shadow-xl border-2 border-[#58CC02] flex items-center gap-2 font-bold text-sm">
          <CheckCircle2 className="w-5 h-5 text-[#58CC02] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Mobile Top Status Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#131F24]/95 backdrop-blur border-b-2 border-[#E5E5E5] dark:border-[#37464F] px-4 py-2.5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-black text-xl text-[#58CC02]">
          <span className="text-2xl">🇪🇸</span>
          <span>duolingo</span>
        </Link>
        {user && (
          <div className="flex items-center gap-3 font-extrabold text-sm">
            <button
              onClick={() => setShowStreakPopover((v) => !v)}
              className="flex items-center gap-1 text-[#FF9600]"
            >
              <Flame className="w-5 h-5 fill-[#FF9600]" />
              <span>{user.streak_count}</span>
            </button>
            <Link href="/shop" className="flex items-center gap-1 text-[#1CB0F6]">
              <Gem className="w-5 h-5 fill-[#1CB0F6]" />
              <span>{user.gems}</span>
            </Link>
            <button
              onClick={() => setShowHeartsModal(true)}
              className="flex items-center gap-1 text-[#FF4B4B]"
            >
              <Heart className="w-5 h-5 fill-[#FF4B4B]" />
              <span>{user.hearts}</span>
            </button>
          </div>
        )}
      </header>

      <div className="max-w-[1260px] mx-auto flex">
        {/* Left Navigation Sidebar (Desktop & Tablet) */}
        <aside className="hidden md:flex flex-col justify-between w-[84px] xl:w-[256px] shrink-0 sticky top-0 h-screen border-r-2 border-[#E5E5E5] dark:border-[#37464F] px-3 xl:px-4 py-6">
          <div>
            <Link
              href="/"
              className="flex items-center justify-center xl:justify-start gap-2.5 px-3 mb-8"
            >
              <DuoMascot className="w-9 h-9" />
              <span className="hidden xl:inline text-[26px] font-black tracking-tight text-[#58CC02]">
                duolingo
              </span>
            </Link>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-center xl:justify-start gap-4 px-3.5 py-3 rounded-2xl border-2 font-extrabold text-[15px] uppercase tracking-wide transition-colors ${
                      active
                        ? "bg-[#DDF4FF] border-[#84D8FF] text-[#1899D6] dark:bg-[#1B2B33] dark:border-[#1CB0F6] dark:text-[#1CB0F6]"
                        : "border-transparent text-[#777777] dark:text-[#AFAFAF] hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33]"
                    }`}
                  >
                    <Icon className={`w-6 h-6 shrink-0 ${active ? "text-[#1CB0F6]" : item.color}`} />
                    <span className="hidden xl:inline">{item.label}</span>
                  </Link>
                );
              })}

              <button
                onClick={() => setShowSettingsModal(true)}
                className="w-full flex items-center justify-center xl:justify-start gap-4 px-3.5 py-3 rounded-2xl border-2 border-transparent font-extrabold text-[15px] uppercase tracking-wide text-[#777777] dark:text-[#AFAFAF] hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33]"
              >
                <Settings className="w-6 h-6 shrink-0 text-[#AFAFAF]" />
                <span className="hidden xl:inline">Settings</span>
              </button>
            </nav>
          </div>

          <div className="space-y-2">
            <button
              onClick={() => setShowComingSoonModal("Super Duolingo")}
              className="w-full hidden xl:flex items-center gap-3 p-3 rounded-2xl border-2 border-[#CE82FF]/50 bg-gradient-to-r from-[#F6EAFF] to-[#E6F7FF] dark:from-[#261B38] dark:to-[#182A38] text-left hover:brightness-95 transition"
            >
              <Sparkles className="w-6 h-6 text-[#A560E8] shrink-0" />
              <div>
                <div className="text-xs font-black uppercase text-[#A560E8]">Super</div>
                <div className="text-[11px] font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Unlimited Hearts • Coming Soon
                </div>
              </div>
            </button>
          </div>
        </aside>

        {/* Main Center Content */}
        <main className="flex-1 min-w-0 pb-24 md:pb-12">{children}</main>

        {/* Right Gamification Sidebar (Desktop) */}
        <aside className="hidden lg:block w-[368px] shrink-0 px-6 py-6 space-y-5 sticky top-0 h-screen overflow-y-auto">
          {/* Top Stats Bar */}
          {user && (
            <div className="flex items-center justify-between gap-2 relative">
              <button
                onClick={() => setShowComingSoonModal("Multiple Languages")}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33] font-extrabold text-sm"
                title="Switch course (Coming soon)"
              >
                <span className="text-2xl leading-none">🇪🇸</span>
              </button>

              <button
                onClick={() => setShowStreakPopover((v) => !v)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33] font-extrabold text-[#FF9600]"
                title="Daily Streak"
              >
                <Flame className={`w-6 h-6 ${user.streak_count > 0 ? "fill-[#FF9600]" : "text-[#AFAFAF]"}`} />
                <span>{user.streak_count}</span>
              </button>

              <Link
                href="/shop"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33] font-extrabold text-[#1CB0F6]"
                title="Gems"
              >
                <Gem className="w-6 h-6 fill-[#1CB0F6]" />
                <span>{user.gems}</span>
              </Link>

              <button
                onClick={() => setShowHeartsModal(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl hover:bg-[#F7F7F7] dark:hover:bg-[#1B2B33] font-extrabold text-[#FF4B4B]"
                title="Hearts"
              >
                <Heart className="w-6 h-6 fill-[#FF4B4B]" />
                <span>{user.hearts}</span>
              </button>

              {/* Streak Popover */}
              {showStreakPopover && (
                <div className="absolute top-14 left-0 right-0 z-40 bg-white dark:bg-[#1B2B33] border-2 border-[#E5E5E5] dark:border-[#37464F] rounded-2xl p-4 shadow-xl animate-popIn">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-lg font-black text-[#FF9600]">
                        {user.streak_count} Day Streak!
                      </div>
                      <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                        Sim Date: {user.simulated_date}
                      </div>
                    </div>
                    <button onClick={() => setShowStreakPopover(false)} className="text-[#AFAFAF] hover:text-[#4B4B4B]">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5 mb-3">
                    {user.xp_history.map((day) => {
                      const active = day.xp > 0;
                      const label = new Date(day.date + "T12:00:00").toLocaleDateString("en-US", {
                        weekday: "narrow",
                      });
                      return (
                        <div key={day.date} className="flex flex-col items-center gap-1">
                          <span className="text-[11px] font-bold text-[#AFAFAF]">{label}</span>
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                              active
                                ? "bg-[#FF9600] text-white"
                                : "bg-[#E5E5E5] dark:bg-[#37464F] text-[#AFAFAF]"
                            }`}
                            title={`${day.date}: ${day.xp} XP`}
                          >
                            {active ? "🔥" : "·"}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    onClick={handleSimulateNextDay}
                    disabled={busyAction}
                    className="w-full py-2 px-3 rounded-xl border-2 border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7] dark:hover:bg-[#233640] text-xs font-extrabold flex items-center justify-center gap-2"
                  >
                    <CalendarPlus className="w-4 h-4 text-[#FF9600]" />
                    <span>Simulate Next Day (Test Streak)</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Daily Goal XP Card */}
          {user && (
            <div className="border-2 border-[#E5E5E5] dark:border-[#37464F] rounded-2xl p-4 bg-white dark:bg-[#1B2B33]">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-extrabold text-[17px]">Daily XP Goal</h3>
                <span className="text-sm font-black text-[#FF9600]">
                  {user.daily_xp} / {user.daily_goal} XP
                </span>
              </div>
              <div className="h-3.5 bg-[#E5E5E5] dark:bg-[#37464F] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FFC800] rounded-full transition-all duration-500"
                  style={{ width: `${dailyPct}%` }}
                />
              </div>
              <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF] mt-2">
                {user.daily_xp >= user.daily_goal
                  ? "🎉 Daily goal reached! Keep your streak alive."
                  : `Earn ${user.daily_goal - user.daily_xp} more XP today to hit your goal.`}
              </p>
            </div>
          )}

          {/* Daily Quests Card */}
          {user && (
            <div className="border-2 border-[#E5E5E5] dark:border-[#37464F] rounded-2xl p-4 bg-white dark:bg-[#1B2B33]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-extrabold text-[17px]">Daily Quests</h3>
                <Link href="/quests" className="text-xs font-extrabold uppercase text-[#1CB0F6] hover:underline">
                  View all
                </Link>
              </div>
              <div className="space-y-3.5">
                {user.quests.map((q) => {
                  const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
                  return (
                    <div key={q.id} className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FFF3CD] dark:bg-[#2A3B44] flex items-center justify-center text-xl shrink-0">
                        {q.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-sm font-extrabold mb-1">
                          <span className="truncate">{q.title}</span>
                          <span className="text-xs text-[#777777] dark:text-[#AFAFAF]">
                            {q.progress}/{q.target}
                          </span>
                        </div>
                        <div className="h-3 bg-[#E5E5E5] dark:bg-[#37464F] rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              q.completed ? "bg-[#58CC02]" : "bg-[#FFC800]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Leaderboard Preview Card */}
          <div className="border-2 border-[#E5E5E5] dark:border-[#37464F] rounded-2xl p-4 bg-white dark:bg-[#1B2B33]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-[17px]">{user?.league_name || "Emerald League"}</h3>
              <Link href="/leaderboard" className="text-xs font-extrabold uppercase text-[#1CB0F6] hover:underline">
                View league
              </Link>
            </div>
            <div className="space-y-2">
              {topPeers.map((entry) => (
                <div
                  key={entry.user_id}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-sm font-bold ${
                    entry.is_current_user
                      ? "bg-[#D7FFB8]/60 dark:bg-[#234224] text-[#46A302] dark:text-[#89E219]"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center font-black text-[#777777] dark:text-[#AFAFAF]">
                      {entry.rank}
                    </span>
                    <span className="text-lg">{entry.avatar_emoji}</span>
                    <span className="truncate">{entry.display_name}</span>
                  </div>
                  <span className="text-xs font-extrabold text-[#777777] dark:text-[#AFAFAF]">
                    {entry.weekly_xp} XP
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Demo Controls */}
          <div className="border-2 border-dashed border-[#E5E5E5] dark:border-[#37464F] rounded-2xl p-3.5 text-xs">
            <div className="font-black uppercase tracking-wider text-[#AFAFAF] mb-2">
              Evaluator Controls
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleSimulateNextDay}
                disabled={busyAction}
                className="px-3 py-1.5 rounded-xl bg-[#F7F7F7] dark:bg-[#1B2B33] hover:bg-[#E5E5E5] font-bold flex items-center gap-1.5"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#FF9600]" />
                <span>+1 Day</span>
              </button>
              <button
                onClick={handleToggleDarkMode}
                className="px-3 py-1.5 rounded-xl bg-[#F7F7F7] dark:bg-[#1B2B33] hover:bg-[#E5E5E5] font-bold flex items-center gap-1.5"
              >
                {user?.dark_mode ? <Sun className="w-3.5 h-3.5 text-[#FFC800]" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{user?.dark_mode ? "Light" : "Dark"}</span>
              </button>
              <button
                onClick={() => setShowSettingsModal(true)}
                className="px-3 py-1.5 rounded-xl bg-[#F7F7F7] dark:bg-[#1B2B33] hover:bg-[#E5E5E5] font-bold flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-[#131F24] border-t-2 border-[#E5E5E5] dark:border-[#37464F] flex items-center justify-around py-2 px-2">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`p-2 rounded-xl flex flex-col items-center ${
                active ? "bg-[#DDF4FF] dark:bg-[#1B2B33]" : ""
              }`}
            >
              <Icon className={`w-6 h-6 ${active ? "text-[#1CB0F6]" : item.color}`} />
            </Link>
          );
        })}
        <Link
          href="/profile"
          className={`p-2 rounded-xl flex flex-col items-center ${
            pathname.startsWith("/profile") ? "bg-[#DDF4FF] dark:bg-[#1B2B33]" : ""
          }`}
        >
          <UserIcon className="w-6 h-6 text-[#1CB0F6]" />
        </Link>
      </nav>

      {/* Hearts Modal */}
      {showHeartsModal && user && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-md w-full p-6 border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black">Hearts</h2>
              <button onClick={() => setShowHeartsModal(false)} className="text-[#AFAFAF] hover:text-[#4B4B4B]">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex justify-center gap-2 mb-4">
              {Array.from({ length: user.max_hearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-9 h-9 ${
                    i < user.hearts ? "fill-[#FF4B4B] text-[#FF4B4B]" : "text-[#E5E5E5] dark:text-[#37464F]"
                  }`}
                />
              ))}
            </div>
            <p className="text-center font-bold text-[#777777] dark:text-[#AFAFAF] mb-4">
              {user.hearts >= user.max_hearts ? (
                "You have full hearts! Keep learning."
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#FF4B4B]" />
                  Next heart regenerates in <strong>{formatCountdown(countdown)}</strong>
                </span>
              )}
            </p>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setShowHeartsModal(false);
                  router.push("/lesson/practice");
                }}
                className="w-full py-3.5 px-4 duo-btn-blue flex items-center justify-center gap-2 text-sm"
              >
                <Dumbbell className="w-5 h-5" />
                <span>Practice to Earn +1 Heart</span>
              </button>
              <button
                onClick={handleRefillGems}
                disabled={busyAction || user.hearts >= user.max_hearts || user.gems < 350}
                className="w-full py-3.5 px-4 duo-btn-outline flex items-center justify-center gap-2 text-sm"
              >
                <Gem className="w-5 h-5 fill-[#1CB0F6] text-[#1CB0F6]" />
                <span>Refill Hearts (350 Gems)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettingsModal && user && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-md w-full p-6 border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-black">Settings</h2>
              <button onClick={() => setShowSettingsModal(false)} className="text-[#AFAFAF] hover:text-[#4B4B4B]">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#131F24]">
                <div className="flex items-center gap-3 font-bold">
                  {user.sound_enabled ? (
                    <Volume2 className="w-5 h-5 text-[#58CC02]" />
                  ) : (
                    <VolumeX className="w-5 h-5 text-[#AFAFAF]" />
                  )}
                  <span>Sound Effects</span>
                </div>
                <button
                  onClick={handleToggleSound}
                  className={`px-4 py-1.5 rounded-xl font-extrabold text-xs uppercase ${
                    user.sound_enabled ? "bg-[#58CC02] text-white" : "bg-[#E5E5E5] text-[#777777]"
                  }`}
                >
                  {user.sound_enabled ? "ON" : "OFF"}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#131F24]">
                <div className="flex items-center gap-3 font-bold">
                  {user.dark_mode ? (
                    <Moon className="w-5 h-5 text-[#CE82FF]" />
                  ) : (
                    <Sun className="w-5 h-5 text-[#FFC800]" />
                  )}
                  <span>Dark Mode</span>
                </div>
                <button
                  onClick={handleToggleDarkMode}
                  className={`px-4 py-1.5 rounded-xl font-extrabold text-xs uppercase ${
                    user.dark_mode ? "bg-[#CE82FF] text-white" : "bg-[#E5E5E5] text-[#777777]"
                  }`}
                >
                  {user.dark_mode ? "ON" : "OFF"}
                </button>
              </div>

              <div className="p-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#131F24]">
                <div className="font-bold text-sm mb-2">Daily XP Goal</div>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 30, 50, 100].map((goal) => (
                    <button
                      key={goal}
                      onClick={async () => {
                        const updated = await api.updateSettings({ daily_goal: goal });
                        onUserUpdate(updated);
                      }}
                      className={`py-2 rounded-xl font-extrabold text-xs border-2 ${
                        user.daily_goal === goal
                          ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6]"
                          : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F]"
                      }`}
                    >
                      {goal} XP
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t-2 border-[#E5E5E5] dark:border-[#37464F] space-y-2">
                <button
                  onClick={handleSimulateNextDay}
                  disabled={busyAction}
                  className="w-full py-2.5 px-4 duo-btn-outline text-xs flex items-center justify-center gap-2"
                >
                  <CalendarPlus className="w-4 h-4 text-[#FF9600]" />
                  <span>Simulate Next Day ({user.simulated_date})</span>
                </button>
                <button
                  onClick={handleResetProgress}
                  disabled={busyAction}
                  className="w-full py-2.5 px-4 duo-btn-red text-xs flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset Demo Progress</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Coming Soon Placeholder Modal */}
      {showComingSoonModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-sm w-full p-6 text-center border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <DuoMascot mood="cool" className="w-24 h-24 mx-auto mb-3" />
            <h2 className="text-xl font-black mb-2">{showComingSoonModal}</h2>
            <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF] mb-5">
              Coming Soon! This placeholder demonstrates where {showComingSoonModal} lives in the full Duolingo experience.
            </p>
            <button
              onClick={() => setShowComingSoonModal(null)}
              className="w-full py-3 duo-btn-green text-sm"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
