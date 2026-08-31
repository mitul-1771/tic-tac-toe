import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A clock that only advances while the game is running.
 *
 * Item positions are derived from this clock as a pure function of elapsed
 * time (x = spawnX − elapsed × speed) rather than accumulated per frame.
 * Two things fall out of that for free:
 *   • no drift, because nothing accumulates rounding error
 *   • pause is exact, because pausing simply stops the clock
 *
 * Returns the elapsed ms (`now`), which changes every animation frame while
 * running, plus controls.
 */
export function useGameClock(running) {
  const [now, setNow] = useState(0);
  const elapsedRef = useRef(0); // ms banked from previous running stretches
  const startedAtRef = useRef(null); // performance.now() when this stretch began
  const rafRef = useRef(null);

  useEffect(() => {
    if (!running) {
      // Bank what we've run so far and stop ticking.
      if (startedAtRef.current != null) {
        elapsedRef.current += performance.now() - startedAtRef.current;
        startedAtRef.current = null;
        setNow(elapsedRef.current);
      }
      return;
    }

    startedAtRef.current = performance.now();
    const tick = () => {
      const t = elapsedRef.current + (performance.now() - startedAtRef.current);
      setNow(t);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (startedAtRef.current != null) {
        elapsedRef.current += performance.now() - startedAtRef.current;
        startedAtRef.current = null;
      }
    };
  }, [running]);

  /**
   * Rewind to zero.
   *
   * Deliberately has no dependencies: callers list `reset` in effect deps, so an
   * identity that changed with `running` made every pause and resume re-run
   * those effects — which wiped the belt mid-game. `startedAtRef` is non-null
   * exactly while the clock is ticking, so it tells us whether to restart the
   * current stretch without `running` needing to be a dependency.
   */
  const reset = useCallback(() => {
    elapsedRef.current = 0;
    if (startedAtRef.current != null) startedAtRef.current = performance.now();
    setNow(0);
  }, []);

  /** Read the clock without waiting for a re-render. */
  const read = useCallback(() => {
    return (
      elapsedRef.current +
      (startedAtRef.current != null ? performance.now() - startedAtRef.current : 0)
    );
  }, []);

  return { now, reset, read };
}
