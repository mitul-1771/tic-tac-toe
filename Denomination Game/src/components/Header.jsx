import { CONFIG } from '../config';
import FairyLights from './FairyLights';

/**
 * 80px carnival header: lives on the left, score / best / pause on the right,
 * fairy lights slung underneath.
 *
 * Trimmed from 96px to hand 16px of the stage's fixed 600px height to the play
 * area, where the cards need it. The 64px control buttons still clear the 68px
 * of content box this leaves.
 */
export default function Header({ lives, score, best, level, showLevel, onPause, canPause, muted, onToggleMute }) {
  return (
    <header className="relative z-50 flex h-20 w-full flex-shrink-0 items-center overflow-visible border-b-[12px] border-carnival-red bg-golden-yellow px-6 shadow-2xl md:px-margin-desktop">
      <FairyLights />

      <div className="relative z-10 flex w-full items-center justify-between gap-4">
        {/* Lives */}
        <div className="flex gap-base drop-shadow-xl" aria-label={`${lives} lives left`}>
          {Array.from({ length: CONFIG.livesAtStart }).map((_, i) => {
            const alive = i < lives;
            return (
              <span
                key={i}
                className={`material-symbols-outlined icon-filled text-[40px] drop-shadow-[0_4px_4px_rgba(0,0,0,0.3)] transition-all duration-300 md:text-[48px] ${
                  alive ? 'text-carnival-red' : 'scale-90 text-carnival-red/25'
                }`}
              >
                favorite
              </span>
            );
          })}
        </div>

        {/* Stats + pause */}
        <div className="flex items-center gap-3 md:gap-md">
          <Pill bg="bg-ocean-blue" border="border-sky-blue" label="Score" value={score.toLocaleString('en-IN')} />
          {showLevel ? (
            <Pill bg="bg-carnival-red" border="border-golden-yellow" label="Level" value={level} icon="star" />
          ) : (
            <Pill bg="bg-carnival-red" border="border-golden-yellow" label="Best" value={best.toLocaleString('en-IN')} icon="star" />
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            aria-pressed={muted}
            className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-ocean-blue shadow-[0_8px_0_rgba(0,0,0,0.2),inset_0_4px_8px_rgba(255,255,255,0.5)] transition-transform hover:scale-105 active:translate-y-1 md:h-16 md:w-16"
          >
            <span className="material-symbols-outlined icon-filled text-[26px] text-white md:text-[30px]">
              {muted ? 'volume_off' : 'volume_up'}
            </span>
          </button>

          <button
            type="button"
            onClick={onPause}
            disabled={!canPause}
            aria-label="Pause game"
            className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-candy-pink shadow-[0_8px_0_rgba(0,0,0,0.2),inset_0_4px_8px_rgba(255,255,255,0.8)] transition-transform hover:scale-105 active:translate-y-1 disabled:opacity-40 md:h-16 md:w-16"
          >
            <span className="material-symbols-outlined text-[28px] text-white md:text-[32px]">pause</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function Pill({ bg, border, label, value, icon }) {
  return (
    <div
      className={`flex items-center gap-base rounded-full ${bg} ${border} border-4 px-4 py-2 text-white shadow-[0_8px_0_rgba(0,0,0,0.2),inset_0_4px_8px_rgba(255,255,255,0.4)] md:px-lg md:py-sm`}
    >
      {icon && (
        <span className="material-symbols-outlined icon-filled text-[22px] text-golden-yellow md:text-[28px]">
          {icon}
        </span>
      )}
      <span className="t-label hidden font-headline font-bold sm:inline">{label}:</span>
      <span className="font-display text-[22px] font-black leading-none text-golden-yellow md:text-[28px]">
        {value}
      </span>
    </div>
  );
}
