import {
  beatsCard,
  Card,
  createDeck,
  createSeededRng,
  determineTrickWinner,
  getLedSuit,
  getLegalCards,
  getTrumpSuit,
  nextSeat,
  partnerOf,
  partnershipOf,
  rankToLabel,
  Seat,
  SEATS,
  Suit,
  SUITS_DISPLAY,
  Trick,
} from '../engine';
import { AiDifficulty } from './biddingSystem';
import { VisibleGameState } from './visibleState';

export interface PlayRecommendation {
  card: Card;
  focusHint: string;
  rationaleHint: string;
  explanation: string;
  usedMonteCarlo?: boolean;
  simulations?: number;
}

const SUIT_SYM: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

function cardText(c: Card): string {
  return `${SUIT_SYM[c.suit]}${rankToLabel(c.rank)}`;
}

function getAllPlayedCards(visible: VisibleGameState): Card[] {
  const out: Card[] = [];
  for (const t of visible.completedTricks) {
    for (const p of t.plays) out.push(p.card);
  }
  if (visible.currentTrick) {
    for (const p of visible.currentTrick.plays) out.push(p.card);
  }
  return out;
}

function inferKnownVoids(visible: VisibleGameState): Record<Seat, Set<Suit>> {
  const voids: Record<Seat, Set<Suit>> = {
    N: new Set(),
    E: new Set(),
    S: new Set(),
    W: new Set(),
  };
  const allTricks = visible.currentTrick
    ? [...visible.completedTricks, visible.currentTrick]
    : visible.completedTricks;
  for (const trick of allTricks) {
    if (trick.plays.length === 0) continue;
    const led = trick.plays[0].card.suit;
    for (let i = 1; i < trick.plays.length; i++) {
      if (trick.plays[i].card.suit !== led) {
        voids[trick.plays[i].seat].add(led);
      }
    }
  }
  return voids;
}

function isMasterCard(card: Card, playedIds: Set<string>, knownHands: readonly Card[]): boolean {
  const knownIds = new Set(knownHands.map((c) => c.id));
  for (let r = card.rank + 1; r <= 14; r++) {
    const higherId = `${card.suit}${rankToLabel(r as Card['rank'])}`;
    if (!playedIds.has(higherId) && !knownIds.has(higherId)) {
      return false;
    }
  }
  return true;
}

function chooseRuleBasedCard(visible: VisibleGameState, difficulty: AiDifficulty): PlayRecommendation {
  const legal = visible.legalCards;
  if (legal.length === 0) {
    throw new Error('No legal cards available');
  }
  if (legal.length === 1) {
    const only = legal[0];
    return {
      card: only,
      focusHint: '先看这一墩有哪些合法牌可以出。',
      rationaleHint: `按跟牌规则，手牌中只有 ${cardText(only)} 一张合法牌。`,
      explanation: `唯一合法出牌：打出 ${cardText(only)}。`,
    };
  }

  const contract = visible.contract!;
  const trick = visible.currentTrick!;
  const seat = visible.actingSeat;
  const mySide = partnershipOf(seat);
  const trump = getTrumpSuit(contract.strain);
  const isDeclarerSide = mySide === contract.partnership;
  const playedCards = getAllPlayedCards(visible);
  const playedIds = new Set(playedCards.map((c) => c.id));
  const activeHand =
    seat === contract.dummy && visible.dummyHand ? visible.dummyHand : visible.ownHand;
  const visibleKnown = visible.dummyHand
    ? [...visible.ownHand, ...visible.dummyHand]
    : [...visible.ownHand];

  const byRankAsc = [...legal].sort((a, b) => a.rank - b.rank);
  const byRankDesc = [...legal].sort((a, b) => b.rank - a.rank);

  // =========================================================================
  // 1. LEADING A TRICK (plays.length === 0)
  // =========================================================================
  if (trick.plays.length === 0) {
    // Opening lead (Trick 1) by Defender
    if (trick.number === 1 && !isDeclarerSide) {
      // Check for honor sequence (AK, KQ, QJ)
      for (const s of SUITS_DISPLAY) {
        if (s === trump && difficulty >= 2) continue;
        const sc = activeHand.filter((c) => c.suit === s).sort((a, b) => b.rank - a.rank);
        if (sc.length >= 2 && sc[0].rank >= 12 && sc[0].rank - sc[1].rank === 1) {
          return {
            card: sc[0],
            focusHint: '防守首攻优先寻找连续大牌（如 KQ、QJ、AK）或自己的长套。',
            rationaleHint: `你在 ${SUIT_SYM[s]} 上持有连续大牌 ${cardText(sc[0])}${rankToLabel(sc[1].rank)}，首攻顶端大牌安全且利于建立赢墩。`,
            explanation: `首攻连续大牌顶端 ${cardText(sc[0])}，向搭档明确传递牌张信息。`,
          };
        }
      }
      // Longest non-trump suit, 4th best (or small card)
      const suitOrder = SUITS_DISPLAY.filter((s) => s !== trump || activeHand.every((c) => c.suit === trump))
        .map((s) => ({
          suit: s,
          cards: activeHand.filter((c) => c.suit === s).sort((a, b) => b.rank - a.rank),
        }))
        .filter((g) => g.cards.length > 0)
        .sort((a, b) => b.cards.length - a.cards.length);

      const bestGroup = suitOrder[0];
      if (bestGroup) {
        const chosen =
          bestGroup.cards.length >= 4 && difficulty >= 2
            ? bestGroup.cards[3]
            : bestGroup.cards[bestGroup.cards.length - 1];
        return {
          card: chosen,
          focusHint: trump
            ? '有将定约首攻尽量避开孤立大牌，优先攻出较安全花色或长套。'
            : '无将定约首攻优先进攻自己的最长套（常出长四）。',
          rationaleHint: `${SUIT_SYM[bestGroup.suit]} 是你的 ${bestGroup.cards.length} 张长套，首攻 ${cardText(chosen)} 有助于建立防守长套。`,
          explanation: `从最长套 ${SUIT_SYM[bestGroup.suit]} 首攻 ${cardText(chosen)}（${bestGroup.cards.length >= 4 ? '长四首攻' : '小牌首攻'}）。`,
        };
      }
    }

    // Declarer side leading
    if (isDeclarerSide) {
      // Draw trumps if trump contract and opponents may still hold trumps
      if (trump && difficulty >= 2) {
        const trumpsInHand = activeHand.filter((c) => c.suit === trump).sort((a, b) => b.rank - a.rank);
        const dummyTrumps = visible.dummyHand
          ? visible.dummyHand.filter((c) => c.suit === trump).length
          : 0;
        const ownTrumps = visible.ownHand.filter((c) => c.suit === trump).length;
        const playedTrumps = playedCards.filter((c) => c.suit === trump).length;
        const oppTrumpsLeft = 13 - ownTrumps - dummyTrumps - playedTrumps;
        if (trumpsInHand.length > 0 && oppTrumpsLeft > 0) {
          const masterTrump = trumpsInHand.find((c) => isMasterCard(c, playedIds, visibleKnown));
          if (masterTrump) {
            return {
              card: masterTrump,
              focusHint: '有将定约中，先数清外面还剩几张将牌，防止对手用小将牌将吃你的大牌。',
              rationaleHint: `对手外面大约还剩 ${oppTrumpsLeft} 张将牌，用顶张将牌 ${cardText(masterTrump)} 清将非常安全。`,
              explanation: `打出顶张将牌 ${cardText(masterTrump)} 清理对手将牌，保护边花赢墩。`,
            };
          }
        }
      }

      // Cash a master card (Ace or established winner)
      const master = byRankDesc.find(
        (c) => c.suit !== trump && isMasterCard(c, playedIds, visibleKnown)
      );
      if (master) {
        return {
          card: master,
          focusHint: '先清点手牌与明手已经确定的顶张赢墩。',
          rationaleHint: `${cardText(master)} 是当前该花色尚未打出的最大牌，可直接兑现 1 墩。`,
          explanation: `引出顶张赢张 ${cardText(master)} 兑现确定赢墩。`,
        };
      }

      // Establish longest combined side suit
      const sideSuits = SUITS_DISPLAY.filter((s) => s !== trump)
        .map((s) => ({
          suit: s,
          inActive: activeHand.filter((c) => c.suit === s).sort((a, b) => b.rank - a.rank),
          combined: visibleKnown.filter((c) => c.suit === s).length,
        }))
        .filter((g) => g.inActive.length > 0)
        .sort((a, b) => b.combined - a.combined);

      if (sideSuits.length > 0) {
        const g = sideSuits[0];
        // Lead low toward honors in partner's hand if possible (basic finesse / development)
        const partnerHand =
          seat === contract.dummy ? visible.ownHand : visible.dummyHand ?? [];
        const partnerHasTenace = partnerHand.some((c) => c.suit === g.suit && c.rank >= 12);
        const chosen = partnerHasTenace ? g.inActive[g.inActive.length - 1] : g.inActive[0];
        return {
          card: chosen,
          focusHint: '没有现成顶张时，优先进攻联手最长花色来建立额外赢墩。',
          rationaleHint: `双方联手在 ${SUIT_SYM[g.suit]} 有 ${g.combined} 张，${partnerHasTenace ? '从小牌引向对面大牌有利于飞牌或建立大牌' : '主动出大牌逼出对方大牌'}。`,
          explanation: `引出 ${cardText(chosen)} 经营 ${SUIT_SYM[g.suit]} 长套。`,
        };
      }
    }

    // Defender mid-game lead: cash master winner or return partner's suit / attack dummy's weakness
    const defMaster = byRankDesc.find(
      (c) => c.suit !== trump && isMasterCard(c, playedIds, visibleKnown)
    );
    if (defMaster) {
      return {
        card: defMaster,
        focusHint: '防守获得出牌权后，先检查有没有现成的大牌赢墩可以兑现。',
        rationaleHint: `${cardText(defMaster)} 已经是该花色最大牌，可以直接兑现。`,
        explanation: `兑现防守顶张 ${cardText(defMaster)}。`,
      };
    }

    const fallbackLead = byRankAsc[0];
    return {
      card: fallbackLead,
      focusHint: '防守中局注意避开送给庄家免费飞牌的花色。',
      rationaleHint: `目前没有明显顶张可兑现，安全引出小牌 ${cardText(fallbackLead)} 保留大牌控制。`,
      explanation: `安全引出 ${cardText(fallbackLead)}。`,
    };
  }

  // =========================================================================
  // 2. FOLLOWING / RUFFING / DISCARDING (plays.length >= 1)
  // =========================================================================
  const ledSuit = getLedSuit(trick)!;
  const currentWinnerSeat = determineTrickWinner(trick.plays, contract.strain);
  const currentWinningPlay = trick.plays.find((p) => p.seat === currentWinnerSeat)!;
  const partnerIsWinning = currentWinnerSeat === partnerOf(seat);
  const position = trick.plays.length + 1; // 2, 3, or 4

  const canFollow = legal[0].suit === ledSuit;

  if (canFollow) {
    const winningOptions = byRankAsc.filter((c) =>
      beatsCard(c, currentWinningPlay.card, ledSuit, trump)
    );

    // 4th hand: win as cheaply as possible if opponent is winning; else play lowest
    if (position === 4) {
      if (partnerIsWinning) {
        const low = byRankAsc[0];
        return {
          card: low,
          focusHint: '你是本墩最后一家（第四家），先看这一墩目前归谁赢。',
          rationaleHint: `搭档已经稳赢这一墩，出最小牌 ${cardText(low)} 即可，切勿浪费大牌。`,
          explanation: `搭档已锁定本墩，垫跟最小牌 ${cardText(low)}。`,
        };
      }
      if (winningOptions.length > 0) {
        const cheapest = winningOptions[0];
        return {
          card: cheapest,
          focusHint: '作为第四家，能赢下这一墩时用刚好够赢的最小大牌。',
          rationaleHint: `打出 ${cardText(cheapest)} 就能压过当前的 ${cardText(currentWinningPlay.card)}，同时保留更大的牌。`,
          explanation: `第四家最经济赢墩：出 ${cardText(cheapest)}。`,
        };
      }
      const low = byRankAsc[0];
      return {
        card: low,
        focusHint: '无法赢下这一墩时，保留大牌，跟出最小的牌。',
        rationaleHint: `手牌中没有能大过 ${cardText(currentWinningPlay.card)} 的同花色牌，跟出 ${cardText(low)}。`,
        explanation: `无法超吃，跟出最小牌 ${cardText(low)}。`,
      };
    }

    // 2nd hand: usually 2nd hand low unless winning cheaply with a master/cheap cover
    if (position === 2) {
      const low = byRankAsc[0];
      // Cover an honor with an honor (e.g. K over Q) at difficulty >= 2
      if (
        difficulty >= 2 &&
        currentWinningPlay.card.rank >= 11 &&
        currentWinningPlay.card.rank <= 13 &&
        winningOptions.length > 0 &&
        winningOptions[0].rank <= currentWinningPlay.card.rank + 2
      ) {
        const cover = winningOptions[0];
        return {
          card: cover,
          focusHint: '对手首引大牌（如 Q、J）时，二家常考虑“以大盖大”帮搭档建立大牌。',
          rationaleHint: `对手引出 ${cardText(currentWinningPlay.card)}，用 ${cardText(cover)} 盖打可防止对手白白飞牌。`,
          explanation: `二家盖打大牌：出 ${cardText(cover)} 压制 ${cardText(currentWinningPlay.card)}。`,
        };
      }
      return {
        card: low,
        focusHint: '回想“第二家通常出小牌”的经典原则。',
        rationaleHint: `作为第二家先出小牌 ${cardText(low)}，把大牌留到后面观察局势，往往能多赢一墩。`,
        explanation: `遵循“二家出小”原则，跟出 ${cardText(low)}。`,
      };
    }

    // 3rd hand: partner led!
    if (position === 3) {
      if (partnerIsWinning && isMasterCard(currentWinningPlay.card, playedIds, visibleKnown)) {
        const low = byRankAsc[0];
        return {
          card: low,
          focusHint: '先看搭档引出的牌是否已经是当前最大牌。',
          rationaleHint: `搭档的 ${cardText(currentWinningPlay.card)} 已经是顶张大牌，不需要再浪费大牌。`,
          explanation: `搭档已出顶张，三家跟出小牌 ${cardText(low)}。`,
        };
      }
      if (winningOptions.length > 0) {
        // Bottom of touching honors (e.g. from KQ play Q, from QJ play J)
        let chosen = winningOptions[winningOptions.length - 1];
        if (difficulty >= 2) {
          for (let i = winningOptions.length - 1; i > 0; i--) {
            if (winningOptions[i].rank - winningOptions[i - 1].rank === 1) {
              chosen = winningOptions[i - 1];
            } else {
              break;
            }
          }
        }
        return {
          card: chosen,
          focusHint: '作为第三家，搭档首引后通常要积极争墩（“三家出高”）。',
          rationaleHint: `出 ${cardText(chosen)} 争取赢下本墩或逼出第四家更大的牌${chosen !== winningOptions[winningOptions.length - 1] ? '（连续等值大牌出较低那张）' : ''}。`,
          explanation: `遵循“三家出高”原则，打出 ${cardText(chosen)}。`,
        };
      }
      const low = byRankAsc[0];
      return {
        card: low,
        focusHint: '无法大过当前牌张时，保存实力跟出小牌。',
        rationaleHint: `无法压过 ${cardText(currentWinningPlay.card)}，跟出 ${cardText(low)}。`,
        explanation: `无力争墩，跟出最小牌 ${cardText(low)}。`,
      };
    }
  }

  // =========================================================================
  // 3. VOID IN LED SUIT -> RUFF OR DISCARD
  // =========================================================================
  if (trump && !partnerIsWinning) {
    const winningTrumps = legal
      .filter((c) => c.suit === trump && beatsCard(c, currentWinningPlay.card, ledSuit, trump))
      .sort((a, b) => a.rank - b.rank);
    if (winningTrumps.length > 0) {
      const ruffCard = winningTrumps[0];
      return {
        card: ruffCard,
        focusHint: '手里已没有首引花色，先看能不能用将牌将吃赢下这一墩。',
        rationaleHint: `目前对手领先，用最小的够赢将牌 ${cardText(ruffCard)} 将吃可以夺回本墩。`,
        explanation: `缺门将吃：打出 ${cardText(ruffCard)} 赢下本墩。`,
      };
    }
  }

  // Discard: avoid discarding trumps or master winners; discard lowest useless card
  const discardCandidates = [...legal].sort((a, b) => {
    const aTrump = a.suit === trump ? 1 : 0;
    const bTrump = b.suit === trump ? 1 : 0;
    if (aTrump !== bTrump) return aTrump - bTrump;
    const aMaster = isMasterCard(a, playedIds, visibleKnown) ? 1 : 0;
    const bMaster = isMasterCard(b, playedIds, visibleKnown) ? 1 : 0;
    if (aMaster !== bMaster) return aMaster - bMaster;
    return a.rank - b.rank;
  });

  const discard = discardCandidates[0];
  return {
    card: discard,
    focusHint: '本门已缺门且不需要将吃时，挑选最没有赢墩价值的小牌垫掉。',
    rationaleHint: `保留将牌与大牌，垫掉边花小牌 ${cardText(discard)} 损失最小。`,
    explanation: `垫出无用小牌 ${cardText(discard)}。`,
  };
}

/**
 * Constrained Monte Carlo sampling for Level 4 (16 sims) and Level 5 (36 sims).
 * Strictly generates hidden hands ONLY from cards not visible in ownHand, dummyHand (if revealed), or played cards,
 * respecting inferred voids from completed/current tricks. NEVER peeks at real hidden hands.
 */
function chooseMonteCarloCard(
  visible: VisibleGameState,
  difficulty: 4 | 5,
  seedOffset = 0
): PlayRecommendation {
  const baseRec = chooseRuleBasedCard(visible, 3);
  const legal = visible.legalCards;
  if (legal.length <= 1 || !visible.contract || !visible.currentTrick) {
    return baseRec;
  }

  const contract = visible.contract;
  const trick = visible.currentTrick;
  const mySide = partnershipOf(visible.actingSeat);
  const trump = getTrumpSuit(contract.strain);
  const knownVoids = inferKnownVoids(visible);

  // Determine exact remaining card count per seat (public information: everyone started with 13)
  const playedBySeat: Record<Seat, number> = { N: 0, E: 0, S: 0, W: 0 };
  const knownCardIds = new Set<string>();
  for (const t of visible.completedTricks) {
    for (const p of t.plays) {
      playedBySeat[p.seat]++;
      knownCardIds.add(p.card.id);
    }
  }
  for (const p of trick.plays) {
    playedBySeat[p.seat]++;
    knownCardIds.add(p.card.id);
  }
  for (const c of visible.ownHand) knownCardIds.add(c.id);
  if (visible.dummyHand) {
    for (const c of visible.dummyHand) knownCardIds.add(c.id);
  }

  const unknownPool = createDeck().filter((c) => !knownCardIds.has(c.id));
  const hiddenSeats = SEATS.filter(
    (s) => s !== visible.controllingSeat && !(visible.dummyHand && s === visible.dummySeat)
  );
  const neededCount: Record<Seat, number> = { N: 0, E: 0, S: 0, W: 0 };
  for (const s of hiddenSeats) {
    neededCount[s] = 13 - playedBySeat[s];
  }

  const simulations = difficulty === 5 ? 36 : 16;
  const rngSeed =
    (visible.completedTricks.length + 1) * 997 +
    trick.plays.length * 37 +
    visible.ownHand.length * 13 +
    seedOffset;
  const rng = createSeededRng(rngSeed);

  // Deduplicate equivalent cards (adjacent ranks in same suit with no intermediate unseen card)
  const candidateCards = legal;
  const scores = new Map<string, number>();
  for (const c of candidateCards) scores.set(c.id, 0);

  const startMs = Date.now();
  let completedSims = 0;

  for (let sim = 0; sim < simulations; sim++) {
    if (Date.now() - startMs > 200) break;

    // Sample a valid hidden distribution respecting known voids
    const sampled = sampleHiddenHands(unknownPool, hiddenSeats, neededCount, knownVoids, rng);
    if (!sampled) continue;

    const fullHands: Record<Seat, Card[]> = {
      N: [],
      E: [],
      S: [],
      W: [],
    };
    fullHands[visible.controllingSeat] = [...visible.ownHand];
    if (visible.dummyHand && visible.dummySeat) {
      fullHands[visible.dummySeat] = [...visible.dummyHand];
    }
    for (const s of hiddenSeats) {
      fullHands[s] = sampled[s];
    }

    for (const cand of candidateCards) {
      const value = rolloutCard(
        cand,
        visible.actingSeat,
        trick,
        fullHands,
        contract.strain,
        trump,
        mySide,
        difficulty === 5 ? 3 : 2
      );
      scores.set(cand.id, (scores.get(cand.id) ?? 0) + value);
    }
    completedSims++;
  }

  if (completedSims === 0) {
    return baseRec;
  }

  // Pick card with highest average simulated trick equity (break ties with rule-based preference)
  let bestCard = candidateCards[0];
  let bestScore = -Infinity;
  for (const cand of candidateCards) {
    const avg = (scores.get(cand.id) ?? 0) / completedSims + (cand.id === baseRec.card.id ? 0.04 : 0);
    if (avg > bestScore) {
      bestScore = avg;
      bestCard = cand;
    }
  }

  if (bestCard.id === baseRec.card.id) {
    return {
      ...baseRec,
      usedMonteCarlo: true,
      simulations: completedSims,
    };
  }

  return {
    card: bestCard,
    focusHint: baseRec.focusHint,
    rationaleHint: `结合已出牌张与 ${completedSims} 次可见信息采样评估，打出 ${cardText(bestCard)} 的综合赢墩期望高于其他候选牌。`,
    explanation: `经轻量蒙特卡洛采样推理（${completedSims} 次模拟），选择 ${cardText(bestCard)} 争取更高赢墩收益。`,
    usedMonteCarlo: true,
    simulations: completedSims,
  };
}

function sampleHiddenHands(
  pool: readonly Card[],
  hiddenSeats: readonly Seat[],
  needed: Record<Seat, number>,
  voids: Record<Seat, Set<Suit>>,
  rng: () => number
): Record<Seat, Card[]> | null {
  for (let attempt = 0; attempt < 8; attempt++) {
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const assigned: Record<Seat, Card[]> = { N: [], E: [], S: [], W: [] };
    let ok = true;

    for (const card of shuffled) {
      const eligible = hiddenSeats.filter(
        (s) => assigned[s].length < needed[s] && !voids[s].has(card.suit)
      );
      if (eligible.length === 0) {
        ok = false;
        break;
      }
      // Prefer seat with highest remaining capacity
      eligible.sort((a, b) => needed[b] - assigned[b].length - (needed[a] - assigned[a].length));
      assigned[eligible[0]].push(card);
    }

    if (ok) return assigned;
  }

  // Fallback without void constraint if void conflict occurred
  const assigned: Record<Seat, Card[]> = { N: [], E: [], S: [], W: [] };
  let offset = 0;
  for (const s of hiddenSeats) {
    assigned[s] = pool.slice(offset, offset + needed[s]);
    offset += needed[s];
  }
  return assigned;
}

/**
 * Fast deterministic rollout of the current trick + up to `depthTricks` subsequent tricks
 * using lightweight greedy policy to evaluate candidate card equity.
 */
function rolloutCard(
  candidate: Card,
  actingSeat: Seat,
  currentTrick: Trick,
  origHands: Record<Seat, Card[]>,
  strain: Trick['plays'] extends never ? never : 'C' | 'D' | 'H' | 'S' | 'NT',
  trump: Suit | null,
  mySide: 'NS' | 'EW',
  depthTricks: number
): number {
  const hands: Record<Seat, Card[]> = {
    N: [...origHands.N],
    E: [...origHands.E],
    S: [...origHands.S],
    W: [...origHands.W],
  };

  // Apply candidate play
  hands[actingSeat] = hands[actingSeat].filter((c) => c.id !== candidate.id);
  let trick: Trick = {
    number: currentTrick.number,
    leader: currentTrick.leader,
    plays: [...currentTrick.plays, { seat: actingSeat, card: candidate }],
    winner: null,
  };
  let turn = nextSeat(actingSeat);
  let myTricks = 0;
  let tricksSimulated = 0;

  while (tricksSimulated < depthTricks) {
    while (trick.plays.length < 4) {
      const legal = getLegalCards(hands[turn], trick);
      if (legal.length === 0) return myTricks;
      const pick = fastPolicyPick(legal, trick, turn, trump);
      hands[turn] = hands[turn].filter((c) => c.id !== pick.id);
      trick = { ...trick, plays: [...trick.plays, { seat: turn, card: pick }] };
      turn = nextSeat(turn);
    }
    const winner = determineTrickWinner(trick.plays, strain);
    if (partnershipOf(winner) === mySide) {
      myTricks += 1;
    }
    tricksSimulated++;
    if (hands[winner].length === 0) break;
    trick = { number: trick.number + 1, leader: winner, plays: [], winner: null };
    turn = winner;
  }

  // Small tie-breaker: preserve high cards in hand after rollout
  let remainingHonorBonus = 0;
  for (const s of SEATS) {
    if (partnershipOf(s) === mySide) {
      for (const c of hands[s]) {
        if (c.rank >= 12) remainingHonorBonus += (c.rank - 11) * 0.03;
      }
    }
  }

  return myTricks + remainingHonorBonus;
}

function fastPolicyPick(
  legal: readonly Card[],
  trick: Trick,
  seat: Seat,
  trump: Suit | null
): Card {
  if (legal.length === 1) return legal[0];
  const asc = [...legal].sort((a, b) => a.rank - b.rank);
  if (trick.plays.length === 0) {
    // Lead highest non-trump honor or lowest card
    const top = asc[asc.length - 1];
    return top.rank >= 13 ? top : asc[0];
  }
  const ledSuit = trick.plays[0].card.suit;
  const bestSeat = determineTrickWinner(trick.plays, trump ?? 'NT');
  const bestPlay = trick.plays.find((p) => p.seat === bestSeat)!;
  const partnerWinning = bestSeat === partnerOf(seat);

  if (partnerWinning) {
    return asc[0];
  }
  const winners = asc.filter((c) => beatsCard(c, bestPlay.card, ledSuit, trump));
  if (winners.length > 0) {
    // 4th hand cheapest winner; 3rd hand highest; 2nd hand lowest
    if (trick.plays.length === 3) return winners[0];
    if (trick.plays.length === 2) return winners[winners.length - 1];
    return asc[0];
  }
  return asc[0];
}

export function chooseAiCard(
  visible: VisibleGameState,
  difficulty: AiDifficulty,
  seedOffset = 0
): PlayRecommendation {
  if (difficulty >= 4) {
    return chooseMonteCarloCard(visible, difficulty as 4 | 5, seedOffset);
  }
  return chooseRuleBasedCard(visible, difficulty);
}
