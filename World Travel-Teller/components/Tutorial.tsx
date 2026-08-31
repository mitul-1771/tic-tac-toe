'use client';

import { useState } from 'react';
import { CONFIG } from '@/lib/config';
import { CurrencyPad } from './CurrencyPad';
import { Icon } from './Icon';

/**
 * Three-step how-to-play, shown between Start Rush! and the first traveller.
 *
 * Two of the figures are the supplied "Tooltip Assets" screenshots, cropped to
 * their subject by scripts/prepare-assets.mjs. The third is a live, disabled
 * CurrencyPad rather than an image: the supplied screenshot of the keys predates
 * the currency names added under each symbol, so a crop of it would teach a UI
 * that no longer exists — and rendering the real component means this figure can
 * never drift again.
 *
 * Not shown on "Play Again" from the game-over screen — a child who has just
 * finished a round does not need re-teaching, and a modal in the way of an
 * immediate retry is the fastest way to make a game feel slow.
 */
export function Tutorial({ onStart }: { onStart: () => void }) {
  const [index, setIndex] = useState(0);

  const steps = [
    {
      icon: 'record_voice_over',
      heading: 'Listen to your friend',
      body: 'A traveller comes to the counter and says where they are flying. Read the country in the speech bubble.',
      figure: <Figure src="/tutorial/step-prompt.webp" alt="A speech bubble reading “I am traveling to India!”" />,
    },
    {
      icon: 'ads_click',
      heading: 'Tap the right money',
      body: `Each key shows a currency symbol and its name. Tap the one that country uses and you score ${CONFIG.pointsPerCorrect} point — Gebby will say it out loud. Get it wrong and nothing is lost, just try again.`,
      figure: (
        <div className="w-full px-u2">
          <CurrencyPad onPick={() => {}} disabled compact limit={3} />
        </div>
      ),
    },
    {
      icon: 'timer',
      heading: 'Beat the clock',
      body: `You have ${CONFIG.roundSeconds} seconds to help as many travellers as you can. The bar shrinks as time runs out, and the last ${CONFIG.urgentSeconds} seconds count down out loud.`,
      figure: <Figure src="/tutorial/step-timer.webp" alt="The countdown timer showing 32 seconds left" />,
    },
  ] as const;

  const step = steps[index];
  const last = index === steps.length - 1;

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/backgrounds/terminal.webp')" }}
      />
      <div className="absolute inset-0 z-0 bg-ink/70" />

      <div className="relative z-10 grid h-full w-full place-items-center px-margin-edge">
        <div
          className="press flex animate-bounce-in flex-col rounded-xl border-8 border-ink bg-surface-container-lowest p-u5"
          style={{ ['--press' as string]: 'max(6px, calc(var(--u) * 1.2))', width: 'calc(var(--u) * 112)', maxWidth: '92vw' }}
        >
          <div className="mb-u2 flex items-center justify-between gap-u3">
            <span className="text-label-bold uppercase tracking-widest text-on-surface-variant">
              How to play · {index + 1} of {steps.length}
            </span>
            <div className="flex items-center gap-u1">
              {steps.map((s, i) => (
                <span
                  key={s.heading}
                  className={`h-u2 rounded-pill border-2 border-ink transition-all ${
                    i === index ? 'bg-primary-container' : i < index ? 'bg-go' : 'bg-surface-dim'
                  }`}
                  style={{ width: i === index ? 'calc(var(--u) * 6)' : 'calc(var(--u) * 2)' }}
                />
              ))}
            </div>
          </div>

          <div className="flex min-h-0 items-center gap-u5">
            <div
              className="grid shrink-0 place-items-center overflow-hidden rounded-lg border-4 border-ink bg-secondary-fixed"
              style={{ width: '48%', minHeight: 'calc(var(--u) * 24)' }}
            >
              {step.figure}
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-u2">
              <div className="flex items-center gap-u2">
                <span className="grid h-u10 w-u10 shrink-0 place-items-center rounded-pill border-4 border-ink bg-primary-container">
                  <Icon
                    name={step.icon}
                    className="text-on-primary-container"
                    style={{ fontSize: 'max(17px, calc(var(--u) * 4))' }}
                  />
                </span>
                <h2 className="text-headline-lg uppercase tracking-wide text-primary">
                  {step.heading}
                </h2>
              </div>
              <p className="text-body-lg text-on-surface">{step.body}</p>
            </div>
          </div>

          <div className="mt-u4 flex items-center justify-between gap-u3">
            <button
              type="button"
              onClick={() => (index === 0 ? onStart() : setIndex(index - 1))}
              className="press flex items-center rounded-pill border-4 border-outline bg-surface-container px-u5 py-u1 text-label-bold uppercase tracking-wider text-on-surface-variant"
              style={{ minHeight: 'max(44px, calc(var(--u) * 7))' }}
            >
              {index === 0 ? 'Skip' : 'Back'}
            </button>

            <button
              type="button"
              onClick={() => (last ? onStart() : setIndex(index + 1))}
              className="press-go flex items-center gap-u2 rounded-pill border-6 border-ink bg-go px-u8 py-u2 uppercase tracking-wider text-ink hover:bg-[#22c55e]"
              style={{ minHeight: 'max(56px, calc(var(--u) * 10))' }}
            >
              <span className="text-headline-lg">{last ? "Let's go!" : 'Next'}</span>
              <Icon
                name={last ? 'flight_takeoff' : 'arrow_forward'}
                style={{ fontSize: 'max(19px, calc(var(--u) * 4.4))' }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Figure({ src, alt }: { src: string; alt: string }) {
  return (
    <img
      src={src}
      alt={alt}
      className="h-full w-full animate-pop-in object-contain"
      style={{ maxHeight: 'calc(var(--u) * 30)' }}
    />
  );
}
