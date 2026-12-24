import React from 'react';
import { Card, sortHand } from '../engine';
import { PlayingCard } from './PlayingCard';

interface HandFanProps {
  cards: readonly Card[];
  legalCardIds?: Set<string>;
  selectedCardId?: string | null;
  highlightedCardId?: string | null;
  alternatingColors?: boolean;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  cardBadges?: Record<string, string>;
  onCardClick?: (card: Card) => void;
}

export const HandFan: React.FC<HandFanProps> = ({
  cards,
  legalCardIds,
  selectedCardId,
  highlightedCardId,
  alternatingColors = true,
  size = 'lg',
  disabled = false,
  cardBadges,
  onCardClick,
}) => {
  const sorted = sortHand(cards, alternatingColors);

  return (
    <div className="hand-fan" role="group" aria-label="手牌区">
      {sorted.map((card) => {
        const isLegal = legalCardIds ? legalCardIds.has(card.id) : true;
        const cardDisabled = disabled || (legalCardIds !== undefined && !isLegal);
        return (
          <div className="hand-fan-item" key={card.id}>
            <PlayingCard
              card={card}
              size={size}
              playable={!cardDisabled && Boolean(onCardClick) && Boolean(legalCardIds)}
              selected={selectedCardId === card.id}
              highlighted={highlightedCardId === card.id}
              disabled={cardDisabled}
              badge={cardBadges?.[card.id]}
              onClick={onCardClick && !cardDisabled ? () => onCardClick(card) : undefined}
            />
          </div>
        );
      })}
    </div>
  );
};
