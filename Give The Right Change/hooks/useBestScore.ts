'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import {
  assertLevelAgrees,
  fetchBest,
  importLocalBest,
  isConfigured,
  levelForEvents,
  scoringEventsFor,
  submitRun,
  type RunResponse,
} from '@/lib/scores';

/**
 * Best score — held in localStorage, and synced to the score service when one is
 * configured (see lib/scores.ts and CHANGE_MAKER_BACKEND_INTEGRATION.md).
 *
 * The local value is authoritative for what the player sees *immediately*; the
 * server can only ever revise it upward. Nothing here blocks rendering and no
 * failure is surfaced: with the service unreachable this behaves exactly as the
 * old localStorage-only version did.
 *
 * Loads in an effect rather than in the state initialiser: this tree also renders
 * on the server, where localStorage does not exist, and a server/client mismatch
 * on the first render is a hydration error.
 */
export function useBestScore() {
  const [best, setBest] = useState(0);

  /**
   * Mirrors `best` so submit() can compare and report synchronously. Deciding
   * inside a setState updater would not work — updaters run during the next
   * render, not at the call site, so the return value would always be stale.
   */
  const bestRef = useRef(0);

  const raise = useCallback((next: number) => {
    if (!Number.isFinite(next) || next <= bestRef.current) return false;
    bestRef.current = next;
    setBest(next);
    return true;
  }, []);

  // 1. Local read, so the number is on screen before any network call.
  useEffect(() => {
    let local = 0;
    try {
      const raw = window.localStorage.getItem(CONFIG.storageKey);
      const parsed = raw === null ? 0 : Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) local = parsed;
    } catch {
      // Private browsing, or storage disabled. A session-only best is fine.
    }
    if (local > 0) raise(local);

    if (!isConfigured()) return;

    // 2–5. Then reconcile with the server, out of band.
    let alive = true;
    void (async () => {
      const remote = await fetchBest();
      if (alive && remote) raise(remote.bestScore);

      // Push a pre-existing offline best up, once. Runs after the GET so a player
      // whose server best is already higher does not send a pointless import.
      if (local > 0) {
        const events = scoringEventsFor(local, CONFIG.pointsPerCustomer);
        const result = await importLocalBest({
          score: local,
          scoringEvents: events,
          levelReached: levelForEvents(events),
        });
        if (alive && result) raise(result.bestScore);
      }
    })();

    return () => {
      alive = false;
    };
  }, [raise]);

  /**
   * Records `score` locally if it beats the stored best. Synchronous and instant,
   * so the "New best score!" badge appears without waiting on the network.
   * Returns true if it did.
   */
  const submit = useCallback(
    (score: number) => {
      const isRecord = raise(score);
      if (isRecord) {
        try {
          window.localStorage.setItem(CONFIG.storageKey, String(score));
        } catch {
          // Ignore — keep the in-memory best either way.
        }
      }
      return isRecord;
    },
    [raise]
  );

  /**
   * Report the run to the service. Fire-and-forget; resolves to the server's
   * verdict, or null if there is no service, it failed, or it timed out.
   *
   * `runId` must be the one generated when the run *started* — that is what makes
   * the retry inside submitRun safe.
   *
   * `levelReached` is derived from the score rather than taken from the level the
   * player reached, because this game's level check is a hard 400. See
   * SERVER_CUSTOMERS_PER_LEVEL in lib/scores.ts for why that trade is right.
   */
  const syncRun = useCallback(
    async ({
      runId,
      score,
      level,
    }: {
      runId: string;
      score: number;
      level: number;
    }): Promise<RunResponse | null> => {
      if (!isConfigured()) return null;
      const events = scoringEventsFor(score, CONFIG.pointsPerCustomer);
      assertLevelAgrees(level, events);

      const result = await submitRun({
        runId,
        score,
        scoringEvents: events,
        levelReached: levelForEvents(events),
      });
      if (result) raise(result.bestScore);
      return result;
    },
    [raise]
  );

  return { best, submit, syncRun };
}
