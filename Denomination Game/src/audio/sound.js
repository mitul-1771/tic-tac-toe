/**
 * Sound, synthesised with the Web Audio API.
 *
 * No audio files, so nothing to download, licence or fail to load. Every effect
 * is built from oscillators and envelopes at runtime.
 *
 * ── Swapping in real audio later ──────────────────────────
 * Drop your files in `src/audio/` and replace the body of the exported
 * play* functions with a sample player. Everything else (the mute toggle,
 * the browser unlock, pausing the music) keeps working. There's a
 * commented `playSample` helper at the bottom to start from.
 */

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
let unlocked = false;
let muted = false;

const MUSIC_LEVEL = 0.3;      // ambient bed
const MUSIC_DUCKED = 0.09;    // under overlays

const MUTE_KEY = 'carnival-rush.muted';

/* ── Setup ─────────────────────────────────────────────── */

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();

  master = ctx.createGain();
  master.gain.value = 1.0;
  master.connect(ctx.destination);

  // Gentle limiter so stacked effects never clip on cheap laptop speakers.
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 6;
  comp.attack.value = 0.003;
  comp.release.value = 0.25;
  comp.connect(master);

  musicGain = ctx.createGain();
  musicGain.gain.value = MUSIC_LEVEL; // background music sits under the effects
  musicGain.connect(comp);

  sfxGain = ctx.createGain();
  sfxGain.gain.value = 0.85;
  sfxGain.connect(comp);

  return ctx;
}

/**
 * Browsers refuse to start audio until the user interacts. Call this from the
 * first real gesture (the Start button).
 */
export function unlockAudio() {
  const c = ensureCtx();
  if (!c) return;
  unlocked = true;               // optimistic: scheduling works while suspended
  resumeIfNeeded();
  attachGestureFallback();
}

/**
 * Ask the context to resume. Safe to call often — it's a no-op when running.
 * resume() is ASYNCHRONOUS, which is what made an earlier version silent: the
 * state is still 'suspended' on the very next line, so anything gated on
 * state === 'running' never played.
 */
function resumeIfNeeded() {
  if (!ctx || ctx.state === 'running') return;
  const p = ctx.resume();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

/**
 * Belt and braces: if the context is still blocked (autoplay policy, or a Vite
 * hot reload resetting module state mid-session), resume on the next real
 * gesture anywhere on the page.
 */
let gestureHooked = false;
function attachGestureFallback() {
  if (gestureHooked) return;
  gestureHooked = true;
  const kick = () => {
    unlocked = true;
    resumeIfNeeded();
    if (ctx && ctx.state === 'running') {
      window.removeEventListener('pointerdown', kick, true);
      window.removeEventListener('keydown', kick, true);
    }
  };
  window.addEventListener('pointerdown', kick, true);
  window.addEventListener('keydown', kick, true);
}

/** For debugging from the console: window.__audio() */
export function audioState() {
  return {
    hasContext: !!ctx,
    state: ctx ? ctx.state : 'none',
    unlocked,
    muted,
    musicRunning: !!musicTimer,
    masterGain: master ? master.gain.value : null,
  };
}

export function isMuted() {
  return muted;
}

export function loadMutePreference() {
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    muted = false;
  }
  return muted;
}

export function setMuted(next) {
  muted = next;
  try {
    window.localStorage.setItem(MUTE_KEY, next ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (master && ctx) {
    // Short ramp rather than a hard cut, to avoid a click.
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(next ? 0 : 1.0, ctx.currentTime, 0.02);
  }
  return muted;
}

function canPlay() {
  if (muted || !ctx) return false;
  // Deliberately NOT requiring ctx.state === 'running'. Web Audio happily
  // schedules while suspended and plays once resumed; gating on the state made
  // every sound silent in the window before resume() resolved.
  resumeIfNeeded();
  return unlocked;
}

/* ── Building blocks ───────────────────────────────────── */

/** One shaped oscillator note. */
function tone({
  freq,
  type = 'sine',
  start = 0,
  dur = 0.18,
  gain = 0.5,
  attack = 0.006,
  release,
  bus = null,
  glideTo = null,
  detune = 0,
}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const rel = release ?? dur * 0.7;

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t0 + dur);
  if (detune) osc.detune.value = detune;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + rel);

  osc.connect(g);
  g.connect(bus || sfxGain);
  osc.start(t0);
  osc.stop(t0 + dur + rel + 0.05);
}

/** Filtered noise burst — used for the throw whoosh and the buzzer edge. */
function noise({ start = 0, dur = 0.16, gain = 0.25, from = 1800, to = 400, q = 1.2 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + start;
  const frames = Math.floor(ctx.sampleRate * (dur + 0.05));
  const buf = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = q;
  bp.frequency.setValueAtTime(from, t0);
  bp.frequency.exponentialRampToValueAtTime(Math.max(60, to), t0 + dur);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

/* ── Effects ───────────────────────────────────────────── */

const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G6: 1568 };

/** Correct: bright rising arpeggio with a sparkle on top. */
export function playCorrect() {
  if (!canPlay()) return;
  [N.C5, N.E5, N.G5, N.C6].forEach((f, i) =>
    tone({ freq: f, type: 'triangle', start: i * 0.055, dur: 0.1, gain: 0.5 })
  );
  tone({ freq: N.E6, type: 'sine', start: 0.2, dur: 0.16, gain: 0.32 });
  tone({ freq: N.G6, type: 'sine', start: 0.25, dur: 0.22, gain: 0.22 });
}

/** Wrong: two descending buzzes. Firm, not harsh — this is for children. */
export function playWrong() {
  if (!canPlay()) return;
  tone({ freq: 300, type: 'square', dur: 0.13, gain: 0.3, glideTo: 190 });
  tone({ freq: 196, type: 'sawtooth', start: 0.13, dur: 0.2, gain: 0.26, glideTo: 120 });
  noise({ start: 0, dur: 0.14, gain: 0.1, from: 700, to: 200 });
}

/** Slingshot release. */
export function playThrow() {
  if (!canPlay()) return;
  noise({ dur: 0.16, gain: 0.16, from: 900, to: 2600, q: 0.8 });
  tone({ freq: 220, type: 'sine', dur: 0.1, gain: 0.18, glideTo: 660 });
}

/** Level complete fanfare. */
export function playLevelUp() {
  if (!canPlay()) return;
  const seq = [N.C5, N.E5, N.G5, N.C6, N.E6];
  seq.forEach((f, i) =>
    tone({ freq: f, type: 'triangle', start: i * 0.09, dur: 0.14, gain: 0.5 })
  );
  // Held major chord underneath
  [N.C5, N.E5, N.G5].forEach((f) =>
    tone({ freq: f, type: 'sine', start: 0.45, dur: 0.5, gain: 0.24, release: 0.45 })
  );
}

/** Out of lives. */
export function playGameOver() {
  if (!canPlay()) return;
  [N.G5, N.E5, N.D5, N.C5].forEach((f, i) =>
    tone({ freq: f, type: 'triangle', start: i * 0.16, dur: 0.22, gain: 0.42 })
  );
  tone({ freq: 130.81, type: 'sawtooth', start: 0.62, dur: 0.6, gain: 0.2, glideTo: 90 });
}

/**
 * Missed it — the target slid past. Deliberately different from playWrong():
 * a falling whoosh rather than a buzzer, so the child can tell "too slow" apart
 * from "wrong choice".
 */
export function playMiss() {
  if (!canPlay()) return;
  noise({ dur: 0.3, gain: 0.14, from: 1600, to: 260, q: 0.9 });
  tone({ freq: 520, type: 'triangle', dur: 0.26, gain: 0.3, glideTo: 160 });
  tone({ freq: 260, type: 'sine', start: 0.18, dur: 0.24, gain: 0.2, glideTo: 110 });
}

/** A life lost (played with the wrong buzz for extra weight). */
export function playHeartLost() {
  if (!canPlay()) return;
  tone({ freq: 440, type: 'sine', start: 0.05, dur: 0.14, gain: 0.2, glideTo: 220 });
}

/* ── Ambient carnival music ────────────────────────────── */
/**
 * A looping calliope waltz: oom-pah-pah bass under a bouncy melody, which is
 * the sound people associate with a fairground organ. Sequenced with the audio
 * clock (never setTimeout) so it can't drift out of time.
 */
const BPM = 116;
const BEAT = 60 / BPM;
const BAR = BEAT * 3; // 3/4 waltz

// Bar-by-bar: [bass root, melody notes as [semitoneOffsetFromC5, beatIndex, length]]
const KEY = 523.25 / 2; // C4 as the bass reference
const semi = (n) => KEY * Math.pow(2, n / 12);

const PROGRESSION = [0, 0, 7, 7, 5, 5, 7, 0]; // I I V V IV IV V I
const MELODY = [
  [[12, 0, 1], [16, 1, 0.5], [19, 1.5, 0.5], [16, 2, 1]],
  [[19, 0, 1], [16, 1, 1], [12, 2, 1]],
  [[14, 0, 1], [17, 1, 0.5], [21, 1.5, 0.5], [17, 2, 1]],
  [[21, 0, 1.5], [19, 1.5, 0.5], [14, 2, 1]],
  [[17, 0, 1], [21, 1, 0.5], [24, 1.5, 0.5], [21, 2, 1]],
  [[19, 0, 1], [17, 1, 1], [14, 2, 1]],
  [[14, 0, 0.5], [17, 0.5, 0.5], [19, 1, 1], [23, 2, 1]],
  [[24, 0, 1.5], [19, 1.5, 0.5], [12, 2, 1]],
];

let musicTimer = null;
let nextBarAt = 0;
let barIndex = 0;

function scheduleBar(when, i) {
  if (muted) return;
  const chordRoot = PROGRESSION[i % PROGRESSION.length];
  const bassAt = (b) => when - ctx.currentTime + b * BEAT;

  // oom — root on beat 1
  tone({
    freq: semi(chordRoot) / 2,
    type: 'triangle',
    start: bassAt(0),
    dur: 0.22,
    gain: 0.5,
    bus: musicGain,
  });
  // pah pah — chord stabs on 2 and 3
  [1, 2].forEach((b) => {
    [chordRoot + 12, chordRoot + 16, chordRoot + 19].forEach((n) =>
      tone({
        freq: semi(n) / 2,
        type: 'square',
        start: bassAt(b),
        dur: 0.13,
        gain: 0.18,
        bus: musicGain,
      })
    );
  });

  // melody
  for (const [n, beat, len] of MELODY[i % MELODY.length]) {
    tone({
      freq: semi(n),
      type: 'triangle',
      start: bassAt(beat),
      dur: BEAT * len * 0.8,
      gain: 0.42,
      attack: 0.01,
      bus: musicGain,
      detune: 6, // slight sourness — calliopes are never quite in tune
    });
  }
}

export function startMusic() {
  const c = ensureCtx();
  if (!c || musicTimer) return;
  resumeIfNeeded();
  nextBarAt = c.currentTime + 0.1;
  barIndex = 0;

  // Look ahead and schedule bars slightly before they're due.
  musicTimer = setInterval(() => {
    if (!ctx) return;
    while (nextBarAt < ctx.currentTime + 0.6) {
      scheduleBar(nextBarAt, barIndex++);
      nextBarAt += BAR;
    }
  }, 120);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

/** Duck the music under overlays without stopping it. */
export function setMusicDucked(ducked) {
  if (!ctx || !musicGain) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.setTargetAtTime(ducked ? MUSIC_DUCKED : MUSIC_LEVEL, ctx.currentTime, 0.08);
}

/* ── Sample-based alternative ──────────────────────────────
 * If you'd rather use real recordings, add the files and use this shape:
 *
 *   const buffers = {};
 *   export async function loadSamples(map) {           // { correct: '/sfx/correct.mp3', ... }
 *     const c = ensureCtx();
 *     await Promise.all(Object.entries(map).map(async ([k, url]) => {
 *       const res = await fetch(url);
 *       buffers[k] = await c.decodeAudioData(await res.arrayBuffer());
 *     }));
 *   }
 *   function playSample(key, { gain = 1, loop = false } = {}) {
 *     if (!canPlay() || !buffers[key]) return null;
 *     const src = ctx.createBufferSource();
 *     src.buffer = buffers[key];
 *     src.loop = loop;
 *     const g = ctx.createGain();
 *     g.gain.value = gain;
 *     src.connect(g); g.connect(loop ? musicGain : sfxGain);
 *     src.start();
 *     return src;
 *   }
 *
 * Then swap the body of playCorrect() for `playSample('correct')`, and
 * startMusic() for `musicSource = playSample('music', { loop: true })`.
 */
