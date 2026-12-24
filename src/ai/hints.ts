import { callToString, PlayState, rankToLabel, Suit } from '../engine';
import { AiDifficulty, recommendBid } from './biddingSystem';
import { chooseAiCard } from './playStrategy';
import { buildVisibleState } from './visibleState';

export interface ThreeTierHint {
  level1Focus: string;
  level2Rationale: string;
  level3Recommendation: string;
  recommendedActionLabel: string;
}

const SUIT_SYM: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

export function getProgressiveHint(
  state: PlayState,
  difficulty: AiDifficulty = 3
): ThreeTierHint | null {
  const visible = buildVisibleState(state);

  if (state.phase === 'AUCTION') {
    const rec = recommendBid(visible, difficulty);
    const label = callToString(rec.call);
    return {
      level1Focus: rec.focusHint,
      level2Rationale: rec.rationaleHint,
      level3Recommendation: `推荐叫品：${label}。${rec.explanation}`,
      recommendedActionLabel: label,
    };
  }

  if (state.phase === 'PLAY') {
    const rec = chooseAiCard(visible, difficulty);
    const label = `${SUIT_SYM[rec.card.suit]}${rankToLabel(rec.card.rank)}`;
    return {
      level1Focus: rec.focusHint,
      level2Rationale: rec.rationaleHint,
      level3Recommendation: `推荐出牌：${label}。${rec.explanation}`,
      recommendedActionLabel: label,
    };
  }

  return null;
}
