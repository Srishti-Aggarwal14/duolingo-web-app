"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";
import {
  Check,
  CheckCircle2,
  Flame,
  Gem,
  Heart,
  Sparkles,
  Turtle,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  playClickSound,
  playCompleteSound,
  playCorrectSound,
  playIncorrectSound,
  speakSpanish,
} from "@/lib/sound";
import type {
  CheckAnswerResponse,
  CompleteLessonResponse,
  Exercise,
  ExerciseChoice,
  LessonDetail,
  UserState,
} from "@/types";
import { DuoMascot, ExerciseCharacter } from "@/components/DuoMascot";

const ACCENT_CHARS = ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"];
const PRAISE_PHRASES = ["Nicely done!", "Great job!", "Awesome!", "¡Excelente!", "You nailed it!"];

export default function LessonPlayerPage() {
  const params = useParams<{ lessonId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const isPractice = params.lessonId === "practice";
  const isLegendary = searchParams.get("legendary") === "true";
  const lessonIdNum = isPractice ? null : Number(params.lessonId);

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [user, setUser] = useState<UserState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Exercise progression state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [heartShake, setHeartShake] = useState(false);

  // Per-exercise interaction state
  const [selectedChoice, setSelectedChoice] = useState<string>("");
  const [selectedWordIndices, setSelectedWordIndices] = useState<number[]>([]);
  const [typedAnswer, setTypedAnswer] = useState("");
  const [selectedBlank, setSelectedBlank] = useState("");

  // Match pairs state
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedPairs, setMatchedPairs] = useState<Record<string, string>>({});
  const [pairError, setPairError] = useState<string | null>(null);

  // Check & Feedback state
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<CheckAnswerResponse | null>(null);
  const [praiseText, setPraiseText] = useState("Nicely done!");
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);

  // Completion state
  const [completion, setCompletion] = useState<CompleteLessonResponse | null>(null);
  const [completing, setCompleting] = useState(false);
  const startTimeRef = useRef<number>(Date.now());

  const loadLesson = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [userData, lessonData] = await Promise.all([
        api.getUserState(),
        isPractice
          ? api.getPracticeLesson()
          : api.getLesson(Number(params.lessonId), isLegendary),
      ]);
      setUser(userData);
      setHearts(userData.hearts);
      setLesson(lessonData);
      if (userData.dark_mode) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      if (!isPractice && userData.hearts <= 0) {
        setOutOfHearts(true);
      }
      startTimeRef.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load lesson");
    } finally {
      setLoading(false);
    }
  }, [isPractice, isLegendary, params.lessonId]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  const exercises = lesson?.exercises || [];
  const currentEx: Exercise | undefined = exercises[currentIdx];
  const soundEnabled = user?.sound_enabled ?? true;

  const resetExerciseInputs = () => {
    setSelectedChoice("");
    setSelectedWordIndices([]);
    setTypedAnswer("");
    setSelectedBlank("");
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedPairs({});
    setPairError(null);
    setFeedback(null);
  };

  // Auto-speak Spanish text when exercise appears
  useEffect(() => {
    if (currentEx?.speech_text && soundEnabled) {
      const t = setTimeout(() => speakSpanish(currentEx.speech_text), 250);
      return () => clearTimeout(t);
    }
  }, [currentEx?.id, currentEx?.speech_text, soundEnabled]);

  const wordBankWords = useMemo(() => currentEx?.options?.words || [], [currentEx]);
  const matchLeft = useMemo(() => currentEx?.options?.left || [], [currentEx]);
  const matchRight = useMemo(() => currentEx?.options?.right || [], [currentEx]);

  // Handle interactive match pair selection
  useEffect(() => {
    if (!currentEx || currentEx.exercise_type !== "match_pairs") return;
    if (!selectedLeft || !selectedRight) return;

    // Validate single pair immediately with backend or optimistic check?
    // Let's validate pair by sending partial dict? Better: check if this pair is right via a quick local/API flow,
    // OR let user build matched pairs and verify via API! Wait: in Duolingo, tapping a matching pair lights green immediately.
    // Let's store matched pairs optimistically and allow unmatching, OR verify each pair against checkAnswer when all 4 are paired.
    // Even better: when user taps left and right, pair them visually, and if they tap a paired card they can unpair, OR verify immediately!
    // Actually, let's check with backend checkAnswer when all pairs are formed, OR better: let's pair them and show clean color-coded pills, and when all pairs are connected, user clicks CHECK! Wait - what if we validate each pair via checkAnswer? No, checkAnswer deducts a heart on wrong! Let's check how Duolingo Match Pairs works:
    // Tapping left + tapping right connects them cleanly, or tapping a paired item unpairs it; once all 4 pairs are connected, "CHECK" turns green!
    setMatchedPairs((prev) => ({ ...prev, [selectedLeft]: selectedRight }));
    setSelectedLeft(null);
    setSelectedRight(null);
    playClickSound(soundEnabled);
  }, [selectedLeft, selectedRight, currentEx, soundEnabled]);

  const canCheck = useMemo(() => {
    if (!currentEx || feedback) return false;
    switch (currentEx.exercise_type) {
      case "multiple_choice":
        return selectedChoice !== "";
      case "word_bank":
        return selectedWordIndices.length > 0;
      case "fill_blank":
        return selectedBlank !== "";
      case "type_answer":
        return typedAnswer.trim().length > 0;
      case "match_pairs":
        return matchLeft.length > 0 && Object.keys(matchedPairs).length === matchLeft.length;
      default:
        return false;
    }
  }, [currentEx, feedback, selectedChoice, selectedWordIndices, selectedBlank, typedAnswer, matchLeft, matchedPairs]);

  const handleCheck = useCallback(async () => {
    if (!currentEx || checking || feedback) return;

    let answerPayload: unknown = "";
    if (currentEx.exercise_type === "multiple_choice") {
      answerPayload = selectedChoice;
    } else if (currentEx.exercise_type === "word_bank") {
      answerPayload = selectedWordIndices.map((idx) => wordBankWords[idx]);
    } else if (currentEx.exercise_type === "fill_blank") {
      answerPayload = selectedBlank;
    } else if (currentEx.exercise_type === "type_answer") {
      answerPayload = typedAnswer;
    } else if (currentEx.exercise_type === "match_pairs") {
      answerPayload = matchedPairs;
    }

    setChecking(true);
    try {
      const res = await api.checkAnswer(currentEx.id, answerPayload, isPractice);
      setFeedback(res);
      setHearts(res.hearts_remaining);

      if (res.is_correct) {
        setCorrectCount((c) => c + 1);
        setPraiseText(PRAISE_PHRASES[Math.floor(Math.random() * PRAISE_PHRASES.length)]);
        playCorrectSound(soundEnabled);
      } else {
        playIncorrectSound(soundEnabled);
        if (!isPractice) {
          setHeartShake(true);
          setTimeout(() => setHeartShake(false), 500);
        }
        if (res.out_of_hearts) {
          setTimeout(() => setOutOfHearts(true), 600);
        }
      }
    } finally {
      setChecking(false);
    }
  }, [
    currentEx,
    checking,
    feedback,
    selectedChoice,
    selectedWordIndices,
    wordBankWords,
    selectedBlank,
    typedAnswer,
    matchedPairs,
    isPractice,
    soundEnabled,
  ]);

  const handleSkip = async () => {
    if (!currentEx || checking || feedback) return;
    setChecking(true);
    try {
      const res = await api.checkAnswer(currentEx.id, "__skip__", isPractice);
      setFeedback(res);
      setHearts(res.hearts_remaining);
      playIncorrectSound(soundEnabled);
      if (res.out_of_hearts) {
        setTimeout(() => setOutOfHearts(true), 600);
      }
    } finally {
      setChecking(false);
    }
  };

  const handleContinue = useCallback(async () => {
    if (!lesson || completing) return;
    if (currentIdx + 1 < exercises.length) {
      setCurrentIdx((i) => i + 1);
      resetExerciseInputs();
      return;
    }

    // Complete lesson
    setCompleting(true);
    try {
      const durationSec = Math.max(5, Math.round((Date.now() - startTimeRef.current) / 1000));
      const res = await api.completeLesson({
        lesson_id: lessonIdNum,
        correct_count: correctCount,
        total_count: exercises.length,
        duration_seconds: durationSec,
        is_practice: isPractice,
        is_legendary: isLegendary,
      });
      setCompletion(res);
      playCompleteSound(soundEnabled);
      confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
    } finally {
      setCompleting(false);
    }
  }, [
    lesson,
    completing,
    currentIdx,
    exercises.length,
    lessonIdNum,
    correctCount,
    isPractice,
    isLegendary,
    soundEnabled,
  ]);

  // Keyboard shortcuts: Enter to check/continue, 1-4 for multiple choice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (outOfHearts || showQuitConfirm || completion) return;
      if (e.key === "Enter" && !e.shiftKey) {
        if (feedback) {
          e.preventDefault();
          handleContinue();
        } else if (canCheck) {
          e.preventDefault();
          handleCheck();
        }
      } else if (!feedback && currentEx?.exercise_type === "multiple_choice") {
        const idx = ["1", "2", "3", "4"].indexOf(e.key);
        const choices = (currentEx.options.choices || []) as ExerciseChoice[];
        if (idx !== -1 && choices[idx]) {
          setSelectedChoice(choices[idx].id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [outOfHearts, showQuitConfirm, completion, feedback, canCheck, currentEx, handleCheck, handleContinue]);

  const handleRefillWithGems = async () => {
    try {
      const res = await api.refillHearts("gems");
      setHearts(res.hearts);
      setOutOfHearts(false);
      if (user) {
        setUser({ ...user, hearts: res.hearts, gems: res.gems });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Not enough gems");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#131F24] flex flex-col items-center justify-center p-6">
        <DuoMascot mood="happy" className="w-24 h-24 animate-floatBounce mb-4" />
        <p className="font-black text-[#AFAFAF] uppercase tracking-wider text-sm">
          Preparing your lesson...
        </p>
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#131F24] flex flex-col items-center justify-center p-6 text-center">
        <DuoMascot mood="sad" className="w-24 h-24 mb-4" />
        <h1 className="text-xl font-black mb-2">Oops! Could not load lesson</h1>
        <p className="text-sm font-bold text-[#777777] mb-5">{error}</p>
        <button onClick={() => router.push("/")} className="px-6 py-3 duo-btn-green text-sm">
          Back to Path
        </button>
      </div>
    );
  }

  // Lesson Complete Screen
  if (completion) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#131F24] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6 animate-popIn">
          <DuoMascot mood="cheering" className="w-32 h-32 mx-auto" />
          <div>
            <h1 className="text-3xl font-black text-[#FFC800] mb-1">
              {isPractice
                ? "Practice Complete!"
                : isLegendary
                ? "Legendary Mastery!"
                : "Lesson Complete!"}
            </h1>
            <p className="font-bold text-[#777777] dark:text-[#AFAFAF]">{lesson.title}</p>
          </div>

          {/* Streak Extended Banner */}
          {completion.streak_extended && (
            <div className="p-4 rounded-2xl bg-[#FFF3CD] dark:bg-[#2B2312] border-2 border-[#FFC800] flex items-center justify-center gap-3">
              <Flame className="w-8 h-8 fill-[#FF9600] text-[#FF9600]" />
              <div className="text-left">
                <div className="font-black text-[#FF9600] text-lg">
                  {completion.streak_count} Day Streak!
                </div>
                <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  You extended your daily streak!
                </div>
              </div>
            </div>
          )}

          {completion.heart_regained && (
            <div className="p-3.5 rounded-2xl bg-[#FFDFE0] dark:bg-[#331B1E] border-2 border-[#FF4B4B] flex items-center justify-center gap-2 font-black text-[#EA2B2B]">
              <Heart className="w-5 h-5 fill-[#FF4B4B]" />
              <span>+1 Heart Restored!</span>
            </div>
          )}

          {/* Metric Cards */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-[#FFC800] bg-[#FFC800]/10 p-3">
              <div className="text-[11px] font-black uppercase text-[#E5A400]">Total XP</div>
              <div className="text-2xl font-black text-[#FFC800] mt-1">
                +{completion.xp_earned + completion.bonus_xp}
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#58CC02] bg-[#58CC02]/10 p-3">
              <div className="text-[11px] font-black uppercase text-[#46A302]">Accuracy</div>
              <div className="text-2xl font-black text-[#58CC02] mt-1">
                {completion.accuracy_percent}%
              </div>
            </div>
            <div className="rounded-2xl border-2 border-[#1CB0F6] bg-[#1CB0F6]/10 p-3">
              <div className="text-[11px] font-black uppercase text-[#1899D6]">Gems</div>
              <div className="text-2xl font-black text-[#1CB0F6] mt-1 flex items-center justify-center gap-1">
                <Gem className="w-5 h-5 fill-[#1CB0F6]" />
                <span>+{completion.gems_earned}</span>
              </div>
            </div>
          </div>

          {completion.newly_unlocked_achievements.length > 0 && (
            <div className="p-4 rounded-2xl border-2 border-[#CE82FF] bg-[#F6EAFF] dark:bg-[#261B38] text-left space-y-2">
              <div className="text-xs font-black uppercase text-[#A560E8] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Achievement Unlocked!</span>
              </div>
              {completion.newly_unlocked_achievements.map((a) => (
                <div key={a.achievement_key} className="flex items-center gap-2.5 font-extrabold text-sm">
                  <span className="text-2xl">{a.icon}</span>
                  <div>
                    <div>{a.title}</div>
                    <div className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                      {a.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={() => router.push("/")}
            className="w-full py-4 duo-btn-green text-base"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(((currentIdx + (feedback ? 1 : 0)) / Math.max(1, exercises.length)) * 100);

  return (
    <div className="min-h-screen bg-white dark:bg-[#131F24] flex flex-col">
      {/* Top Lesson Header */}
      <header className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 pb-4 flex items-center gap-4">
        <button
          onClick={() => setShowQuitConfirm(true)}
          className="text-[#AFAFAF] hover:text-[#4B4B4B] dark:hover:text-white p-1"
          aria-label="Quit lesson"
        >
          <X className="w-7 h-7 stroke-[2.5]" />
        </button>

        {/* Progress Bar with Duolingo highlight */}
        <div className="flex-1 h-4 bg-[#E5E5E5] dark:bg-[#37464F] rounded-full overflow-hidden relative">
          <div
            className="h-full rounded-full transition-all duration-500 relative"
            style={{
              width: `${Math.max(4, progressPct)}%`,
              backgroundColor: isLegendary ? "#FFC800" : isPractice ? "#1CB0F6" : "#58CC02",
            }}
          >
            <div className="absolute top-1 left-2 right-2 h-1 bg-white/30 rounded-full" />
          </div>
        </div>

        {/* Hearts Counter */}
        <div
          className={`flex items-center gap-1.5 font-black text-base text-[#FF4B4B] ${
            heartShake ? "animate-shake" : ""
          }`}
        >
          <Heart className="w-6 h-6 fill-[#FF4B4B]" />
          <span>{isPractice ? "∞" : hearts}</span>
        </div>
      </header>

      {/* Main Exercise Area */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-4 flex flex-col justify-center">
        {currentEx && (
          <div key={currentEx.id} className="space-y-6 animate-popIn">
            {/* Exercise Header / Type Tag */}
            <div>
              {isPractice && (
                <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-[#1CB0F6] mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Heart Practice Mode</span>
                </div>
              )}
              <h1 className="text-2xl sm:text-[28px] font-black leading-tight">
                {currentEx.prompt}
              </h1>
            </div>

            {/* Character Speech Bubble (for translation/fill_blank/type_answer) */}
            {currentEx.target_text && (
              <div className="flex items-center gap-4">
                <ExerciseCharacter character={currentEx.character_name} />
                <div className="relative flex-1 bg-white dark:bg-[#1B2B33] border-2 border-[#E5E5E5] dark:border-[#37464F] rounded-2xl px-4 py-3.5 shadow-sm">
                  <div className="flex items-center gap-3 flex-wrap">
                    {currentEx.speech_text && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => speakSpanish(currentEx.speech_text, false)}
                          className="p-2 rounded-xl bg-[#DDF4FF] text-[#1CB0F6] hover:brightness-95 transition"
                          title="Listen"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => speakSpanish(currentEx.speech_text, true)}
                          className="p-2 rounded-xl bg-[#F7F7F7] dark:bg-[#131F24] text-[#1CB0F6] hover:brightness-95 transition"
                          title="Listen slowly"
                        >
                          <Turtle className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className="text-lg sm:text-xl font-extrabold flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      {currentEx.target_text.split(" ").map((word, idx) => {
                        const clean = word.replace(/[¿¡?!.,]/g, "").toLowerCase();
                        const hintObj = currentEx.hint_tokens.find(
                          (h) => h.word.replace(/[¿¡?!.,]/g, "").toLowerCase() === clean
                        );
                        if (!hintObj) return <span key={idx}>{word}</span>;
                        return (
                          <span
                            key={idx}
                            className="group relative border-b-2 border-dotted border-[#AFAFAF] cursor-help"
                          >
                            {word}
                            <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-xl bg-[#1B2B33] text-white text-xs font-extrabold whitespace-nowrap shadow-lg z-20">
                              {hintObj.hint}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 1. MULTIPLE CHOICE */}
            {currentEx.exercise_type === "multiple_choice" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {((currentEx.options.choices || []) as ExerciseChoice[]).map((choice, idx) => {
                  const selected = selectedChoice === choice.id;
                  return (
                    <button
                      key={choice.id}
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        playClickSound(soundEnabled);
                        setSelectedChoice(choice.id);
                        if (choice.text.match(/[áéíóúñ]|^el |^la |^lo |^mi /i)) {
                          speakSpanish(choice.text);
                        }
                      }}
                      className={`p-4 rounded-2xl border-2 border-b-4 text-left flex items-center gap-3.5 transition ${
                        selected
                          ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6] dark:bg-[#1B3544]"
                          : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7] dark:hover:bg-[#233640]"
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center text-xs font-black shrink-0 ${
                          selected
                            ? "border-[#1CB0F6] text-[#1899D6]"
                            : "border-[#E5E5E5] dark:border-[#37464F] text-[#AFAFAF]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      {choice.icon && <span className="text-2xl">{choice.icon}</span>}
                      <span className="font-extrabold text-base">{choice.text}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* 2. WORD BANK */}
            {currentEx.exercise_type === "word_bank" && (
              <div className="space-y-6 pt-2">
                {/* Answer Tray */}
                <div className="min-h-[82px] p-3.5 rounded-2xl border-2 border-dashed border-[#E5E5E5] dark:border-[#37464F] bg-[#F7F7F7]/50 dark:bg-[#1B2B33]/50 flex flex-wrap gap-2 items-center">
                  {selectedWordIndices.length === 0 ? (
                    <span className="text-sm font-bold text-[#AFAFAF]">
                      Tap words below to build your translation
                    </span>
                  ) : (
                    selectedWordIndices.map((wordIdx) => (
                      <button
                        key={`sel-${wordIdx}`}
                        disabled={Boolean(feedback)}
                        onClick={() => {
                          playClickSound(soundEnabled);
                          setSelectedWordIndices((prev) => prev.filter((i) => i !== wordIdx));
                        }}
                        className="px-4 py-2 rounded-xl bg-white dark:bg-[#1B2B33] border-2 border-b-4 border-[#E5E5E5] dark:border-[#37464F] font-extrabold text-base hover:bg-[#F7F7F7] active:translate-y-[1px]"
                      >
                        {wordBankWords[wordIdx]}
                      </button>
                    ))
                  )}
                </div>

                {/* Word Bank Pills */}
                <div className="flex flex-wrap justify-center gap-2.5">
                  {wordBankWords.map((word, idx) => {
                    const used = selectedWordIndices.includes(idx);
                    return (
                      <button
                        key={`bank-${idx}`}
                        disabled={used || Boolean(feedback)}
                        onClick={() => {
                          playClickSound(soundEnabled);
                          setSelectedWordIndices((prev) => [...prev, idx]);
                        }}
                        className={`px-4 py-2.5 rounded-xl border-2 border-b-4 font-extrabold text-base transition ${
                          used
                            ? "bg-[#E5E5E5] dark:bg-[#2A3B44] border-[#E5E5E5] dark:border-[#2A3B44] text-transparent select-none cursor-default"
                            : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7] dark:hover:bg-[#233640]"
                        }`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. FILL IN THE BLANK */}
            {currentEx.exercise_type === "fill_blank" && (
              <div className="space-y-6 pt-2">
                <div className="p-5 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-[#F7F7F7] dark:bg-[#1B2B33] text-center text-xl font-black">
                  {currentEx.target_text.split("___").map((part, idx, arr) => (
                    <React.Fragment key={idx}>
                      <span>{part}</span>
                      {idx < arr.length - 1 && (
                        <span className="inline-block min-w-[90px] mx-1.5 px-3 py-1 rounded-xl border-b-4 border-[#1CB0F6] bg-[#DDF4FF] dark:bg-[#1B3544] text-[#1899D6]">
                          {selectedBlank || "____"}
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {((currentEx.options.choices || []) as string[]).map((choice) => {
                    const active = selectedBlank === choice;
                    return (
                      <button
                        key={choice}
                        disabled={Boolean(feedback)}
                        onClick={() => {
                          playClickSound(soundEnabled);
                          setSelectedBlank(choice);
                        }}
                        className={`py-3.5 px-4 rounded-2xl border-2 border-b-4 font-extrabold text-base transition ${
                          active
                            ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6] dark:bg-[#1B3544]"
                            : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7]"
                        }`}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. MATCH PAIRS */}
            {currentEx.exercise_type === "match_pairs" && (
              <div className="space-y-4 pt-2">
                <p className="text-xs font-bold text-[#777777] dark:text-[#AFAFAF]">
                  Tap a card on the left and its match on the right. Tap a paired card to unpair.
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    {matchLeft.map((item) => {
                      const pairedRight = matchedPairs[item];
                      const active = selectedLeft === item;
                      return (
                        <button
                          key={item}
                          disabled={Boolean(feedback)}
                          onClick={() => {
                            if (pairedRight) {
                              setMatchedPairs((prev) => {
                                const copy = { ...prev };
                                delete copy[item];
                                return copy;
                              });
                              return;
                            }
                            playClickSound(soundEnabled);
                            setSelectedLeft((prev) => (prev === item ? null : item));
                          }}
                          className={`w-full p-3.5 rounded-2xl border-2 border-b-4 font-extrabold text-sm sm:text-base transition flex items-center justify-between ${
                            pairedRight
                              ? "bg-[#D7FFB8] border-[#58CC02] text-[#46A302]"
                              : active
                              ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6]"
                              : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7]"
                          }`}
                        >
                          <span>{item}</span>
                          {pairedRight && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-3">
                    {matchRight.map((item) => {
                      const pairedLeft = Object.keys(matchedPairs).find((k) => matchedPairs[k] === item);
                      const active = selectedRight === item;
                      return (
                        <button
                          key={item}
                          disabled={Boolean(feedback)}
                          onClick={() => {
                            if (pairedLeft) {
                              setMatchedPairs((prev) => {
                                const copy = { ...prev };
                                delete copy[pairedLeft];
                                return copy;
                              });
                              return;
                            }
                            playClickSound(soundEnabled);
                            setSelectedRight((prev) => (prev === item ? null : item));
                          }}
                          className={`w-full p-3.5 rounded-2xl border-2 border-b-4 font-extrabold text-sm sm:text-base transition flex items-center justify-between ${
                            pairedLeft
                              ? "bg-[#D7FFB8] border-[#58CC02] text-[#46A302]"
                              : active
                              ? "bg-[#DDF4FF] border-[#1CB0F6] text-[#1899D6]"
                              : "bg-white dark:bg-[#1B2B33] border-[#E5E5E5] dark:border-[#37464F] hover:bg-[#F7F7F7]"
                          }`}
                        >
                          <span>{item}</span>
                          {pairedLeft && <span className="text-[11px] font-black opacity-80">↔ {pairedLeft}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {pairError && <div className="text-xs font-bold text-[#FF4B4B]">{pairError}</div>}
              </div>
            )}

            {/* 5. TYPE THE ANSWER */}
            {currentEx.exercise_type === "type_answer" && (
              <div className="space-y-3 pt-2">
                <textarea
                  rows={3}
                  disabled={Boolean(feedback)}
                  value={typedAnswer}
                  onChange={(e) => setTypedAnswer(e.target.value)}
                  placeholder={currentEx.options.placeholder || "Type your translation..."}
                  className="w-full p-4 rounded-2xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-[#F7F7F7] dark:bg-[#1B2B33] font-bold text-lg focus:outline-none focus:border-[#1CB0F6] resize-none"
                />
                <div className="flex flex-wrap gap-1.5">
                  {ACCENT_CHARS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setTypedAnswer((t) => t + ch)}
                      className="px-3 py-1.5 rounded-xl border-2 border-[#E5E5E5] dark:border-[#37464F] bg-white dark:bg-[#1B2B33] font-extrabold text-sm hover:bg-[#F7F7F7]"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Signature Duolingo Bottom Feedback / Action Bar */}
      <footer
        className={`border-t-2 transition-colors ${
          feedback
            ? feedback.is_correct
              ? "bg-[#D7FFB8] border-[#B8F28B] dark:bg-[#1D3B16] dark:border-[#2F6124]"
              : "bg-[#FFDFE0] border-[#FFC1C4] dark:bg-[#3B181A] dark:border-[#632629]"
            : "bg-white dark:bg-[#131F24] border-[#E5E5E5] dark:border-[#37464F]"
        }`}
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          {!feedback ? (
            <>
              <button
                onClick={handleSkip}
                disabled={checking}
                className="w-full sm:w-auto px-8 py-3.5 duo-btn-outline text-sm"
              >
                Skip
              </button>
              <button
                onClick={handleCheck}
                disabled={!canCheck || checking}
                className={`w-full sm:w-44 py-3.5 text-sm ${
                  canCheck ? "duo-btn-green" : "duo-btn bg-[#E5E5E5] border-[#CECECE] text-[#AFAFAF]"
                }`}
              >
                {checking ? "Checking..." : "Check"}
              </button>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3.5 w-full sm:w-auto">
                {feedback.is_correct ? (
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                    <CheckCircle2 className="w-8 h-8 text-[#58CC02]" />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                    <XCircle className="w-8 h-8 text-[#FF4B4B]" />
                  </div>
                )}
                <div>
                  <div
                    className={`text-xl font-black ${
                      feedback.is_correct ? "text-[#46A302] dark:text-[#89E219]" : "text-[#EA2B2B] dark:text-[#FF7A7A]"
                    }`}
                  >
                    {feedback.is_correct ? praiseText : "Correct solution:"}
                  </div>
                  {!feedback.is_correct && (
                    <div className="font-extrabold text-[#EA2B2B] dark:text-[#FFB3B3] text-base">
                      {feedback.correct_answer_display}
                    </div>
                  )}
                  {feedback.explanation && (
                    <div className="text-xs font-bold text-[#4B4B4B]/80 dark:text-white/80 mt-0.5">
                      {feedback.explanation}
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={handleContinue}
                disabled={completing}
                className={`w-full sm:w-48 py-3.5 text-sm shrink-0 ${
                  feedback.is_correct ? "duo-btn-green" : "duo-btn-red"
                }`}
              >
                {completing ? "Saving..." : feedback.is_correct ? "Continue" : "Got it"}
              </button>
            </>
          )}
        </div>
      </footer>

      {/* Out of Hearts Modal */}
      {outOfHearts && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-md w-full p-6 text-center border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <DuoMascot mood="sad" className="w-24 h-24 mx-auto mb-3" />
            <h2 className="text-2xl font-black text-[#FF4B4B] mb-2">You ran out of hearts!</h2>
            <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF] mb-6">
              Refill your hearts with Gems or complete a quick practice session to earn a heart back.
            </p>
            <div className="space-y-3">
              <button
                onClick={handleRefillWithGems}
                disabled={(user?.gems ?? 0) < 350}
                className="w-full py-3.5 duo-btn-blue text-sm flex items-center justify-center gap-2"
              >
                <Gem className="w-5 h-5 fill-white" />
                <span>Refill Full Hearts (350 Gems)</span>
              </button>
              <button
                onClick={() => router.push("/lesson/practice")}
                className="w-full py-3.5 duo-btn-green text-sm"
              >
                Practice to Earn +1 Heart
              </button>
              <button
                onClick={() => router.push("/")}
                className="w-full py-3 duo-btn-outline text-sm"
              >
                No Thanks, Quit Lesson
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quit Confirmation Modal */}
      {showQuitConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B2B33] rounded-3xl max-w-sm w-full p-6 text-center border-2 border-[#E5E5E5] dark:border-[#37464F] animate-popIn">
            <DuoMascot mood="sad" className="w-20 h-20 mx-auto mb-3" />
            <h2 className="text-xl font-black mb-2">Wait, don&apos;t go!</h2>
            <p className="text-sm font-bold text-[#777777] dark:text-[#AFAFAF] mb-5">
              You&apos;ll lose your progress in this lesson if you quit now.
            </p>
            <div className="space-y-2.5">
              <button
                onClick={() => setShowQuitConfirm(false)}
                className="w-full py-3 duo-btn-blue text-sm"
              >
                Keep Learning
              </button>
              <button
                onClick={() => router.push("/")}
                className="w-full py-3 duo-btn-red text-sm"
              >
                End Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
