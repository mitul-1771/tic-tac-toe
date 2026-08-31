import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG, isFinalLevel, correctForLevel } from './config';
import { pickRandom, promptPoolForLevel } from './data/currency';
import { useBestScore } from './hooks/useBestScore';
import { uuidV4 } from './api/scores';
import Header from './components/Header';
import StartScreen from './components/StartScreen';
import GameScreen from './components/GameScreen';
import Stage, { scaleFor } from './components/Stage';
import { PauseOverlay, LevelTransition, GameOver, WinScreen } from './components/Overlays';
import {
  unlockAudio, startMusic, stopMusic, setMusicDucked,
  playCorrect, playWrong, playLevelUp, playGameOver, playHeartLost, playMiss,
  isMuted, setMuted, loadMutePreference, audioState,
} from './audio/sound';

/**
 * Screens, as a small explicit state machine:
 *
 *   start ──▶ playing ⇄ paused
 *               │  │
 *               │  └──▶ levelup ──▶ playing (next level)
 *               │
 *               ├──▶ won        (cleared the last level)
 *               └──▶ gameover   (lives hit zero)
 *
 * `paused` is a separate state rather than a flag so the conveyor clock can be
 * frozen by simply not running, and so the overlay can't be reached from a
 * screen where pausing makes no sense.
 */
const SCREEN = {
  START: 'start',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVELUP: 'levelup',
  GAMEOVER: 'gameover',
  WON: 'won',
};

export default function App() {
  const [screen, setScreen] = useState(SCREEN.START);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(CONFIG.livesAtStart);
  const [clearedThisLevel, setClearedThisLevel] = useState(0);
  const [promptId, setPromptId] = useState(null);
  const [isRecord, setIsRecord] = useState(false);
  /**
   * Bumped on every fresh game. GameScreen stays mounted behind the game-over
   * card, and its belt reset keys on the level — so restarting after dying on
   * level 1 would otherwise resume the old belt, the level number never having
   * changed.
   */
  const [runId, setRunId] = useState(0);
  /**
   * The API's run identifier: a UUID, minted when the run *starts*, which is what
   * makes retrying a dropped submission safe.
   *
   * Separate from `runId` above despite the near-identical name — that one is an
   * integer counter for resetting the belt, and predates any backend.
   */
  const runUuidRef = useRef(null);

  const { best, submit, syncRun } = useBestScore();
  const [mutedState, setMutedState] = useState(false);

  // Restore the saved mute preference once.
  useEffect(() => {
    setMutedState(loadMutePreference());
    // Handy from the browser console while tuning: window.__audio()
    window.__audio = audioState;
  }, []);

  const toggleMute = useCallback(() => {
    setMutedState(setMuted(!isMuted()));
  }, []);

  const inPlay = screen === SCREEN.PLAYING;

  /** Denominations currently too far along the belt to ask for. Filled by GameScreen. */
  const unaskableRef = useRef(new Set());

  /**
   * Choose the next denomination to hunt, skipping any that are on the belt but
   * already sliding out of reach — being asked for something on its way off
   * screen is the game's most frustrating moment. Falls back to an unrestricted
   * pick if the filter would leave nothing, which can happen late on when most
   * of the pool is on the belt at once.
   */
  const pickPrompt = useCallback((lvl, prev) => {
    const pool = promptPoolForLevel(lvl);
    const unaskable = unaskableRef.current;
    const fair = pool.filter((id) => id !== prev && !unaskable.has(id));
    return fair.length ? pickRandom(fair) : pickRandom(pool, prev);
  }, []);

  /** Fresh game from level 1. */
  const startGame = useCallback(() => {
    unlockAudio();      // browsers only allow audio from a real gesture
    startMusic();
    setMusicDucked(false);
    setLevel(1);
    setScore(0);
    setLives(CONFIG.livesAtStart);
    setClearedThisLevel(0);
    setPromptId(pickRandom(promptPoolForLevel(1)));
    setIsRecord(false);
    setRunId((r) => r + 1);
    runUuidRef.current = uuidV4();
    setScreen(SCREEN.PLAYING);
  }, []);

  const goHome = useCallback(() => {
    stopMusic();
    setScreen(SCREEN.START);
    setPromptId(null);
  }, []);

  /** Correct hit: score, progress, and either advance the level or re-prompt. */
  const handleCorrect = useCallback(() => {
    playCorrect();
    setScore((s) => s + CONFIG.pointsPerHit);
    setClearedThisLevel((c) => {
      const next = c + 1;
      if (next >= correctForLevel(level)) {
        // Level finished. Celebrate, then move on.
        // isFinalLevel() is always false in endless mode (totalLevels: null).
        setScreen(isFinalLevel(level) ? SCREEN.WON : SCREEN.LEVELUP);
        return 0;
      }
      // Same level, new denomination to hunt.
      setPromptId((prev) => pickPrompt(level, prev));
      return next;
    });
  }, [level, pickPrompt]);

  /** Wrong hit: lose a heart. The belt keeps moving, the prompt stays. */
  const handleWrong = useCallback(() => {
    playWrong();
    playHeartLost();
    setLives((l) => {
      const next = l - 1;
      if (next <= 0) {
        setScreen(SCREEN.GAMEOVER);
        return 0;
      }
      return next;
    });
  }, []);

  /**
   * The asked-for item left the belt un-tapped. Costs a life, and by default the
   * same denomination stays on the board so the child gets another attempt at
   * the one they got wrong.
   */
  const handleMiss = useCallback(() => {
    if (!CONFIG.missCostsLife) return;
    playMiss();
    setLives((l) => {
      const next = l - 1;
      if (next <= 0) {
        setScreen(SCREEN.GAMEOVER);
        return 0;
      }
      return next;
    });
    if (!CONFIG.keepPromptAfterMiss) {
      setPromptId((prev) => pickPrompt(level, prev));
    }
  }, [level, pickPrompt]);

  const nextLevel = useCallback(() => {
    setLevel((l) => {
      const nl = l + 1;
      setPromptId(pickRandom(promptPoolForLevel(nl)));
      return nl;
    });
    setClearedThisLevel(0);
    setScreen(SCREEN.PLAYING);
  }, []);

  /**
   * Record the score whenever a run ends.
   *
   * Local first and synchronously, so the "New best score!" badge is on screen
   * immediately. The server's verdict then arrives out of band and can only
   * revise it — a slow or absent backend must never delay the card, and a failed
   * submission must never take the badge away.
   */
  const reportedForRunRef = useRef(null);
  useEffect(() => {
    if (screen !== SCREEN.GAMEOVER && screen !== SCREEN.WON) return;
    // Guard: this effect also re-runs when `score` settles, and a run must only
    // ever be submitted once.
    if (reportedForRunRef.current === runId) return;
    reportedForRunRef.current = runId;

    setIsRecord(submit(score));

    let alive = true;
    syncRun({ runId: runUuidRef.current, score, level }).then((result) => {
      if (alive && result) setIsRecord(result.isPersonalBest);
    });
    return () => {
      alive = false;
    };
  }, [screen, score, level, runId, submit, syncRun]);

  // Audio that follows the screen: fanfares, and ducking the music so overlay
  // sounds cut through.
  useEffect(() => {
    if (screen === SCREEN.LEVELUP || screen === SCREEN.WON) playLevelUp();
    if (screen === SCREEN.GAMEOVER) playGameOver();

    setMusicDucked(screen !== SCREEN.PLAYING);
    if (screen === SCREEN.GAMEOVER || screen === SCREEN.WON) {
      const t = setTimeout(stopMusic, 1600);
      return () => clearTimeout(t);
    }
  }, [screen]);

  // Never leave music running after unmount.
  useEffect(() => stopMusic, []);

  // Space / Escape toggles pause during play.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' && e.key !== ' ') return;
      if (screen === SCREEN.PLAYING) {
        e.preventDefault();
        setScreen(SCREEN.PAUSED);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  // Auto-pause if the player switches tab mid-game — otherwise the belt would
  // keep moving unseen. (The clock stops, so nothing is lost.)
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && screen === SCREEN.PLAYING) setScreen(SCREEN.PAUSED);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [screen]);

  const showGameLayer =
    screen === SCREEN.PLAYING ||
    screen === SCREEN.PAUSED ||
    screen === SCREEN.LEVELUP ||
    screen === SCREEN.GAMEOVER ||
    screen === SCREEN.WON;

  return (
    <Stage>
      <div className="flex h-full w-full flex-col overflow-hidden bg-[#a5d8f3]">
      <Header
        lives={lives}
        score={score}
        best={best}
        level={level}
        showLevel={showGameLayer && screen !== SCREEN.START}
        canPause={inPlay}
        onPause={() => setScreen(SCREEN.PAUSED)}
        muted={mutedState}
        onToggleMute={toggleMute}
      />

      <main className="relative flex min-h-0 flex-1 flex-col">
        {screen === SCREEN.START ? (
          <StartScreen best={best} onStart={startGame} />
        ) : (
          <GameScreen
            level={level}
            runId={runId}
            score={score}
            lives={lives}
            paused={screen !== SCREEN.PLAYING}
            promptId={promptId}
            onNeedPrompt={setPromptId}
            onCorrect={handleCorrect}
            onWrong={handleWrong}
            onMiss={handleMiss}
            unaskableRef={unaskableRef}
          />
        )}

        {screen === SCREEN.PAUSED && (
          <PauseOverlay onResume={() => setScreen(SCREEN.PLAYING)} onQuit={goHome} />
        )}
        {screen === SCREEN.LEVELUP && (
          <LevelTransition level={level} score={score} onNext={nextLevel} />
        )}
        {screen === SCREEN.WON && (
          <WinScreen score={score} best={best} isRecord={isRecord} onRestart={startGame} />
        )}
        {screen === SCREEN.GAMEOVER && (
          <GameOver
            score={score}
            best={best}
            isRecord={isRecord}
            level={level}
            onRestart={startGame}
            onHome={goHome}
          />
        )}

        {/* Progress dots for the current level. The count grows every level, so
            the pips narrow past eight and the row wraps rather than running off
            the edge of the booth. */}
        {inPlay && (
          <div className="pointer-events-none absolute right-4 top-2 z-40 flex max-w-[45%] flex-wrap justify-end gap-1.5 md:right-margin-desktop">
            {Array.from({ length: correctForLevel(level) }).map((_, i) => (
              <span
                key={i}
                style={{ width: correctForLevel(level) > 8 ? 14 : 24 }}
                className={`h-2.5 rounded-full border-2 border-white/80 transition-colors ${
                  i < clearedThisLevel ? 'bg-golden-yellow' : 'bg-white/25'
                }`}
              />
            ))}
          </div>
        )}
      </main>
      </div>

      {/* Outside the stage on purpose: this must cover the real viewport, and a
          transformed ancestor would capture its `fixed` positioning. */}
      <OrientationGate />
    </Stage>
  );
}

/**
 * The game is designed landscape. Nudge portrait users to turn the device — but
 * only when turning it would actually help.
 *
 * The old check was `innerWidth < 900`, which nagged portrait tablets (768–834px
 * wide) that have ample room. Asking the stage how well it fits either way is
 * both more accurate and self-maintaining if the design size changes.
 */
function OrientationGate() {
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const check = () => {
      const vw = window.visualViewport?.width ?? window.innerWidth;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      // Worth a nudge only if we're in portrait, the fit is genuinely poor, and
      // rotating would be a real improvement rather than a lateral move.
      const now = scaleFor(vw, vh);
      const rotated = scaleFor(vh, vw);
      setPortrait(vh > vw && now < 0.5 && rotated > now * 1.25);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    window.visualViewport?.addEventListener('resize', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
      window.visualViewport?.removeEventListener('resize', check);
    };
  }, []);

  if (!portrait) return null;

  return (
    <div className="fixed inset-0 z-[200] grid place-items-center bg-deep-navy px-8 text-center">
      <div className="animate-bounce-in">
        <span className="material-symbols-outlined icon-filled animate-pulse text-[80px] text-golden-yellow">
          screen_rotation
        </span>
        <h2 className="mt-4 font-display text-[28px] font-black uppercase text-white">
          Turn your device sideways
        </h2>
        <p className="mt-2 font-body text-body-md text-white/80">
          Carnival Rush is played in landscape.
        </p>
      </div>
    </div>
  );
}
