import { formatContractText } from './contract';
import {
  Contract,
  isVulnerable,
  ScoreBreakdownItem,
  ScoreResult,
  Strain,
  Vulnerability,
} from './types';

function baseTrickScore(level: number, strain: Strain): number {
  if (strain === 'C' || strain === 'D') {
    return level * 20;
  }
  if (strain === 'H' || strain === 'S') {
    return level * 30;
  }
  // NT: 40 for first trick, 30 for each subsequent
  return 40 + (level - 1) * 30;
}

function baseTrickFormula(level: number, strain: Strain): string {
  if (strain === 'C' || strain === 'D') {
    return `低花每墩20分：${level} × 20`;
  }
  if (strain === 'H' || strain === 'S') {
    return `高花每墩30分：${level} × 30`;
  }
  return level === 1 ? `无将第1墩40分` : `无将首墩40分 + 其余${level - 1}墩 × 30分`;
}

export function calculateScore(
  contract: Contract,
  declarerTricks: number,
  vulnerability: Vulnerability
): ScoreResult {
  const vul = isVulnerable(contract.partnership, vulnerability);
  const target = contract.targetTricks;
  const delta = declarerTricks - target;
  const contractText = formatContractText(contract);
  const breakdown: ScoreBreakdownItem[] = [];

  if (delta >= 0) {
    // Contract MADE
    const rawTrickPts = baseTrickScore(contract.level, contract.strain);
    const mult =
      contract.doubled === 'REDOUBLED' ? 4 : contract.doubled === 'DOUBLED' ? 2 : 1;
    const trickPts = rawTrickPts * mult;

    breakdown.push({
      label: '定约墩分',
      formula:
        mult === 1
          ? baseTrickFormula(contract.level, contract.strain)
          : `${baseTrickFormula(contract.level, contract.strain)} × ${mult}（${contract.doubled === 'DOUBLED' ? '加倍' : '再加倍'}）`,
      points: trickPts,
    });

    // Game or part-score bonus
    if (trickPts >= 100) {
      const gameBonus = vul ? 500 : 300;
      breakdown.push({
        label: '成局奖分',
        formula: `定约墩分达到100分（${vul ? '有局' : '无局'}）`,
        points: gameBonus,
      });
    } else {
      breakdown.push({
        label: '部分定约奖分',
        formula: '定约墩分不足100分，固定奖励50分',
        points: 50,
      });
    }

    // Slam bonus
    if (contract.level === 6) {
      const slamBonus = vul ? 750 : 500;
      breakdown.push({
        label: '小满贯奖分',
        formula: `叫到并完成6阶定约（${vul ? '有局' : '无局'}）`,
        points: slamBonus,
      });
    } else if (contract.level === 7) {
      const grandBonus = vul ? 1500 : 1000;
      breakdown.push({
        label: '大满贯奖分',
        formula: `叫到并完成7阶定约（${vul ? '有局' : '无局'}）`,
        points: grandBonus,
      });
    }

    // Insult bonus for making doubled/redoubled contract
    if (contract.doubled === 'DOUBLED') {
      breakdown.push({
        label: '加倍成约奖分',
        formula: '被加倍后仍完成定约额外奖50分',
        points: 50,
      });
    } else if (contract.doubled === 'REDOUBLED') {
      breakdown.push({
        label: '再加倍成约奖分',
        formula: '再加倍后仍完成定约额外奖100分',
        points: 100,
      });
    }

    // Overtricks
    if (delta > 0) {
      let overPerTrick = 0;
      let overDesc = '';
      if (contract.doubled === 'NONE') {
        overPerTrick = contract.strain === 'C' || contract.strain === 'D' ? 20 : 30;
        overDesc = `${delta}超墩 × ${overPerTrick}分`;
      } else if (contract.doubled === 'DOUBLED') {
        overPerTrick = vul ? 200 : 100;
        overDesc = `加倍${vul ? '有局' : '无局'}：${delta}超墩 × ${overPerTrick}分`;
      } else {
        overPerTrick = vul ? 400 : 200;
        overDesc = `再加倍${vul ? '有局' : '无局'}：${delta}超墩 × ${overPerTrick}分`;
      }
      breakdown.push({
        label: '超墩分',
        formula: overDesc,
        points: delta * overPerTrick,
      });
    }

    const total = breakdown.reduce((sum, item) => sum + item.points, 0);
    return {
      contractText,
      made: true,
      tricksTaken: declarerTricks,
      targetTricks: target,
      delta,
      declarerPoints: total,
      nsScore: contract.partnership === 'NS' ? total : -total,
      ewScore: contract.partnership === 'EW' ? total : -total,
      breakdown,
    };
  }

  // Contract DEFEATED (undertricks)
  const down = Math.abs(delta);
  let penalty = 0;

  if (contract.doubled === 'NONE') {
    const perDown = vul ? 100 : 50;
    penalty = down * perDown;
    breakdown.push({
      label: '宕墩罚分',
      formula: `未加倍${vul ? '有局' : '无局'}：宕${down}墩 × ${perDown}分`,
      points: -penalty,
    });
  } else {
    const isRedoubled = contract.doubled === 'REDOUBLED';
    const mult = isRedoubled ? 2 : 1;
    let dblPenalty = 0;
    const parts: string[] = [];

    if (!vul) {
      for (let i = 1; i <= down; i++) {
        const step = i === 1 ? 100 : i <= 3 ? 200 : 300;
        dblPenalty += step;
        parts.push(`${step * mult}`);
      }
    } else {
      for (let i = 1; i <= down; i++) {
        const step = i === 1 ? 200 : 300;
        dblPenalty += step;
        parts.push(`${step * mult}`);
      }
    }
    penalty = dblPenalty * mult;
    breakdown.push({
      label: isRedoubled ? '再加倍宕墩罚分' : '加倍宕墩罚分',
      formula: `${isRedoubled ? '再加倍' : '加倍'}${vul ? '有局' : '无局'}宕${down}墩：${parts.join(' + ')}`,
      points: -penalty,
    });
  }

  return {
    contractText,
    made: false,
    tricksTaken: declarerTricks,
    targetTricks: target,
    delta,
    declarerPoints: -penalty,
    nsScore: contract.partnership === 'NS' ? -penalty : penalty,
    ewScore: contract.partnership === 'EW' ? -penalty : penalty,
    breakdown,
  };
}
