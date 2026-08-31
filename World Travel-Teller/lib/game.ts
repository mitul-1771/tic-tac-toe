import { CONFIG } from './config';
import { COUNTRIES, TRAVELLERS, pickRandom, type Country } from './countries';

export type Phase = 'START' | 'TUTORIAL' | 'PLAYING' | 'GAME_OVER';

export interface GameState {
  phase: Phase;
  score: number;
  /** The country being asked about. */
  country: Country;
  /** Index into TRAVELLERS for the animal currently at the counter. */
  travellerIndex: number;
  /**
   * True while the answered traveller walks off left. Input is locked so one
   * traveller cannot be scored twice, and the swap happens when it ends.
   */
  departing: boolean;
  /**
   * Bumped per traveller. Keys the character element so the arrival animation
   * replays, and resets nothing else.
   */
  roundId: number;
  /**
   * Bumped on every wrong answer. Keys the shake and the red wash so they
   * restart even when the player taps the same wrong key twice in a row —
   * re-rendering the same class would not retrigger the animation.
   */
  wrongTick: number;
  /** The key just tapped wrongly, so it can flash. Cleared on the next answer. */
  lastWrongId: string | null;
  /** True while the pause overlay is up. The clock stops with it. */
  paused: boolean;
}

export type Action =
  | { type: 'SHOW_TUTORIAL' }
  | { type: 'START_GAME' }
  | { type: 'GO_START' }
  | { type: 'CORRECT' }
  | { type: 'WRONG'; currencyId: string }
  | { type: 'NEXT_TRAVELLER' }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'TIME_UP' };

/**
 * The opening country and traveller are fixed rather than random so that the
 * server-rendered markup matches the first client render — picking randomly here
 * would be a hydration mismatch. START_GAME randomises for real.
 */
export const initialState: GameState = {
  phase: 'START',
  score: 0,
  country: COUNTRIES[0],
  travellerIndex: 0,
  departing: false,
  roundId: 0,
  wrongTick: 0,
  lastWrongId: null,
  paused: false,
};

/** True when the currency keys should respond. */
export function inputOpen(s: GameState): boolean {
  return s.phase === 'PLAYING' && !s.departing && !s.paused;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SHOW_TUTORIAL':
      return { ...initialState, phase: 'TUTORIAL' };

    case 'START_GAME':
      return {
        ...initialState,
        phase: 'PLAYING',
        country: pickRandom(COUNTRIES),
        travellerIndex: Math.floor(Math.random() * TRAVELLERS.length),
        roundId: 1,
      };

    case 'GO_START':
      return { ...initialState };

    case 'CORRECT': {
      if (!inputOpen(state)) return state;
      // Score immediately, walk the traveller off, and let the component
      // dispatch NEXT_TRAVELLER when the exit animation has run.
      return {
        ...state,
        score: state.score + CONFIG.pointsPerCorrect,
        departing: true,
        lastWrongId: null,
      };
    }

    case 'WRONG': {
      if (!inputOpen(state)) return state;
      // No score change and no lock: the brief wants the player to guess again
      // immediately, with the clock still running.
      return {
        ...state,
        wrongTick: state.wrongTick + 1,
        lastWrongId: action.currencyId,
      };
    }

    case 'NEXT_TRAVELLER': {
      if (!state.departing) return state;
      const nextIndex = nextTravellerIndex(state.travellerIndex);
      return {
        ...state,
        country: pickRandom(COUNTRIES, state.country.id),
        travellerIndex: nextIndex,
        departing: false,
        roundId: state.roundId + 1,
        lastWrongId: null,
      };
    }

    case 'TOGGLE_PAUSE':
      // Mid-departure is the one moment pausing would strand a traveller
      // half-way across the frame, so it is refused there.
      if (state.phase !== 'PLAYING' || state.departing) return state;
      return { ...state, paused: !state.paused };

    case 'TIME_UP':
      // Freeze instantly. `departing` is cleared so a traveller caught
      // mid-walk-off does not stay stuck half-way across the game-over screen.
      if (state.phase !== 'PLAYING') return state;
      return { ...state, phase: 'GAME_OVER', departing: false };

    default:
      return state;
  }
}

function nextTravellerIndex(current: number): number {
  if (TRAVELLERS.length < 2) return 0;
  let i = current;
  while (i === current) i = Math.floor(Math.random() * TRAVELLERS.length);
  return i;
}
