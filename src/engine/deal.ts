import { createDeck, createSeededRng, parseHand, shuffleDeck, validateDeck } from './deck';
import { sortHand } from './hand';
import { Deal, Hands, Seat, SEATS, Vulnerability } from './types';

/**
 * Standard 16-board Duplicate Bridge rotation for dealer and vulnerability.
 * Board numbers >= 1 wrap modulo 16.
 */
const BOARD_VULNERABILITY_16: readonly Vulnerability[] = [
  'NONE', // 1
  'NS',   // 2
  'EW',   // 3
  'BOTH', // 4
  'NS',   // 5
  'EW',   // 6
  'BOTH', // 7
  'NONE', // 8
  'EW',   // 9
  'BOTH', // 10
  'NONE', // 11
  'NS',   // 12
  'BOTH', // 13
  'NONE', // 14
  'NS',   // 15
  'EW',   // 16
] as const;

const BOARD_DEALER_4: readonly Seat[] = ['N', 'E', 'S', 'W'] as const;

export function getBoardMeta(boardNumber: number): { dealer: Seat; vulnerability: Vulnerability } {
  const normalized = ((Math.max(1, Math.floor(boardNumber)) - 1) % 16);
  return {
    dealer: BOARD_DEALER_4[normalized % 4],
    vulnerability: BOARD_VULNERABILITY_16[normalized],
  };
}

export function dealCards(boardNumber = 1, seed?: number): Deal {
  const rng = seed !== undefined ? createSeededRng(seed) : Math.random;
  const shuffled = shuffleDeck(createDeck(), rng);
  const hands: Hands = {
    N: sortHand(shuffled.slice(0, 13)),
    E: sortHand(shuffled.slice(13, 26)),
    S: sortHand(shuffled.slice(26, 39)),
    W: sortHand(shuffled.slice(39, 52)),
  };
  const meta = getBoardMeta(boardNumber);
  return {
    boardNumber,
    dealer: meta.dealer,
    vulnerability: meta.vulnerability,
    hands,
  };
}

export function createFixedDeal(
  boardNumber: number,
  specs: Record<Seat, string>,
  overrideMeta?: { dealer?: Seat; vulnerability?: Vulnerability }
): Deal {
  const hands: Hands = {
    N: sortHand(parseHand(specs.N)),
    E: sortHand(parseHand(specs.E)),
    S: sortHand(parseHand(specs.S)),
    W: sortHand(parseHand(specs.W)),
  };
  const check = validateHands(hands);
  if (!check.valid) {
    throw new Error(`Invalid fixed deal #${boardNumber}: ${check.error}`);
  }
  const meta = getBoardMeta(boardNumber);
  return {
    boardNumber,
    dealer: overrideMeta?.dealer ?? meta.dealer,
    vulnerability: overrideMeta?.vulnerability ?? meta.vulnerability,
    hands,
  };
}

export function validateHands(hands: Hands): { valid: boolean; error?: string } {
  for (const seat of SEATS) {
    if (!hands[seat] || hands[seat].length !== 13) {
      return { valid: false, error: `Seat ${seat} must have 13 cards, got ${hands[seat]?.length ?? 0}` };
    }
  }
  const all = [...hands.N, ...hands.E, ...hands.S, ...hands.W];
  return validateDeck(all);
}
