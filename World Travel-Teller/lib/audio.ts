/**
 * All sound for World Travel Teller!, synthesised at runtime.
 *
 * No audio files were supplied, so rather than ship silence this generates
 * everything with the Web Audio API and speaks the affirmation with the Speech
 * Synthesis API. Zero bytes of download, and the spoken line can name any
 * currency and country without recording a clip per pair.
 *
 * Everything is created lazily inside an unlock() call, because browsers refuse
 * to start an AudioContext outside a real user gesture. Every entry point is a
 * no-op until then, and every one guards on `typeof window` so importing this
 * from a component that also renders on the server is safe.
 */

const STORAGE_KEY = 'world-travel-teller.muted';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambienceBus: GainNode | null = null;
let sfxBus: GainNode | null = null;

let muted = false;
let ambienceRunning = false;
let ambienceNodes: { rumble?: AudioBufferSourceNode; filter?: BiquadFilterNode } = {};
let chimeTimer: number | null = null;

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
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    muted = loadMutePreference();
    ctx = new Ctor();

    master = ctx.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(ctx.destination);

    // Ambience sits well under everything else; it is atmosphere, not content.
    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.1;
    ambienceBus.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.55;
    sfxBus.connect(master);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export function isMuted(): boolean {
  return muted;
}

export function initialMuted(): boolean {
  if (typeof window === 'undefined') return false;
  return loadMutePreference();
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

/* ── Airport ambience ───────────────────────────────────── */

/**
 * A concourse is mostly low broadband noise — air handling, distant engines,
 * a hundred conversations — with an occasional PA chime over the top. Filtered
 * noise gets the first part; scheduleChime() gets the second.
 */
function makeNoiseBuffer(seconds: number): AudioBuffer | null {
  if (!ctx) return null;
  const frames = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Brown-ish noise: integrating white noise tilts the spectrum downward, which
  // reads as "room rumble" rather than "radio static".
  let last = 0;
  for (let i = 0; i < frames; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.5;
  }
  return buffer;
}

/** The two-tone "bing-bong" before an announcement. */
function scheduleChime(delaySeconds: number): void {
  if (!ctx || !sfxBus) return;
  const at = ctx.currentTime + delaySeconds;
  // A perfect fourth down, the classic PA interval.
  [
    [77, 0],
    [72, 0.42],
  ].forEach(([midi, offset]) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = 'sine';
    osc.frequency.value = midiToHz(midi);
    const t = at + offset;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    osc.connect(gain);
    gain.connect(sfxBus!);
    osc.start(t);
    osc.stop(t + 1.2);
  });
}

export function startAmbience(): void {
  if (typeof window === 'undefined') return;
  unlock();
  if (!ctx || !ambienceBus || ambienceRunning) return;
  ambienceRunning = true;

  const buffer = makeNoiseBuffer(4);
  if (buffer) {
    const rumble = ctx.createBufferSource();
    rumble.buffer = buffer;
    rumble.loop = true;

    // Roll off the top so it sits behind the game rather than hissing over it.
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;

    rumble.connect(filter);
    filter.connect(ambienceBus);
    rumble.start();
    ambienceNodes = { rumble, filter };
  }

  // A chime every 9–15s. Random spacing so it never sounds metronomic.
  const loop = () => {
    if (!ambienceRunning) return;
    scheduleChime(0.1);
    chimeTimer = window.setTimeout(loop, 9000 + Math.random() * 6000);
  };
  chimeTimer = window.setTimeout(loop, 2500);
}

export function stopAmbience(): void {
  ambienceRunning = false;
  if (chimeTimer !== null) {
    window.clearTimeout(chimeTimer);
    chimeTimer = null;
  }
  try {
    ambienceNodes.rumble?.stop();
  } catch {
    // Already stopped — starting a stopped source throws, stopping twice throws.
  }
  ambienceNodes = {};
}

/** Duck ambience under speech and overlays. */
export function duckAmbience(ducked: boolean): void {
  if (!ctx || !ambienceBus) return;
  ambienceBus.gain.cancelScheduledValues(ctx.currentTime);
  ambienceBus.gain.setTargetAtTime(ducked ? 0.03 : 0.1, ctx.currentTime, 0.12);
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

/** Correct: a bright major arpeggio up, ending on the octave. */
export function playCorrect(): void {
  [72, 76, 79, 84].forEach((midi, i) => {
    blip({
      type: 'triangle',
      from: midiToHz(midi),
      start: i * 0.075,
      duration: i === 3 ? 0.5 : 0.2,
      peak: 0.42,
    });
  });
}

/** Wrong: two flat descending tones. Discouraging without being punishing. */
export function playWrong(): void {
  blip({ type: 'sawtooth', from: 300, to: 190, duration: 0.2, peak: 0.2 });
  blip({ type: 'square', from: 200, to: 118, start: 0.14, duration: 0.32, peak: 0.16 });
}

/** One tick of the final countdown. `remaining` drives the pitch upward. */
export function playTick(remaining: number): void {
  const step = Math.max(0, Math.min(9, 10 - remaining));
  blip({
    type: 'square',
    from: midiToHz(74 + step),
    duration: remaining <= 3 ? 0.16 : 0.1,
    peak: remaining <= 3 ? 0.3 : 0.2,
  });
}

export function playTimeUp(): void {
  [69, 65, 60].forEach((midi, i) => {
    blip({ type: 'triangle', from: midiToHz(midi), start: i * 0.17, duration: 0.55, peak: 0.34 });
  });
}

export function playStart(): void {
  [60, 64, 67, 72].forEach((midi, i) => {
    blip({ type: 'triangle', from: midiToHz(midi), start: i * 0.08, duration: 0.28, peak: 0.34 });
  });
}

/* ── The affirmation ────────────────────────────────────── */

let voice: SpeechSynthesisVoice | null = null;
let voicesBound = false;

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;
  return (
    all.find((v) => v.lang === 'en-GB') ??
    all.find((v) => v.lang.startsWith('en-GB')) ??
    all.find((v) => v.lang.startsWith('en')) ??
    all[0] ??
    null
  );
}

/**
 * Voices load asynchronously in most browsers — getVoices() is empty on the
 * first call — so bind once and re-pick when the list arrives.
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

/**
 * "Yes! Japan uses the Yen." — names the currency *and* ties it back to the
 * country, which is the association the game is trying to build. Saying only
 * "Yen" would confirm the tap without reinforcing why it was right.
 */
export function speakAffirmation(currencyName: string, countryName: string): void {
  if (typeof window === 'undefined' || muted) return;
  const synth = window.speechSynthesis;
  if (!synth) return;

  ensureVoice();
  synth.cancel(); // never let two affirmations overlap

  const utterance = new SpeechSynthesisUtterance(
    `Yes! ${countryName} uses the ${currencyName}.`
  );
  if (voice) utterance.voice = voice;
  utterance.rate = 1;
  utterance.pitch = 1.15; // bright and congratulatory
  utterance.volume = 1;

  duckAmbience(true);
  utterance.onend = () => duckAmbience(false);
  utterance.onerror = () => duckAmbience(false);

  synth.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined') return;
  window.speechSynthesis?.cancel();
  duckAmbience(false);
}

/** Tear everything down — used when the component tree unmounts. */
export function shutdown(): void {
  stopAmbience();
  stopSpeaking();
}
