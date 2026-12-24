export type Suit = 'S' | 'H' | 'D' | 'C';
export type Strain = 'C' | 'D' | 'H' | 'S' | 'NT';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;
export type Seat = 'N' | 'E' | 'S' | 'W';
export type Partnership = 'NS' | 'EW';
export type Vulnerability = 'NONE' | 'NS' | 'EW' | 'BOTH';
export type BidLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type DoubledStatus = 'NONE' | 'DOUBLED' | 'REDOUBLED';
export type GamePhase = 'AUCTION' | 'PASSED_OUT' | 'PLAY' | 'COMPLETE';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

export type Call =
  | { type: 'PASS' }
  | { type: 'BID'; level: BidLevel; strain: Strain }
  | { type: 'DOUBLE' }
  | { type: 'REDOUBLE' };

export interface AuctionEntry {
  seat: Seat;
  call: Call;
  explanation?: string;
}

export interface Contract {
  level: BidLevel;
  strain: Strain;
  declarer: Seat;
  dummy: Seat;
  openingLeader: Seat;
  partnership: Partnership;
  doubled: DoubledStatus;
  targetTricks: number;
}

export interface PlayedCard {
  seat: Seat;
  card: Card;
}

export interface Trick {
  number: number; // 1..13
  leader: Seat;
  plays: PlayedCard[];
  winner: Seat | null;
}

export type Hands = Record<Seat, Card[]>;

export interface Deal {
  boardNumber: number;
  dealer: Seat;
  vulnerability: Vulnerability;
  hands: Hands;
}

export interface HandEvaluation {
  hcp: number;
  suitCounts: Record<Suit, number>;
  shapeDescending: [number, number, number, number];
  shapeString: string;
  isBalanced: boolean;
  isSemiBalanced: boolean;
  longestSuits: Suit[];
  shortSuits: { suit: Suit; count: number }[];
  distributionPoints: number;
  totalPoints: number;
}

export interface ScoreBreakdownItem {
  label: string;
  formula: string;
  points: number;
}

export interface ScoreResult {
  contractText: string;
  made: boolean;
  tricksTaken: number;
  targetTricks: number;
  delta: number; // +overtricks or -undertricks
  declarerPoints: number; // positive if made, negative if down (from declarer's perspective)
  nsScore: number;
  ewScore: number;
  breakdown: ScoreBreakdownItem[];
}

export const SEATS: readonly Seat[] = ['N', 'E', 'S', 'W'] as const;
export const SUITS_DISPLAY: readonly Suit[] = ['S', 'H', 'D', 'C'] as const;
export const SUITS_ALTERNATING: readonly Suit[] = ['S', 'H', 'C', 'D'] as const;
export const STRAINS_ORDER: readonly Strain[] = ['C', 'D', 'H', 'S', 'NT'] as const;
export const RANKS_DESC: readonly Rank[] = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const;

export function nextSeat(seat: Seat): Seat {
  switch (seat) {
    case 'N':
      return 'E';
    case 'E':
      return 'S';
    case 'S':
      return 'W';
    case 'W':
      return 'N';
  }
}

export function partnerOf(seat: Seat): Seat {
  switch (seat) {
    case 'N':
      return 'S';
    case 'S':
      return 'N';
    case 'E':
      return 'W';
    case 'W':
      return 'E';
  }
}

export function partnershipOf(seat: Seat): Partnership {
  return seat === 'N' || seat === 'S' ? 'NS' : 'EW';
}

export function isVulnerable(partnership: Partnership, vulnerability: Vulnerability): boolean {
  if (vulnerability === 'BOTH') return true;
  if (vulnerability === 'NONE') return false;
  return vulnerability === partnership;
}
