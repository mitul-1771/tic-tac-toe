/**
 * All game tuning lives here. Change these numbers and nothing else needs to move.
 */

export const CONFIG = {
  // ── Progression ──────────────────────────────────────
  livesAtStart: 3,
  correctPerLevel: 5, // hits needed to clear level 1
  // Each level asks for this many more hits than the one before, so progress
  // gets harder even after the belt speed hits its ceiling at level 10.
  correctPerLevelIncrement: 1,
  // Endless: set to a number (e.g. 5) to make that level the last one and show
  // the win screen. null = play until you run out of lives.
  totalLevels: null,
  pointsPerHit: 10, // the floating "+10"

  // ── Conveyor speed ───────────────────────────────────
  // The belt width these speeds were tuned against: the 1000px design stage less
  // the booth's 64px side margins. The stage now widens to fill the screen (see
  // components/Stage.jsx), so speed is scaled by the ratio of actual travel to
  // this reference — otherwise a wide phone in landscape would give a child a
  // third more time to react than a narrow one.
  referenceBeltWidthPx: 872,
  // Distance an item covers outside the belt itself: it spawns 120px past the
  // right edge and despawns 240px past the left.
  travelPaddingPx: 360,

  // Level 1 speed, in pixels per second, then +20% per level.
  baseSpeedPxPerSec: 110,
  speedMultiplierPerLevel: 1.2,
  // Endless play needs a ceiling, or by level 12 nothing is catchable.
  // 420 px/s crosses a 1000px belt in ~2.4s, which is about the limit for a child.
  maxSpeedPxPerSec: 420,

  // ── Spawning ─────────────────────────────────────────
  // Gap between spawns shrinks slightly as levels rise, so the belt stays busy.
  baseSpawnIntervalMs: 1250,
  minSpawnIntervalMs: 620,
  spawnIntervalTighteningPerLevel: 0.9,

  // Open each level with the belt already mid-flow, instead of empty. Off: a
  // level starts clear and items ride in from the right as play begins, which
  // is gentler — a belt that is already full on frame one gives no time to read
  // the prompt before the first items are halfway across.
  //
  // Note this is not what caused the old two-second stall at level start; that
  // was the first spawn waiting a full interval, fixed separately in
  // GameScreen's level reset. Turning this on is purely a difficulty choice.
  seedBeltOnLevelStart: false,

  // Chance a newly spawned item is the one being asked for.
  targetSpawnChance: 0.34,
  // Safety net: if the answer hasn't been on the belt for this long, force it.
  forceTargetAfterMs: 3800,

  // ── The prompt ───────────────────────────────────────
  // Show a picture of the target alongside its name. Makes the task obvious for
  // young children, but note the trade-off: with the picture visible the child
  // matches image-to-image rather than recalling which note IS ₹50. Set false
  // (or vary it by level) once they're ready for the harder version.
  showPromptImage: true,

  // Never ask for a denomination whose only copies on the belt are already left
  // of this fraction of it. Being asked for something that is on its way off
  // screen is the most frustrating thing the game can do, and the miss-forgiving
  // rule below only removes the penalty — it can't remove the frustration.
  //
  // Deliberately a fraction of the belt rather than a span of time: at level 10
  // even 2.6s of belt is wider than the whole belt, so a time-based rule would
  // rule out everything on screen and leave the child waiting for a fresh spawn
  // on every single prompt. This threshold is also stricter than
  // minFairReactionMs on purpose, so that anything we do ask for has comfortable
  // margin rather than sitting right on the edge of being a fair miss.
  minAskableBeltFraction: 0.35,

  // ── Missing the target ───────────────────────────────
  // Letting the asked-for item leave the belt un-tapped costs a life.
  missCostsLife: true,
  // ...but only if the child could plausibly have got to it. The prompt changes
  // the instant a hit lands, which promotes every matching item already on the
  // belt to "the target" — including one that is about to slide off. Unless an
  // item had at least this long between becoming the target and reaching the
  // left edge, letting it go is free. Roughly the time to read the prompt, find
  // the item and tap it.
  minFairReactionMs: 1400,
  // Keep asking for the same denomination after a miss, so the child gets
  // another go at the thing they got wrong. Set false to move on instead.
  keepPromptAfterMiss: true,

  // ── Hitboxes ─────────────────────────────────────────
  // Brief requirement: every moving item must be at least this clickable.
  minHitboxPx: 96, // brief requires >= 80; raised for smaller hands

  // ── Projectile ───────────────────────────────────────
  cupcakeFlightMs: 480,

  // ── Feedback timings ─────────────────────────────────
  correctFeedbackMs: 650,
  wrongFeedbackMs: 700,
  levelBannerMs: 900,

  // ── Storage ──────────────────────────────────────────
  storageKey: 'carnival-rush.best-score',
};

/**
 * Correct hits needed to clear a given level: 5, 6, 7, … Uncapped on purpose —
 * past level 10 the belt speed is pegged at its ceiling, so this is the only
 * thing still making endless play harder.
 */
export function correctForLevel(level) {
  return (
    CONFIG.correctPerLevel +
    CONFIG.correctPerLevelIncrement * Math.max(0, level - 1)
  );
}

/** Speed for a given level, in px/sec. */
export function speedForLevel(level) {
  const raw =
    CONFIG.baseSpeedPxPerSec *
    Math.pow(CONFIG.speedMultiplierPerLevel, Math.max(0, level - 1));
  return Math.min(CONFIG.maxSpeedPxPerSec, raw);
}

/**
 * Speed for a level on a belt of the given width, in px/sec.
 *
 * Scaled so that the time an item takes to cross is the same on every screen.
 * Keeping px/sec constant instead would make the game markedly easier the wider
 * the device, which is the opposite of what the speed curve is for.
 */
export function speedForLevelOnBelt(level, beltWidthPx) {
  if (!beltWidthPx) return speedForLevel(level);
  const travel = beltWidthPx + CONFIG.travelPaddingPx;
  const reference = CONFIG.referenceBeltWidthPx + CONFIG.travelPaddingPx;
  return speedForLevel(level) * (travel / reference);
}

/** True when this level is the final one. Always false in endless mode. */
export function isFinalLevel(level) {
  return CONFIG.totalLevels != null && level >= CONFIG.totalLevels;
}

/** Spawn interval for a given level, in ms. */
export function spawnIntervalForLevel(level) {
  const raw =
    CONFIG.baseSpawnIntervalMs *
    Math.pow(CONFIG.spawnIntervalTighteningPerLevel, Math.max(0, level - 1));
  return Math.max(CONFIG.minSpawnIntervalMs, raw);
}

/**
 * Flavour shown on the level-transition card. Mirrors the mockup, which
 * previewed a "New Challenge" for the level ahead.
 */
const BLURBS = [
  { title: 'Speedy', challenge: 'Reaction Time', hint: 'The belt moves faster now!' },
  { title: 'Sharp Eyes', challenge: 'Look Closely', hint: 'Coins and notes look alike — check carefully!' },
  { title: 'Quick Hands', challenge: 'Faster Belt', hint: 'Even quicker. Trust your first look!' },
  { title: 'Money Master', challenge: 'Big Notes', hint: 'The big notes are in play now!' },
  { title: 'Eagle Eyed', challenge: 'Full Mix', hint: 'Every coin and note can appear.' },
  { title: 'Lightning', challenge: 'Top Speed', hint: 'The belt is at full pelt. Trust your instinct!' },
  { title: 'Champion', challenge: 'Keep the Streak', hint: 'How far can you go?' },
];

/** Blurb for the level just finished. Cycles once past the written ones. */
export function blurbForLevel(level) {
  if (level <= BLURBS.length) return BLURBS[level - 1];
  const tail = BLURBS.slice(4); // reuse the later, speed-flavoured ones
  return tail[(level - BLURBS.length - 1) % tail.length];
}
