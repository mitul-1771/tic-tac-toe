'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { CONFIG } from '@/lib/config';
import { BY_ID, sumOf } from '@/lib/currency';
import { inputOpen, secondsForRound, type Action, type GameState } from '@/lib/game';
import {
  duckMusic,
  playCorrect,
  playHeartLost,
  playLevelUp,
  playPlace,
  playRemove,
  playWrong,
  speakChangeRequest,
  stopSpeaking,
} from '@/lib/audio';
import { useCountdown } from '@/hooks/useCountdown';
import { useTapOrDrag } from '@/hooks/useTapOrDrag';
import { ChangeTray } from './ChangeTray';
import { CurrencyArt } from './CurrencyItem';
import { CustomerStand } from './CustomerStand';
import { Hud } from './Hud';
import { Icon } from './Icon';
import { Till } from './Till';

export function GameScreen({
  state,
  dispatch,
  muted,
  onToggleMute,
  onQuit,
}: {
  state: GameState;
  dispatch: React.Dispatch<Action>;
  muted: boolean;
  onToggleMute: () => void;
  onQuit: () => void;
}) {
  const trayRef = useRef<HTMLDivElement>(null);
  const open = inputOpen(state);
  const durationMs = secondsForRound(state) * 1000;

  const onExpire = useCallback(() => dispatch({ type: 'TIMEOUT' }), [dispatch]);

  const { fraction, seconds } = useCountdown({
    durationMs,
    running: open,
    resetKey: state.roundId,
    onExpire,
  });

  const trayFull = state.tray.length >= CONFIG.maxTrayItems;
  const deliver = useCallback(
    (denomId: string) => {
      // Checked here as well as in the reducer, so a refused add stays silent —
      // a click sound with nothing appearing reads as a broken button.
      if (!open || trayFull) return;
      playPlace();
      dispatch({ type: 'ADD', denomId });
    },
    [open, trayFull, dispatch]
  );

  const { bind, ghost, activeId } = useTapOrDrag({
    enabled: open,
    dropRef: trayRef,
    onDeliver: deliver,
  });

  // Hold the correct/wrong feedback, then bring the next customer up.
  useEffect(() => {
    if (state.outcome === null) return;
    const hold = state.outcome === 'CORRECT' ? CONFIG.correctHoldMs : CONFIG.wrongHoldMs;
    const t = window.setTimeout(() => dispatch({ type: 'ADVANCE' }), hold);
    return () => window.clearTimeout(t);
  }, [state.outcome, state.roundId, dispatch]);

  // Auto-dismiss the level banner.
  useEffect(() => {
    if (!state.showLevelBanner) return;
    const t = window.setTimeout(() => dispatch({ type: 'DISMISS_BANNER' }), CONFIG.levelBannerMs);
    return () => window.clearTimeout(t);
  }, [state.showLevelBanner, state.roundId, dispatch]);

  // Pause on Escape/Space; pause when the tab is hidden so the clock cannot run
  // down while the game is not being looked at.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        dispatch({ type: 'TOGGLE_PAUSE' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dispatch]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden && !state.paused) dispatch({ type: 'TOGGLE_PAUSE' });
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [state.paused, dispatch]);

  /* ── Audio ─────────────────────────────────────────────── */

  // The customer asks for their change, once per customer. Fires when input
  // actually opens rather than on roundId alone, so the line does not play under
  // the level banner — and the ref stops it repeating when you unpause.
  const spokenForRound = useRef(0);
  useEffect(() => {
    if (!open) return;
    if (spokenForRound.current === state.roundId) return;
    spokenForRound.current = state.roundId;
    speakChangeRequest(state.target);
  }, [open, state.roundId, state.target]);

  useEffect(() => {
    if (state.outcome === 'CORRECT') {
      stopSpeaking(); // the customer stops mid-sentence once they are paid
      playCorrect();
    } else if (state.outcome === 'WRONG') {
      stopSpeaking();
      playWrong();
      playHeartLost();
    }
  }, [state.outcome, state.roundId]);

  useEffect(() => {
    if (state.showLevelBanner) playLevelUp();
  }, [state.showLevelBanner]);

  // Drop the pad under any overlay, and stop the customer talking into a
  // paused game.
  useEffect(() => {
    const covered = state.paused || state.showLevelBanner;
    duckMusic(covered);
    if (covered) stopSpeaking();
  }, [state.paused, state.showLevelBanner]);

  const total = useMemo(() => sumOf(state.tray.map((t) => t.denomId)), [state.tray]);
  const canSubmit = open && state.tray.length > 0;

  /**
   * One-time pointer at the tray, on the very first customer of a game only.
   * Nudges the ₹10 note, which is the smallest note and part of a valid answer at
   * every level-1 target (all multiples of ten). Stops the instant anything is
   * placed, and cannot return because roundId only ever increases.
   */
  const showHint = state.roundId === 1 && state.tray.length === 0 && open;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      {/* Store backdrop, dimmed so the flat UI on top stays legible. */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/store-aisle.webp')" }}
      />
      <div className="absolute inset-0 z-0 bg-inverse-surface/45" />

      <Hud
        lives={state.lives}
        score={state.score}
        level={state.level}
        timerFraction={fraction}
        seconds={seconds}
        paused={state.paused}
        onTogglePause={() => dispatch({ type: 'TOGGLE_PAUSE' })}
        muted={muted}
        onToggleMute={onToggleMute}
      />

      {/* Till on the left, customer and tray on the right, as in the mockup. */}
      <main className="relative z-10 flex min-h-0 w-full flex-1 gap-u4 px-margin-edge py-u3">
        {/* Wider than the mockup's 60/40. Six notes across at the 64px floor need
            ~400px, which 58% of a 667px-wide frame does not give — the row wrapped
            and the till outgrew its own panel. The customer column still has room
            for the figure and the tray. */}
        <section className="flex min-h-0 w-[64%] flex-col gap-u3">
          <Till
            level={state.level}
            bind={bind}
            activeId={activeId}
            disabled={!open}
            hintDenomId={showHint ? 'n10' : null}
          />

          <button
            type="button"
            onClick={() => dispatch({ type: 'SUBMIT' })}
            disabled={!canSubmit}
            data-testid="done"
            className={`press flex shrink-0 items-center justify-center gap-u3 rounded-lg border-4 border-ink py-u3 text-display-lg uppercase tracking-wider text-ink transition-colors ${
              canSubmit ? 'bg-secondary-container' : 'bg-surface-dim opacity-60'
            }`}
            style={{
              minHeight: 'max(56px, calc(var(--u) * 11))',
              // "The total matches" needs to be unmistakable. Shading the fill
              // was useless here — secondary-container and secondary-fixed-dim
              // are both orange and read as identical at a glance — so the ready
              // state is a cyan outline instead, which nothing else on the
              // screen uses.
              ...(canSubmit && total === state.target
                ? {
                    outline: 'max(3px, calc(var(--u) * 0.55)) solid #44d8f1',
                    outlineOffset: 'max(2px, calc(var(--u) * 0.4))',
                  }
                : null),
            }}
          >
            Done
            <Icon name="check_circle" style={{ fontSize: 'max(24px, calc(var(--u) * 6))' }} />
          </button>
        </section>

        <section className="relative flex min-h-0 w-[36%] flex-col justify-end">
          <CustomerStand
            customerIndex={state.customerIndex}
            roundId={state.roundId}
            target={state.target}
            cheer={state.outcome === 'CORRECT'}
          />

          <ChangeTray
            ref={trayRef}
            items={state.tray}
            target={state.target}
            shake={state.outcome === 'WRONG'}
            disabled={!open}
            dragActive={!!ghost?.moved}
            onRemove={(uid) => {
              playRemove();
              dispatch({ type: 'REMOVE', uid });
            }}
            onClear={() => {
              playRemove();
              dispatch({ type: 'CLEAR_TRAY' });
            }}
          />
        </section>
      </main>

      {/* ── Feedback layer ─────────────────────────────────── */}
      {state.outcome === 'CORRECT' && (
        <div
          key={`plus-${state.roundId}`}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[70] animate-rise-fade text-display-lg font-bold text-tertiary-fixed-dim"
          style={{ textShadow: '0 3px 0 #212121, 0 0 22px rgba(68,216,241,0.55)' }}
        >
          +{CONFIG.pointsPerCustomer} Points
        </div>
      )}

      {state.outcome === 'WRONG' && (
        <div
          key={`x-${state.roundId}`}
          className="pointer-events-none absolute left-1/2 top-1/2 z-[70] animate-cross-pop"
        >
          <Icon
            name="cancel"
            className="text-error"
            style={{
              fontSize: 'max(80px, calc(var(--u) * 26))',
              textShadow: '0 0 24px rgba(255,255,255,0.95)',
            }}
          />
        </div>
      )}

      {/* Drag ghost, following the pointer. Fixed to the viewport because the
          coordinates come straight from the pointer event. */}
      {ghost?.moved && BY_ID[ghost.denomId] && (
        <div
          className="pointer-events-none fixed z-[90]"
          style={{
            left: ghost.x,
            top: ghost.y,
            width: BY_ID[ghost.denomId].kind === 'note' ? 'calc(var(--u) * 11)' : 'calc(var(--u) * 8)',
            height: 'calc(var(--u) * 8)',
            transform: 'translate(-50%, -50%) rotate(-6deg) scale(1.1)',
          }}
        >
          <CurrencyArt denom={BY_ID[ghost.denomId]} size="chip" />
        </div>
      )}

      {state.showLevelBanner && (
        <Overlay>
          <div className="animate-bounce-in rounded-xl border-6 border-ink bg-secondary-container px-u12 py-u6 text-center">
            <div className="text-label-lg uppercase tracking-widest text-on-secondary-container">
              Next up
            </div>
            <div className="text-display-lg uppercase text-ink">Level {state.level}</div>
          </div>
        </Overlay>
      )}

      {state.paused && !state.showLevelBanner && (
        <Overlay>
          <div className="animate-bounce-in rounded-xl border-6 border-ink bg-surface-container-lowest px-u10 py-u5 text-center">
            <div className="text-display-lg uppercase text-primary">Paused</div>
            <p className="mt-u1 text-label-lg text-on-surface-variant">
              Score {state.score} · Level {state.level}
            </p>

            <div className="mt-u4 flex flex-col items-stretch gap-u2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_PAUSE' })}
                className="press flex items-center justify-center gap-u2 rounded-pill border-4 border-ink bg-secondary-container px-u8 py-u2 text-headline-md uppercase text-ink hover:bg-secondary-fixed-dim"
                style={{ minHeight: 'max(56px, calc(var(--u) * 10))' }}
              >
                <Icon name="play_arrow" style={{ fontSize: 'max(20px, calc(var(--u) * 4.4))' }} />
                Keep going
              </button>

              {/* Exit is the destructive option, so it is visually quieter and
                  sits below — a child reaching for "keep going" should not land
                  on "throw the run away". */}
              <button
                type="button"
                onClick={onQuit}
                className="press flex items-center justify-center gap-u2 rounded-pill border-4 border-outline bg-surface-container px-u6 py-u1 text-label-lg uppercase tracking-wider text-on-surface-variant hover:bg-surface-container-high"
                style={{ minHeight: 'max(44px, calc(var(--u) * 7))' }}
              >
                <Icon name="logout" style={{ fontSize: 'max(16px, calc(var(--u) * 3.4))' }} />
                Exit Game
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
}

function Overlay({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-[80] grid place-items-center bg-inverse-surface/55">
      {children}
    </div>
  );
}
