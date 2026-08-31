'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';

/**
 * Best score, persisted in localStorage.
 *
 * Loads in an effect rather than in the state initialiser: this tree also
 * renders on the server, where localStorage does not exist, and a server/client
 * mismatch on the first render is a hydration error.
 *
 * The current best is mirrored in a ref so `submit` can compare and report
 * synchronously. Deciding inside a setState updater would not work — updaters
 * run during the next render, not at the call site, so the return value would
 * always be stale, and the storage write would be a side effect that StrictMode
 * double-invokes.
 */
export function useBestScore() {
  const [best, setBest] = useState(0);
  const bestRef = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONFIG.storageKey);
      const parsed = raw === null ? 0 : Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        bestRef.current = parsed;
        setBest(parsed);
      }
    } catch {
      // Private browsing, or storage disabled. A session-only best is fine.
    }
  }, []);

  /** Records `score` if it beats the stored best. Returns true if it did. */
  const submit = useCallback((score: number) => {
    if (score <= bestRef.current) return false;
    bestRef.current = score;
    setBest(score);
    try {
      window.localStorage.setItem(CONFIG.storageKey, String(score));
    } catch {
      // Ignore — keep the in-memory best either way.
    }
    return true;
  }, []);

  return { best, submit };
}
