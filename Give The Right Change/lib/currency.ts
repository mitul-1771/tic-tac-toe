import { CONFIG, rulesForLevel } from './config';

export type DenomKind = 'note' | 'coin';

export interface Denomination {
  id: string;
  kind: DenomKind;
  value: number;
  label: string;
  /** Spoken form, used for aria-labels. */
  spoken: string;
  /** Frame fill behind the scan — real note colours, so the till stays colour-coded. */
  face: string;
  /** Offset-fill block colour for the press effect. */
  press: string;
  /** The RBI specimen scan, from public/currency (see scripts/prepare-assets.mjs). */
  img: string;
  /** Relative drawn size for coins — the ₹1 is smallest, as in real coins. */
  scale: number;
  /**
   * Level from which this appears in the till. The four notes and four coins
   * from the supplied mockup are there from the start; ₹200, ₹500 and the ₹20
   * coin arrive with the larger targets.
   */
  minLevel: number;
}

/**
 * Every denomination in the till, largest first.
 *
 * Each renders as the real RBI specimen scan from "Note Assets", framed in the
 * flat charcoal border the mockup uses. `face` is the frame fill behind the
 * scan, sampled from the note itself, so the till stays colour-coded the way the
 * mockup intended even though the money is now photographic.
 *
 * Note ₹10 exists twice, as a note and as a coin — deliberately. It is the one
 * denomination a child meets in both forms, and telling them apart is part of
 * the lesson. They are interchangeable when totalling.
 */
export const NOTES: Denomination[] = [
  {
    id: 'n500', kind: 'note', value: 500, label: '₹500', spoken: '500 rupee note',
    face: '#c9cba6', press: '#212121', img: '/currency/note-500.webp', scale: 1, minLevel: CONFIG.extraDenominationsFromLevel,
  },
  {
    id: 'n200', kind: 'note', value: 200, label: '₹200', spoken: '200 rupee note',
    face: '#ffcf8f', press: '#212121', img: '/currency/note-200.webp', scale: 1, minLevel: CONFIG.extraDenominationsFromLevel,
  },
  {
    id: 'n100', kind: 'note', value: 100, label: '₹100', spoken: '100 rupee note',
    face: '#d1c4e9', press: '#212121', img: '/currency/note-100.webp', scale: 1, minLevel: 1,
  },
  {
    id: 'n50', kind: 'note', value: 50, label: '₹50', spoken: '50 rupee note',
    face: '#bbdefb', press: '#212121', img: '/currency/note-50.webp', scale: 1, minLevel: 1,
  },
  {
    id: 'n20', kind: 'note', value: 20, label: '₹20', spoken: '20 rupee note',
    face: '#c8e6c9', press: '#212121', img: '/currency/note-20.webp', scale: 1, minLevel: 1,
  },
  {
    id: 'n10', kind: 'note', value: 10, label: '₹10', spoken: '10 rupee note',
    face: '#ffe0b2', press: '#212121', img: '/currency/note-10.webp', scale: 1, minLevel: 1,
  },
];

export const COINS: Denomination[] = [
  {
    id: 'c20', kind: 'coin', value: 20, label: '20', spoken: '20 rupee coin',
    face: '#f6dfa8', press: '#b3902f', img: '/currency/coin-20.webp', scale: 1, minLevel: CONFIG.extraDenominationsFromLevel,
  },
  {
    id: 'c10', kind: 'coin', value: 10, label: '10', spoken: '10 rupee coin',
    face: '#f0e2b8', press: '#b3902f', img: '/currency/coin-10.webp', scale: 0.97, minLevel: 1,
  },
  {
    id: 'c5', kind: 'coin', value: 5, label: '5', spoken: '5 rupee coin',
    face: '#e2e5e7', press: '#78909c', img: '/currency/coin-5.webp', scale: 0.92, minLevel: 1,
  },
  {
    id: 'c2', kind: 'coin', value: 2, label: '2', spoken: '2 rupee coin',
    face: '#e2e5e7', press: '#78909c', img: '/currency/coin-2.webp', scale: 0.86, minLevel: 1,
  },
  {
    id: 'c1', kind: 'coin', value: 1, label: '1', spoken: '1 rupee coin',
    face: '#e2e5e7', press: '#78909c', img: '/currency/coin-1.webp', scale: 0.8, minLevel: 1,
  },
];

/**
 * The notes and coins in the till at a given level, largest first.
 *
 * Gated because the till is the tightest part of the layout: eleven slots at
 * 64px minimum do not fit across a 667px-wide phone in one row, and the four
 * plus four from the mockup is also simply less to scan for a six-year-old on
 * level 1. See CONFIG.extraDenominationsFromLevel.
 */
export function notesForLevel(level: number): Denomination[] {
  return NOTES.filter((d) => level >= d.minLevel);
}

export function coinsForLevel(level: number): Denomination[] {
  return COINS.filter((d) => level >= d.minLevel);
}

export const ALL_DENOMINATIONS = [...NOTES, ...COINS];

export const BY_ID: Record<string, Denomination> = ALL_DENOMINATIONS.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<string, Denomination>
);

/**
 * Distinct values available at a level, descending. ₹10 appears once even though
 * it has two forms.
 *
 * Level-aware on purpose. Counting against every denomination regardless of
 * level would let a widened level table generate a target that looks cheap —
 * ₹200 in "one item" — while the ₹200 note is not actually in the till yet,
 * making it unreachable. Omit `level` to mean "everything".
 */
function valuesForLevel(level?: number): number[] {
  const pool =
    level === undefined
      ? ALL_DENOMINATIONS
      : ALL_DENOMINATIONS.filter((d) => level >= d.minLevel);
  return Array.from(new Set(pool.map((d) => d.value))).sort((a, b) => b - a);
}

/**
 * Fewest items that can make `amount` from the denominations available at `level`.
 *
 * Greedy is genuinely optimal here, not just a good guess: {1,2,5,10,20,50,100,
 * 200,500} is the standard 1-2-5 series and is canonical, so taking the largest
 * note that fits never costs you. That would not hold for an arbitrary set (the
 * classic {1,3,4} counterexample), which is why it is worth stating rather than
 * assuming — and it stays true for every level-restricted subset here, since
 * each is itself a prefix of the same 1-2-5 series.
 */
export function minItemsFor(amount: number, level?: number): number {
  let left = amount;
  let count = 0;
  for (const v of valuesForLevel(level)) {
    while (left >= v) {
      left -= v;
      count++;
    }
  }
  return count;
}

/** One optimal answer — handy for a hint, and for reasoning about difficulty. */
export function optimalBreakdown(
  amount: number,
  level?: number
): { value: number; count: number }[] {
  let left = amount;
  const out: { value: number; count: number }[] = [];
  for (const v of valuesForLevel(level)) {
    let n = 0;
    while (left >= v) {
      left -= v;
      n++;
    }
    if (n > 0) out.push({ value: v, count: n });
  }
  return out;
}

/**
 * A change amount for this level.
 *
 * Rejects anything needing more than CONFIG.maxItemsPerTarget items, and retries
 * on a bounded loop rather than while(true) — a bad config (say step 1 with a
 * tiny item cap) should degrade to a slightly-too-hard target, not hang the tab.
 */
export function makeTarget(level: number, previous?: number): number {
  const { step, min, max } = rulesForLevel(level);
  const lo = Math.ceil(min / step);
  const hi = Math.floor(max / step);

  let fallback = min;
  for (let attempt = 0; attempt < 60; attempt++) {
    const amount = (lo + Math.floor(Math.random() * (hi - lo + 1))) * step;
    if (amount === previous) continue; // never ask the same amount twice running
    fallback = amount;
    if (minItemsFor(amount, level) <= CONFIG.maxItemsPerTarget) return amount;
  }
  return fallback;
}

export function sumOf(denomIds: string[]): number {
  return denomIds.reduce((total, id) => total + (BY_ID[id]?.value ?? 0), 0);
}
