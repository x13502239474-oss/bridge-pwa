import { Card, Rank, RANKS_DESC, Suit, SUITS_DISPLAY } from './types';

export function rankToLabel(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

export function labelToRank(label: string): Rank {
  const upper = label.trim().toUpperCase();
  switch (upper) {
    case 'A':
      return 14;
    case 'K':
      return 13;
    case 'Q':
      return 12;
    case 'J':
      return 11;
    case 'T':
    case '10':
      return 10;
    default: {
      const n = Number(upper);
      if (Number.isInteger(n) && n >= 2 && n <= 9) {
        return n as Rank;
      }
      throw new Error(`Invalid card rank label: ${label}`);
    }
  }
}

export function makeCard(suit: Suit, rank: Rank): Card {
  return {
    suit,
    rank,
    id: `${suit}${rankToLabel(rank)}`,
  };
}

export function parseCard(code: string): Card {
  const trimmed = code.trim().toUpperCase();
  const suit = trimmed[0] as Suit;
  if (!SUITS_DISPLAY.includes(suit)) {
    throw new Error(`Invalid suit in card code: ${code}`);
  }
  const rank = labelToRank(trimmed.slice(1));
  return makeCard(suit, rank);
}

/**
 * Parse compact hand notation like "S:AK84 H:QJ7 D:K95 C:862" or "AK84.QJ7.K95.862"
 */
export function parseHand(spec: string): Card[] {
  const trimmed = spec.trim();
  const cards: Card[] = [];

  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length !== 4) {
      throw new Error(`Invalid dot hand notation (expected 4 suits): ${spec}`);
    }
    const suits: Suit[] = ['S', 'H', 'D', 'C'];
    parts.forEach((part, idx) => {
      const suit = suits[idx];
      const tokens = tokenizeRanks(part);
      for (const r of tokens) {
        cards.push(makeCard(suit, r));
      }
    });
    return cards;
  }

  const chunks = trimmed.split(/\s+/);
  for (const chunk of chunks) {
    const [suitRaw, ranksRaw = ''] = chunk.split(':');
    const suit = suitRaw.toUpperCase() as Suit;
    if (!SUITS_DISPLAY.includes(suit)) {
      throw new Error(`Invalid suit in hand spec: ${chunk}`);
    }
    for (const r of tokenizeRanks(ranksRaw)) {
      cards.push(makeCard(suit, r));
    }
  }
  return cards;
}

function tokenizeRanks(str: string): Rank[] {
  const cleaned = str.trim().toUpperCase().replace(/-/g, '');
  const ranks: Rank[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '1' && cleaned[i + 1] === '0') {
      ranks.push(10);
      i++;
    } else if (ch !== ' ') {
      ranks.push(labelToRank(ch));
    }
  }
  return ranks;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS_DISPLAY) {
    for (const rank of RANKS_DESC) {
      deck.push(makeCard(suit, rank));
    }
  }
  return deck;
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleDeck(deck: readonly Card[], rng: () => number = Math.random): Card[] {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function validateDeck(cards: readonly Card[]): { valid: boolean; error?: string } {
  if (cards.length !== 52) {
    return { valid: false, error: `Expected 52 cards, got ${cards.length}` };
  }
  const seen = new Set<string>();
  for (const card of cards) {
    if (seen.has(card.id)) {
      return { valid: false, error: `Duplicate card detected: ${card.id}` };
    }
    seen.add(card.id);
  }
  return { valid: true };
}
