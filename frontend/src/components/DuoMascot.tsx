import React from "react";

interface DuoMascotProps {
  mood?: "happy" | "cheering" | "sad" | "cool" | "fire";
  className?: string;
}

export function DuoMascot({ mood = "happy", className = "w-20 h-20" }: DuoMascotProps) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="Duo Owl Mascot">
      {/* Body */}
      <ellipse cx="60" cy="66" rx="42" ry="44" fill="#58CC02" />
      <ellipse cx="60" cy="70" rx="34" ry="34" fill="#89E219" />
      {/* Belly feathers */}
      <path d="M40 78C45 86 75 86 80 78" stroke="#58CC02" strokeWidth="4" strokeLinecap="round" opacity="0.4" />
      <path d="M46 88C52 94 68 94 74 88" stroke="#58CC02" strokeWidth="4" strokeLinecap="round" opacity="0.4" />

      {/* Ear tufts */}
      <path d="M26 32L18 16L38 24Z" fill="#58CC02" />
      <path d="M94 32L102 16L82 24Z" fill="#58CC02" />

      {/* Wings */}
      {mood === "cheering" ? (
        <>
          <ellipse cx="18" cy="52" rx="11" ry="20" transform="rotate(-35 18 52)" fill="#46A302" />
          <ellipse cx="102" cy="52" rx="11" ry="20" transform="rotate(35 102 52)" fill="#46A302" />
        </>
      ) : (
        <>
          <ellipse cx="18" cy="68" rx="9" ry="18" transform="rotate(14 18 68)" fill="#46A302" />
          <ellipse cx="102" cy="68" rx="9" ry="18" transform="rotate(-14 102 68)" fill="#46A302" />
        </>
      )}

      {/* Eye circles */}
      <circle cx="43" cy="50" r="15" fill="#FFFFFF" />
      <circle cx="77" cy="50" r="15" fill="#FFFFFF" />

      {/* Pupils */}
      {mood === "sad" ? (
        <>
          <circle cx="44" cy="53" r="7" fill="#2B2B2B" />
          <circle cx="76" cy="53" r="7" fill="#2B2B2B" />
          <circle cx="46" cy="50" r="2.2" fill="#FFFFFF" />
          <circle cx="78" cy="50" r="2.2" fill="#FFFFFF" />
          {/* Sad eyebrows */}
          <path d="M30 37L48 41" stroke="#46A302" strokeWidth="4" strokeLinecap="round" />
          <path d="M90 37L72 41" stroke="#46A302" strokeWidth="4" strokeLinecap="round" />
        </>
      ) : mood === "cool" ? (
        <>
          <rect x="28" y="42" width="28" height="15" rx="6" fill="#2B2B2B" />
          <rect x="64" y="42" width="28" height="15" rx="6" fill="#2B2B2B" />
          <rect x="54" y="47" width="12" height="4" fill="#2B2B2B" />
          <path d="M33 46H42" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
          <path d="M69 46H78" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        </>
      ) : (
        <>
          <circle cx="45" cy="50" r="7.5" fill="#2B2B2B" />
          <circle cx="75" cy="50" r="7.5" fill="#2B2B2B" />
          <circle cx="47" cy="47" r="2.6" fill="#FFFFFF" />
          <circle cx="77" cy="47" r="2.6" fill="#FFFFFF" />
        </>
      )}

      {/* Beak */}
      <path d="M53 57C53 54 67 54 67 57L60 67L53 57Z" fill="#FFC800" />
      <path d="M55 57H65L60 64L55 57Z" fill="#FF9600" />

      {/* Feet */}
      <ellipse cx="45" cy="109" rx="9" ry="4.5" fill="#FF9600" />
      <ellipse cx="75" cy="109" rx="9" ry="4.5" fill="#FF9600" />

      {/* Fire badge for streak mood */}
      {mood === "fire" && (
        <g transform="translate(82, 8)">
          <circle cx="15" cy="15" r="14" fill="#FF9600" stroke="#FFFFFF" strokeWidth="3" />
          <text x="15" y="20" textAnchor="middle" fontSize="15">🔥</text>
        </g>
      )}
    </svg>
  );
}

const CHARACTER_MAP: Record<string, { name: string; emoji: string; bg: string; border: string }> = {
  duo: { name: "Duo", emoji: "🦉", bg: "bg-[#D7FFB8]", border: "border-[#58CC02]" },
  eddy: { name: "Eddy", emoji: "🏃", bg: "bg-[#FFDFE0]", border: "border-[#FF4B4B]" },
  bea: { name: "Bea", emoji: "👩🏽‍💼", bg: "bg-[#DDF4FF]", border: "border-[#1CB0F6]" },
  zari: { name: "Zari", emoji: "🧕🏽", bg: "bg-[#F3E5FF]", border: "border-[#CE82FF]" },
  lily: { name: "Lily", emoji: "🧑🏻‍🎤", bg: "bg-[#F3E5FF]", border: "border-[#A560E8]" },
  oscar: { name: "Oscar", emoji: "👨🏻‍🎨", bg: "bg-[#FFF3CD]", border: "border-[#FFC800]" },
  junior: { name: "Junior", emoji: "🧒🏼", bg: "bg-[#D7FFB8]", border: "border-[#58CC02]" },
};

export function ExerciseCharacter({ character }: { character: string }) {
  if (character === "duo") {
    return <DuoMascot mood="happy" className="w-16 h-16 shrink-0" />;
  }
  const char = CHARACTER_MAP[character] || CHARACTER_MAP.duo;
  return (
    <div
      className={`w-16 h-16 rounded-2xl border-2 ${char.bg} ${char.border} flex items-center justify-center text-3xl shrink-0 shadow-sm`}
      title={char.name}
    >
      {char.emoji}
    </div>
  );
}
