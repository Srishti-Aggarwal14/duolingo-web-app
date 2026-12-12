/**
 * Lightweight Web Audio synthesizer + Web Speech API helpers
 * so Duolingo-style feedback chimes and Spanish pronunciation work reliably offline.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, startOffset: number, duration: number, type: OscillatorType = "sine", gainVal = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playCorrectSound(enabled = true) {
  if (!enabled) return;
  playTone(587.33, 0, 0.14, "triangle", 0.16); // D5
  playTone(880.0, 0.09, 0.24, "triangle", 0.16); // A5
}

export function playIncorrectSound(enabled = true) {
  if (!enabled) return;
  playTone(240, 0, 0.16, "sawtooth", 0.09);
  playTone(185, 0.11, 0.24, "sawtooth", 0.09);
}

export function playCompleteSound(enabled = true) {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => playTone(n, idx * 0.09, 0.25, "triangle", 0.15));
}

export function playClickSound(enabled = true) {
  if (!enabled) return;
  playTone(480, 0, 0.05, "sine", 0.06);
}

export function speakSpanish(text: string, slow = false) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "es-ES";
    utter.rate = slow ? 0.65 : 0.92;
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find((v) => v.lang.toLowerCase().startsWith("es"));
    if (esVoice) utter.voice = esVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful no-op if speech synthesis unavailable
  }
}
