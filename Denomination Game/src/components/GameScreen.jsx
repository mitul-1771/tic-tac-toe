import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CONFIG, speedForLevelOnBelt, spawnIntervalForLevel } from '../config';
import { BY_ID, pickRandom, promptPoolForLevel, PLAYABLE_IDS } from '../data/currency';
import { useGameClock } from '../hooks/useGameClock';
import CurrencyItem from './CurrencyItem';
import Cupcake from './Cupcake';
import Slingshot from './Slingshot';
import PromptBanner from './PromptBanner';
import { playThrow } from '../audio/sound';

/**
 * The conveyor loop.
 *
 * Items are stored as {id, denomId, spawnAt, lane, rot} and their x position is
 * derived from the clock: x = spawnX − (now − spawnAt) × speed. Nothing
 * accumulates, so pausing is exact and there's no drift over a long session.
 */
export default function GameScreen({
  level,
  runId,
  score,
  lives,
  paused,
  onCorrect,
  onWrong,
  onMiss,
  promptId,
  onNeedPrompt,
  unaskableRef,
}) {
  const beltRef = useRef(null);
  const slingRef = useRef(null);
  const pouchRef = useRef(null); // the SVG pouch — where the cupcake actually leaves from
  const [beltW, setBeltW] = useState(1000);

  const running = !paused;
  const { now, reset, read } = useGameClock(running);

  // px per ms. Depends on belt width so that crossing *time* is constant across
  // devices, now that the stage widens to fill the screen.
  const speed = useMemo(() => speedForLevelOnBelt(level, beltW) / 1000, [level, beltW]);
  const spawnEvery = useMemo(() => spawnIntervalForLevel(level), [level]);

  const [items, setItems] = useState([]);
  const [flying, setFlying] = useState(null); // active cupcake
  const [marks, setMarks] = useState([]); // floating "+10" / "✗" marks
  const [missFlash, setMissFlash] = useState(false);
  const nextId = useRef(1);
  const nextMarkId = useRef(1);
  /**
   * The in-flight cupcake, mirrored out of `flying` state.
   *
   * onArrive consumes this exactly once. Reading the value from state inside an
   * updater instead is what caused a single tap to score twice under StrictMode.
   */
  const flyingRef = useRef(null);
  const lastSpawnAt = useRef(0);
  const lastTargetAt = useRef(0);
  const promptStartedAt = useRef(0); // clock time the current prompt was set
  const locked = useRef(false); // one throw at a time

  // Measure the belt so items can spawn just off the right edge.
  // Both reads must be in *layout* pixels: item positions are set in the stage's
  // own coordinate space, and the stage is scaled. ResizeObserver's contentRect
  // is already layout-space; offsetWidth matches it, whereas
  // getBoundingClientRect() would return the post-transform width.
  useEffect(() => {
    const el = beltRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBeltW(entry.contentRect.width));
    ro.observe(el);
    setBeltW(el.offsetWidth);
    return () => ro.disconnect();
  }, []);

  // Fresh belt whenever the level changes, or a new game starts on the same level.
  useEffect(() => {
    setMarks([]);
    setFlying(null);
    // Cleared alongside the state, or a cupcake still in the air when the level
    // changed would land afterwards and be scored against the new level.
    flyingRef.current = null;
    setMissFlash(false);
    locked.current = false;
    lastTargetAt.current = 0;
    promptStartedAt.current = 0; // the clock restarts below, so this must too
    reset();

    // Backdate a run of items so the level opens mid-conveyor rather than with a
    // bare belt. Spacing matches the live cadence (one item per spawn interval),
    // and we seed only as many as fit between the spawn point and the left edge,
    // which reproduces exactly the density steady-state play settles at.
    //
    // Width comes from the DOM rather than the `beltW` state on purpose: effects
    // run after commit so offsetWidth is already accurate (the state is still at
    // its default on the first pass), and depending on the state here would make
    // a window resize re-run this whole reset and wipe the belt mid-game.
    const w = beltRef.current?.offsetWidth || CONFIG.referenceBeltWidthPx;
    const perInterval = spawnEvery * (speedForLevelOnBelt(level, w) / 1000);
    const seedCount =
      CONFIG.seedBeltOnLevelStart && perInterval > 0
        ? Math.max(0, Math.ceil((w + 120) / perInterval) - 1)
        : 0;

    // Newest first (i = 1 is nearest the spawn point), so ids ascend leftward
    // and the array stays in the same order live spawning produces.
    const seeded = [];
    for (let i = seedCount; i >= 1; i--) {
      seeded.push({
        id: nextId.current++,
        denomId: pickRandom(PLAYABLE_IDS),
        spawnAt: -i * spawnEvery,
        lane: 8 + Math.round(Math.random() * 26),
        rot: Math.round((Math.random() - 0.5) * 22),
        state: 'live',
      });
    }
    setItems(seeded);

    // One interval before zero, so the next live spawn is due immediately and
    // continues the seeded cadence without a visible gap.
    lastSpawnAt.current = -spawnEvery;
  }, [level, runId, reset, spawnEvery]);

  // Note when the current prompt began, so a miss can be judged on whether the
  // child had time to react. Declared above the despawn effect so that within a
  // single commit this runs first and the despawn check sees the new value.
  useEffect(() => {
    promptStartedAt.current = read();
  }, [promptId, read]);

  // ── Spawning ───────────────────────────────────────────
  // Driven by `now` (it changes every frame) but timed by `read()`, which is not
  // the same thing. The level reset above calls reset(), and the setNow(0) that
  // queues only lands on the *next* render — React flushes every effect in a
  // commit first. So on the frame a level starts, `now` still holds the previous
  // level's elapsed time while lastSpawnAt has been rebased to the new clock.
  // Timing off `now` there stamped a phantom item tens of seconds in the future
  // and pushed lastSpawnAt with it, leaving the belt empty for as long as the
  // previous level had lasted. read() is always in the current time base.
  useEffect(() => {
    if (paused || !promptId) return;
    const t = read();
    const due = t - lastSpawnAt.current >= spawnEvery;
    if (!due) return;

    // PLAYABLE_IDS, not every item: a denomination excluded from the game must
    // not ride the belt as a distractor either.
    const pool = PLAYABLE_IDS;
    const targetOverdue = t - lastTargetAt.current > CONFIG.forceTargetAfterMs;
    const wantTarget = targetOverdue || Math.random() < CONFIG.targetSpawnChance;
    const denomId = wantTarget ? promptId : pickRandom(pool, promptId);

    if (denomId === promptId) lastTargetAt.current = t;
    lastSpawnAt.current = t;

    setItems((prev) => [
      ...prev,
      {
        id: nextId.current++,
        denomId,
        spawnAt: t,
        lane: 8 + Math.round(Math.random() * 26), // vertical jitter above the shelf
        rot: Math.round((Math.random() - 0.5) * 22),
        state: 'live',
      },
    ]);
  }, [now, paused, promptId, spawnEvery, read]);

  // ── Despawn once off the left edge ─────────────────────
  // An item that leaves while it IS the asked-for denomination is a miss.
  // The prompt always changes after a correct hit, so a stale target from a
  // previous prompt can never be counted here.
  // NOTE: the miss side-effect must stay OUT of the setItems updater. React's
  // StrictMode double-invokes updater functions in development, which would
  // deduct two lives for one missed note.
  useEffect(() => {
    if (paused) return;
    const gone = items.filter(
      (it) => it.state === 'live' && xOf(it, now, beltW, speed) <= -240
    );
    if (!gone.length) return;

    const goneIds = new Set(gone.map((g) => g.id));
    setItems((prev) => prev.filter((it) => !goneIds.has(it.id)));

    // Only a miss the child could actually have prevented costs a life. An item
    // becomes the target either when it spawns or when the prompt changes,
    // whichever is later; measure the belt it had left from that moment. Items
    // are centred on `x` and the booth clips at the belt's left edge, so x = 0
    // is the last moment one is tappable — not the -240 despawn line.
    const wasCatchable = (it) => {
      const becameTarget = Math.max(promptStartedAt.current, it.spawnAt);
      const xThen = xOf(it, becameTarget, beltW, speed);
      return xThen / speed >= CONFIG.minFairReactionMs;
    };

    if (gone.some((it) => it.denomId === promptId && wasCatchable(it))) {
      setMissFlash(true);
      window.setTimeout(() => setMissFlash(false), 900);
      onMiss?.();
    }
  }, [items, now, paused, beltW, speed, promptId, onMiss]);

  // ── Which denominations are unfair to ask for ──────────
  // On the belt, but with every copy already too far along to reach. Published
  // through a ref rather than a callback because this changes every frame, and
  // App only ever reads it at the moment it picks the next prompt — so there is
  // nothing to be gained by re-rendering anyone when it changes.
  useEffect(() => {
    if (!unaskableRef) return;
    // Whichever cutoff is stricter. The belt fraction governs the slow early
    // levels; the reaction time takes over once the belt is quick enough that a
    // third of it goes by in under minFairReactionMs. Taking the max guarantees
    // anything we ask for clears the fair-miss bar too, so a prompt can never
    // land on something that is already unreachable.
    const cutoff = Math.max(
      beltW * CONFIG.minAskableBeltFraction,
      CONFIG.minFairReactionMs * speed
    );
    const onBelt = new Set();
    const reachable = new Set();
    for (const it of items) {
      if (it.state !== 'live') continue;
      onBelt.add(it.denomId);
      if (xOf(it, now, beltW, speed) >= cutoff) reachable.add(it.denomId);
    }
    // Absent from the belt is fine — a fresh one will spawn at the right edge.
    unaskableRef.current = new Set(
      [...onBelt].filter((id) => !reachable.has(id))
    );
  }, [items, now, beltW, speed, unaskableRef]);

  // ── Tapping an item ────────────────────────────────────
  const handleHit = useCallback(
    (denom, el, itemKey) => {
      if (paused || locked.current || !promptId) return;
      locked.current = true;
      playThrow();

      // Capture where it is *right now*, in viewport coordinates.
      const r = el.getBoundingClientRect();
      const target = { x: r.left + r.width / 2, y: r.top + r.height / 2 };

      // Launch from the pouch itself, so the cupcake leaves exactly where the
      // band releases it rather than from a guessed offset in the frame.
      const pouch = pouchRef.current?.getBoundingClientRect();
      const sling = slingRef.current?.getBoundingClientRect();
      const origin = pouch
        ? { x: pouch.left + pouch.width / 2, y: pouch.top + pouch.height / 2 }
        : sling
          ? { x: sling.left + sling.width * 0.5, y: sling.top + sling.height * 0.35 }
          : { x: 80, y: window.innerHeight - 120 };

      const shot = {
        from: origin,
        to: target,
        itemKey,
        denomId: denom.id,
        correct: denom.id === promptId,
        at: target,
      };
      flyingRef.current = shot;
      setFlying(shot);
    },
    [paused, promptId]
  );

  // ── Cupcake lands ──────────────────────────────────────
  /**
   * The cupcake landed. Score it, animate the item, and unlock the slingshot.
   *
   * NOTE: every side effect here must stay OUT of a setState updater — the same
   * rule the despawn effect below calls out, for the same reason. React's
   * StrictMode double-invokes updater functions in development, and this used to
   * run inside a setFlying updater, so a single wrong tap called onWrong() twice
   * and cost two lives (and a single correct tap scored twice). The in-flight
   * cupcake is therefore read from a ref, which is authoritative and safe to
   * consume exactly once, with `flying` state kept only for rendering.
   */
  const onArrive = useCallback(() => {
    const f = flyingRef.current;
    if (!f) return; // already consumed — a second invocation must do nothing
    flyingRef.current = null;
    setFlying(null);

    const correct = f.correct;

    // Mark the item so it animates, then remove it.
    setItems((prev) =>
      prev.map((it) =>
        it.id === f.itemKey ? { ...it, state: correct ? 'correct' : 'wrong' } : it
      )
    );

    setMarks((prev) => [
      ...prev,
      {
        id: `m${nextMarkId.current++}`,
        x: f.at.x,
        y: f.at.y,
        kind: correct ? 'plus' : 'cross',
      },
    ]);

    const clearAfter = correct ? CONFIG.correctFeedbackMs : CONFIG.wrongFeedbackMs;
    setTimeout(() => {
      setItems((prev) =>
        correct
          ? prev.filter((it) => it.id !== f.itemKey)
          : prev.map((it) => (it.id === f.itemKey ? { ...it, state: 'live' } : it))
      );
      locked.current = false;
    }, clearAfter);

    setTimeout(() => {
      setMarks((prev) => prev.filter((m) => m.x !== f.at.x || m.y !== f.at.y));
    }, 1100);

    if (correct) onCorrect();
    else onWrong();
  }, [onCorrect, onWrong]);

  // Make sure there is always a prompt.
  useEffect(() => {
    if (!promptId) onNeedPrompt(pickRandom(promptPoolForLevel(level)));
  }, [promptId, level, onNeedPrompt]);

  const prompt = promptId ? BY_ID[promptId] : null;

  return (
    <div className="relative mx-4 mb-4 mt-6 flex-1 md:mx-margin-desktop md:mb-8">
      {/* Booth */}
      <div className="relative h-full w-full overflow-hidden rounded-lg bg-carnival-red shadow-2xl">
        <div className="sunburst absolute inset-0 z-0" />
        <div className="diamond-border" />

        {/* Conveyor zone */}
        <div ref={beltRef} className="absolute left-0 top-[26%] z-10 h-[42%] w-full">
          {items.map((it) => (
            <CurrencyItem
              key={it.id}
              itemKey={it.id}
              item={BY_ID[it.denomId]}
              x={xOf(it, now, beltW, speed)}
              y={it.lane}
              rotation={it.rot}
              state={it.state}
              onHit={handleHit}
            />
          ))}

          {/* The shelf items ride on */}
          <div className="shelf-top absolute bottom-0 z-[5] h-8 w-full" />
        </div>

        {/* Booth base */}
        <div className="absolute bottom-0 z-[4] h-[30%] w-full border-t-[12px] border-ocean-blue bg-bright-blue">
          <div className="base-pattern h-full w-full opacity-20" />
        </div>

        {/* What to find — large, top centre */}
        <PromptBanner item={prompt} flash={missFlash} />

        {/* Slingshot */}
        <div
          ref={slingRef}
          className="absolute bottom-3 left-3 z-30 h-28 w-28 overflow-hidden rounded-full border-[8px] border-golden-yellow bg-white shadow-[0_12px_0_rgba(0,0,0,0.2)] md:bottom-6 md:left-8 md:h-40 md:w-40"
        >
          <Slingshot firing={!!flying} pouchRef={pouchRef} className="h-full w-full" />
        </div>
      </div>

      {/* Projectile + floating marks live above everything, in viewport coords.
          They portal to <body> because the stage's scale transform would
          otherwise become their containing block, and the coordinates here come
          from getBoundingClientRect — already post-transform viewport pixels.
          Their *size* tracks the stage via --stage-scale. */}
      {createPortal(
        <>
          {flying && <Cupcake from={flying.from} to={flying.to} onArrive={onArrive} />}
          {marks.map((m) => (
            <Mark key={m.id} {...m} />
          ))}
        </>,
        document.body
      )}
    </div>
  );
}

// These sit outside the stage transform, so they scale themselves via font-size
// rather than a transform — the entrance animations own `transform` already.
function Mark({ x, y, kind }) {
  if (kind === 'plus') {
    return (
      <div
        className="pointer-events-none fixed z-[110] animate-rise-fade font-display font-black text-grass-green"
        style={{
          left: x,
          top: y,
          fontSize: 'calc(40px * var(--stage-scale, 1))',
          textShadow: '0 3px 0 #fff, 0 0 18px rgba(34,197,94,0.6)',
        }}
      >
        +{CONFIG.pointsPerHit}
      </div>
    );
  }
  return (
    <div
      className="pointer-events-none fixed z-[110] animate-cross-pop"
      style={{ left: x, top: y }}
    >
      <span
        className="material-symbols-outlined icon-filled text-carnival-red"
        style={{
          fontSize: 'calc(64px * var(--stage-scale, 1))',
          textShadow: '0 0 18px rgba(255,255,255,0.9)',
        }}
      >
        cancel
      </span>
    </div>
  );
}

/** x position of an item at clock time `now`. */
function xOf(item, now, beltW, speedPxPerMs) {
  const travelled = Math.max(0, now - item.spawnAt) * speedPxPerMs;
  return beltW + 120 - travelled;
}
