/**
 * All sound for Change Maker!, synthesised at runtime.
 *
 * No audio files were supplied, so rather than ship silence this generates
 * everything with the Web Audio API and speaks the customer's line with the
 * Speech Synthesis API. That keeps the download at zero bytes and means the
 * spoken amount can be any number without recording 500 clips.
 *
 * Everything is created lazily inside an unlock() call, because browsers refuse
 * to start an AudioContext outside a real user gesture. Every entry point is a
 * no-op until then, and every one guards on `typeof window` so importing this
 * from a component that also renders on the server is safe.
 */

const STORAGE_KEY = 'change-maker.muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;

let muted = false;
let musicRunning = false;
let schedulerId: number | null = null;
let nextChordAt = 0;
let chordIndex = 0;

/** Lounge-ish ii–V–I turnaround. MIDI notes, bass first. */
const PROGRESSION: number[][] = [
  [48, 60, 64, 67, 71], // Cmaj7
  [45, 57, 60, 64, 67], // Am7
  [50, 62, 65, 69, 72], // Dm7
  [43, 55, 59, 62, 65], // G7
];

const CHORD_SECONDS = 2.6;
/** How far ahead the scheduler queues audio. Comfortably over the tick period. */
const LOOKAHEAD = 1.2;
const TICK_MS = 300;

const midiToHz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

function loadMutePreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Call from a click/tap handler before anything else. Safe to call repeatedly. */
export function unlock(): void {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    muted = loadMutePreference();
    ctx = new Ctor();

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);

    // Music sits well under the effects; it is background, not content.
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.16;
    musicBus.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.5;
    sfxBus.connect(master);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(next: boolean): boolean {
  muted = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    // Session-only preference is fine.
  }
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(next ? 0 : 1, ctx.currentTime, 0.05);
  }
  if (next && typeof window !== 'undefined') window.speechSynthesis?.cancel();
  return muted;
}

/** Reads the stored preference without needing an AudioContext yet. */
export function initialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  return loadMutePreference();
}

/* ── Music ──────────────────────────────────────────────── */

function scheduleChord(at: number, notes: number[]): void {
  if (!ctx || !musicBus) return;

  notes.forEach((midi, i) => {
    const isBass = i === 0;
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();

    osc.type = isBass ? 'triangle' : 'sine';
    osc.frequency.value = midiToHz(midi);

    // Slow swell and long tail, so chords overlap into a pad rather than
    // arriving as separate events.
    const peak = isBass ? 0.5 : 0.26 / Math.sqrt(notes.length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + 0.5);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + CHORD_SECONDS * 1.25);

    osc.connect(gain);
    gain.connect(musicBus!);
    osc.start(at);
    osc.stop(at + CHORD_SECONDS * 1.3);
  });
}

function tick(): void {
  if (!ctx || !musicRunning) return;
  while (nextChordAt < ctx.currentTime + LOOKAHEAD) {
    scheduleChord(nextChordAt, PROGRESSION[chordIndex % PROGRESSION.length]);
    chordIndex++;
    nextChordAt += CHORD_SECONDS;
  }
}

export function startMusic(): void {
  if (typeof window === 'undefined') return;
  unlock();
  if (!ctx || musicRunning) return;
  musicRunning = true;
  nextChordAt = ctx.currentTime + 0.15;
  chordIndex = 0;
  tick();
  schedulerId = window.setInterval(tick, TICK_MS);
}

export function stopMusic(): void {
  musicRunning = false;
  if (schedulerId !== null) {
    window.clearInterval(schedulerId);
    schedulerId = null;
  }
}

/** Pull the music down without stopping it — for overlays and speech. */
export function duckMusic(ducked: boolean): void {
  if (!ctx || !musicBus) return;
  musicBus.gain.cancelScheduledValues(ctx.currentTime);
  musicBus.gain.setTargetAtTime(ducked ? 0.05 : 0.16, ctx.currentTime, 0.12);
}

/* ── Effects ────────────────────────────────────────────── */

interface BlipOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  start?: number;
  duration?: number;
  peak?: number;
}

function blip({ type = 'triangle', from, to, start = 0, duration = 0.16, peak = 0.5 }: BlipOptions): void {
  if (!ctx || !sfxBus) return;
  const at = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, at + duration);

  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

  osc.connect(gain);
  gain.connect(sfxBus);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

/** A note or coin landing in the tray. Deliberately tiny — it fires a lot. */
export function playPlace(): void {
  blip({ type: 'sine', from: 880, to: 1320, duration: 0.07, peak: 0.22 });
}

export function playRemove(): void {
  blip({ type: 'sine', from: 660, to: 420, duration: 0.08, peak: 0.18 });
}

/** Correct: a bright major arpeggio up. */
export function playCorrect(): void {
  [0, 0.09, 0.18, 0.3].forEach((t, i) => {
    blip({ type: 'triangle', from: midiToHz([72, 76, 79, 84][i]), start: t, duration: i === 3 ? 0.5 : 0.22, peak: 0.42 });
  });
}

/** Wrong: two flat descending tones. Discouraging without being harsh. */
export function playWrong(): void {
  blip({ type: 'sawtooth', from: 300, to: 190, duration: 0.22, peak: 0.2 });
  blip({ type: 'square', from: 200, to: 120, start: 0.16, duration: 0.34, peak: 0.16 });
}

export function playHeartLost(): void {
  blip({ type: 'triangle', from: 520, to: 130, duration: 0.5, peak: 0.26 });
}

export function playLevelUp(): void {
  [0, 0.1, 0.2, 0.32, 0.46].forEach((t, i) => {
    blip({ type: 'triangle', from: midiToHz([72, 76, 79, 83, 88][i]), start: t, duration: 0.34, peak: 0.4 });
  });
}

export function playGameOver(): void {
  [0, 0.16, 0.34].forEach((t, i) => {
    blip({ type: 'triangle', from: midiToHz([69, 65, 60][i]), start: t, duration: 0.55, peak: 0.34 });
  });
}

/* ── The customer's line ────────────────────────────────── */

let voice: SpeechSynthesisVoice | null = null;
let voicesBound = false;

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;
  // Indian English first — it is an Indian shopkeeper asking. Then any English.
  return (
    all.find((v) => v.lang === 'en-IN') ??
    all.find((v) => v.lang.replace('_', '-').startsWith('en-IN')) ??
    all.find((v) => v.lang.startsWith('en-GB')) ??
    all.find((v) => v.lang.startsWith('en')) ??
    all[0] ??
    null
  );
}

/**
 * Voices load asynchronously in most browsers — getVoices() is empty on first
 * call — so bind once and re-pick when the list arrives.
 */
function ensureVoice(): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  if (!voicesBound) {
    voicesBound = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      voice = pickVoice();
    });
  }
  if (!voice) voice = pickVoice();
}

/** "Can I get 40 rupees change, please?" */
export function speakChangeRequest(amount: number): void {
  if (typeof window === 'undefined' || muted) return;
  const synth = window.speechSynthesis;
  if (!synth) return;

  ensureVoice();
  synth.cancel(); // never let two customers talk over each other

  const utterance = new SpeechSynthesisUtterance(
    `Can I get ${amount} rupees change, please?`
  );
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95; // a shade slow — the listener is six
  utterance.pitch = 1.05;
  utterance.volume = 0.95;

  // Duck the pad underneath so the line stays intelligible.
  duckMusic(true);
  utterance.onend = () => duckMusic(false);
  utterance.onerror = () => duckMusic(false);

  synth.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined') return;
  window.speechSynthesis?.cancel();
  duckMusic(false);
}

/** Tear everything down — used when the component tree unmounts. */
export function shutdown(): void {
  stopMusic();
  stopSpeaking();
}
