// Web Speech API Mandarin pronunciation + procedural Web Audio API Jade Chime synthesis

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Plays a gentle pentatonic jade chime sound using pure Web Audio oscillators (zero external files).
 */
export function playJadeChime(kind: 'select' | 'correct' | 'wrong' | 'complete' = 'select'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (freq: number, startOffset: number, duration: number, peakGain: number) => {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, now + startOffset);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, now + startOffset);

    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + startOffset);
    overtone.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
    overtone.stop(now + startOffset + duration + 0.02);
  };

  if (kind === 'select') {
    playNote(587.33, 0, 0.28, 0.055); // D5
  } else if (kind === 'correct') {
    playNote(523.25, 0, 0.26, 0.06); // C5
    playNote(659.25, 0.08, 0.34, 0.065); // E5
    playNote(783.99, 0.16, 0.45, 0.06); // G5
  } else if (kind === 'wrong') {
    playNote(311.13, 0, 0.22, 0.05); // Eb4
    playNote(277.18, 0.11, 0.28, 0.045); // C#4
  } else if (kind === 'complete') {
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => playNote(n, idx * 0.085, 0.55, 0.055));
  }
}

let activeUtterance: SpeechSynthesisUtterance | null = null;

/**
 * Speaks Mandarin Chinese text via browser SpeechSynthesis (`zh-CN`).
 */
export function speakMandarin(
  text: string,
  options?: { rate?: number; onEnd?: () => void; onStart?: () => void }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = options?.rate ?? 0.92;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase() === 'zh-cn') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => {
      activeUtterance = null;
      options?.onEnd?.();
    };
    utterance.onerror = () => {
      activeUtterance = null;
      options?.onEnd?.();
    };

    activeUtterance = utterance;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options?.onEnd?.();
    return false;
  }
}

export function stopMandarinSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    activeUtterance = null;
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function getActiveUtterance(): SpeechSynthesisUtterance | null {
  return activeUtterance;
}
