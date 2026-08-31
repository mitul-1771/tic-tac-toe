'use client';

import { CUSTOMERS } from '@/lib/customers';

/**
 * The customer, and the tag showing what they are owed.
 *
 * The tag is anchored to the *bottom* of the column, not the top. It used to sit
 * at top-right, where it covered the customer's face — worse the more digits the
 * amount had, and the face is the one part of the character worth showing. A
 * head is always at the top of a standing figure and the legs are always at the
 * bottom, so anchoring low makes the overlap harmless whatever the number.
 *
 * Keyed on roundId so React remounts the figure for each new customer and the
 * walk-in animation actually replays — without a changing key it would only ever
 * play once, on the first customer of the game.
 */
export function CustomerStand({
  customerIndex,
  roundId,
  target,
  cheer,
}: {
  customerIndex: number;
  roundId: number;
  target: number;
  cheer: boolean;
}) {
  const customer = CUSTOMERS[customerIndex] ?? CUSTOMERS[0];
  // ₹500 is twice the characters of ₹40; without this the tag outgrows its column.
  const long = String(target).length >= 3;

  return (
    <div className="relative flex min-h-0 flex-1 items-end justify-center">
      {/* Walk-in and cheer are separate elements on purpose: two `animation`
          shorthands on one node overwrite each other, and Tailwind's class order
          decides which survives. Nested, the transforms compose instead. */}
      <div
        key={`cust-${roundId}`}
        className="flex h-full w-full animate-customer-in items-end justify-center"
        style={{ transformOrigin: 'bottom center' }}
      >
        <div
          className={`flex h-full w-full items-end justify-center ${
            cheer ? 'animate-customer-cheer' : ''
          }`}
          style={{ transformOrigin: 'bottom center' }}
        >
          <img
            src={customer.src}
            alt={customer.alt}
            className="object-contain object-bottom"
            style={{ height: `${customer.height * 100}%`, maxHeight: '100%' }}
          />
        </div>
      </div>

      <div
        key={`tag-${roundId}`}
        className="press absolute bottom-0 right-0 z-30 max-w-full animate-bounce-in rounded-lg border-4 border-ink bg-[#ffeb3b] px-u4 py-u2"
      >
        <div className="animate-tag-wobble">
          <div className="text-label-lg uppercase tracking-widest text-ink/70">Owed</div>
          <div
            data-testid="target"
            className="tabular-nums leading-none text-ink"
            style={{
              fontWeight: 700,
              fontSize: long
                ? 'max(22px, calc(var(--u) * 7))'
                : 'max(28px, calc(var(--u) * 9))',
            }}
          >
            ₹{target}
          </div>
        </div>
      </div>
    </div>
  );
}
