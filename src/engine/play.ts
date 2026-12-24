import { AuctionState, applyCall, createAuction } from './auction';
import { resolveContract } from './contract';
import { calculateScore } from './scoring';
import { determineTrickWinner, getLegalCards, isCardPlayLegal } from './trick';
import {
  Call,
  Card,
  Contract,
  Deal,
  GamePhase,
  Hands,
  nextSeat,
  Partnership,
  partnershipOf,
  ScoreResult,
  Seat,
  Trick,
} from './types';

export interface PlayState {
  deal: Deal;
  phase: GamePhase;
  auction: AuctionState;
  contract: Contract | null;
  remainingHands: Hands;
  tricks: Trick[];
  currentTrick: Trick | null;
  currentTurn: Seat;
  dummyRevealed: boolean;
  tricksWon: Record<Partnership, number>;
  score: ScoreResult | null;
}

export interface GameSnapshot {
  deal: Deal;
  auctionCalls: Call[];
  playedCards: { seat: Seat; cardId: string }[];
}

function cloneHands(hands: Hands): Hands {
  return {
    N: [...hands.N],
    E: [...hands.E],
    S: [...hands.S],
    W: [...hands.W],
  };
}

export function createGame(deal: Deal): PlayState {
  const auction = createAuction(deal.dealer);
  return {
    deal,
    phase: 'AUCTION',
    auction,
    contract: null,
    remainingHands: cloneHands(deal.hands),
    tricks: [],
    currentTrick: null,
    currentTurn: deal.dealer,
    dummyRevealed: false,
    tricksWon: { NS: 0, EW: 0 },
    score: null,
  };
}

export function createPlayFromContract(deal: Deal, contract: Contract, auction?: AuctionState): PlayState {
  const resolvedAuction = auction ?? createAuction(deal.dealer);
  const firstTrick: Trick = {
    number: 1,
    leader: contract.openingLeader,
    plays: [],
    winner: null,
  };
  return {
    deal,
    phase: 'PLAY',
    auction: resolvedAuction,
    contract,
    remainingHands: cloneHands(deal.hands),
    tricks: [],
    currentTrick: firstTrick,
    currentTurn: contract.openingLeader,
    dummyRevealed: false,
    tricksWon: { NS: 0, EW: 0 },
    score: null,
  };
}

export function makeBid(state: PlayState, call: Call, explanation?: string): PlayState {
  if (state.phase !== 'AUCTION') {
    throw new Error('Cannot bid outside AUCTION phase');
  }
  const nextAuction = applyCall(state.auction, call, explanation);

  if (!nextAuction.isComplete) {
    return {
      ...state,
      auction: nextAuction,
      currentTurn: nextAuction.currentSeat,
    };
  }

  if (nextAuction.isPassedOut) {
    return {
      ...state,
      phase: 'PASSED_OUT',
      auction: nextAuction,
      contract: null,
      score: {
        contractText: 'Pass Out（四家不叫流局）',
        made: true,
        tricksTaken: 0,
        targetTricks: 0,
        delta: 0,
        declarerPoints: 0,
        nsScore: 0,
        ewScore: 0,
        breakdown: [{ label: '流局', formula: '无人开叫，本副计0分', points: 0 }],
      },
    };
  }

  const contract = resolveContract(nextAuction);
  if (!contract) {
    throw new Error('Failed to resolve contract from completed auction');
  }

  const firstTrick: Trick = {
    number: 1,
    leader: contract.openingLeader,
    plays: [],
    winner: null,
  };

  return {
    ...state,
    phase: 'PLAY',
    auction: nextAuction,
    contract,
    currentTrick: firstTrick,
    currentTurn: contract.openingLeader,
    dummyRevealed: false,
  };
}

export function getLegalPlaysForCurrentTurn(state: PlayState): Card[] {
  if (state.phase !== 'PLAY' || !state.currentTrick) return [];
  return getLegalCards(state.remainingHands[state.currentTurn], state.currentTrick);
}

/**
 * Returns which seat actually controls the decision for `seat` during PLAY.
 * When it is Dummy's turn, Declarer controls Dummy's cards!
 */
export function getControllingSeat(state: PlayState, seat: Seat = state.currentTurn): Seat {
  if (state.phase === 'PLAY' && state.contract && seat === state.contract.dummy) {
    return state.contract.declarer;
  }
  return seat;
}

export function playCard(state: PlayState, card: Card): PlayState {
  if (state.phase !== 'PLAY' || !state.contract || !state.currentTrick) {
    throw new Error('Cannot play a card outside PLAY phase');
  }

  const seat = state.currentTurn;
  const hand = state.remainingHands[seat];
  const legality = isCardPlayLegal(hand, card, state.currentTrick);
  if (!legality.legal) {
    throw new Error(legality.reason ?? 'Illegal card play');
  }

  const nextRemaining: Hands = {
    ...state.remainingHands,
    [seat]: hand.filter((c) => c.id !== card.id),
  };

  const updatedPlays = [...state.currentTrick.plays, { seat, card }];
  // Dummy is revealed right after the opening lead (trick 1, play 1)
  const dummyRevealed = state.dummyRevealed || (state.currentTrick.number === 1 && updatedPlays.length >= 1);

  if (updatedPlays.length < 4) {
    return {
      ...state,
      remainingHands: nextRemaining,
      currentTrick: {
        ...state.currentTrick,
        plays: updatedPlays,
      },
      currentTurn: nextSeat(seat),
      dummyRevealed,
    };
  }

  // Complete trick
  const winner = determineTrickWinner(updatedPlays, state.contract.strain);
  const completedTrick: Trick = {
    ...state.currentTrick,
    plays: updatedPlays,
    winner,
  };
  const nextTricks = [...state.tricks, completedTrick];
  const winSide = partnershipOf(winner);
  const nextTricksWon: Record<Partnership, number> = {
    ...state.tricksWon,
    [winSide]: state.tricksWon[winSide] + 1,
  };

  if (nextTricks.length === 13) {
    const declarerTricks = nextTricksWon[state.contract.partnership];
    const score = calculateScore(state.contract, declarerTricks, state.deal.vulnerability);
    return {
      ...state,
      phase: 'COMPLETE',
      remainingHands: nextRemaining,
      tricks: nextTricks,
      currentTrick: null,
      currentTurn: winner,
      dummyRevealed: true,
      tricksWon: nextTricksWon,
      score,
    };
  }

  const nextTrick: Trick = {
    number: nextTricks.length + 1,
    leader: winner,
    plays: [],
    winner: null,
  };

  return {
    ...state,
    remainingHands: nextRemaining,
    tricks: nextTricks,
    currentTrick: nextTrick,
    currentTurn: winner,
    dummyRevealed,
    tricksWon: nextTricksWon,
  };
}

export function exportSnapshot(state: PlayState): GameSnapshot {
  const playedCards: { seat: Seat; cardId: string }[] = [];
  for (const trick of state.tricks) {
    for (const p of trick.plays) {
      playedCards.push({ seat: p.seat, cardId: p.card.id });
    }
  }
  if (state.currentTrick) {
    for (const p of state.currentTrick.plays) {
      playedCards.push({ seat: p.seat, cardId: p.card.id });
    }
  }
  return {
    deal: state.deal,
    auctionCalls: state.auction.entries.map((e) => e.call),
    playedCards,
  };
}

export function restoreFromSnapshot(snapshot: GameSnapshot): PlayState {
  let state = createGame(snapshot.deal);
  for (const call of snapshot.auctionCalls) {
    state = makeBid(state, call);
  }
  for (const play of snapshot.playedCards) {
    const hand = state.remainingHands[play.seat];
    const card = hand.find((c) => c.id === play.cardId);
    if (!card) {
      throw new Error(`Snapshot card ${play.cardId} not found in seat ${play.seat}`);
    }
    state = playCard(state, card);
  }
  return state;
}

/**
 * Reconstruct the game state up to a specific step index (for undo or replay).
 * stepIndex counts total actions: auction entries first, then individual played cards.
 */
export function rewindState(state: PlayState, targetTotalActions: number): PlayState {
  const snap = exportSnapshot(state);
  const clamped = Math.max(0, targetTotalActions);
  const auctionCount = Math.min(clamped, snap.auctionCalls.length);
  const playCount = Math.max(0, clamped - snap.auctionCalls.length);
  return restoreFromSnapshot({
    deal: snap.deal,
    auctionCalls: snap.auctionCalls.slice(0, auctionCount),
    playedCards: snap.playedCards.slice(0, playCount),
  });
}

export function getTotalActionCount(state: PlayState): number {
  const completedPlayCount = state.tricks.length * 4;
  const activePlayCount = state.currentTrick ? state.currentTrick.plays.length : 0;
  return state.auction.entries.length + completedPlayCount + activePlayCount;
}
