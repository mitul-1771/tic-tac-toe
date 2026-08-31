'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '@/lib/config';
import { CURRENCY_BY_ID } from '@/lib/countries';
import { inputOpen, type Action, type GameState } from '@/lib/game';
import { useCountdown } from '@/hooks/useCountdown';
import {
  duckAmbience,
  playCorrect,
  playTick,
  playWrong,
  speakAffirmation,
  stopSpeaking,
} from '@/lib/audio';
import { BoardingPass } from './BoardingPass';
import { Celebration } from './Celebration';
import { CurrencyPad } from './CurrencyPad';
import { Hud } from './Hud';
import { Icon } from './Icon';
import { Traveller } from './Traveller';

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
  const open = inputOpen(state);
  const onExpire = useCallback(() => dispatch({ type: 'TIME_UP' }), [dispatch]);

  // One clock for the whole round. resetKey is a constant, not roundId: the brief
  // wants a strict 60 seconds for the *round*, so helping a traveller must not
  // top the timer up.
  const { seconds, fraction } = useCountdown({
    durationMs: CONFIG.roundSeconds * 1000,
    running: state.phase === 'PLAYING' && !state.paused,
    resetKey: 'round',
    onExpire,
  });

  /**
   * The celebration runs on its own clock, not on the traveller's departure.
   * Held locally rather than in game state because nothing about the rules
   * depends on it — it is presentation with a lifetime.
   */
  const [celebration, setCelebration] = useState<{
    id: number;
    currencyId: string;
    currencyName: string;
    countryName: string;
  } | null>(null);

  useEffect(() => {
    if (!celebration) return;
    const t = window.setTimeout(() => setCelebration(null), CONFIG.celebrateMs);
    return () => window.clearTimeout(t);
  }, [celebration]);

  const handlePick = useCallback(
    (currencyId: string) => {
      if (!inputOpen(state)) return;
      const currency = CURRENCY_BY_ID[currencyId];
      if (currency?.id === state.country.currencyId) {
        playCorrect();
        speakAffirmation(currency.name, state.country.name);
        setCelebration({
          id: state.roundId,
          currencyId,
          currencyName: currency.name,
          countryName: state.country.name,
        });
        dispatch({ type: 'CORRECT' });
      } else {
        playWrong();
        dispatch({ type: 'WRONG', currencyId });
      }
    },
    [state, dispatch]
  );

  // Swap in the next traveller once the departing one has cleared the frame.
  useEffect(() => {
    if (!state.departing) return;
    const t = window.setTimeout(() => dispatch({ type: 'NEXT_TRAVELLER' }), CONFIG.exitMs);
    return () => window.clearTimeout(t);
  }, [state.departing, state.roundId, dispatch]);

  /*
   * The final countdown, one tick per whole second.
   *
   * Fires off the integer second rather than off the raf-driven fraction, and
   * guards with a ref against the same second sounding twice — the countdown
   * re-renders ~60 times a second, so a naive effect would machine-gun.
   */
  const tickedAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (state.phase !== 'PLAYING' || state.paused) return;
    if (seconds > CONFIG.urgentSeconds || seconds <= 0) return;
    if (tickedAtRef.current === seconds) return;
    tickedAtRef.current = seconds;
    playTick(seconds);
  }, [seconds, state.phase, state.paused]);

  // Pause on Escape/Space, and when the tab is hidden so the clock cannot run
  // down while nobody is looking at it.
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

  // Drop the concourse under the pause card, and stop Gebby mid-sentence.
  useEffect(() => {
    duckAmbience(state.paused);
    if (state.paused) stopSpeaking();
  }, [state.paused]);

  // Number keys for the six currencies — keeps the game playable and testable
  // without a pointer. Held in a ref so the listener binds once.
  const pickRef = useRef(handlePick);
  useEffect(() => {
    pickRef.current = handlePick;
  }, [handlePick]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number.parseInt(e.key, 10);
      if (!Number.isFinite(n) || n < 1 || n > 6) return;
      pickRef.current(['usd', 'jpy', 'eur', 'gbp', 'inr', 'thb'][n - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-secondary-fixed-dim">
      <Hud
        score={state.score}
        scoreTick={state.score}
        seconds={seconds}
        fraction={fraction}
        paused={state.paused}
        onTogglePause={() => dispatch({ type: 'TOGGLE_PAUSE' })}
        muted={muted}
        onToggleMute={onToggleMute}
      />

      <main
        className="relative flex min-h-0 flex-1 items-end justify-between gap-u4 bg-cover bg-center px-margin-edge pb-u3 pt-u2"
        style={{ backgroundImage: "url('/backgrounds/terminal.webp')" }}
      >
        <div className="flex h-full min-h-0 flex-[1.1] items-end justify-center">
          <Traveller
            key={state.roundId}
            travellerIndex={state.travellerIndex}
            country={state.country}
            departing={state.departing}
            wrongTick={state.wrongTick}
          />
        </div>

        <div className="flex shrink-0 items-center pb-u6">
          <BoardingPass country={state.country} roundId={state.roundId} />
        </div>

        {/* Wrong-answer wash. Keyed on wrongTick so it replays even when the same
            wrong key is tapped twice — an identical class would not restart it. */}
        {state.wrongTick > 0 && (
          <div
            key={`flash-${state.wrongTick}`}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 animate-red-flash bg-error"
          />
        )}

        {celebration && (
          <Celebration
            key={`win-${celebration.id}`}
            currencyName={celebration.currencyName}
            countryName={celebration.countryName}
          />
        )}
      </main>

      <div className="group relative">
        <CurrencyPad
          onPick={handlePick}
          disabled={!open}
          correctId={celebration?.currencyId ?? null}
          wrongId={state.lastWrongId}
          wrongTick={state.wrongTick}
        />

        {/* Gebby's paw, from the mockup: a decorative pointer that appears when a
            mouse is over the desk. Hover-only by nature, so it never shows on a
            touch device — which is why it is decoration and not instruction. */}
        <img
          src="/gebby/paw.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 z-40 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ height: 'calc(var(--u) * 22)', transform: 'rotate(-15deg) translate(18%, 22%)' }}
        />
      </div>

      {state.paused && (
        <div className="absolute inset-0 z-[80] grid place-items-center bg-ink/75 px-margin-edge">
          <div
            className="press animate-bounce-in rounded-xl border-8 border-ink bg-surface-container-lowest px-u10 py-u5 text-center"
            style={{ ['--press' as string]: 'max(6px, calc(var(--u) * 1.2))' }}
          >
            <h2 className="text-headline-xl uppercase tracking-wide text-primary">Paused</h2>
            <p className="mt-u1 text-label-bold uppercase tracking-wider text-on-surface-variant">
              Score {state.score} · {seconds}s left
            </p>

            <div className="mt-u4 flex flex-col items-stretch gap-u2">
              <button
                type="button"
                onClick={() => dispatch({ type: 'TOGGLE_PAUSE' })}
                className="press-go flex items-center justify-center gap-u2 rounded-pill border-6 border-ink bg-go px-u8 py-u2 uppercase tracking-wider text-ink hover:bg-[#22c55e]"
                style={{ minHeight: 'max(56px, calc(var(--u) * 10))' }}
              >
                <Icon name="play_arrow" style={{ fontSize: 'max(19px, calc(var(--u) * 4.4))' }} />
                <span className="text-headline-lg">Keep going</span>
              </button>

              {/* Quieter and below, so a child reaching for "keep going" cannot
                  land on "throw the round away". */}
              <button
                type="button"
                onClick={onQuit}
                className="press flex items-center justify-center gap-u2 rounded-pill border-4 border-outline bg-surface-container px-u6 py-u1 text-label-bold uppercase tracking-wider text-on-surface-variant hover:bg-surface-container-high"
                style={{ minHeight: 'max(44px, calc(var(--u) * 7))' }}
              >
                <Icon name="logout" style={{ fontSize: 'max(15px, calc(var(--u) * 3.2))' }} />
                Exit Game
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
