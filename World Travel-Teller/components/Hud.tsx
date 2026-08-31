'use client';

import { CONFIG } from '@/lib/config';
import { Icon } from './Icon';

/** Score pill on the left, countdown on the right — the mockup's dark HUD bar. */
export function Hud({
  score,
  scoreTick,
  seconds,
  fraction,
  paused,
  onTogglePause,
  muted,
  onToggleMute,
}: {
  score: number;
  /** Changes when the score does, to retrigger the pop. */
  scoreTick: number;
  seconds: number;
  fraction: number;
  paused: boolean;
  onTogglePause: () => void;
  muted: boolean;
  onToggleMute: () => void;
}) {
  const urgent = seconds <= CONFIG.urgentSeconds;
  const clamped = Math.max(0, Math.min(1, fraction));

  return (
    <header className="relative z-40 flex w-full shrink-0 items-center justify-between border-b-4 border-ink bg-ink px-gutter py-u1">
      <div
        key={scoreTick}
        className="press flex animate-score-pop items-center rounded-pill border-4 border-ink bg-primary-container px-u4 py-u1"
      >
        <span data-testid="score" className="text-label-bold uppercase text-on-primary-container">
          Score: {score}
        </span>
      </div>

      <div className="flex items-center gap-u2">
      <div
        className={`press flex items-center gap-u2 rounded-pill border-4 border-ink bg-surface-container-lowest px-u3 py-u1 ${
          urgent && !paused ? 'animate-urgent-pulse' : ''
        }`}
      >
        <Icon
          name="timer"
          className={urgent ? 'text-error' : 'text-ink'}
          style={{ fontSize: 'max(15px, calc(var(--u) * 3.6))' }}
        />
        <span
          data-testid="clock"
          className={`text-label-bold uppercase tabular-nums ${urgent ? 'text-error' : 'text-ink'}`}
        >
          {formatClock(seconds)}
        </span>
        <div
          className="h-u3 overflow-hidden rounded-pill border-2 border-ink bg-surface-variant"
          style={{ width: 'calc(var(--u) * 18)' }}
        >
          <div
            className={`h-full rounded-pill ${urgent ? 'bg-error' : 'bg-primary-container'}`}
            style={{
              width: `${clamped * 100}%`,
              // No width transition: the bar is driven every frame, and easing
              // it would make it lag behind the number beside it.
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
        data-testid="mute"
        className="press grid place-items-center rounded-pill border-4 border-ink bg-surface-container-lowest"
        style={{
          minWidth: 'max(44px, calc(var(--u) * 7))',
          minHeight: 'max(44px, calc(var(--u) * 7))',
        }}
      >
        <Icon
          name={muted ? 'volume_off' : 'volume_up'}
          className={muted ? 'text-on-surface-variant' : 'text-ink'}
          style={{ fontSize: 'max(17px, calc(var(--u) * 3.8))' }}
        />
      </button>

      <button
        type="button"
        onClick={onTogglePause}
        aria-label={paused ? 'Resume game' : 'Pause game'}
        data-testid="pause"
        className="press grid place-items-center rounded-pill border-4 border-ink bg-primary-container"
        style={{
          minWidth: 'max(44px, calc(var(--u) * 7))',
          minHeight: 'max(44px, calc(var(--u) * 7))',
        }}
      >
        <Icon
          name={paused ? 'play_arrow' : 'pause'}
          className="text-on-primary-container"
          style={{ fontSize: 'max(19px, calc(var(--u) * 4.2))' }}
        />
      </button>
      </div>
    </header>
  );
}

/** 45 → "00:45S", matching the mockup's readout. */
function formatClock(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}S`;
}
