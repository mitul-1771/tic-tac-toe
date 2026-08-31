/**
 * Indian currency currently in circulation.
 *
 * Colours and relative sizes follow the real thing (Mahatma Gandhi New Series
 * notes, and the current coin set) so a child is learning to recognise actual
 * money rather than just matching numerals:
 *
 *   ₹10  chocolate brown      ₹100 lavender
 *   ₹20  greenish yellow      ₹200 bright yellow
 *   ₹50  fluorescent blue     ₹500 stone grey
 *
 * Real notes get wider as they get more valuable (₹10 is 123mm, ₹500 is 150mm),
 * so widths below are scaled from those measurements. Coins are sized by their
 * real diameters, with ₹10 and ₹20 bimetallic (two-tone ring).
 *
 * `hitScale` never applies to the hitbox — CONFIG.minHitboxPx guarantees every
 * item is at least 80×80 clickable regardless of how small it is drawn.
 */

import rs10 from '../assets/notes/rs10.jpg';
import rs20 from '../assets/notes/rs20.jpg';
import rs50 from '../assets/notes/rs50.jpg';
import rs100 from '../assets/notes/rs100.jpg';
import rs200 from '../assets/notes/rs200.jpg';
import rs500 from '../assets/notes/rs500.jpg';
import rs2000 from '../assets/notes/rs2000.jpg';
import coin1 from '../assets/coins/coin1.png';
import coin2 from '../assets/coins/coin2.png';
import coin5 from '../assets/coins/coin5.png';
import coin10 from '../assets/coins/coin10.png';
import coin20 from '../assets/coins/coin20.png';

/**
 * Notes with an `img` render as the real RBI specimen scan; the rest fall back
 * to the CSS artwork below. To add another, drop the file in
 * src/assets/notes/, import it, and add `img` + `h` + `aspect` to that entry —
 * nothing else needs to change.
 */
export const NOTES = [
  {
    id: 'n10',
    kind: 'note',
    value: 10,
    label: '₹10',
    spoken: '₹10 note',
    face: '#a97e58',
    faceTo: '#c49a72',
    edge: '#6f4f33',
    ink: '#4a3218',
    img: rs10,
    aspect: 2.33,
    h: 88,
    w: 205,
  },
  {
    id: 'n20',
    kind: 'note',
    value: 20,
    label: '₹20',
    spoken: '₹20 note',
    face: '#c3cf5a',
    faceTo: '#dbe47f',
    edge: '#8b9433',
    ink: '#54591a',
    img: rs20,
    aspect: 2.08,
    h: 90,
    w: 187,
  },
  {
    id: 'n50',
    kind: 'note',
    value: 50,
    label: '₹50',
    spoken: '₹50 note',
    face: '#6fc4de',
    faceTo: '#9adcef',
    edge: '#2b7f9c',
    ink: '#12495c',
    img: rs50,
    aspect: 2.36,
    h: 92,
    w: 217, // h x aspect, kept explicit so layout maths stays simple
  },
  {
    id: 'n100',
    kind: 'note',
    value: 100,
    label: '₹100',
    spoken: '₹100 note',
    face: '#b3a4d4',
    faceTo: '#cfc4e6',
    edge: '#6d5c96',
    ink: '#3b2f61',
    img: rs100,
    aspect: 2.17,
    h: 94,
    w: 204,
  },
  {
    id: 'n200',
    kind: 'note',
    value: 200,
    label: '₹200',
    spoken: '₹200 note',
    face: '#f2b444',
    faceTo: '#f8cd7a',
    edge: '#b47c14',
    ink: '#704c05',
    img: rs200,
    aspect: 2.35,
    h: 95,
    w: 223,
  },
  {
    id: 'n500',
    kind: 'note',
    value: 500,
    label: '₹500',
    spoken: '₹500 note',
    face: '#a8a29a',
    faceTo: '#c6c1ba',
    edge: '#6b665f',
    ink: '#3b3833',
    img: rs500,
    aspect: 2.39,
    h: 97,
    w: 232,
  },
  {
    id: 'n2000',
    kind: 'note',
    value: 2000,
    label: '₹2000',
    spoken: '₹2000 note',
    face: '#d9a3d0',
    faceTo: '#ebc6e4',
    edge: '#8f5c88',
    ink: '#4e2f4a',
    img: rs2000,
    aspect: 2.55,
    h: 100,
    w: 255,
    // Withdrawn from circulation in May 2023 — see NOTE in promptPoolForLevel.
    withdrawn: true,
  },
];

export const COINS = [
  {
    id: 'c1',
    kind: 'coin',
    value: 1,
    label: '₹1',
    spoken: '₹1 coin',
    face: '#cfd4d8',
    faceTo: '#f0f3f5',
    edge: '#9aa1a8',
    ink: '#4a5157',
    d: 97, // real Ø 21.93mm — smallest, but hitbox is still ≥80
    img: coin1,
    aspect: 1.02,
  },
  {
    id: 'c2',
    kind: 'coin',
    value: 2,
    label: '₹2',
    spoken: '₹2 coin',
    face: '#cfd4d8',
    faceTo: '#f0f3f5',
    edge: '#9aa1a8',
    ink: '#4a5157',
    d: 104,
    img: coin2,
    aspect: 1.0,
  },
  {
    id: 'c5',
    kind: 'coin',
    value: 5,
    label: '₹5',
    spoken: '₹5 coin',
    face: '#e0c98d',
    faceTo: '#f5e6bd',
    edge: '#a88b45',
    ink: '#6b551c',
    d: 111,
    img: coin5,
    aspect: 1.0,
  },
  {
    id: 'c10',
    kind: 'coin',
    value: 10,
    label: '₹10',
    spoken: '₹10 coin',
    face: '#d9dde0',
    faceTo: '#f2f5f7',
    edge: '#9aa1a8',
    ink: '#4a5157',
    d: 116,
    ring: '#e6c479', // bimetallic: brass outer ring
    ringEdge: '#b3902f',
    img: coin10,
    aspect: 1.0,
  },
  {
    id: 'c20',
    kind: 'coin',
    value: 20,
    label: '₹20',
    spoken: '₹20 coin',
    face: '#e6c479',
    faceTo: '#f6dfa8',
    edge: '#b3902f',
    ink: '#6b551c',
    d: 118,
    ring: '#d9dde0', // bimetallic the other way round
    ringEdge: '#9aa1a8',
    sides: 12, // the ₹20 is 12-sided
    img: coin20,
    aspect: 1.04,
  },
];

export const ALL_ITEMS = [...NOTES, ...COINS];

/** Look up by id. */
export const BY_ID = ALL_ITEMS.reduce((acc, it) => {
  acc[it.id] = it;
  return acc;
}, {});

/**
 * Which denominations can be *asked for* at a given level.
 * Early levels stay in easy territory; later levels bring in the
 * coin-vs-note traps (₹10 and ₹20 exist as both) and the big notes.
 */
/**
 * Set to false to drop the ₹2000 note from the game entirely. It is still legal
 * tender but was withdrawn from circulation in May 2023, so a child today will
 * essentially never handle one.
 */
export const INCLUDE_WITHDRAWN = false;

/** Every id the game may use, honouring INCLUDE_WITHDRAWN. */
export const PLAYABLE_IDS = ALL_ITEMS.filter((i) => INCLUDE_WITHDRAWN || !i.withdrawn).map(
  (i) => i.id
);

export function promptPoolForLevel(level) {
  if (level <= 1) return ['n10', 'n20', 'n50', 'c1', 'c2', 'c5'];
  if (level === 2) return ['n10', 'n20', 'n50', 'n100', 'c5', 'c10'];
  if (level === 3) return ['n20', 'n50', 'n100', 'n200', 'c10', 'c20'];
  if (level === 4) return ['n20', 'n50', 'n100', 'n200', 'n500', 'c10', 'c20'];
  return PLAYABLE_IDS; // level 5+: everything, including ₹2000 if enabled
}

/** Random id from an array, optionally excluding one. */
export function pickRandom(ids, exclude) {
  const pool = exclude ? ids.filter((i) => i !== exclude) : ids;
  return pool[Math.floor(Math.random() * pool.length)];
}
