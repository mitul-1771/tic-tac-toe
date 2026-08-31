/**
 * The country → currency dictionary, and the six currency keys on the desk.
 *
 * These two lists are deliberately linked by `currencyId`: every country must
 * point at a key that exists, and every key should be reachable from at least
 * one country or it is dead weight on the desk. `assertDictionaryIsSound()`
 * below checks both, and is called once at module load.
 */

export interface Currency {
  id: string;
  /** The glyph on the key. */
  symbol: string;
  /** Spoken name, used in the aria-label and the answer feedback. */
  name: string;
  /** Key fill. Tailwind token values from the mockup's six buttons. */
  fill: string;
}

export interface Country {
  id: string;
  /** Reads naturally mid-sentence in the speech bubble: "traveling to the USA". */
  name: string;
  /**
   * Short form for the boarding pass, which has a fixed-width stub. "the USA"
   * wrapped onto two lines there and shunted the gate and barcode out of the
   * card, so the pass gets its own shorter label rather than a smaller font.
   */
  shortName: string;
  flag: string;
  currencyId: string;
}

/** Order matches the mockup's desk, left to right. */
export const CURRENCIES: Currency[] = [
  { id: 'usd', symbol: '$', name: 'Dollar', fill: '#77c2ff' },
  { id: 'jpy', symbol: '¥', name: 'Yen', fill: '#e67e22' },
  { id: 'eur', symbol: '€', name: 'Euro', fill: '#ff6855' },
  { id: 'gbp', symbol: '£', name: 'Pound', fill: '#ffdcc5' },
  { id: 'inr', symbol: '₹', name: 'Rupee', fill: '#92ccff' },
  { id: 'thb', symbol: '฿', name: 'Baht', fill: '#ffb4a9' },
];

export const COUNTRIES: Country[] = [
  { id: 'japan', name: 'Japan', shortName: 'Japan', flag: '🇯🇵', currencyId: 'jpy' },
  { id: 'thailand', name: 'Thailand', shortName: 'Thailand', flag: '🇹🇭', currencyId: 'thb' },
  { id: 'usa', name: 'the USA', shortName: 'USA', flag: '🇺🇸', currencyId: 'usd' },
  { id: 'uk', name: 'the UK', shortName: 'UK', flag: '🇬🇧', currencyId: 'gbp' },
  { id: 'india', name: 'India', shortName: 'India', flag: '🇮🇳', currencyId: 'inr' },
  { id: 'europe', name: 'Europe', shortName: 'Europe', flag: '🇪🇺', currencyId: 'eur' },
];

export const CURRENCY_BY_ID: Record<string, Currency> = CURRENCIES.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<string, Currency>
);

/**
 * Gebby's friends, who play the travellers. Independent of the country — the
 * brief asks for a random character each time, so a penguin may well be flying
 * to India.
 */
export const TRAVELLERS = [
  { id: 'rabbit', src: '/friends/rabbit.webp', alt: 'A rabbit traveller' },
  { id: 'fox', src: '/friends/fox.webp', alt: 'A fox traveller' },
  { id: 'lion', src: '/friends/lion.webp', alt: 'A lion traveller' },
  { id: 'monkey', src: '/friends/monkey.webp', alt: 'A monkey traveller' },
  { id: 'penguin', src: '/friends/penguin.webp', alt: 'A penguin traveller' },
  { id: 'elephant', src: '/friends/elephant.webp', alt: 'An elephant traveller' },
];

/**
 * Fails loudly at import time rather than producing an unanswerable prompt at
 * runtime. A country pointing at a missing key would put a question on screen
 * with no correct button anywhere on the desk — a bug a child would experience
 * as the game being broken, and which no amount of play-testing would explain.
 */
function assertDictionaryIsSound(): void {
  const orphans = COUNTRIES.filter((c) => !CURRENCY_BY_ID[c.currencyId]);
  if (orphans.length) {
    throw new Error(
      `Countries reference currencies with no key on the desk: ${orphans
        .map((c) => `${c.name}→${c.currencyId}`)
        .join(', ')}`
    );
  }
  const used = new Set(COUNTRIES.map((c) => c.currencyId));
  const unused = CURRENCIES.filter((c) => !used.has(c.id));
  if (unused.length) {
    // Not fatal — an extra key is a harmless distractor — but it is almost
    // always an oversight, so make it visible.
    console.warn(
      `[countries] Currency keys no country asks for: ${unused.map((c) => c.name).join(', ')}`
    );
  }
}

assertDictionaryIsSound();

/** Random pick from a list, never the item passed as `exclude`. */
export function pickRandom<T extends { id: string }>(items: T[], exclude?: string): T {
  const pool = exclude ? items.filter((i) => i.id !== exclude) : items;
  const from = pool.length ? pool : items;
  return from[Math.floor(Math.random() * from.length)];
}
