/**
 * Every tunable number for Change Maker!, in one place.
 *
 * The brief fixed the shape of the game (3 lives, random change target, a
 * countdown, +10 per correct answer) but not its pacing, so the difficulty
 * curve below is a starting point chosen for 6–10 year olds rather than
 * anything derived from the spec. Change these and nothing else needs to move.
 */
export const CONFIG = {
  livesAtStart: 3,
  pointsPerCustomer: 10,
  /** Correct customers needed to advance a level. */
  customersPerLevel: 4,

  /**
   * Level at which the ₹200 and ₹500 notes and the ₹20 coin join the till.
   * The level table below widens the change asked for at the same points, so
   * these are denominations a correct answer can actually need rather than
   * decoration — a note that can never be part of any answer teaches nothing.
   */
  extraDenominationsFromLevel: 4,

  /**
   * The tray is a fixed box in the layout, so adds are refused past this.
   * Comfortably above the worst legitimate answer — see maxItemsPerTarget.
   */
  maxTrayItems: 12,

  /**
   * Reject a generated target if the best possible answer needs more items than
   * this. Without it a level-5 target like ₹187 would want 100+50+20+10+5+2 and
   * the child would be typing a shopping list, not learning coin values.
   */
  maxItemsPerTarget: 6,

  /** How long the correct/wrong feedback holds before the next customer walks up. */
  correctHoldMs: 1150,
  wrongHoldMs: 900,
  /** How long the "Level N" banner shows between levels. */
  levelBannerMs: 1400,

  /** Fraction of the timer remaining at which the bar turns urgent. */
  urgentBelow: 0.3,

  storageKey: 'change-maker.best-score',
} as const;

/**
 * Difficulty per level. `step` is the granularity of the change asked for, which
 * is what actually controls difficulty for this age group: multiples of 10 need
 * only notes, multiples of 5 bring in the ₹5 coin, and step 1 opens up ₹2 and ₹1.
 */
export interface LevelRules {
  step: number;
  min: number;
  max: number;
  seconds: number;
}

const LEVELS: LevelRules[] = [
  { step: 10, min: 10, max: 50, seconds: 30 },
  { step: 5, min: 15, max: 95, seconds: 28 },
  { step: 1, min: 6, max: 99, seconds: 26 },
  // From here the ₹200 and ₹500 notes are in the till, so the range opens up
  // far enough that they are worth reaching for. maxItemsPerTarget still keeps
  // any single answer down to six items or fewer.
  { step: 1, min: 20, max: 249, seconds: 24 },
  { step: 1, min: 40, max: 399, seconds: 22 },
  { step: 1, min: 50, max: 500, seconds: 20 },
];

/** Endless past the written levels: the last rule set, with the clock tightening. */
export function rulesForLevel(level: number): LevelRules {
  if (level <= LEVELS.length) return LEVELS[level - 1];
  const last = LEVELS[LEVELS.length - 1];
  const extra = level - LEVELS.length;
  return { ...last, seconds: Math.max(16, last.seconds - extra) };
}
