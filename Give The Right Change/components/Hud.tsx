'use client';

import { CONFIG } from '@/lib/config';
import { Icon } from './Icon';

/** Lives, score, level, the urgency timer and pause — the top bar from the mockup. */
export function Hud({
  lives,
  score,
  level,
  timerFraction,
  seconds,
  paused,
  onTogglePause,
  muted,
  onToggleMute,
}: {
  lives: number;
  score: number;
  level: number;
  timerFraction: number;
  seconds: number;
  paused: boolean;
  onTogglePause: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const urgent = timerFraction <= CONFIG.urgentBelow;

  return (
    <header className="relative z-40 flex w-full shrink-0 items-center justify-between border-b-4 border-ink bg-surface/95 px-margin-edge py-u2">
      <div className="flex items-center gap-u3">
        {/* Lives */}
        <div
          data-testid="lives"
          data-value={lives}
          className="press-tint flex items-center gap-u1 rounded-pill border-4 border-on-error-container bg-error-container px-u3 py-u1"
          style={{ ['--press-color' as string]: '#93000a' }}
        >
          {Array.from({ length: CONFIG.livesAtStart }).map((_, i) => (
            <Icon
              key={i}
              name="favorite"
              className={i < lives ? 'text-on-error-container' : 'text-on-error-container/25'}
              style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }}
            />
          ))}
        </div>

        {/* Score */}
        <div className="press-tint flex items-center gap-u1 rounded-pill border-4 border-on-tertiary-container bg-tertiary-container px-u3 py-u1" style={{ ['--press-color' as string]: '#004e59' }}>
          <Icon name="emoji_events" className="text-on-tertiary-container" style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }} />
          <span data-testid="score" className="text-headline-md text-on-tertiary-container">
            SCORE: {score}
          </span>
        </div>

        {/* Level */}
        <div className="press-tint flex items-center gap-u1 rounded-pill border-4 border-on-secondary-container bg-secondary-container px-u3 py-u1" style={{ ['--press-color' as string]: '#604100' }}>
          <Icon name="stars" className="text-on-secondary-container" style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }} />
          <span className="text-headline-md text-on-secondary-container">Level {level}</span>
        </div>
      </div>

      <div className="flex items-center gap-u3">
        {/* Timer. Non-passive: the label switches to a live count and the whole
            chip pulses once time is nearly out. */}
        <div
          className={`press flex items-center gap-u2 rounded-pill border-4 border-ink bg-surface-container-highest px-u4 py-u1 ${
            urgent && !paused ? 'animate-urgent-pulse' : ''
          }`}
        >
          <Icon
            name="schedule"
            className={urgent ? 'text-primary' : 'text-ink'}
            style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }}
          />
          <span
            className={`text-label-lg uppercase tracking-wider tabular-nums ${
              urgent ? 'text-primary' : 'text-ink'
            }`}
          >
            {urgent ? `${seconds}s!` : 'Hurry!'}
          </span>
          <div
            className="h-u2 overflow-hidden rounded-pill border-2 border-ink bg-surface-container-low"
            style={{ width: 'calc(var(--u) * 18)' }}
          >
            <div
              className={`h-full rounded-pill ${urgent ? 'bg-error' : 'bg-primary'}`}
              style={{
                width: `${Math.max(0, Math.min(1, timerFraction)) * 100}%`,
                // No transition: the bar is driven every frame, and easing it
                // would make it lag behind the number beside it.
                transition: 'background-color 200ms linear',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
          aria-pressed={muted}
          className="press grid place-items-center rounded-pill border-4 border-ink bg-surface-container-highest"
          style={{ minWidth: 'max(44px, calc(var(--u) * 7))', minHeight: 'max(44px, calc(var(--u) * 7))' }}
        >
          <Icon
            name={muted ? 'volume_off' : 'volume_up'}
            className={muted ? 'text-on-surface-variant' : 'text-ink'}
            style={{ fontSize: 'max(18px, calc(var(--u) * 4))' }}
          />
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Resume game' : 'Pause game'}
          className="press grid place-items-center rounded-pill border-4 border-ink bg-surface-container-highest"
          // Not min-h-touch. The brief's 64px floor is for the currency items —
          // the ones a child jabs at under time pressure. Holding the pause
          // button to it forced the whole HUD to 64px, which on a 375px-tall
          // phone ate a fifth of the screen and pushed the till out of its own
          // panel. 44px is still an easy adult/child target.
          style={{ minWidth: 'max(44px, calc(var(--u) * 7))', minHeight: 'max(44px, calc(var(--u) * 7))' }}
        >
          <Icon
            name={paused ? 'play_arrow' : 'pause'}
            className="text-ink"
            style={{ fontSize: 'max(20px, calc(var(--u) * 4.4))' }}
          />
        </button>
      </div>
    </header>
  );
}
