'use client';

import type { Country } from '@/lib/countries';
import { Icon } from './Icon';

/**
 * The boarding pass from the mockup, showing the current destination.
 *
 * Decorative — it restates the speech bubble rather than adding information —
 * but for a child who cannot yet read fluently, a second, differently-shaped
 * presentation of the same word is a genuine second chance at the prompt.
 */
export function BoardingPass({ country, roundId }: { country: Country; roundId: number }) {
  return (
    <div
      key={roundId}
      data-testid="boarding-pass"
      className="press relative flex animate-pop-in items-stretch overflow-hidden rounded-xl border-4 border-ink"
      style={{ width: 'calc(var(--u) * 42)', height: 'calc(var(--u) * 21)' }}
    >
      {/* Main stub */}
      <div className="flex min-w-0 flex-[2.4] flex-col justify-between border-r-4 border-dashed border-ink bg-[#e0f2fe] p-u2">
        <div className="min-w-0">
          <div className="text-label-bold uppercase tracking-wider text-ink/80">
            Boarding Pass
          </div>
          {/* Never wraps. The stub is a fixed width, and a wrapped destination
              pushed the gate and barcode straight out of the card. */}
          <div
            data-testid="destination"
            className="mt-u1 truncate font-bold uppercase text-[#f59e0b]"
            style={{
              fontSize: 'max(13px, calc(var(--u) * 3.4))',
              // A hard offset rather than a blurred shadow — DESIGN.md bans blur.
              textShadow: '2px 2px 0 #001e31',
            }}
          >
            To {country.shortName}
          </div>
          <div className="mt-u1 space-y-[3px]">
            <div className="h-[3px] w-3/4 rounded-pill bg-ink/25" />
            <div className="h-[3px] w-1/2 rounded-pill bg-ink/25" />
          </div>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <div className="uppercase text-ink/60" style={{ fontSize: 'max(8px, calc(var(--u) * 1.5))' }}>
              Gate
            </div>
            <div className="font-bold text-ink" style={{ fontSize: 'max(10px, calc(var(--u) * 2.2))' }}>
              A1
            </div>
          </div>
          {/* Barcode */}
          <div aria-hidden="true" className="flex items-end gap-[2px]">
            {[1, 2, 1, 3, 1, 2].map((w, i) => (
              <span
                key={i}
                className="block bg-ink"
                style={{ width: `${w}px`, height: 'calc(var(--u) * 3)' }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Cyan tear-off */}
      <div className="flex flex-1 flex-col items-center justify-around bg-[#06b6d4] p-u1">
        <Icon
          name="flight_takeoff"
          className="text-ink"
          style={{ fontSize: 'max(16px, calc(var(--u) * 4))' }}
        />
        <div
          className="relative rounded-sm border-2 border-ink bg-[#f97316]"
          style={{ width: 'calc(var(--u) * 5)', height: 'calc(var(--u) * 4)' }}
        >
          <span
            aria-hidden="true"
            className="absolute -top-[5px] left-1/2 block -translate-x-1/2 rounded-t-sm border-2 border-b-0 border-ink"
            style={{ width: 'calc(var(--u) * 2)', height: '5px' }}
          />
        </div>
      </div>
    </div>
  );
}
