import { Card, HandEvaluation, Rank, Suit, SUITS_ALTERNATING, SUITS_DISPLAY } from './types';

export function cardHcp(rank: Rank): number {
  switch (rank) {
    case 14:
      return 4;
    case 13:
      return 3;
    case 12:
      return 2;
    case 11:
      return 1;
    default:
      return 0;
  }
}

export function calculateHcp(cards: readonly Card[]): number {
  return cards.reduce((sum, c) => sum + cardHcp(c.rank), 0);
}

export function countSuits(cards: readonly Card[]): Record<Suit, number> {
  const counts: Record<Suit, number> = { S: 0, H: 0, D: 0, C: 0 };
  for (const card of cards) {
    counts[card.suit]++;
  }
  return counts;
}

export function sortHand(cards: readonly Card[], alternatingColors = true): Card[] {
  const order = alternatingColors ? SUITS_ALTERNATING : SUITS_DISPLAY;
  return [...cards].sort((a, b) => {
    const suitDiff = order.indexOf(a.suit) - order.indexOf(b.suit);
    if (suitDiff !== 0) return suitDiff;
    return b.rank - a.rank;
  });
}

export function groupHandBySuit(cards: readonly Card[], order: readonly Suit[] = SUITS_DISPLAY): Record<Suit, Card[]> {
  const grouped: Record<Suit, Card[]> = { S: [], H: [], D: [], C: [] };
  for (const card of cards) {
    grouped[card.suit].push(card);
  }
  for (const s of order) {
    grouped[s].sort((a, b) => b.rank - a.rank);
  }
  return grouped;
}

export function evaluateHand(cards: readonly Card[]): HandEvaluation {
  const hcp = calculateHcp(cards);
  const suitCounts = countSuits(cards);
  const sortedCounts = (Object.values(suitCounts).sort((a, b) => b - a) as [
    number,
    number,
    number,
    number
  ]);
  const shapeString = sortedCounts.join('-');

  // Classic balanced shapes: 4-3-3-3, 4-4-3-2, 5-3-3-2
  const isBalanced =
    shapeString === '4-3-3-3' || shapeString === '4-4-3-2' || shapeString === '5-3-3-2';
  // Semi-balanced: 5-4-2-2 or 6-3-2-2
  const isSemiBalanced = isBalanced || shapeString === '5-4-2-2' || shapeString === '6-3-2-2';

  const maxLen = sortedCounts[0];
  const longestSuits = SUITS_DISPLAY.filter((s) => suitCounts[s] === maxLen);
  const shortSuits = SUITS_DISPLAY.filter((s) => suitCounts[s] <= 2).map((s) => ({
    suit: s,
    count: suitCounts[s],
  }));

  // Simple beginner-friendly length/shortage points: +1 for each card over 4 in a 5+ suit
  let distributionPoints = 0;
  for (const s of SUITS_DISPLAY) {
    if (suitCounts[s] >= 5) {
      distributionPoints += suitCounts[s] - 4;
    }
  }

  return {
    hcp,
    suitCounts,
    shapeDescending: sortedCounts,
    shapeString,
    isBalanced,
    isSemiBalanced,
    longestSuits,
    shortSuits,
    distributionPoints,
    totalPoints: hcp + distributionPoints,
  };
}
