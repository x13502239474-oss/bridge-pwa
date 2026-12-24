import {
  AuctionEntry,
  BidLevel,
  Call,
  DoubledStatus,
  nextSeat,
  partnershipOf,
  Seat,
  Strain,
  STRAINS_ORDER,
} from './types';

export interface AuctionState {
  dealer: Seat;
  entries: AuctionEntry[];
  currentSeat: Seat;
  lastBid: { seat: Seat; level: BidLevel; strain: Strain } | null;
  doubled: DoubledStatus;
  doubledBy: Seat | null;
  consecutivePasses: number;
  isComplete: boolean;
  isPassedOut: boolean;
}

export function bidRank(level: BidLevel, strain: Strain): number {
  return (level - 1) * 5 + STRAINS_ORDER.indexOf(strain);
}

export function callToString(call: Call): string {
  switch (call.type) {
    case 'PASS':
      return 'Pass';
    case 'DOUBLE':
      return 'X';
    case 'REDOUBLE':
      return 'XX';
    case 'BID':
      return `${call.level}${call.strain}`;
  }
}

export function parseCall(str: string): Call {
  const s = str.trim().toUpperCase();
  if (s === 'PASS' || s === 'P') return { type: 'PASS' };
  if (s === 'X' || s === 'DBL' || s === 'DOUBLE') return { type: 'DOUBLE' };
  if (s === 'XX' || s === 'RDBL' || s === 'REDOUBLE') return { type: 'REDOUBLE' };
  const match = s.match(/^([1-7])(C|D|H|S|NT)$/);
  if (!match) {
    throw new Error(`Invalid call string: ${str}`);
  }
  return {
    type: 'BID',
    level: Number(match[1]) as BidLevel,
    strain: match[2] as Strain,
  };
}

export function callsEqual(a: Call, b: Call): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'BID' && b.type === 'BID') {
    return a.level === b.level && a.strain === b.strain;
  }
  return true;
}

export function createAuction(dealer: Seat): AuctionState {
  return {
    dealer,
    entries: [],
    currentSeat: dealer,
    lastBid: null,
    doubled: 'NONE',
    doubledBy: null,
    consecutivePasses: 0,
    isComplete: false,
    isPassedOut: false,
  };
}

export function isCallLegal(state: AuctionState, call: Call): { legal: boolean; reason?: string } {
  if (state.isComplete) {
    return { legal: false, reason: '叫牌已经结束' };
  }

  if (call.type === 'PASS') {
    return { legal: true };
  }

  if (call.type === 'BID') {
    if (!state.lastBid) {
      return { legal: true };
    }
    const prevRank = bidRank(state.lastBid.level, state.lastBid.strain);
    const nextRank = bidRank(call.level, call.strain);
    if (nextRank <= prevRank) {
      return {
        legal: false,
        reason: `必须叫出比当前最高叫品（${state.lastBid.level}${state.lastBid.strain}）更高的定约`,
      };
    }
    return { legal: true };
  }

  if (call.type === 'DOUBLE') {
    if (!state.lastBid) {
      return { legal: false, reason: '尚未出现定约叫品，不能加倍' };
    }
    if (state.doubled !== 'NONE') {
      return { legal: false, reason: '当前定约已被加倍或再加倍，不能再次加倍' };
    }
    if (partnershipOf(state.currentSeat) === partnershipOf(state.lastBid.seat)) {
      return { legal: false, reason: '不能对己方（含搭档）的叫品进行加倍' };
    }
    return { legal: true };
  }

  // REDOUBLE
  if (!state.lastBid || state.doubled !== 'DOUBLED') {
    return { legal: false, reason: '只有在己方定约被对方加倍后才能再加倍' };
  }
  if (partnershipOf(state.currentSeat) !== partnershipOf(state.lastBid.seat)) {
    return { legal: false, reason: '只能由被加倍一方（开叫方或搭档）进行再加倍' };
  }
  return { legal: true };
}

export function getLegalCalls(state: AuctionState): Call[] {
  if (state.isComplete) return [];
  const calls: Call[] = [{ type: 'PASS' }];

  if (isCallLegal(state, { type: 'DOUBLE' }).legal) {
    calls.push({ type: 'DOUBLE' });
  }
  if (isCallLegal(state, { type: 'REDOUBLE' }).legal) {
    calls.push({ type: 'REDOUBLE' });
  }

  const minRank = state.lastBid ? bidRank(state.lastBid.level, state.lastBid.strain) + 1 : 0;
  for (let level = 1 as BidLevel; level <= 7; level = (level + 1) as BidLevel) {
    for (const strain of STRAINS_ORDER) {
      if (bidRank(level, strain) >= minRank) {
        calls.push({ type: 'BID', level, strain });
      }
    }
  }
  return calls;
}

export function applyCall(state: AuctionState, call: Call, explanation?: string): AuctionState {
  const check = isCallLegal(state, call);
  if (!check.legal) {
    throw new Error(check.reason ?? 'Illegal call');
  }

  const entry: AuctionEntry = {
    seat: state.currentSeat,
    call,
    explanation,
  };
  const entries = [...state.entries, entry];

  let lastBid = state.lastBid;
  let doubled = state.doubled;
  let doubledBy = state.doubledBy;
  let consecutivePasses = state.consecutivePasses;

  if (call.type === 'PASS') {
    consecutivePasses += 1;
  } else if (call.type === 'BID') {
    lastBid = { seat: state.currentSeat, level: call.level, strain: call.strain };
    doubled = 'NONE';
    doubledBy = null;
    consecutivePasses = 0;
  } else if (call.type === 'DOUBLE') {
    doubled = 'DOUBLED';
    doubledBy = state.currentSeat;
    consecutivePasses = 0;
  } else if (call.type === 'REDOUBLE') {
    doubled = 'REDOUBLED';
    doubledBy = state.currentSeat;
    consecutivePasses = 0;
  }

  const isPassedOut = !lastBid && consecutivePasses >= 4;
  const isComplete = isPassedOut || (lastBid !== null && consecutivePasses >= 3);

  return {
    dealer: state.dealer,
    entries,
    currentSeat: isComplete ? state.currentSeat : nextSeat(state.currentSeat),
    lastBid,
    doubled,
    doubledBy,
    consecutivePasses,
    isComplete,
    isPassedOut,
  };
}

export function buildAuctionFromCalls(dealer: Seat, calls: Call[]): AuctionState {
  let state = createAuction(dealer);
  for (const c of calls) {
    state = applyCall(state, c);
  }
  return state;
}
