'use client';

import { TRAVELLERS, type Country } from '@/lib/countries';

/**
 * The traveller at the counter, with their speech bubble.
 *
 * The whole group is keyed on roundId by the caller so React remounts it per
 * traveller and the arrival animation replays — without a changing key it would
 * only ever play once, for the first traveller of the round.
 *
 * `departing` swaps the arrival animation for the exit. Both live on the same
 * wrapper, and the shake lives on a *nested* element: two `animation` shorthands
 * on one node overwrite each other, and Tailwind's class order would decide
 * which survived.
 */
export function Traveller({
  travellerIndex,
  country,
  departing,
  wrongTick,
}: {
  travellerIndex: number;
  country: Country;
  departing: boolean;
  /** Changes on each wrong answer, to restart the shake. */
  wrongTick: number;
}) {
  const traveller = TRAVELLERS[travellerIndex] ?? TRAVELLERS[0];

  return (
    <div
      className={`flex h-full min-h-0 flex-col items-center justify-end ${
        departing ? 'animate-traveller-out' : 'animate-traveller-in'
      }`}
    >
      {/* Shake on a nested wrapper so it composes with the arrival/exit slide
          instead of replacing it. */}
      <div
        key={`shake-${wrongTick}`}
        className={`flex h-full min-h-0 flex-col items-center justify-end ${
          wrongTick > 0 ? 'animate-shake-x' : ''
        }`}
      >
        <div className="relative mb-u3 shrink-0 rounded-xl border-4 border-ink bg-surface-container-lowest px-u4 py-u3">
          <span
            data-testid="prompt"
            className="block text-center text-headline-lg uppercase text-on-surface"
          >
            I am traveling to {country.name}! <span aria-hidden="true">{country.flag}</span>
          </span>

          {/* Bubble tail: an outer navy triangle with a smaller white one just
              inside it, which is how you get a stroked tail without SVG. */}
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-full block h-0 w-0 -translate-x-1/2"
            style={{
              borderLeft: 'max(10px, calc(var(--u) * 2)) solid transparent',
              borderRight: 'max(10px, calc(var(--u) * 2)) solid transparent',
              borderTop: 'max(10px, calc(var(--u) * 2)) solid #001e31',
            }}
          />
          <span
            aria-hidden="true"
            className="absolute left-1/2 block h-0 w-0 -translate-x-1/2"
            style={{
              top: 'calc(100% - max(4px, calc(var(--u) * 0.7)))',
              borderLeft: 'max(7px, calc(var(--u) * 1.4)) solid transparent',
              borderRight: 'max(7px, calc(var(--u) * 1.4)) solid transparent',
              borderTop: 'max(7px, calc(var(--u) * 1.4)) solid #ffffff',
            }}
          />
        </div>

        <img
          data-testid="traveller"
          src={traveller.src}
          alt={traveller.alt}
          className="min-h-0 flex-1 object-contain object-bottom"
          style={{ maxHeight: 'calc(var(--u) * 46)' }}
        />
      </div>
    </div>
  );
}
