import { useEffect, useMemo } from 'react';
import { CONFIG } from '../config';
import FitBox from './FitBox';
import trophyImg from '../../assets/trophy.jpg';

/**
 * How far the badge pokes out above the top of the card. Trimmed along with the
 * badge itself and the card's top padding: every pixel of card height costs
 * legibility, because a card taller than the play area gets scaled down on top
 * of the stage's own scaling.
 */
const BADGE_OVERHANG = 44;

/**
 * Shared shell: dimmed backdrop + bouncing card.
 *
 * The cards vary a lot in height — "Paused" is two buttons, while "Level
 * Complete" is a title, a challenge panel and a badge, coming to ~694px against
 * ~504px of play area. FitBox scales whichever card is too tall down to fit; the
 * short ones are left at design size.
 */
function Modal({ children, badge, badgeAlt }) {
  return (
    <FitBox
      overhang={badge ? BADGE_OVERHANG : 0}
      className="z-[80] bg-deep-navy/60 backdrop-blur-[2px]"
      innerClassName="w-[calc(100%-3rem)] max-w-[560px]"
    >
      {/* animate-bounce-in owns `transform`, so it needs to be its own element
          separate from the one FitBox transforms. */}
      <div className="relative animate-bounce-in">
        {badge && (
          <div
            className="absolute left-1/2 z-30 h-[104px] w-[104px] -translate-x-1/2 animate-float drop-shadow-[0_12px_16px_rgba(0,0,0,0.35)]"
            style={{ top: -BADGE_OVERHANG }}
          >
            <img
              src={badge}
              alt={badgeAlt}
              className="h-full w-full rounded-full border-[6px] border-golden-yellow object-cover shadow-[0_12px_0_rgba(0,0,0,0.2)]"
              draggable="false"
            />
          </div>
        )}
        <div
          className={`relative overflow-hidden rounded-lg border-[12px] border-ocean-blue bg-bright-blue px-5 pb-5 text-center shadow-[0_24px_0_rgba(0,87,155,0.5),inset_4px_8px_16px_rgba(255,255,255,0.45)] ${
            badge ? 'pt-[68px]' : 'pt-6'
          }`}
        >
          {children}
        </div>
      </div>
    </FitBox>
  );
}

const titleClass =
  'font-display text-[30px] font-black uppercase leading-none tracking-tight text-carnival-red drop-shadow-[3px_3px_0px_#f4c400] md:text-[38px]';

/* ── Paused ─────────────────────────────────────────────── */
export function PauseOverlay({ onResume, onQuit }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === ' ') onResume();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onResume]);

  return (
    <Modal>
      <h2 className={titleClass}>Paused</h2>
      <p className="t-lead mt-2 font-headline font-black text-white">
        The belt is holding still for you.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="t-button btn-carnival flex items-center justify-center gap-2 bg-grass-green py-2.5 hover:bg-grass-green-dark"
          style={{ boxShadow: '0 12px 0 #15803d, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          <span className="material-symbols-outlined icon-filled text-[26px] text-golden-yellow">play_arrow</span>
          Keep Playing
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="t-label btn-carnival bg-candy-pink py-2"
          style={{ boxShadow: '0 8px 0 #b3151c, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          Quit to Start
        </button>
      </div>
    </Modal>
  );
}

/* ── Level complete ─────────────────────────────────────── */
export function LevelTransition({ level, score, onNext }) {
  return (
    <>
      <Confetti />
      <Modal badge={trophyImg} badgeAlt="Gold trophy">
        {/* Compact by design: this is the tallest card in the game, and every
            pixel it sheds is legibility gained on a phone. */}
        <h2 className={titleClass}>Level {level} Complete!</h2>
        <p className="t-lead mx-auto mt-1.5 max-w-[95%] font-headline font-black text-ocean-blue drop-shadow-[2px_2px_0px_rgba(255,255,255,0.8)]">
          Great Job! Time for Quick Answers!
        </p>

        <p className="t-label mt-2 font-headline text-white">
          Your Score: <span className="font-display text-golden-yellow">{score.toLocaleString('en-IN')}</span>
        </p>

        <button
          type="button"
          onClick={onNext}
          className="t-button btn-carnival mt-2 flex w-full items-center justify-center gap-2 bg-grass-green py-2.5 hover:bg-grass-green-dark"
          style={{ boxShadow: '0 8px 0 #15803d, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          <span className="material-symbols-outlined icon-filled text-[28px] text-golden-yellow">bolt</span>
          Start Level {level + 1}
        </button>
      </Modal>
    </>
  );
}

/* ── Game won ───────────────────────────────────────────── */
export function WinScreen({ score, best, isRecord, onRestart }) {
  return (
    <>
      <Confetti pieces={70} />
      <Modal badge={trophyImg} badgeAlt="Gold trophy">
        <h2 className={titleClass}>You did it!</h2>
        <p className="t-lead mx-auto mt-1.5 max-w-[95%] font-headline font-black text-ocean-blue drop-shadow-[2px_2px_0px_rgba(255,255,255,0.8)]">
          {CONFIG.totalLevels ? `All ${CONFIG.totalLevels} levels cleared.` : 'Every level cleared.'} You know your money!
        </p>
        <ScoreBlock score={score} best={best} isRecord={isRecord} />
        <button
          type="button"
          onClick={onRestart}
          className="t-button btn-carnival mt-3 flex w-full items-center justify-center gap-2 bg-grass-green py-2.5 hover:bg-grass-green-dark"
          style={{ boxShadow: '0 12px 0 #15803d, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          <span className="material-symbols-outlined icon-filled text-[26px] text-golden-yellow">refresh</span>
          Play Again
        </button>
      </Modal>
    </>
  );
}

/* ── Game over ──────────────────────────────────────────── */
export function GameOver({ score, best, isRecord, level, onRestart, onHome }) {
  return (
    <Modal>
      <h2 className={titleClass}>Out of Lives!</h2>
      <p className="t-lead mx-auto mt-1.5 max-w-[95%] font-headline font-black text-white">
        You got to level <span className="text-golden-yellow">{level}</span>. Nice try!
      </p>
      <ScoreBlock score={score} best={best} isRecord={isRecord} />
      <div className="mt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={onRestart}
          className="t-button btn-carnival flex items-center justify-center gap-2 bg-grass-green py-2.5 hover:bg-grass-green-dark"
          style={{ boxShadow: '0 12px 0 #15803d, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          <span className="material-symbols-outlined icon-filled text-[26px] text-golden-yellow">refresh</span>
          Try Again
        </button>
        <button
          type="button"
          onClick={onHome}
          className="t-label btn-carnival bg-candy-pink py-2"
          style={{ boxShadow: '0 8px 0 #b3151c, inset 0 4px 8px rgba(255,255,255,0.4)' }}
        >
          Back to Start
        </button>
      </div>
    </Modal>
  );
}

function ScoreBlock({ score, best, isRecord }) {
  return (
    <div className="mt-2 rounded-md border-4 border-white bg-white/95 p-2">
      <div className="flex items-center justify-around gap-4">
        <div>
          <div className="t-caption font-body uppercase tracking-wide text-ocean-blue/70">Score</div>
          <div className="font-display text-[30px] font-black leading-none text-carnival-red">
            {score.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="h-10 w-1 rounded-full bg-ocean-blue/20" />
        <div>
          <div className="t-caption font-body uppercase tracking-wide text-ocean-blue/70">Best</div>
          <div className="font-display text-[30px] font-black leading-none text-ocean-blue">
            {best.toLocaleString('en-IN')}
          </div>
        </div>
      </div>
      {isRecord && (
        <div className="t-label mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-golden-yellow px-3 py-1 font-display font-black uppercase tracking-wide text-carnival-red-dark">
          <span className="material-symbols-outlined icon-filled text-[20px]">emoji_events</span>
          New best score!
        </div>
      )}
    </div>
  );
}

/* ── Confetti (celebration overlay) ─────────────────────── */
export function Confetti({ pieces = 44 }) {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }).map((_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.9,
        dur: 1.8 + Math.random() * 1.6,
        size: 8 + Math.random() * 12,
        color: ['#f4c400', '#e84e89', '#5ce1e6', '#22c55e', '#afc6ff'][i % 5],
        round: Math.random() > 0.5,
      })),
    [pieces]
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-[90] overflow-hidden" aria-hidden="true">
      {bits.map((b) => (
        <span
          key={b.id}
          className="absolute top-0 block"
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.size * (b.round ? 1 : 0.5),
            backgroundColor: b.color,
            borderRadius: b.round ? '9999px' : '2px',
            animation: `confetti-fall ${b.dur}s linear ${b.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
