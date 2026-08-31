/**
 * Every tunable number for World Travel Teller!, in one place.
 *
 * The brief fixed the important ones (60-second round, +1 per correct match, six
 * currencies). The timings below are feel, not spec, and are chosen so a 6-year-
 * old can follow the hand-off between travellers without losing the thread.
 */
export const CONFIG = {
  /** Strict round length, per the brief. */
  roundSeconds: 60,
  /** One point per traveller helped. */
  pointsPerCorrect: 1,

  /**
   * How long the departing traveller takes to clear the frame. Must match the
   * `traveller-out` animation duration in tailwind.config.ts — the next traveller
   * is swapped in when this elapses, so a mismatch either clips the exit or
   * leaves a visible gap.
   */
  exitMs: 320,

  /** How long the wrong-answer shake and red wash run. */
  wrongFeedbackMs: 420,

  /**
   * How long the correct-answer celebration stays on screen.
   *
   * Deliberately longer than `exitMs`. The celebration used to be gated on the
   * traveller's departure, so it was torn down after 320ms — a quarter of the way
   * through its own animation — and the reward the child was meant to notice
   * flashed past. It now runs on its own clock.
   */
  celebrateMs: 1100,

  /**
   * The final countdown, in whole seconds. Drives the urgent styling *and* the
   * once-per-second tick, so the sound a child hears and the red they see can
   * never disagree about when time is short.
   */
  urgentSeconds: 10,

  storageKey: 'world-travel-teller.best-score',
} as const;
