'use client';

import { useEffect, useRef, useState } from 'react';

interface Options {
  durationMs: number;
  /** Ticks only while true. Flipping it false banks the elapsed time. */
  running: boolean;
  /** Any change restarts the clock from full. Pass the round id. */
  resetKey: number | string;
  onExpire: () => void;
}

/**
 * A countdown that stops dead when paused and restarts only when `resetKey`
 * changes.
 *
 * Remaining time is derived from a single start stamp rather than accumulated
 * per frame, so it cannot drift, and pausing is exact.
 *
 * `onExpire` is held in a ref rather than listed as a dependency on purpose. A
 * caller passing an inline arrow — which is the normal way to use this — would
 * otherwise hand it a new identity on every render, and if that identity fed the
 * ticking effect the clock would restart continuously and never reach zero.
 */
export function useCountdown({ durationMs, running, resetKey, onExpire }: Options) {
  const [remaining, setRemaining] = useState(durationMs);

  const onExpireRef = useRef(onExpire);
  const bankedRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const firedRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  // Restart. Declared before the ticking effect so that on a commit where both
  // run — a new round beginning — the reset lands first.
  useEffect(() => {
    bankedRef.current = 0;
    startedAtRef.current = null;
    firedRef.current = false;
    setRemaining(durationMs);
  }, [resetKey, durationMs]);

  useEffect(() => {
    if (!running) return;

    startedAtRef.current = performance.now();
    let raf = 0;

    const tick = () => {
      const started = startedAtRef.current;
      const elapsed = bankedRef.current + (started === null ? 0 : performance.now() - started);
      const left = Math.max(0, durationMs - elapsed);
      setRemaining(left);

      if (left <= 0) {
        if (!firedRef.current) {
          firedRef.current = true;
          onExpireRef.current();
        }
        return; // stop the loop; a reset will start a fresh one
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      if (startedAtRef.current !== null) {
        bankedRef.current += performance.now() - startedAtRef.current;
        startedAtRef.current = null;
      }
    };
  }, [running, durationMs]);

  return {
    remainingMs: remaining,
    /** 1 at full, 0 at expiry. */
    fraction: durationMs > 0 ? remaining / durationMs : 0,
    seconds: Math.ceil(remaining / 1000),
  };
}
