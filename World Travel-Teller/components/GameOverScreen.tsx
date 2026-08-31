'use client';

import { Icon } from './Icon';

export function GameOverScreen({
  score,
  best,
  isRecord,
  onRestart,
  onHome,
}: {
  score: number;
  best: number;
  isRecord: boolean;
  onRestart: () => void;
  onHome: () => void;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/terminal.webp')" }}
      />
      <div className="absolute inset-0 z-0 bg-ink/80" />

      <div className="relative z-10 grid h-full w-full place-items-center px-margin-edge">
        <div className="relative animate-bounce-in">
          {/*
            Gebby cheering, peeking in from the left of the ticket.
            The bob animation lives on the inner element on purpose: an
            `animation` that drives `transform` overrides any transform utility on
            the *same* node, so the positioning offsets were being thrown away and
            Gebby ended up stuck behind the card. Nested, they compose.
          */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1/2 z-0 hidden -translate-x-[86%] -translate-y-1/2 md:block"
            style={{ height: 'calc(var(--u) * 44)' }}
          >
            <img
              src="/gebby/gebby-cheer.webp"
              alt="Gebby cheering"
              className="h-full w-auto animate-gebby-bob"
            />
          </div>

          <div
            className="press relative z-10 overflow-hidden rounded-xl border-8 border-ink bg-surface-container-lowest"
            style={{ ['--press' as string]: 'max(8px, calc(var(--u) * 1.6))', width: 'calc(var(--u) * 96)' }}
          >
            <div className="flex items-center justify-center gap-u2 border-b-8 border-ink bg-tertiary-container py-u2">
              <h1 className="text-headline-xl uppercase tracking-wider text-on-tertiary-fixed">
                Time is up!
              </h1>
              <Icon
                name="alarm"
                className="text-on-tertiary-fixed"
                style={{ fontSize: 'max(22px, calc(var(--u) * 6))' }}
              />
            </div>

            <div className="flex gap-u3 p-u5">
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border-6 border-ink bg-secondary-container py-u3">
                <span className="text-label-bold uppercase tracking-wider text-on-secondary-fixed-variant">
                  Travelers Helped
                </span>
                <span className="mt-u1 text-numeral-xl text-on-secondary-fixed">{score}</span>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border-6 border-ink bg-primary-fixed-dim py-u3">
                <span className="text-label-bold uppercase tracking-wider text-on-primary-fixed">
                  Best Score
                </span>
                <div className="mt-u1 flex items-center gap-u2">
                  <Icon
                    name="star"
                    className="text-[#ffbe0b]"
                    style={{ fontSize: 'max(18px, calc(var(--u) * 5))' }}
                  />
                  <span className="text-numeral-xl text-on-primary-fixed">{best}</span>
                </div>
              </div>
            </div>

            {isRecord && (
              <div className="mx-auto mb-u3 flex w-fit animate-pop-in items-center gap-u2 rounded-pill border-4 border-ink bg-go px-u5 py-u1">
                <Icon
                  name="workspace_premium"
                  className="text-ink"
                  style={{ fontSize: 'max(14px, calc(var(--u) * 3.2))' }}
                />
                <span className="text-label-bold uppercase tracking-wider text-ink">
                  New best score!
                </span>
              </div>
            )}

            <div className="flex items-center justify-center gap-u3 px-u5 pb-u5">
              <button
                type="button"
                onClick={onRestart}
                className="press-go flex flex-1 items-center justify-center gap-u2 rounded-lg border-6 border-ink bg-go px-u6 py-u2 uppercase tracking-wider text-ink hover:bg-[#22c55e]"
                style={{ minHeight: 'max(64px, calc(var(--u) * 11))' }}
              >
                <span className="text-headline-lg">Play Again</span>
                <Icon name="replay" style={{ fontSize: 'max(20px, calc(var(--u) * 4.6))' }} />
              </button>

              <button
                type="button"
                onClick={onHome}
                aria-label="Back to the title screen"
                className="press grid min-h-touch min-w-touch place-items-center rounded-lg border-6 border-ink bg-surface-container-highest"
              >
                <Icon
                  name="home"
                  className="text-ink"
                  style={{ fontSize: 'max(20px, calc(var(--u) * 4.6))' }}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
