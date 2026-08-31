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
  playStart,
  playTimeUp,
  setMuted,
  shutdown,
  startAmbience,
  stopAmbience,
  stopSpeaking,
  unlock,
} from '@/lib/audio';
import { initialState, reducer } from '@/lib/game';

/**
 * The whole game lives on one route. The four views are states of a single
 * machine rather than pages, so moving between them never remounts the tree or
 * touches the URL — which is what the brief means by transitioning without a
 * page reload.
 */
export default function Page() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { best, submit } = useBestScore();
  const [isRecord, setIsRecord] = useState(false);
  const [muted, setMutedState] = useState(false);

  // Read the stored preference after mount, not in the initialiser: this tree
  // also renders on the server, where localStorage does not exist.
  useEffect(() => {
    setMutedState(initialMuted());
  }, []);

  const toggleMute = useCallback(() => {
    unlock(); // a tap on the mute button is itself a valid unlock gesture
    setMutedState(setMuted(!isMuted()));
  }, []);

  // Record the run once, on arrival at the game-over screen. The guard matters:
  // this effect also reruns when `best` changes, which submit() itself causes.
  const recordedRef = useRef(false);
  useEffect(() => {
    if (state.phase !== 'GAME_OVER') {
      recordedRef.current = false;
      return;
    }
    if (recordedRef.current) return;
    recordedRef.current = true;
    setIsRecord(submit(state.score));
  }, [state.phase, state.score, submit]);

  // Concourse ambience runs from the tutorial onward, so the first traveller does
  // not arrive into silence. It stops on the way back to the title.
  useEffect(() => {
    if (state.phase === 'TUTORIAL' || state.phase === 'PLAYING') {
      startAmbience();
      return;
    }
    if (state.phase === 'GAME_OVER') {
      stopSpeaking();
      playTimeUp();
      // Let the fanfare land before the concourse cuts out.
      const t = window.setTimeout(stopAmbience, 1800);
      return () => window.clearTimeout(t);
    }
    stopAmbience();
    stopSpeaking();
  }, [state.phase]);

  // Never leave audio running after the tree goes away.
  useEffect(() => shutdown, []);

  const beginTutorial = useCallback(() => {
    unlock(); // must happen inside the gesture or the context stays suspended
    playStart();
    dispatch({ type: 'SHOW_TUTORIAL' });
  }, []);

  return (
    <>
      <RotateGate />

      {/* Hidden wholesale in portrait by the same media query. */}
      <div className="game-root grid h-full w-full place-items-center bg-secondary-fixed">
        <div className="game-frame border-4 border-ink">
          {state.phase === 'START' && <IntroScreen best={best} onStart={beginTutorial} />}

          {state.phase === 'TUTORIAL' && (
            <Tutorial onStart={() => dispatch({ type: 'START_GAME' })} />
          )}

          {state.phase === 'PLAYING' && (
            <GameScreen
              state={state}
              dispatch={dispatch}
              muted={muted}
              onToggleMute={toggleMute}
              onQuit={() => dispatch({ type: 'GO_START' })}
            />
          )}

          {state.phase === 'GAME_OVER' && (
            <GameOverScreen
              score={state.score}
              best={best}
              isRecord={isRecord}
              // Straight back into play — a child retrying does not need the
              // how-to-play again, and a modal in the way makes a retry feel slow.
              onRestart={() => dispatch({ type: 'START_GAME' })}
              onHome={() => dispatch({ type: 'GO_START' })}
            />
          )}
        </div>
      </div>
    </>
  );
}
