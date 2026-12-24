import { Call, Card, rankToLabel, Seat, Strain, Suit, Vulnerability } from '../engine';

export const SUIT_SYMBOLS: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

export const SUIT_NAMES_ZH: Record<Suit, string> = {
  S: '黑桃',
  H: '红桃',
  D: '方块',
  C: '梅花',
};

export const STRAIN_LABELS: Record<Strain, string> = {
  C: '♣',
  D: '♦',
  H: '♥',
  S: '♠',
  NT: 'NT',
};

export const SEAT_NAMES_ZH: Record<Seat, string> = {
  N: '北家',
  E: '东家',
  S: '南家',
  W: '西家',
};

export const SEAT_SHORT_ZH: Record<Seat, string> = {
  N: '北 N',
  E: '东 E',
  S: '南 S',
  W: '西 W',
};

export const VULNERABILITY_ZH: Record<Vulnerability, string> = {
  NONE: '双方无局',
  NS: '南北有局',
  EW: '东西有局',
  BOTH: '双方有局',
};

export function isRedSuit(suit: Suit | Strain): boolean {
  return suit === 'H' || suit === 'D';
}

export function formatCardLabel(card: Card): string {
  return `${SUIT_SYMBOLS[card.suit]}${rankToLabel(card.rank)}`;
}

export function formatCallLabel(call: Call): string {
  if (call.type === 'PASS') return 'Pass';
  if (call.type === 'DOUBLE') return 'X';
  if (call.type === 'REDOUBLE') return 'XX';
  return `${call.level}${STRAIN_LABELS[call.strain]}`;
}

export function formatTerm(zh: string, en: string, showEnglish: boolean): string {
  return showEnglish ? `${zh} (${en})` : zh;
}

export function aiSpeedToMs(speed: 'slow' | 'normal' | 'fast'): number {
  if (speed === 'slow') return 900;
  if (speed === 'fast') return 220;
  return 500;
}
