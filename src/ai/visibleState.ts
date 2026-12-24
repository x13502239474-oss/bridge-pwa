import {
  AuctionEntry,
  Call,
  Card,
  Contract,
  GamePhase,
  getControllingSeat,
  getLegalCalls,
  getLegalPlaysForCurrentTurn,
  PlayState,
  Seat,
  Trick,
  Vulnerability,
} from '../engine';

/**
 * Strictly filtered view of a game state containing ONLY information
 * legally visible to the acting/controlling seat.
 * Hidden hands are NEVER included in this structure.
 */
export interface VisibleGameState {
  phase: GamePhase;
  dealer: Seat;
  vulnerability: Vulnerability;
  actingSeat: Seat;
  controllingSeat: Seat;
  ownHand: Card[];
  /** Non-null only when dummy is legally revealed (after opening lead) or when actingSeat === dummy controlled by declarer */
  dummyHand: Card[] | null;
  dummySeat: Seat | null;
  auctionEntries: AuctionEntry[];
  contract: Contract | null;
  completedTricks: Trick[];
  currentTrick: Trick | null;
  legalCalls: Call[];
  legalCards: Card[];
}

export function buildVisibleState(state: PlayState): VisibleGameState {
  const actingSeat = state.currentTurn;
  const controllingSeat = getControllingSeat(state, actingSeat);
  const ownHand = [...state.remainingHands[controllingSeat]];

  let dummyHand: Card[] | null = null;
  const dummySeat = state.contract ? state.contract.dummy : null;

  if (state.contract && state.dummyRevealed) {
    dummyHand = [...state.remainingHands[state.contract.dummy]];
  }

  return {
    phase: state.phase,
    dealer: state.deal.dealer,
    vulnerability: state.deal.vulnerability,
    actingSeat,
    controllingSeat,
    ownHand,
    dummyHand,
    dummySeat,
    auctionEntries: state.auction.entries.map((e) => ({ ...e })),
    contract: state.contract ? { ...state.contract } : null,
    completedTricks: state.tricks.map((t) => ({
      ...t,
      plays: t.plays.map((p) => ({ ...p })),
    })),
    currentTrick: state.currentTrick
      ? {
          ...state.currentTrick,
          plays: state.currentTrick.plays.map((p) => ({ ...p })),
        }
      : null,
    legalCalls: state.phase === 'AUCTION' ? getLegalCalls(state.auction) : [],
    legalCards: state.phase === 'PLAY' ? getLegalPlaysForCurrentTurn(state) : [],
  };
}
