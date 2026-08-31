'use client';

import { Icon } from './Icon';

export function GameOverScreen({
  score,
  customersServed,
  best,
  isRecord,
  level,
  onRestart,
  onHome,
}: {
  score: number;
  customersServed: number;
  best: number;
  isRecord: boolean;
  level: number;
  onRestart: () => void;
  onHome: () => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/store-counter.webp')" }}
      />
      <div className="absolute inset-0 z-0 bg-inverse-surface/80" />

      <div className="relative z-10 grid h-full w-full place-items-center p-u5">
        <div className="w-[62%] animate-bounce-in rounded-xl border-6 border-ink bg-surface-container-lowest p-u6">
          <h2 className="text-center text-display-lg uppercase tracking-widest text-error">
            Shift Complete!
          </h2>

          {isRecord && (
            <div className="mx-auto mt-u2 flex w-fit animate-pop-in items-center gap-u2 rounded-pill border-4 border-ink bg-secondary-container px-u5 py-u1">
              <Icon
                name="workspace_premium"
                className="text-ink"
                style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }}
              />
              <span className="text-label-lg uppercase tracking-wider text-ink">
                New best score!
              </span>
            </div>
          )}

          <div className="mt-u4 flex flex-col gap-u2">
            <StatRow label="Customers Served" value={customersServed} tone="tertiary" />
            <StatRow label="Score" value={score} tone="primary" />
            <StatRow label="Best Score" value={best} tone="secondary" />
          </div>

          <p className="mt-u3 text-center text-label-lg text-on-surface-variant">
            You reached level {level}.
          </p>

          <div className="mt-u4 flex items-center gap-u3">
            <button
              type="button"
              onClick={onRestart}
              className="press flex flex-1 items-center justify-center gap-u3 rounded-lg border-4 border-ink bg-secondary-container px-u6 py-u2 text-headline-lg uppercase tracking-wider text-ink hover:bg-secondary-fixed-dim"
              style={{ minHeight: 'max(64px, calc(var(--u) * 10))' }}
            >
              <Icon name="replay" style={{ fontSize: 'max(22px, calc(var(--u) * 5))' }} />
              Play Again
            </button>
            <button
              type="button"
              onClick={onHome}
              aria-label="Back to the title screen"
              className="press grid min-h-touch min-w-touch place-items-center rounded-lg border-4 border-ink bg-surface-container-highest"
            >
              <Icon
                name="home"
                className="text-ink"
                style={{ fontSize: 'max(22px, calc(var(--u) * 5))' }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: 'primary' | 'secondary' | 'tertiary';
}) {
  const tones = {
    primary: 'bg-primary-fixed text-on-primary-fixed',
    secondary: 'bg-secondary-fixed text-on-secondary-fixed',
    tertiary: 'bg-tertiary-fixed text-on-tertiary-fixed',
  } as const;

  return (
    <div
      className={`flex items-center justify-between gap-u4 rounded border-4 border-ink px-u4 py-u2 ${tones[tone]}`}
    >
      <span className="text-headline-md">{label}</span>
      <span className="text-display-lg tabular-nums">{value}</span>
    </div>
  );
}
