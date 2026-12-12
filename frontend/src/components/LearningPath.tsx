"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  BookOpen,
  Check,
  Crown,
  Lock,
  MessageCircle,
  Plane,
  Star,
  Sun,
  Trophy,
  Users,
  Utensils,
  X,
  Volume2,
  Sparkles,
} from "lucide-react";
import type { CoursePath, SkillNode, Unit } from "@/types";
import { api } from "@/lib/api";
import { playClickSound, playCompleteSound, speakSpanish } from "@/lib/sound";
import { DuoMascot } from "./DuoMascot";

interface LearningPathProps {
  course: CoursePath;
  soundEnabled: boolean;
  hearts: number;
  onRefresh: () => Promise<void>;
}

const CURVE_OFFSETS = [0, -46, -72, -46, 0, 46, 72, 46];

function SkillIcon({ name, className }: { name: string; className?: string }) {
  switch (name) {
    case "chat":
      return <MessageCircle className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "utensils":
      return <Utensils className={className} />;
    case "users":
      return <Users className={className} />;
    case "plane":
      return <Plane className={className} />;
    case "sun":
      return <Sun className={className} />;
    case "trophy":
      return <Trophy className={className} />;
    default:
      return <Star className={className} />;
  }
}

export function LearningPath({ course, soundEnabled, hearts, onRefresh }: LearningPathProps) {
  const router = useRouter();
  const [selectedSkillId, setSelectedSkillId] = useState<number | null>(null);
  const [guidebookUnit, setGuidebookUnit] = useState<Unit | null>(null);
  const [chestToast, setChestToast] = useState<string | null>(null);
  const [openingChest, setOpeningChest] = useState(false);

  let globalNodeIndex = 0;

  const handleNodeClick = async (skill: SkillNode) => {
    playClickSound(soundEnabled);

    if (skill.node_type === "chest") {
      if (skill.status === "locked") {
        setSelectedSkillId((prev) => (prev === skill.id ? null : skill.id));
        return;
      }
      if (!skill.chest_opened && !openingChest) {
        setOpeningChest(true);
        try {
          const res = await api.openChest(skill.id);
          if (!res.already_opened) {
            playCompleteSound(soundEnabled);
            confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
            setChestToast(`🎉 Treasure Chest opened! +${res.gems_earned} Gems!`);
            setTimeout(() => setChestToast(null), 3500);
          }
          await onRefresh();
        } finally {
          setOpeningChest(false);
        }
      }
      return;
    }

    setSelectedSkillId((prev) => (prev === skill.id ? null : skill.id));
  };

  const startLesson = (lessonId: number, legendary = false) => {
    if (hearts <= 0) {
      router.push("/lesson/practice");
      return;
    }
    router.push(`/lesson/${lessonId}${legendary ? "?legendary=true" : ""}`);
  };

  return (
    <div className="max-w-[620px] mx-auto px-4 pt-6 pb-16 relative">
      {chestToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#FFC800] text-[#4B4B4B] px-6 py-3 rounded-2xl border-2 border-[#E5A400] font-black shadow-xl animate-popIn">
          {chestToast}
        </div>
      )}

      {/* Course Header Pill */}
      <div className="flex items-center justify-between mb-6 pb-3 border-b-2 border-[#E5E5E5] dark:border-[#37464F]">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{course.flag_emoji}</span>
          <div>
            <h1 className="text-xl font-black tracking-tight">{course.title} Course</h1>
            <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
              Section 1 • Foundations
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push("/lesson/practice")}
          className="px-3.5 py-2 duo-btn-outline text-xs flex items-center gap-1.5"
        >
          <Sparkles className="w-4 h-4 text-[#1CB0F6]" />
          <span>Quick Practice</span>
        </button>
      </div>

      {/* Units & Winding Path */}
      <div className="space-y-10">
        {course.units.map((unit) => (
          <section key={unit.id} className="space-y-8">
            {/* Unit Banner */}
            <div
              className="rounded-2xl p-5 text-white shadow-sm flex items-center justify-between gap-4 border-b-4"
              style={{
                backgroundColor: unit.color_hex,
                borderBottomColor: unit.shadow_hex,
              }}
            >
              <div>
                <div className="text-xs font-black uppercase tracking-widest opacity-90">
                  {unit.title}
                </div>
                <h2 className="text-xl font-black leading-snug">{unit.description}</h2>
              </div>
              <button
                onClick={() => setGuidebookUnit(unit)}
                className="shrink-0 px-4 py-2.5 rounded-2xl border-2 border-white/30 bg-black/10 hover:bg-black/20 font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>Guidebook</span>
              </button>
            </div>

            {/* Skill Nodes along S-curve */}
            <div className="relative flex flex-col items-center space-y-7 py-2">
              {unit.skills.map((skill, idx) => {
                const offsetX = CURVE_OFFSETS[globalNodeIndex % CURVE_OFFSETS.length];
                globalNodeIndex += 1;

                const isAvailable = skill.status === "available";
                const isCompleted = skill.status === "completed";
                const isLocked = skill.status === "locked";
                const isSelected = selectedSkillId === skill.id;

                const pct =
                  skill.total_lessons > 0
                    ? Math.min(100, Math.round((skill.completed_lessons / skill.total_lessons) * 100))
                    : 0;
                const radius = 42;
                const circumference = 2 * Math.PI * radius;
                const dashOffset = circumference - (pct / 100) * circumference;

                const nodeBg = skill.is_legendary
                  ? "#FFC800"
                  : isLocked
                  ? "#E5E5E5"
                  : unit.color_hex;
                const nodeShadow = skill.is_legendary
                  ? "#E5A400"
                  : isLocked
                  ? "#CECECE"
                  : unit.shadow_hex;

                return (
                  <div
                    key={skill.id}
                    className="relative flex flex-col items-center"
                    style={{ transform: `translateX(${offsetX}px)` }}
                  >
                    {/* Decorative mascot halfway down unit */}
                    {idx === 1 && unit.order_index === 1 && (
                      <div className="hidden sm:block absolute -left-36 top-2 pointer-events-none">
                        <DuoMascot mood="happy" className="w-24 h-24 opacity-95" />
                      </div>
                    )}
                    {idx === 1 && unit.order_index === 2 && (
                      <div className="hidden sm:block absolute -right-36 top-0 pointer-events-none">
                        <DuoMascot mood="cheering" className="w-24 h-24 opacity-95" />
                      </div>
                    )}

                    {/* Bouncing START tooltip above current active node */}
                    {isAvailable && skill.node_type !== "chest" && (
                      <div className="mb-2 z-10 animate-floatBounce">
                        <div className="bg-white dark:bg-[#1B2B33] text-[#58CC02] border-2 border-[#E5E5E5] dark:border-[#37464F] px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-widest shadow-md relative">
                          START
                          <span className="absolute left-1/2 -bottom-2 -translate-x-1/2 w-3 h-3 bg-white dark:bg-[#1B2B33] border-r-2 border-b-2 border-[#E5E5E5] dark:border-[#37464F] rotate-45" />
                        </div>
                      </div>
                    )}

                    {/* Node Circle + Progress Ring */}
                    <div className="relative w-24 h-24 flex items-center justify-center">
                      {/* Progress Ring SVG */}
                      {skill.node_type !== "chest" && (
                        <svg className="absolute inset-0 w-24 h-24 -rotate-90 pointer-events-none" viewBox="0 0 96 96">
                          <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            className="text-[#E5E5E5] dark:text-[#2A3B44]"
                            strokeWidth="7"
                          />
                          {(isCompleted || pct > 0) && (
                            <circle
                              cx="48"
                              cy="48"
                              r={radius}
                              fill="none"
                              stroke={skill.is_legendary ? "#FFC800" : unit.color_hex}
                              strokeWidth="7"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={isCompleted ? 0 : dashOffset}
                            />
                          )}
                        </svg>
                      )}

                      {/* Tactile 3D Button */}
                      {skill.node_type === "chest" ? (
                        <button
                          onClick={() => handleNodeClick(skill)}
                          className={`w-[72px] h-[72px] rounded-2xl border-b-[6px] flex items-center justify-center text-3xl transition active:translate-y-[3px] active:border-b-[3px] ${
                            skill.chest_opened
                              ? "bg-[#FFF3CD] border-[#E5A400] opacity-80"
                              : isAvailable
                              ? "bg-[#FFC800] border-[#E5A400] shadow-lg animate-pulse"
                              : "bg-[#E5E5E5] dark:bg-[#2A3B44] border-[#CECECE] dark:border-[#1B2B33] opacity-70"
                          }`}
                          title={skill.title}
                        >
                          {skill.chest_opened ? "✨" : "🧰"}
                        </button>
                      ) : (
                        <button
                          onClick={() => handleNodeClick(skill)}
                          className="w-[72px] h-[72px] rounded-full border-b-[6px] flex items-center justify-center transition-transform active:translate-y-[3px] active:border-b-[3px] shadow-md relative"
                          style={{
                            backgroundColor: nodeBg,
                            borderBottomColor: nodeShadow,
                            color: isLocked ? "#AFAFAF" : skill.is_legendary ? "#4B4B4B" : "#FFFFFF",
                          }}
                          aria-label={skill.title}
                        >
                          {isLocked ? (
                            <Lock className="w-7 h-7" />
                          ) : isCompleted ? (
                            <Check className="w-8 h-8 stroke-[3.5]" />
                          ) : (
                            <SkillIcon name={skill.icon_name} className="w-8 h-8" />
                          )}

                          {/* Crown badge */}
                          {skill.crowns > 0 && (
                            <div className="absolute -top-1 -right-1 bg-[#FFC800] text-[#4B4B4B] border-2 border-white dark:border-[#131F24] rounded-full px-1.5 py-0.5 text-[10px] font-black flex items-center gap-0.5 shadow">
                              <Crown className="w-3 h-3 fill-[#4B4B4B]" />
                              <span>{skill.crowns}</span>
                            </div>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Skill Title Label */}
                    <div className="mt-1.5 text-center">
                      <div
                        className={`text-sm font-extrabold ${
                          isLocked ? "text-[#AFAFAF]" : "text-[#4B4B4B] dark:text-white"
                        }`}
                      >
                        {skill.title}
                      </div>
                    </div>

                    {/* Skill Popover Card */}
                    {isSelected && (
                      <div
                        className="mt-3 w-72 rounded-2xl p-4 shadow-2xl z-30 animate-popIn text-white relative"
                        style={{
                          backgroundColor: isLocked ? "#4B4B4B" : unit.color_hex,
                        }}
                      >
                        <div
                          className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45"
                          style={{ backgroundColor: isLocked ? "#4B4B4B" : unit.color_hex }}
                        />
                        <div className="font-black text-lg leading-tight mb-1">{skill.title}</div>
                        <p className="text-xs font-bold opacity-90 mb-3">
                          {isLocked
                            ? "Complete all levels above to unlock this!"
                            : skill.node_type === "chest"
                            ? skill.description
                            : `Lesson ${Math.min(skill.completed_lessons + 1, skill.total_lessons)} of ${skill.total_lessons} • ${skill.description}`}
                        </p>

                        {!isLocked && skill.next_lesson_id && (
                          <div className="space-y-2">
                            <button
                              onClick={() => startLesson(skill.next_lesson_id!, false)}
                              className="w-full py-2.5 px-4 rounded-xl bg-white text-[#4B4B4B] font-black text-xs uppercase tracking-wider border-b-4 border-black/15 hover:bg-[#F7F7F7] active:translate-y-[2px] active:border-b-2 transition"
                            >
                              {isCompleted
                                ? `Practice +${skill.xp_reward} XP`
                                : `Start +${skill.xp_reward} XP`}
                            </button>

                            {isCompleted && !skill.is_legendary && (
                              <button
                                onClick={() => startLesson(skill.lessons[0]?.id || skill.next_lesson_id!, true)}
                                className="w-full py-2 px-4 rounded-xl bg-[#FFC800] text-[#4B4B4B] font-black text-xs uppercase tracking-wider border-b-4 border-[#E5A400] hover:bg-[#FFD426] flex items-center justify-center gap-1.5"
                              >
                                <Crown className="w-4 h-4" />
                                <span>Legendary +40 XP</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Guidebook Modal */}
      {guidebookUnit && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-xs font-black uppercase tracking-wider" style={{ color: guidebookUnit.color_hex }}>
                  {guidebookUnit.title} Guidebook
                </div>
                <h2 className="text-2xl font-black">{guidebookUnit.description}</h2>
              </div>
              <button onClick={() => setGuidebookUnit(null)} className="text-[#AFAFAF] hover:text-[#4B4B4B]">
                <X className="w-6 h-6" />
              </button>
            </div>

            <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF] mb-5">
              {guidebookUnit.guidebook.summary}
            </p>

            <div className="mb-6">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#AFAFAF] mb-2.5">
                Key Phrases
              </h3>
              <div className="space-y-2.5">
                {guidebookUnit.guidebook.key_phrases.map((kp, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-extrabold text-base">{kp.spanish}</div>
                      <div className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF]">{kp.english}</div>
                      {kp.note && <div className="text-xs font-bold text-[#1CB0F6] mt-0.5">{kp.note}</div>}
                    </div>
                    <button
                      onClick={() => speakSpanish(kp.spanish)}
                      className="p-2.5 rounded-xl bg-[#DDF4FF] text-[#1CB0F6] hover:brightness-95 shrink-0"
                      title="Listen"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-[#AFAFAF] mb-2.5">
                Grammar Tips
              </h3>
              <ul className="space-y-2">
                {guidebookUnit.guidebook.tips.map((tip, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-2xl bg-[#F7F7F7] dark:bg-[#131F24] text-sm font-bold flex items-start gap-2.5"
                  >
                    <span className="text-[#58CC02] font-black">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
