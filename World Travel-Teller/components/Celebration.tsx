'use client';

import { useMemo } from 'react';
import { CONFIG } from '@/lib/config';
import { Icon } from './Icon';

/** Flat confetti — solid squares and circles, no blur, per the flat mandate. */
const COLOURS = ['#e67e22', '#77c2ff', '#ff6855', '#4ade80', '#ffbe0b', '#ffb783'];

/**
 * The correct-answer celebration: a green wash, an expanding ring, a large
 * "+1 POINT!" badge naming the currency, and confetti.
 *
 * Deliberately loud. The first version was a small drifting "+1" that a child
 * looking at the currency keys — where their finger just was — would miss
 * entirely, so the reward for getting it right went unnoticed.
 *
 * Keyed on roundId by the caller so the whole thing remounts and replays per
 * answer rather than only firing once.
 */
export function Celebration({
  currencyName,
  countryName,
  pieces = 22,
}: {
  currencyName: string;
  countryName: string;
  pieces?: number;
}) {
  // Positions are fixed for the life of this mount, so a re-render mid-animation
  // cannot make a piece jump sideways.
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }).map((_, i) => ({
        id: i,
        left: 6 + Math.random() * 88,
        delay: Math.random() * 0.28,
        size: 1 + Math.random() * 1.6,
        colour: COLOURS[i % COLOURS.length],
        round: Math.random() > 0.55,
      })),
    [pieces]
  );

  return (
    <div className="pointer-events-none absolute inset-0 z-50 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 animate-green-wash bg-go" />

      {/* Expanding ring behind the badge. */}
      <div
        className="absolute left-1/2 top-1/2 animate-ring-burst rounded-pill border-8 border-go"
        style={{ width: 'calc(var(--u) * 34)', height: 'calc(var(--u) * 34)' }}
      />

      <div className="absolute left-1/2 top-1/2 animate-reward-pop">
        <div className="press flex flex-col items-center gap-u1 rounded-xl border-8 border-ink bg-go px-u8 py-u3">
          <div className="flex items-center gap-u2">
            <Icon
              name="check_circle"
              className="text-ink"
              style={{ fontSize: 'max(26px, calc(var(--u) * 7))' }}
            />
            <span
              className="uppercase leading-none tracking-tight text-ink"
              style={{ fontSize: 'max(30px, calc(var(--u) * 9))', fontWeight: 800 }}
            >
              +{CONFIG.pointsPerCorrect} Point!
            </span>
          </div>
          <span
            className="whitespace-nowrap uppercase leading-none tracking-wide text-ink/80"
            style={{ fontSize: 'max(11px, calc(var(--u) * 2.5))', fontWeight: 800 }}
          >
            {countryName} uses the {currencyName}
          </span>
        </div>
      </div>

      {bits.map((b) => (
        <span
          key={b.id}
          className="absolute top-0 block animate-confetti-fall"
          style={{
            left: `${b.left}%`,
            width: `calc(var(--u) * ${b.size})`,
            height: `calc(var(--u) * ${b.size * (b.round ? 1 : 1.6)})`,
            backgroundColor: b.colour,
            borderRadius: b.round ? '9999px' : '2px',
            animationDelay: `${b.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
