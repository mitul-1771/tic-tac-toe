'use client';

import { useState } from 'react';
import { CONFIG } from '@/lib/config';
import { Icon } from './Icon';

export function IntroScreen({
  best,
  muted,
  onToggleMute,
  onStart,
}: {
  best: number;
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
}) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/store-counter.webp')" }}
      />
      {/* Light wash rather than a dark one: the intro should feel bright, and the
          title card carries its own contrast. */}
      <div className="absolute inset-0 z-0 bg-surface/25" />

      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-u5 p-u6">
        <div className="relative animate-bounce-in">
          <div className="rounded-xl border-8 border-secondary-container bg-surface-container-lowest px-u16 py-u6">
            <h1 className="text-center text-display-lg uppercase tracking-widest text-primary">
              Change Maker!
            </h1>
            <p className="mt-u1 text-center text-body-md text-on-surface-variant">
              Give the right change to every customer
            </p>
          </div>
          <div
            className="press-tint absolute -right-u3 -top-u3 grid h-u10 w-u10 rotate-12 place-items-center rounded-pill border-4 border-on-tertiary-container bg-tertiary-container"
            style={{ ['--press-color' as string]: '#004e59' }}
          >
            <Icon
              name="payments"
              className="text-on-tertiary-container"
              style={{ fontSize: 'max(16px, calc(var(--u) * 4))' }}
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-u3">
          <button
            type="button"
            onClick={onStart}
            className="press flex items-center gap-u3 rounded-pill border-6 border-on-secondary-fixed-variant bg-secondary-container px-u16 py-u3 text-display-lg uppercase tracking-wider text-on-secondary-container hover:bg-secondary-fixed-dim"
            style={{ minHeight: 'max(64px, calc(var(--u) * 12))' }}
          >
            <Icon name="play_arrow" style={{ fontSize: 'max(28px, calc(var(--u) * 6.5))' }} />
            Play
          </button>

          <button
            type="button"
            onClick={() => setShowHelp(true)}
            className="press flex items-center gap-u2 rounded-pill border-4 border-on-tertiary-container bg-tertiary-container px-u10 py-u2 text-headline-md uppercase tracking-wider text-on-tertiary-container hover:bg-tertiary-fixed-dim"
            style={{ minHeight: 'max(64px, calc(var(--u) * 9))' }}
          >
            <Icon name="help" style={{ fontSize: 'max(20px, calc(var(--u) * 4.6))' }} />
            How to Play
          </button>
        </div>

        {best > 0 && (
          <div
            className="press-tint flex items-center gap-u2 rounded-pill border-4 border-on-secondary-fixed-variant bg-secondary-fixed px-u5 py-u1"
            style={{ ['--press-color' as string]: '#604100' }}
          >
            <Icon
              name="emoji_events"
              className="text-on-secondary-fixed"
              style={{ fontSize: 'max(15px, calc(var(--u) * 3.4))' }}
            />
            <span className="text-headline-md text-on-secondary-fixed">Best: {best}</span>
          </div>
        )}
      </div>

      {/* The mockup's sound toggle, which sat unimplemented until there was any
          audio to toggle. */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        aria-pressed={muted}
        className="press absolute bottom-u4 right-u4 z-20 grid place-items-center rounded-pill border-4 border-outline bg-surface-container hover:bg-surface-container-high"
        style={{
          ['--press-color' as string]: '#8e6f75',
          minWidth: 'max(48px, calc(var(--u) * 8))',
          minHeight: 'max(48px, calc(var(--u) * 8))',
        }}
      >
        <Icon
          name={muted ? 'volume_off' : 'volume_up'}
          className="text-on-surface-variant"
          style={{ fontSize: 'max(20px, calc(var(--u) * 4.4))' }}
        />
      </button>

      {showHelp && <HowToPlay onClose={() => setShowHelp(false)} />}
    </div>
  );
}

function HowToPlay({ onClose }: { onClose: () => void }) {
  const steps = [
    'A customer comes to your counter with change owed.',
    'Read the yellow tag — that is how much you must give back.',
    'Tap notes and coins, or drag them into the change tray.',
    'The tray shows your total. Press DONE when it matches!',
  ];

  return (
    <div className="absolute inset-0 z-[80] grid place-items-center bg-inverse-surface/60 p-u6">
      <div className="w-[70%] animate-bounce-in rounded-xl border-6 border-ink bg-surface-container-lowest p-u6">
        <h2 className="text-center text-headline-lg uppercase tracking-wider text-primary">
          How to Play
        </h2>

        <ol className="mt-u4 flex flex-col gap-u2">
          {steps.map((s, i) => (
            <li key={i} className="flex items-start gap-u3">
              <span className="grid h-u6 w-u6 shrink-0 place-items-center rounded-pill border-2 border-ink bg-primary text-label-lg text-on-primary">
                {i + 1}
              </span>
              <span className="text-body-md text-on-surface">{s}</span>
            </li>
          ))}
        </ol>

        <p className="mt-u3 text-center text-label-lg text-on-surface-variant">
          You have {CONFIG.livesAtStart} lives. A wrong total, or running out of time, costs one.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="press mx-auto mt-u5 flex items-center gap-u2 rounded-pill border-4 border-ink bg-secondary-container px-u10 py-u2 text-headline-md uppercase text-ink"
          style={{ minHeight: 'max(64px, calc(var(--u) * 9))' }}
        >
          Got it
        </button>
      </div>
    </div>
  );
}
