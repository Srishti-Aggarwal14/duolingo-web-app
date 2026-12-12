"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Gem, Heart, Mic, ShieldCheck, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import type { UserState } from "@/types";
import { AppShell } from "@/components/AppShell";

export default function ShopPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserState | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getUserState().then(setUser).catch(() => {});
  }, []);

  const handleRefill = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await api.refillHearts("gems");
      const fresh = await api.getUserState();
      setUser(fresh);
      setStatusMsg(res.message);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not purchase refill");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell user={user} onUserUpdate={setUser}>
      <div className="max-w-[620px] mx-auto px-4 pt-8 pb-16 space-y-6">
        <div className="flex items-center justify-between border-b-2 border-[#E5E5E5] dark:border-[#37464F] pb-4">
          <h1 className="text-2xl font-black">Shop</h1>
          {user && (
            <div className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-[#DDF4FF] text-[#1899D6] font-black">
              <Gem className="w-5 h-5 fill-[#1CB0F6]" />
              <span>{user.gems} Gems</span>
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="p-3.5 rounded-2xl bg-[#D7FFB8] text-[#46A302] font-extrabold text-sm">
            {statusMsg}
          </div>
        )}

        {/* Hearts Section */}
        <section className="space-y-3">
          <h2 className="text-lg font-black">Hearts</h2>
          <div className="p-5 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#FFDFE0] flex items-center justify-center shrink-0">
                <Heart className="w-8 h-8 fill-[#FF4B4B] text-[#FF4B4B]" />
              </div>
              <div>
                <h3 className="font-black text-base">Refill Hearts</h3>
                <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Restore all {user?.max_hearts ?? 5} hearts immediately so you can keep learning.
                </p>
              </div>
            </div>
            <button
              onClick={handleRefill}
              disabled={busy || !user || user.hearts >= user.max_hearts || user.gems < 350}
              className="w-full sm:w-auto px-5 py-3 duo-btn-blue text-xs flex items-center justify-center gap-1.5 shrink-0"
            >
              <Gem className="w-4 h-4 fill-white" />
              <span>{user && user.hearts >= user.max_hearts ? "Full" : "350 Gems"}</span>
            </button>
          </div>

          <div className="p-5 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#DDF4FF] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-8 h-8 text-[#1CB0F6]" />
              </div>
              <div>
                <h3 className="font-black text-base">Practice for Hearts</h3>
                <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Complete a quick 5-exercise review session to earn +1 heart free.
                </p>
              </div>
            </div>
            <button
              onClick={() => router.push("/lesson/practice")}
              className="w-full sm:w-auto px-5 py-3 duo-btn-green text-xs shrink-0"
            >
              Practice Free
            </button>
          </div>
        </section>

        {/* Coming Soon Placeholders */}
        <section className="space-y-3">
          <h2 className="text-lg font-black">More Features</h2>
          <div className="p-5 rounded-2xl border-2 border-dashed border-[#CE82FF] bg-[#F6EAFF]/50 dark:bg-[#261B38]/50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Sparkles className="w-8 h-8 text-[#A560E8] shrink-0" />
              <div>
                <h3 className="font-black text-base">Super Duolingo</h3>
                <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Unlimited hearts, personalized mistake review, and zero ads.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#CE82FF]/20 text-[#A560E8] text-xs font-black uppercase shrink-0">
              Coming Soon
            </span>
          </div>

          <div className="p-5 rounded-2xl border-2 border-dashed border-[#E5E5E5] dark:border-[#37464F] flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Mic className="w-8 h-8 text-[#1CB0F6] shrink-0" />
              <div>
                <h3 className="font-black text-base">Speech Pronunciation Exercises</h3>
                <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Real-time microphone pronunciation scoring.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#DDF4FF] text-[#1899D6] text-xs font-black uppercase shrink-0">
              Coming Soon
            </span>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
