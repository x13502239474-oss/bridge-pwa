import {
  AuctionEntry,
  BidLevel,
  Call,
  callsEqual,
  callToString,
  Card,
  evaluateHand,
  partnerOf,
  partnershipOf,
  Seat,
  Strain,
  Suit,
  SUITS_DISPLAY,
} from '../engine';
import { VisibleGameState } from './visibleState';

export type AiDifficulty = 1 | 2 | 3 | 4 | 5;

export interface AiDifficultyMeta {
  level: AiDifficulty;
  name: string;
  badge: string;
  algorithmNote: string;
  honestLimitation: string;
}

export const AI_DIFFICULTIES: readonly AiDifficultyMeta[] = [
  {
    level: 1,
    name: '入门陪练',
    badge: 'L1',
    algorithmNote: '基础规则驱动叫牌与出牌，节奏柔和，适合零基础熟悉流程。',
    honestLimitation: '不进行深度记牌和飞牌规划，偶尔会做出不够紧凑的垫牌选择。',
  },
  {
    level: 2,
    name: '初级',
    badge: 'L2',
    algorithmNote: '完整遵循自然叫牌入门体系，运用首攻长套、二家低、三家高等基础原则。',
    honestLimitation: '基于单墩静态启发式判断，较少跨墩规划进手张与建立长套。',
  },
  {
    level: 3,
    name: '中级',
    badge: 'L3',
    algorithmNote: '结合已出牌张跟踪大牌与缺门信息，具备清将、将吃、基础飞牌与防守回攻意识。',
    honestLimitation: '纯规则与记牌推断，尚未进行多世界分布模拟。',
  },
  {
    level: 4,
    name: '高级',
    badge: 'L4',
    algorithmNote: '在可见信息与叫牌约束下执行轻量蒙特卡洛发牌采样（16次模拟）并评估落子期望。',
    honestLimitation: '轻量蒙特卡洛推理（非世界级双明手引擎），复杂挤牌与深层信号识别有限。',
  },
  {
    level: 5,
    name: '专家模拟',
    badge: 'L5',
    algorithmNote: '增强型受约束蒙特卡洛采样（36次模拟）+ 叫牌点力/牌型约束推断 + 两轮启发评估。',
    honestLimitation: '浏览器本地轻量蒙特卡洛模拟（非专业双明手求解器或国家级实战引擎），单步限制在 250ms 内。',
  },
] as const;

export interface BidRecommendation {
  call: Call;
  focusHint: string;
  rationaleHint: string;
  explanation: string;
  acceptableAlternatives?: Call[];
}

const SUIT_ZH: Record<Strain, string> = {
  S: '黑桃♠',
  H: '红桃♥',
  D: '方块♦',
  C: '梅花♣',
  NT: '无将NT',
};

function isLegal(call: Call, legalCalls: readonly Call[]): boolean {
  return legalCalls.some((c) => callsEqual(c, call));
}

function makeBidCall(level: BidLevel, strain: Strain): Call {
  return { type: 'BID', level, strain };
}

function getSuitHonorStrength(cards: readonly Card[], suit: Suit): number {
  return cards
    .filter((c) => c.suit === suit)
    .reduce((sum, c) => sum + (c.rank >= 11 ? c.rank - 10 : 0), 0);
}

function hasStopper(cards: readonly Card[], suit: Suit): boolean {
  const sc = cards.filter((c) => c.suit === suit);
  if (sc.length === 0) return false;
  const ranks = sc.map((c) => c.rank);
  if (ranks.includes(14)) return true;
  if (ranks.includes(13) && sc.length >= 2) return true;
  if (ranks.includes(12) && sc.length >= 3) return true;
  if (ranks.includes(11) && sc.length >= 4) return true;
  return false;
}

function findLastContractBid(
  entries: readonly AuctionEntry[]
): { seat: Seat; level: BidLevel; strain: Strain } | null {
  for (let i = entries.length - 1; i >= 0; i--) {
    const c = entries[i].call;
    if (c.type === 'BID') {
      return { seat: entries[i].seat, level: c.level, strain: c.strain };
    }
  }
  return null;
}

function getBidsBySeat(entries: readonly AuctionEntry[], seat: Seat): { level: BidLevel; strain: Strain }[] {
  return entries
    .filter((e) => e.seat === seat && e.call.type === 'BID')
    .map((e) => {
      const c = e.call as { type: 'BID'; level: BidLevel; strain: Strain };
      return { level: c.level, strain: c.strain };
    });
}

/**
 * Core Natural Bidding Engine (5-card majors, 12-14 balanced 1NT, natural 1-level openings).
 * Uses ONLY VisibleGameState — strictly no peeking at hidden hands.
 */
export function recommendBid(
  visible: VisibleGameState,
  difficulty: AiDifficulty = 3
): BidRecommendation {
  const hand = visible.ownHand;
  const evalHand = evaluateHand(hand);
  const { hcp, suitCounts, isBalanced, shapeString } = evalHand;
  const seat = visible.actingSeat;
  const partner = partnerOf(seat);
  const mySide = partnershipOf(seat);
  const entries = visible.auctionEntries;
  const legalCalls = visible.legalCalls;

  const myBids = getBidsBySeat(entries, seat);
  const partnerBids = getBidsBySeat(entries, partner);
  const lastBid = findLastContractBid(entries);
  const oppBids = entries
    .filter((e) => partnershipOf(e.seat) !== mySide && e.call.type === 'BID')
    .map((e) => e.call as { type: 'BID'; level: BidLevel; strain: Strain });

  const safeFallback = (preferred: Call, rec: Omit<BidRecommendation, 'call'>): BidRecommendation => {
    if (isLegal(preferred, legalCalls)) {
      return { call: preferred, ...rec };
    }
    return {
      call: { type: 'PASS' },
      focusHint: '观察当前最高叫品，判断是否具备继续加高阶数的实力。',
      rationaleHint: `目前你的牌力为 ${hcp} 点（牌型 ${shapeString}），在当前高度下强行叫牌风险过大。`,
      explanation: `当前叫品阶数已高，我方实力不足以安全竞争，选择 Pass。`,
    };
  };

  // =========================================================================
  // CASE 1: OPENING BID (no contract bid has been made yet)
  // =========================================================================
  if (!lastBid) {
    // 20-21 balanced -> 2NT
    if (hcp >= 20 && hcp <= 21 && isBalanced) {
      return safeFallback(makeBidCall(2, 'NT'), {
        focusHint: '先数大牌点（HCP）并判断牌型是否均衡。',
        rationaleHint: `你有 ${hcp} 点且为均型（${shapeString}），符合强无将开叫范围。`,
        explanation: `持 ${hcp} 点均型牌，直接开叫 2NT 向搭档展示 20–21 点均型强牌。`,
      });
    }

    // 12-14 balanced (without 5-card major) -> 1NT (our teaching system!)
    if (hcp >= 12 && hcp <= 14 && isBalanced && suitCounts.S < 5 && suitCounts.H < 5) {
      return safeFallback(makeBidCall(1, 'NT'), {
        focusHint: '先统计大牌点（HCP），再看牌型是否属于 4333 / 4432 / 5332 均型。',
        rationaleHint: `手牌共 ${hcp} 点，牌型为 ${shapeString}（均型）且没有5张高花，正好落在本体系 12–14 点 1NT 区间。`,
        explanation: `按本学院自然叫牌体系，12–14 点无5张高花的均型牌直接开叫 1NT，最精准地描述点力与牌型。`,
      });
    }

    // Standard opening: 12+ HCP (or Rule of 20 with 11 HCP and 5-5/6-4 at difficulty >= 3)
    const canOpen = hcp >= 12 || (difficulty >= 3 && hcp === 11 && evalHand.shapeDescending[0] + evalHand.shapeDescending[1] >= 10);
    if (canOpen) {
      // 5-card major priority
      if (suitCounts.S >= 5 || suitCounts.H >= 5) {
        let chosenMajor: Suit;
        if (suitCounts.S > suitCounts.H) {
          chosenMajor = 'S';
        } else if (suitCounts.H > suitCounts.S) {
          chosenMajor = 'H';
        } else {
          // Equal 5-5 or 6-6 majors -> higher-ranking (1S)
          chosenMajor = 'S';
        }
        return safeFallback(makeBidCall(1, chosenMajor), {
          focusHint: '达到开叫点力后，优先检查是否持有 5 张以上高花（黑桃或红桃）。',
          rationaleHint: `手牌有 ${hcp} 点，持有 ${suitCounts[chosenMajor]} 张${SUIT_ZH[chosenMajor]}，符合五张高花开叫原则。`,
          explanation: `持 ${hcp} 点与 ${suitCounts[chosenMajor]} 张${SUIT_ZH[chosenMajor]}，按五张高花原则开叫 1${chosenMajor}。`,
        });
      }

      // Minor opening: longer minor; 4-4 -> 1D; 3-3 -> 1C
      let chosenMinor: Suit;
      let minorReason: string;
      if (suitCounts.D > suitCounts.C) {
        chosenMinor = 'D';
        minorReason = `方块（${suitCounts.D}张）长于梅花（${suitCounts.C}张）`;
      } else if (suitCounts.C > suitCounts.D) {
        chosenMinor = 'C';
        minorReason = `梅花（${suitCounts.C}张）长于方块（${suitCounts.D}张）`;
      } else if (suitCounts.D >= 4) {
        chosenMinor = 'D';
        minorReason = '两门低花同为 4 张（或以上）时习惯开叫 1♦';
      } else {
        chosenMinor = 'C';
        minorReason = '两门低花同为 3-3 时习惯开叫 1♣';
      }

      return safeFallback(makeBidCall(1, chosenMinor), {
        focusHint: '达到 12 点且没有 5 张高花、不在 12–14 点 1NT 区间时，应开叫较长的低花。',
        rationaleHint: `手牌 ${hcp} 点（${shapeString}），没有 5 张高花，${minorReason}。`,
        explanation: `持 ${hcp} 点且无 5 张高花，${minorReason}，因此开叫 1${chosenMinor}。`,
      });
    }

    // Weak preemptive opening (only 6-10 HCP with good 6+ suit and difficulty >= 3)
    if (difficulty >= 3 && hcp >= 6 && hcp <= 10) {
      const long7 = (['S', 'H', 'D', 'C'] as Suit[]).find(
        (s) => suitCounts[s] >= 7 && getSuitHonorStrength(hand, s) >= 4
      );
      if (long7) {
        return safeFallback(makeBidCall(3, long7), {
          focusHint: '弱牌但有 7 张好长套时，可以考虑阻击叫压缩对手叫牌空间。',
          rationaleHint: `虽只有 ${hcp} 点，但持有 7 张带大牌的${SUIT_ZH[long7]}长套。`,
          explanation: `持 ${hcp} 点及 7 张${SUIT_ZH[long7]}，开叫 3${long7} 进行阻击。`,
          acceptableAlternatives: [{ type: 'PASS' }],
        });
      }
      const long6 = (['S', 'H', 'D'] as Suit[]).find(
        (s) => suitCounts[s] === 6 && getSuitHonorStrength(hand, s) >= 4
      );
      if (long6) {
        return safeFallback(makeBidCall(2, long6), {
          focusHint: '弱牌持有 6 张优质长套时，可以评估是否采用弱二阻击开叫。',
          rationaleHint: `手牌 ${hcp} 点，${SUIT_ZH[long6]}为 6 张且含大牌，具备弱二开叫条件。`,
          explanation: `持 ${hcp} 点与 6 张较好${SUIT_ZH[long6]}，开叫弱二 2${long6} 干扰对手。`,
          acceptableAlternatives: [{ type: 'PASS' }],
        });
      }
    }

    return {
      call: { type: 'PASS' },
      focusHint: '先计算大牌点（A=4, K=3, Q=2, J=1），判断是否达到开叫门槛（12点）。',
      rationaleHint: `手牌只有 ${hcp} 点（牌型 ${shapeString}），未达到标准开叫实力。`,
      explanation: `持 ${hcp} 点不足以开叫，弱牌优先选择 Pass，把选择权留给搭档。`,
    };
  }

  // =========================================================================
  // CASE 2: RESPONDING TO PARTNER'S OPENING (myBids === 0, partnerBids === 1)
  // =========================================================================
  if (myBids.length === 0 && partnerBids.length === 1) {
    const pOpen = partnerBids[0];

    // Partner opened 1NT (12-14 balanced)
    if (pOpen.level === 1 && pOpen.strain === 'NT') {
      const combinedMin = hcp + 12;
      // 6+ major with game values -> bid 4M directly
      if (hcp >= 13 && (suitCounts.S >= 6 || suitCounts.H >= 6)) {
        const m: Suit = suitCounts.S >= suitCounts.H ? 'S' : 'H';
        return safeFallback(makeBidCall(4, m), {
          focusHint: '搭档开叫 1NT 保证了 12–14 点均型（每门至少 2 张），先算双方总点力和高花配合。',
          rationaleHint: `你有 ${hcp} 点（联手 25+ 点）且有 6 张${SUIT_ZH[m]}，双方至少 8 张配合，已够成局。`,
          explanation: `联手点力达到 25+ 点且确保 8 张以上${SUIT_ZH[m]}配合，直接叫到 4${m} 成局。`,
        });
      }
      // 19+ balanced -> 6NT slam
      if (hcp >= 20 && isBalanced) {
        return safeFallback(makeBidCall(6, 'NT'), {
          focusHint: '把你的点力加上搭档的 12–14 点，看看是否达到小满贯所需的 32–33 点。',
          rationaleHint: `你有 ${hcp} 点，联手至少 ${combinedMin} 点，已具备 6NT 小满贯实力。`,
          explanation: `搭档承诺 12–14 点，联手至少 ${combinedMin} 点均型，直接叫 6NT 小满贯。`,
        });
      }
      // 13-19 -> 3NT game
      if (hcp >= 13) {
        return safeFallback(makeBidCall(3, 'NT'), {
          focusHint: '估算联手点力是否达到 3NT 成局门槛（约 25 点）。',
          rationaleHint: `搭档 1NT 承诺 12–14 点，你有 ${hcp} 点，联手 25+ 点，足够打 3NT 成局。`,
          explanation: `联手至少 ${combinedMin} 点，直接应叫 3NT 冲成局。`,
        });
      }
      // 11-12 -> 2NT invitational
      if (hcp >= 11) {
        return safeFallback(makeBidCall(2, 'NT'), {
          focusHint: '联手点力处于 23–26 点的边缘区间，可以邀请搭档决定是否进局。',
          rationaleHint: `你有 ${hcp} 点，若搭档是 14 点高限则够 3NT，若是 12 点低限则停在 2NT。`,
          explanation: `持 ${hcp} 点应叫 2NT 邀局，让开叫人按高/低限决定是否进 3NT。`,
        });
      }
      // Weak hand with 5+ suit -> 2-level signoff (simple natural escape)
      const longSuit = (['S', 'H', 'D', 'C'] as Suit[]).find((s) => suitCounts[s] >= 5);
      if (hcp <= 10 && longSuit && longSuit !== 'C' && isLegal(makeBidCall(2, longSuit), legalCalls)) {
        return safeFallback(makeBidCall(2, longSuit), {
          focusHint: '点力不足以成局时，如果有 5 张以上花色，可以自然转逃到两阶花色停叫。',
          rationaleHint: `你只有 ${hcp} 点且持有 ${suitCounts[longSuit]} 张${SUIT_ZH[longSuit]}，打有将比打 1NT 更安全。`,
          explanation: `持弱牌与 ${suitCounts[longSuit]} 张${SUIT_ZH[longSuit]}，自然应叫 2${longSuit} 示意停叫。`,
          acceptableAlternatives: [{ type: 'PASS' }],
        });
      }
      return {
        call: { type: 'PASS' },
        focusHint: '搭档开叫 1NT 只有 12–14 点，先判断联手有没有机会成局。',
        rationaleHint: `你有 ${hcp} 点，联手最多 ${hcp + 14} 点，达不到 25 点成局线，且牌型适合打无将。`,
        explanation: `联手不足以成局，直接 Pass 让搭档主打 1NT。`,
      };
    }

    // Partner opened 1-level major (1H or 1S, promises 5+ cards & 12+ HCP)
    if (pOpen.level === 1 && (pOpen.strain === 'H' || pOpen.strain === 'S')) {
      const pSuit = pOpen.strain;
      const support = suitCounts[pSuit];
      const supportPts = hcp + (support >= 3 ? evalHand.shortSuits.reduce((a, s) => a + (s.count === 0 ? 3 : s.count === 1 ? 2 : 1), 0) : 0);

      if (hcp < 6) {
        return {
          call: { type: 'PASS' },
          focusHint: '搭档一阶花色开叫后，应叫通常需要至少 6 个大牌点。',
          rationaleHint: `你只有 ${hcp} 点，联手成局希望渺茫，过早叫牌容易拉高定约。`,
          explanation: `牌力不足 6 点，直接 Pass 避免把定约叫高。`,
        };
      }

      if (support >= 3) {
        if (supportPts >= 13) {
          return safeFallback(makeBidCall(4, pSuit), {
            focusHint: '你与搭档已有 8 张以上高花配合，结合点力判断是否够成局（联手约 25 点）。',
            rationaleHint: `你有 ${support} 张${SUIT_ZH[pSuit]}配合，综合牌力约 ${supportPts} 点，联手达到成局实力。`,
            explanation: `高花配合明确且点力充足，直接加叫至 4${pSuit} 成局。`,
          });
        }
        if (supportPts >= 10) {
          return safeFallback(makeBidCall(3, pSuit), {
            focusHint: '确认 8 张高花配合后，10–12 点属于邀局区间。',
            rationaleHint: `你有 ${support} 张${SUIT_ZH[pSuit]}支持及 ${hcp} 个大牌点（综合约 ${supportPts} 点），邀请搭档进局。`,
            explanation: `跳加叫 3${pSuit} 表示 3+ 张支持与 10–12 点邀局牌力。`,
          });
        }
        return safeFallback(makeBidCall(2, pSuit), {
          focusHint: '搭档开叫五张高花，你有 3 张支持就立刻达成 8 张配合！',
          rationaleHint: `你有 ${hcp} 点和 ${support} 张${SUIT_ZH[pSuit]}，应先优先表达配合。`,
          explanation: `简单加叫 2${pSuit}，向搭档说明有 3+ 张支持与 6–9 点。`,
        });
      }

      // No 3-card support: 1S over 1H if 4+ spades
      if (pSuit === 'H' && suitCounts.S >= 4 && isLegal(makeBidCall(1, 'S'), legalCalls)) {
        return safeFallback(makeBidCall(1, 'S'), {
          focusHint: '没有红桃配合时，优先寻找另一门 4 张以上高花（黑桃）。',
          rationaleHint: `你有 ${hcp} 点和 ${suitCounts.S} 张黑桃，可以在一阶自然应叫 1♠。`,
          explanation: `无红桃配合但有 ${suitCounts.S} 张黑桃，应叫 1♠ 寻找黑桃 4-4 配合。`,
        });
      }

      // 13-15 balanced -> 3NT; 11-12 balanced -> 2NT
      if (hcp >= 13 && isBalanced && isLegal(makeBidCall(3, 'NT'), legalCalls)) {
        return safeFallback(makeBidCall(3, 'NT'), {
          focusHint: '没有高花配合但点力达到成局线且牌型均衡时，考虑无将定约。',
          rationaleHint: `持 ${hcp} 点均型牌，与开叫人联手 25+ 点，适合直叫 3NT。`,
          explanation: `无高花配合，持 ${hcp} 点均型直接应叫 3NT。`,
        });
      }
      if (hcp >= 10) {
        // Bid longest 4+ new suit at 2-level
        const candidates = (['S', 'D', 'C'] as Suit[])
          .filter((s) => s !== pSuit && suitCounts[s] >= 4)
          .sort((a, b) => suitCounts[b] - suitCounts[a]);
        if (candidates.length > 0) {
          const newSuit = candidates[0];
          const bidLevel: BidLevel = pSuit === 'H' && newSuit === 'S' ? 1 : 2;
          return safeFallback(makeBidCall(bidLevel, newSuit), {
            focusHint: '持有 10+ 点且无高花支持时，可以自然叫出自己的新花色继续交流。',
            rationaleHint: `你有 ${hcp} 点和 ${suitCounts[newSuit]} 张${SUIT_ZH[newSuit]}，足以在 ${bidLevel} 阶应叫新花。`,
            explanation: `持 ${hcp} 点自然应叫 ${bidLevel}${newSuit}，展示 ${suitCounts[newSuit]} 张长套并逼叫一轮。`,
          });
        }
        if (hcp >= 11 && isBalanced) {
          return safeFallback(makeBidCall(2, 'NT'), {
            focusHint: '11–12 点均型且无高花配合，适合用 2NT 邀请搭档。',
            rationaleHint: `你有 ${hcp} 点均型（${shapeString}），处于无将邀局范围。`,
            explanation: `应叫 2NT 邀局，表示 11–12 点均型且无高花配合。`,
          });
        }
      }

      // 6-9 HCP without support -> 1NT
      return safeFallback(makeBidCall(1, 'NT'), {
        focusHint: '6–9 点没有搭档高花支持、也没有一阶新花可叫时，常用 1NT 过渡。',
        rationaleHint: `手牌 ${hcp} 点，无法支持${SUIT_ZH[pSuit]}，也不够二阶新花所需的 10 点。`,
        explanation: `应叫 1NT，表示 6–9 点且缺乏${SUIT_ZH[pSuit]}支持。`,
      });
    }

    // Partner opened 1C or 1D
    if (pOpen.level === 1 && (pOpen.strain === 'C' || pOpen.strain === 'D')) {
      if (hcp < 6) {
        return {
          call: { type: 'PASS' },
          focusHint: '先看点力是否满 6 点。',
          rationaleHint: `你只有 ${hcp} 点，不足以应叫搭档的一阶低花。`,
          explanation: `不足 6 点直接 Pass。`,
        };
      }
      // Show 4+ major at 1-level (up the line: 1H before 1S if 4-4)
      if (suitCounts.H >= 4 || suitCounts.S >= 4) {
        let major: Suit;
        if (suitCounts.S > suitCounts.H) major = 'S';
        else if (suitCounts.H > suitCounts.S) major = 'H';
        else major = 'H'; // 4-4 majors up the line -> 1H
        return safeFallback(makeBidCall(1, major), {
          focusHint: '搭档开叫低花后，应叫人优先在一阶亮出 4 张以上高花寻找高花配合。',
          rationaleHint: `你有 ${hcp} 点和 ${suitCounts[major]} 张${SUIT_ZH[major]}（两门4张高花时按由低到高先叫 1♥）。`,
          explanation: `在一阶自然应叫 1${major}，展示 6+ 点与 4+ 张${SUIT_ZH[major]}。`,
        });
      }
      // 1D over 1C with 4+ diamonds and no 4-card major
      if (pOpen.strain === 'C' && suitCounts.D >= 4 && isLegal(makeBidCall(1, 'D'), legalCalls)) {
        return safeFallback(makeBidCall(1, 'D'), {
          focusHint: '没有 4 张高花时，可以先在一阶亮出 4 张以上方块。',
          rationaleHint: `你有 ${hcp} 点和 ${suitCounts.D} 张方块，可以低成本应叫 1♦。`,
          explanation: `无 4 张高花，自然应叫 1♦ 展示方块长度。`,
        });
      }
      if (hcp >= 13 && isBalanced) {
        return safeFallback(makeBidCall(3, 'NT'), {
          focusHint: '没有高花时，13–15 点均型直接考虑 3NT 成局。',
          rationaleHint: `你有 ${hcp} 点均型（${shapeString}），与开叫人联手 25+ 点。`,
          explanation: `持 ${hcp} 点均型无 4 张高花，直接应叫 3NT。`,
        });
      }
      if (hcp >= 11 && isBalanced) {
        return safeFallback(makeBidCall(2, 'NT'), {
          focusHint: '11–12 点均型无高花，适合应叫 2NT 邀局。',
          rationaleHint: `手牌 ${hcp} 点均型，联手处于 23–26 点边缘。`,
          explanation: `应叫 2NT 表示 11–12 点均型邀局。`,
        });
      }
      if (suitCounts[pOpen.strain] >= 4 && hcp <= 10) {
        return safeFallback(makeBidCall(2, pOpen.strain), {
          focusHint: '没有高花且低花有 4 张以上支持时，可以直接加叫搭档的低花。',
          rationaleHint: `你有 ${hcp} 点和 ${suitCounts[pOpen.strain]} 张${SUIT_ZH[pOpen.strain]}支持。`,
          explanation: `加叫 2${pOpen.strain}，表示低花配合与 6–10 点。`,
          acceptableAlternatives: [makeBidCall(1, 'NT')],
        });
      }
      return safeFallback(makeBidCall(1, 'NT'), {
        focusHint: '没有 4 张高花、点力在 6–10 点时，1NT 是最自然的应叫。',
        rationaleHint: `你有 ${hcp} 点且无 4 张高花可叫，应叫 1NT 向搭档报点。`,
        explanation: `应叫 1NT，表示 6–10 点且无 4 张高花。`,
      });
    }
  }

  // =========================================================================
  // CASE 3: OPENER'S REBID OR FURTHER CONSTRUCTIVE BIDDING
  // =========================================================================
  if (myBids.length >= 1 && partnerBids.length >= 1) {
    const myFirst = myBids[0];
    const pLast = partnerBids[partnerBids.length - 1];

    // If we already reached game (3NT / 4H / 4S / 5C / 5D) and don't have slam strength -> Pass
    if (
      lastBid &&
      partnershipOf(lastBid.seat) === mySide &&
      ((lastBid.strain === 'NT' && lastBid.level >= 3) ||
        ((lastBid.strain === 'H' || lastBid.strain === 'S') && lastBid.level >= 4) ||
        ((lastBid.strain === 'C' || lastBid.strain === 'D') && lastBid.level >= 5))
    ) {
      if (hcp < 19) {
        return {
          call: { type: 'PASS' },
          focusHint: '我方已经叫到成局定约，检查是否有满贯（联手 32+ 点）实力。',
          rationaleHint: `目前停在 ${lastBid.level}${lastBid.strain} 成局，你的 ${hcp} 点不足以进一步探索满贯。`,
          explanation: `已到达理想成局定约 ${lastBid.level}${lastBid.strain}，选择 Pass 停叫。`,
        };
      }
    }

    // Opener rebid after partner invited with 2NT or 3M
    if (myBids.length === 1 && pLast.level === 2 && pLast.strain === 'NT') {
      if (myFirst.strain === 'NT') {
        // Partner invited 2NT over our 12-14 1NT
        if (hcp >= 14) {
          return safeFallback(makeBidCall(3, 'NT'), {
            focusHint: '搭档 2NT 邀局，检查自己属于 12–14 点中的高限还是低限。',
            rationaleHint: `你是 14 点高限，加上搭档 11–12 点足够 25+ 点成局。`,
            explanation: `1NT 高限（14 点）接受邀局，进叫 3NT。`,
          });
        }
        return {
          call: { type: 'PASS' },
          focusHint: '搭档 2NT 邀局，判断自己是否处于 12–14 点低限。',
          rationaleHint: `你只有 ${hcp} 点低限，联手可能不足 25 点。`,
          explanation: `1NT 低限（${hcp} 点）拒绝邀局，停在 2NT。`,
        };
      } else {
        if (hcp >= 14) {
          return safeFallback(makeBidCall(3, 'NT'), {
            focusHint: '搭档 2NT 邀局，若非低限开叫即可进 3NT。',
            rationaleHint: `你有 ${hcp} 点，联手已达到成局实力。`,
            explanation: `接受搭档 2NT 邀局，进叫 3NT。`,
          });
        }
        return {
          call: { type: 'PASS' },
          focusHint: '评估自己是否为最低限开叫。',
          rationaleHint: `只有 ${hcp} 点低限，停在 2NT 更稳妥。`,
          explanation: `低限开叫拒绝邀局，选择 Pass。`,
        };
      }
    }

    // Partner raised our major to 2M (6-9) or 3M (10-12)
    if (
      myBids.length === 1 &&
      (myFirst.strain === 'H' || myFirst.strain === 'S') &&
      pLast.strain === myFirst.strain
    ) {
      if (pLast.level === 3) {
        if (hcp >= 14) {
          return safeFallback(makeBidCall(4, myFirst.strain), {
            focusHint: '搭档跳加叫 3 阶邀局（10–12 点），非低限即可成局。',
            rationaleHint: `你持 ${hcp} 点非最低限，联手达到 25+ 点成局线。`,
            explanation: `接受邀局，进叫 4${myFirst.strain} 成局。`,
          });
        }
        return {
          call: { type: 'PASS' },
          focusHint: '搭档邀局时，12–13 点均型低限通常停叫。',
          rationaleHint: `你仅 ${hcp} 点低限，强冲 4 阶容易宕约。`,
          explanation: `低限拒绝邀局，停在 3${myFirst.strain}。`,
        };
      }
      if (pLast.level === 2) {
        if (hcp >= 18) {
          return safeFallback(makeBidCall(4, myFirst.strain), {
            focusHint: '搭档简单加叫承诺 6–9 点，检查你是否有 18+ 点直接成局。',
            rationaleHint: `你持 ${hcp} 点强牌，即使搭档只有 7 点也够 4${myFirst.strain}。`,
            explanation: `持 ${hcp} 点强牌直接叫上 4${myFirst.strain}。`,
          });
        }
        if (hcp >= 16) {
          return safeFallback(makeBidCall(3, myFirst.strain), {
            focusHint: '16–17 点属于中等实力，可以再叫 3 阶邀请搭档。',
            rationaleHint: `你有 ${hcp} 点，若搭档在 6–9 点的高限（8–9 点）就能成局。`,
            explanation: `再叫 3${myFirst.strain} 邀请搭档，展示 16–17 点。`,
          });
        }
        return {
          call: { type: 'PASS' },
          focusHint: '低限开叫遇到搭档 6–9 点简单加叫，通常停在 2 阶部分定约。',
          rationaleHint: `你持 ${hcp} 点，联手约 18–24 点，不足以稳定成局。`,
          explanation: `低限开叫无额外实力，选择 Pass 停在 2${myFirst.strain}。`,
        };
      }
    }

    // Partner bid a new major (e.g. 1C - 1H or 1D - 1S)
    if (
      myBids.length === 1 &&
      (pLast.strain === 'H' || pLast.strain === 'S') &&
      pLast.strain !== myFirst.strain
    ) {
      const pMajor = pLast.strain;
      if (suitCounts[pMajor] >= 4) {
        const targetLvl: BidLevel = hcp >= 18 ? 4 : hcp >= 15 ? 3 : 2;
        return safeFallback(makeBidCall(targetLvl, pMajor), {
          focusHint: '搭档亮出 4 张以上高花，先检查自己是否也有 4 张支持形成 8 张配合！',
          rationaleHint: `你有 ${suitCounts[pMajor]} 张${SUIT_ZH[pMajor]}与 ${hcp} 点，按点力分档支持搭档高花。`,
          explanation: `持有 4+ 张${SUIT_ZH[pMajor]}配合，按点力（${hcp} 点）加叫至 ${targetLvl}${pMajor}。`,
        });
      }
      // Show 4-card spade suit over 1H at 1-level
      if (pMajor === 'H' && suitCounts.S >= 4 && isLegal(makeBidCall(1, 'S'), legalCalls)) {
        return safeFallback(makeBidCall(1, 'S'), {
          focusHint: '没有红桃配合时，若有 4 张黑桃可以在一阶便宜亮出。',
          rationaleHint: `你有 4 张黑桃，再叫 1♠ 不升高阶数且能找到 4-4 黑桃配合。`,
          explanation: `再叫 1♠ 展示 4 张黑桃，继续寻找高花配合。`,
        });
      }
      // Rebid 6+ opening suit
      if (myFirst.strain !== 'NT' && suitCounts[myFirst.strain] >= 6) {
        const lvl: BidLevel = hcp >= 16 ? 3 : 2;
        return safeFallback(makeBidCall(lvl, myFirst.strain), {
          focusHint: '没有配合搭档的花色时，检查自己的开叫花色是否有 6 张以上。',
          rationaleHint: `你的${SUIT_ZH[myFirst.strain]}有 ${suitCounts[myFirst.strain]} 张，重叫可明确表达 6+ 张长套。`,
          explanation: `重叫 ${lvl}${myFirst.strain}，向搭档说明持有 6+ 张${SUIT_ZH[myFirst.strain]}。`,
        });
      }
      // Rebid NT when balanced
      if (isBalanced) {
        if (hcp >= 18 && isLegal(makeBidCall(2, 'NT'), legalCalls)) {
          return safeFallback(makeBidCall(2, 'NT'), {
            focusHint: '18–19 点均型强牌且无配合时，跳再叫 2NT 表达额外实力。',
            rationaleHint: `手牌 ${hcp} 点均型，超过普通 1NT 再叫范围。`,
            explanation: `跳再叫 2NT 表示 18–19 点均型强牌。`,
          });
        }
        if (isLegal(makeBidCall(1, 'NT'), legalCalls)) {
          return safeFallback(makeBidCall(1, 'NT'), {
            focusHint: '无配合的均型开叫人常用无将再叫来限定点力范围。',
            rationaleHint: `你持 ${hcp} 点均型（${shapeString}），没有配合搭档的高花。`,
            explanation: `再叫 1NT 描述均型牌力（本体系下 15–17 点均型在开叫一阶花色后再叫 1NT）。`,
          });
        }
      }
    }

    // Default after constructive sequence -> Pass safely
    return {
      call: { type: 'PASS' },
      focusHint: '双方已交换过核心信息，检查是否还有额外未表达的点力或配合。',
      rationaleHint: `当前停在 ${lastBid.level}${lastBid.strain}，已基本反映手牌实力（${hcp} 点）。`,
      explanation: `已完成当前牌力描述，选择 Pass 停叫。`,
    };
  }

  // =========================================================================
  // CASE 4: COMPETITIVE BIDDING (Opponent opened, we haven't bid yet)
  // =========================================================================
  if (myBids.length === 0 && partnerBids.length === 0 && oppBids.length >= 1 && lastBid) {
    const oppLast = oppBids[oppBids.length - 1];

    // Overcall 1NT with 15-17 balanced + stopper in opp suit
    if (
      oppLast.level === 1 &&
      oppLast.strain !== 'NT' &&
      hcp >= 15 &&
      hcp <= 17 &&
      isBalanced &&
      hasStopper(hand, oppLast.strain) &&
      isLegal(makeBidCall(1, 'NT'), legalCalls)
    ) {
      return safeFallback(makeBidCall(1, 'NT'), {
        focusHint: '对手开叫一阶花色后，15–17 点均型且在对方花色有止张时可以争叫 1NT。',
        rationaleHint: `你有 ${hcp} 点均型，且在${SUIT_ZH[oppLast.strain]}持有止张。`,
        explanation: `争叫 1NT（15–17 点均型且对方花色有止张）。`,
      });
    }

    // Natural 5+ suit overcall
    const bestOvercallSuit = SUITS_DISPLAY.filter(
      (s) => s !== oppLast.strain && suitCounts[s] >= 5 && getSuitHonorStrength(hand, s) >= 4
    ).sort((a, b) => suitCounts[b] - suitCounts[a] || getSuitHonorStrength(hand, b) - getSuitHonorStrength(hand, a))[0];

    if (bestOvercallSuit && oppLast.level <= 2) {
      const cand1 = makeBidCall(1, bestOvercallSuit);
      const cand2 = makeBidCall(2, bestOvercallSuit);
      if (isLegal(cand1, legalCalls) && hcp >= 8 && hcp <= 16) {
        return safeFallback(cand1, {
          focusHint: '对手开叫后，有一手带大牌的 5 张以上好套可以在一阶竞争争叫。',
          rationaleHint: `你有 ${hcp} 点和 ${suitCounts[bestOvercallSuit]} 张优质${SUIT_ZH[bestOvercallSuit]}，满足一阶争叫条件。`,
          explanation: `争叫 1${bestOvercallSuit}，抢占空间并提示搭档首攻方向。`,
        });
      }
      if (isLegal(cand2, legalCalls) && hcp >= 11 && hcp <= 16 && suitCounts[bestOvercallSuit] >= 5) {
        return safeFallback(cand2, {
          focusHint: '二阶争叫比一阶要求更高，需要较好的 5–6 张套与 11+ 点。',
          rationaleHint: `手牌 ${hcp} 点且持有优质${SUIT_ZH[bestOvercallSuit]}，具备二阶争叫实力。`,
          explanation: `争叫 2${bestOvercallSuit} 参与竞争。`,
          acceptableAlternatives: [{ type: 'PASS' }],
        });
      }
    }

    // Takeout Double (12+ HCP, short in opp suit <=2, support for unbid suits)
    if (
      oppLast.level <= 2 &&
      oppLast.strain !== 'NT' &&
      hcp >= 12 &&
      suitCounts[oppLast.strain] <= 2 &&
      SUITS_DISPLAY.filter((s) => s !== oppLast.strain).every((s) => suitCounts[s] >= 3) &&
      isLegal({ type: 'DOUBLE' }, legalCalls)
    ) {
      return {
        call: { type: 'DOUBLE' },
        focusHint: '持开叫实力、在对方花色偏短且其余三门花色都有支持时，考虑技术性加倍！',
        rationaleHint: `你有 ${hcp} 点，对方花色仅 ${suitCounts[oppLast.strain]} 张，其余三门均至少 3 张。`,
        explanation: `叫出技术性加倍（X），请求搭档在其余三门花色中选择最长的一门应叫。`,
      };
    }

    // Penalty Double against very high opponent contract when holding big HCP + trumps
    if (
      oppLast.level >= 4 &&
      oppLast.strain !== 'NT' &&
      hcp >= 14 &&
      suitCounts[oppLast.strain] >= 4 &&
      getSuitHonorStrength(hand, oppLast.strain) >= 5 &&
      isLegal({ type: 'DOUBLE' }, legalCalls)
    ) {
      return {
        call: { type: 'DOUBLE' },
        focusHint: '对手叫到高阶有将定约，而你手握大量大牌与将牌大牌时，评估惩罚性加倍。',
        rationaleHint: `你持 ${hcp} 点及 ${suitCounts[oppLast.strain]} 张带大牌的将牌，极有希望击宕对手。`,
        explanation: `叫出惩罚性加倍（X），争取获得更高宕墩罚分。`,
      };
    }
  }

  return {
    call: { type: 'PASS' },
    focusHint: '当前局势下先评估继续叫牌的风险与收益。',
    rationaleHint: `手牌 ${hcp} 点（${shapeString}），没有明显的竞争或加叫理由。`,
    explanation: `选择 Pass（不叫）是最稳妥的处理。`,
  };
}

export function chooseAiBid(visible: VisibleGameState, difficulty: AiDifficulty): BidRecommendation {
  const rec = recommendBid(visible, difficulty);
  // Difficulty 1 (Beginner sparring) occasionally plays slightly conservative passes on marginal invites
  if (difficulty === 1 && rec.call.type === 'DOUBLE' && visible.legalCalls.some((c) => c.type === 'PASS')) {
    return {
      call: { type: 'PASS' },
      focusHint: rec.focusHint,
      rationaleHint: rec.rationaleHint,
      explanation: `入门陪练采用稳健策略，暂不加倍，选择 Pass（标准推荐为 ${callToString(rec.call)}）。`,
    };
  }
  return rec;
}
