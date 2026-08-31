import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { fetchBest, importLocalBest, isConfigured, submitRun } from '../api/scores';

/**
 * Highest score ever — held in localStorage, and synced to the score service
 * when one is configured (see src/api/scores.js and
 * RUPEE_CARNIVAL_BACKEND_INTEGRATION.md).
 *
 * The local value is authoritative for what the player sees *immediately*; the
 * server can only ever revise it upward. Nothing here blocks rendering and no
 * failure is surfaced: with the service unreachable this behaves exactly as the
 * old localStorage-only version did.
 *
 * The storage key is the legacy `carnival-rush.best-score`, deliberately left
 * alone through the rename so existing players keep their score. Only the API's
 * gameId is `rupee-carnival`.
 */
export function useBestScore() {
  const [best, setBest] = useState(0);

  /**
   * Mirrors `best` so submit() can compare and report synchronously.
   *
   * The previous version decided this inside a setBest updater, which happens to
   * work only because React eagerly evaluates an updater when no other update is
   * pending — with anything else queued, the updater runs at render time and the
   * returned value is stale, so the "New best score!" badge silently never fires.
   */
  const bestRef = useRef(0);

  const raise = useCallback((next) => {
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
      const n = parseInt(raw ?? '0', 10);
      if (Number.isFinite(n) && n > 0) local = n;
    } catch {
      /* storage unavailable — keep the in-memory value */
    }
    if (local > 0) raise(local);

    if (!isConfigured()) return;

    // 2–5. Then reconcile with the server, out of band.
    let alive = true;
    (async () => {
      const remote = await fetchBest();
      if (alive && remote) raise(remote.bestScore);

      // Push a pre-existing offline best up, once. Runs after the GET so a
      // player whose server best is already higher does not send a pointless
      // import.
      if (local > 0) {
        const result = await importLocalBest({
          score: local,
          scoringEvents: scoringEventsFor(local),
          levelReached: levelForScore(local),
        });
        if (alive && result) raise(result.bestScore);
      }
    })();

    return () => {
      alive = false;
    };
  }, [raise]);

  /**
   * Record a finished run locally. Synchronous and instant, so the badge and the
   * new best appear without waiting on the network. Returns true if this beat
   * the previous best.
   */
  const submit = useCallback(
    (score) => {
      const isRecord = raise(score);
      if (isRecord) {
        try {
          window.localStorage.setItem(CONFIG.storageKey, String(score));
        } catch {
          /* ignore — the in-memory best still stands for this session */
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
   */
  const syncRun = useCallback(
    async ({ runId, score, level }) => {
      if (!isConfigured()) return null;
      const result = await submitRun({
        runId,
        score,
        scoringEvents: scoringEventsFor(score),
        levelReached: level,
      });
      if (result) raise(result.bestScore);
      return result;
    },
    [raise]
  );

  return { best, submit, syncRun };
}

/**
 * Correct taps, derived from the score rather than counted separately so the two
 * can never disagree — the server rejects a mismatch with a hard 400.
 *
 * Read from CONFIG.pointsPerHit rather than hard-coding 10, so retuning the
 * points per hit cannot quietly start producing 400s. Note the server also
 * requires score to be a multiple of 10 specifically; changing pointsPerHit to
 * anything else needs a backend change too.
 */
function scoringEventsFor(score) {
  return Math.round(score / CONFIG.pointsPerHit);
}

/**
 * Level reached, from the score.
 *
 * Only used for the local-import run, where the real level was never recorded —
 * live runs send the level the player actually reached. This is the server's own
 * closed form: cumulative hits to clear k levels is k(k+9)/2, which inverts to
 * the expression below.
 *
 * It assumes correctPerLevel 5 with an increment of 1. Those are config values;
 * if they are retuned, this and the server's check both drift, and runs come back
 * `accepted: false` until the backend formula is updated to match.
 */
function levelForScore(score) {
  const hits = scoringEventsFor(score);
  return 1 + Math.floor((Math.sqrt(81 + 8 * hits) - 9) / 2);
}
