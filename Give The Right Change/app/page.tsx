'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { GameOverScreen } from '@/components/GameOverScreen';
import { GameScreen } from '@/components/GameScreen';
import { IntroScreen } from '@/components/IntroScreen';
import { RotateGate } from '@/components/RotateGate';
import { Tutorial } from '@/components/Tutorial';
import { useBestScore } from '@/hooks/useBestScore';
import {
  initialMuted,
  isMuted,
  playGameOver,
  setMuted,
  shutdown,
  startMusic,
  stopMusic,
  stopSpeaking,
  unlock,
} from '@/lib/audio';
import { initialState, reducer } from '@/lib/game';
import { uuidV4 } from '@/lib/scores';

/**
 * The whole game lives on one route. The four screens are states of a single
 * machine rather than pages, so moving between them never remounts the tree or
 * touches the URL — which is what the brief means by transitioning without a
 * page reload.
 */
export default function Page() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { best, submit, syncRun } = useBestScore();
  const [isRecord, setIsRecord] = useState(false);
  const [muted, setMutedState] = useState(false);

  /**
   * The API's run identifier: a UUID, minted when the run *starts*, which is what
   * makes retrying a dropped submission safe. Not derived from anything in game
   * state, so a retry cannot accidentally produce a different id.
   */
  const runUuidRef = useRef<string | null>(null);

  // Read the stored preference after mount, not in the initialiser: this tree
  // also renders on the server, where localStorage does not exist.
  useEffect(() => {
    setMutedState(initialMuted());
  }, []);

  const toggleMute = useCallback(() => {
    unlock(); // a click on the mute button is itself a valid unlock gesture
    setMutedState(setMuted(!isMuted()));
  }, []);

  /**
   * Record the run once, on arrival at the game-over screen.
   *
   * Local first and synchronously, so the "New best score!" badge is on screen
   * immediately. The server's verdict then arrives out of band and can only
   * revise it — a slow or absent backend must never delay the card, and a failed
   * submission must never take the badge away.
   *
   * The guard matters twice over: this effect reruns when `best` changes, which
   * submit() itself causes, and a run must only ever be submitted once.
   */
  const recordedRef = useRef(false);
  useEffect(() => {
    if (state.phase !== 'GAME_OVER') {
      recordedRef.current = false;
      return;
    }
    if (recordedRef.current) return;
    recordedRef.current = true;

    setIsRecord(submit(state.score));

    let alive = true;
    const runId = runUuidRef.current;
    if (runId) {
      void syncRun({ runId, score: state.score, level: state.level }).then((result) => {
        if (alive && result) setIsRecord(result.isPersonalBest);
      });
    }
    return () => {
      alive = false;
    };
  }, [state.phase, state.score, state.level, submit, syncRun]);

  // Store ambience runs from the tutorial onward, so the first customer does not
  // arrive into silence. It stops on the way back to the title.
  useEffect(() => {
    if (state.phase === 'TUTORIAL' || state.phase === 'PLAYING') {
      startMusic();
      return;
    }
    if (state.phase === 'GAME_OVER') {
      stopSpeaking();
      playGameOver();
      // Let the fanfare breathe before the pad cuts out.
      const t = window.setTimeout(stopMusic, 1800);
      return () => window.clearTimeout(t);
    }
    stopMusic();
    stopSpeaking();
  }, [state.phase]);

  // Never leave audio running after the tree goes away.
  useEffect(() => shutdown, []);

  const beginTutorial = useCallback(() => {
    unlock(); // must happen inside the gesture or the context stays suspended
    dispatch({ type: 'SHOW_TUTORIAL' });
  }, []);

  /**
   * Start a run. Mints the API run id here rather than in the reducer, which must
   * stay pure — generating a UUID inside it would make it non-deterministic and,
   * under StrictMode's double-invoke, produce two different ids for one run.
   */
  const startRun = useCallback(() => {
    runUuidRef.current = uuidV4();
    dispatch({ type: 'START_GAME' });
  }, []);

  return (
    <>
      <RotateGate />

      {/* Hidden wholesale in portrait by the same media query. */}
      <div className="game-root paper grid h-full w-full place-items-center">
        <div className="game-frame border-4 border-ink bg-surface">
          {state.phase === 'INTRO' && (
            <IntroScreen
              best={best}
              muted={muted}
              onToggleMute={toggleMute}
              onStart={beginTutorial}
            />
          )}

          {state.phase === 'TUTORIAL' && (
            <Tutorial onStart={startRun} />
          )}

          {state.phase === 'PLAYING' && (
            <GameScreen
              state={state}
              dispatch={dispatch}
              muted={muted}
              onToggleMute={toggleMute}
              onQuit={() => dispatch({ type: 'GO_INTRO' })}
            />
          )}

          {state.phase === 'GAME_OVER' && (
            <GameOverScreen
              score={state.score}
              customersServed={state.customersServed}
              best={best}
              isRecord={isRecord}
              level={state.level}
              // Straight back into play — a child retrying does not need the
              // tutorial again, and a modal in the way makes a retry feel slow.
              onRestart={startRun}
              onHome={() => dispatch({ type: 'GO_INTRO' })}
            />
          )}
        </div>
      </div>
    </>
  );
}
