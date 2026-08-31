'use client';

import { useState } from 'react';
import { CONFIG, rulesForLevel } from '@/lib/config';
import { Icon } from './Icon';

/**
 * Three-step tutorial, shown between Play and the first customer.
 *
 * Figures are the supplied "Tooltip Assets" screenshots, cropped to their
 * subject by scripts/prepare-assets.mjs.
 *
 * Not shown on "Play Again" from the game-over screen — a child who has just
 * finished a run does not need telling how to play again, and a modal in the way
 * of an immediate retry is the fastest way to make a game feel slow.
 */
const STEPS = [
  {
    icon: 'sell',
    heading: 'Read the tag',
    body: 'A customer comes to your counter. The yellow tag shows how much change you owe them.',
    img: '/tutorial/step-owed.webp',
    alt: 'A yellow tag reading “Owed ₹40”',
  },
  {
    icon: 'touch_app',
    heading: 'Fill the tray',
    body: 'Tap notes and coins in the till, or drag them across. The tray keeps a running total — press DONE when it matches.',
    img: '/tutorial/step-tray.webp',
    alt: 'The change tray with a ₹10 note in it, showing a total of ₹10 out of ₹30',
  },
  {
    icon: 'timer',
    heading: 'Be quick, be careful',
    body: `You get ${rulesForLevel(1).seconds} seconds per customer, and only ${CONFIG.livesAtStart} mistakes. A wrong total or running out of time costs a heart.`,
    img: '/tutorial/step-timer.webp',
    alt: 'The countdown timer with no time left',
  },
] as const;

export function Tutorial({ onStart }: { onStart: () => void }) {
  const [index, setIndex] = useState(0);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/store-counter.webp')" }}
      />
      <div className="absolute inset-0 z-0 bg-inverse-surface/70" />

      <div className="relative z-10 grid h-full w-full place-items-center p-u4">
        <div className="flex w-[78%] flex-col rounded-xl border-6 border-ink bg-surface-container-lowest p-u5">
          {/* Step counter */}
          <div className="mb-u2 flex items-center justify-between">
            <span className="text-label-lg uppercase tracking-widest text-on-surface-variant">
              How to play · {index + 1} of {STEPS.length}
            </span>
            <div className="flex items-center gap-u1">
              {STEPS.map((s, i) => (
                <span
                  key={s.heading}
                  className={`h-u2 rounded-pill border-2 border-ink transition-all ${
                    i === index ? 'bg-primary' : i < index ? 'bg-secondary-container' : 'bg-surface-dim'
                  }`}
                  style={{ width: i === index ? 'calc(var(--u) * 6)' : 'calc(var(--u) * 2)' }}
                />
              ))}
            </div>
          </div>

          <div className="flex min-h-0 items-center gap-u5">
            {/* Figure */}
            <div className="grid shrink-0 place-items-center overflow-hidden rounded-lg border-4 border-ink bg-surface-container" style={{ width: '44%' }}>
              <img
                key={step.img}
                src={step.img}
                alt={step.alt}
                className="h-full w-full animate-pop-in object-contain"
                style={{ maxHeight: 'calc(var(--u) * 34)' }}
              />
            </div>

            {/* Copy */}
            <div className="flex min-w-0 flex-1 flex-col gap-u2">
              <div className="flex items-center gap-u2">
                <span className="grid h-u10 w-u10 shrink-0 place-items-center rounded-pill border-4 border-ink bg-secondary-container">
                  <Icon
                    name={step.icon}
                    className="text-ink"
                    style={{ fontSize: 'max(18px, calc(var(--u) * 4.2))' }}
                  />
                </span>
                <h2 className="text-headline-lg uppercase tracking-wide text-primary">
                  {step.heading}
                </h2>
              </div>
              <p className="text-body-md text-on-surface">{step.body}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-u4 flex items-center justify-between gap-u3">
            <button
              type="button"
              onClick={() => (index === 0 ? onStart() : setIndex(index - 1))}
              className="press flex items-center gap-u1 rounded-pill border-4 border-outline bg-surface-container px-u5 py-u1 text-label-lg uppercase tracking-wider text-on-surface-variant"
              style={{ minHeight: 'max(44px, calc(var(--u) * 7))' }}
            >
              {index === 0 ? 'Skip' : 'Back'}
            </button>

            <button
              type="button"
              onClick={() => (last ? onStart() : setIndex(index + 1))}
              className="press flex items-center gap-u2 rounded-pill border-4 border-ink bg-secondary-container px-u8 py-u2 text-headline-md uppercase tracking-wider text-ink hover:bg-secondary-fixed-dim"
              style={{ minHeight: 'max(56px, calc(var(--u) * 9))' }}
            >
              {last ? 'Start Playing' : 'Next'}
              <Icon
                name={last ? 'play_arrow' : 'arrow_forward'}
                style={{ fontSize: 'max(20px, calc(var(--u) * 4.6))' }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
