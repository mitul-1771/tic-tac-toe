import { CONFIG, rulesForLevel } from './config';
import { makeTarget, sumOf } from './currency';
import { CUSTOMERS, nextCustomerIndex } from './customers';

export type Phase = 'INTRO' | 'TUTORIAL' | 'PLAYING' | 'GAME_OVER';
/** Non-null only while the correct/wrong feedback plays. Locks input. */
export type Outcome = 'CORRECT' | 'WRONG' | null;

export interface TrayItem {
  /** Stable per placement, so two ₹10 coins in the tray stay distinguishable. */
  uid: number;
  denomId: string;
}

export interface GameState {
  phase: Phase;
  level: number;
  score: number;
  lives: number;
  customersServed: number;
  clearedThisLevel: number;
  /** The change this customer is owed. */
  target: number;
  tray: TrayItem[];
  customerIndex: number;
  outcome: Outcome;
  /** Bumped for every customer. The countdown restarts on a change. */
  roundId: number;
  showLevelBanner: boolean;
  paused: boolean;
  nextUid: number;
}

export type Action =
  | { type: 'SHOW_TUTORIAL' }
  | { type: 'START_GAME' }
  | { type: 'GO_INTRO' }
  | { type: 'ADD'; denomId: string }
  | { type: 'REMOVE'; uid: number }
  | { type: 'CLEAR_TRAY' }
  | { type: 'SUBMIT' }
  | { type: 'TIMEOUT' }
  | { type: 'ADVANCE' }
  | { type: 'DISMISS_BANNER' }
  | { type: 'TOGGLE_PAUSE' };

export const initialState: GameState = {
  phase: 'INTRO',
  level: 1,
  score: 0,
  lives: CONFIG.livesAtStart,
  customersServed: 0,
  clearedThisLevel: 0,
  target: 0,
  tray: [],
  customerIndex: 0,
  outcome: null,
  roundId: 0,
  showLevelBanner: false,
  paused: false,
  nextUid: 1,
};

/** True when the player may touch the till. */
export function inputOpen(s: GameState): boolean {
  return s.phase === 'PLAYING' && s.outcome === null && !s.paused && !s.showLevelBanner;
}

/** Seconds on the clock for the current customer. */
export function secondsForRound(s: GameState): number {
  return rulesForLevel(s.level).seconds;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SHOW_TUTORIAL':
      return { ...initialState, phase: 'TUTORIAL' };

    case 'START_GAME': {
      const level = 1;
      return {
        ...initialState,
        phase: 'PLAYING',
        level,
        target: makeTarget(level),
        customerIndex: Math.floor(Math.random() * CUSTOMERS.length),
        roundId: 1,
      };
    }

    case 'GO_INTRO':
      return { ...initialState };

    case 'ADD': {
      if (!inputOpen(state)) return state;
      if (state.tray.length >= CONFIG.maxTrayItems) return state;
      return {
        ...state,
        tray: [...state.tray, { uid: state.nextUid, denomId: action.denomId }],
        nextUid: state.nextUid + 1,
      };
    }

    case 'REMOVE': {
      if (!inputOpen(state)) return state;
      return { ...state, tray: state.tray.filter((t) => t.uid !== action.uid) };
    }

    case 'CLEAR_TRAY':
      if (!inputOpen(state)) return state;
      return { ...state, tray: [] };

    case 'SUBMIT': {
      if (!inputOpen(state)) return state;
      // An empty tray is not a submission. The Done button is disabled in that
      // state anyway; this guards the keyboard path so a stray Enter cannot
      // cost a life before the child has done anything.
      if (state.tray.length === 0) return state;

      const correct = sumOf(state.tray.map((t) => t.denomId)) === state.target;
      if (correct) {
        return {
          ...state,
          outcome: 'CORRECT',
          score: state.score + CONFIG.pointsPerCustomer,
          customersServed: state.customersServed + 1,
          clearedThisLevel: state.clearedThisLevel + 1,
        };
      }
      return { ...state, outcome: 'WRONG', lives: state.lives - 1 };
    }

    case 'TIMEOUT': {
      // Same penalty as a wrong total, per the brief.
      if (state.phase !== 'PLAYING' || state.outcome !== null) return state;
      if (state.paused || state.showLevelBanner) return state;
      return { ...state, outcome: 'WRONG', lives: state.lives - 1 };
    }

    case 'ADVANCE': {
      // Fires once the feedback animation has had its moment.
      if (state.outcome === null) return state;
      if (state.lives <= 0) {
        return { ...state, phase: 'GAME_OVER', outcome: null, tray: [] };
      }
      const levelUp = state.clearedThisLevel >= CONFIG.customersPerLevel;
      const level = levelUp ? state.level + 1 : state.level;
      return {
        ...state,
        level,
        clearedThisLevel: levelUp ? 0 : state.clearedThisLevel,
        target: makeTarget(level, state.target),
        tray: [],
        customerIndex: nextCustomerIndex(state.customerIndex),
        outcome: null,
        roundId: state.roundId + 1,
        showLevelBanner: levelUp,
      };
    }

    case 'DISMISS_BANNER':
      return state.showLevelBanner ? { ...state, showLevelBanner: false } : state;

    case 'TOGGLE_PAUSE':
      if (state.phase !== 'PLAYING' || state.outcome !== null) return state;
      return { ...state, paused: !state.paused };

    default:
      return state;
  }
}
