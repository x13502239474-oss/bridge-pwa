import { Card, PlayedCard, Seat, Strain, Suit, Trick } from './types';

export function getTrumpSuit(strain: Strain): Suit | null {
  return strain === 'NT' ? null : strain;
}

export function getLedSuit(trick: Trick): Suit | null {
  return trick.plays.length > 0 ? trick.plays[0].card.suit : null;
}

export function getLegalCards(hand: readonly Card[], trick: Trick): Card[] {
  const ledSuit = getLedSuit(trick);
  if (!ledSuit) {
    return [...hand];
  }
  const sameSuit = hand.filter((c) => c.suit === ledSuit);
  return sameSuit.length > 0 ? sameSuit : [...hand];
}

export function isCardPlayLegal(
  hand: readonly Card[],
  card: Card,
  trick: Trick
): { legal: boolean; reason?: string } {
  const inHand = hand.some((c) => c.id === card.id);
  if (!inHand) {
    return { legal: false, reason: '手牌中没有这张牌' };
  }
  const ledSuit = getLedSuit(trick);
  if (!ledSuit) {
    return { legal: true };
  }
  if (card.suit === ledSuit) {
    return { legal: true };
  }
  const hasLedSuit = hand.some((c) => c.suit === ledSuit);
  if (hasLedSuit) {
    return { legal: false, reason: '必须优先跟出首家所出花色（有同花色不能垫牌或将吃）' };
  }
  return { legal: true };
}

export function determineTrickWinner(plays: readonly PlayedCard[], strain: Strain): Seat {
  if (plays.length === 0) {
    throw new Error('Cannot determine winner of an empty trick');
  }
  const ledSuit = plays[0].card.suit;
  const trump = getTrumpSuit(strain);

  let winningPlay = plays[0];
  for (let i = 1; i < plays.length; i++) {
    const candidate = plays[i];
    if (beatsCard(candidate.card, winningPlay.card, ledSuit, trump)) {
      winningPlay = candidate;
    }
  }
  return winningPlay.seat;
}

export function beatsCard(
  candidate: Card,
  currentBest: Card,
  ledSuit: Suit,
  trump: Suit | null
): boolean {
  if (trump) {
    const candIsTrump = candidate.suit === trump;
    const bestIsTrump = currentBest.suit === trump;
    if (candIsTrump && !bestIsTrump) return true;
    if (!candIsTrump && bestIsTrump) return false;
    if (candIsTrump && bestIsTrump) return candidate.rank > currentBest.rank;
  }
  if (candidate.suit === ledSuit && currentBest.suit === ledSuit) {
    return candidate.rank > currentBest.rank;
  }
  return false;
}
