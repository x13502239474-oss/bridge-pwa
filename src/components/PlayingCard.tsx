import React from 'react';
import { Card, rankToLabel } from '../engine';
import { isRedSuit, SUIT_SYMBOLS } from '../utils/format';

export interface PlayingCardProps {
  card?: Card;
  faceDown?: boolean;
  size?: 'mini' | 'sm' | 'md' | 'lg';
  playable?: boolean;
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  badge?: string;
  onClick?: () => void;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  faceDown = false,
  size = 'md',
  playable = false,
  selected = false,
  highlighted = false,
  disabled = false,
  badge,
  onClick,
}) => {
  if (faceDown || !card) {
    return (
      <div
        className={`playing-card size-${size} face-down`}
        aria-label="背面扑克牌"
      />
    );
  }

  const red = isRedSuit(card.suit);
  const symbol = SUIT_SYMBOLS[card.suit];
  const rankStr = rankToLabel(card.rank);
  const classes = [
    'playing-card',
    `size-${size}`,
    red ? 'suit-red' : 'suit-black',
    playable ? 'playable' : '',
    selected ? 'selected' : '',
    highlighted ? 'highlighted' : '',
    disabled ? 'disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={classes}
      onClick={disabled ? undefined : onClick}
      disabled={disabled && !onClick}
      aria-label={`${symbol}${rankStr}`}
      style={{ cursor: onClick && !disabled ? 'pointer' : disabled ? 'not-allowed' : 'default' }}
    >
      {badge && <span className="card-badge">{badge}</span>}
      <div className="card-corner">
        <span className="card-rank">{rankStr}</span>
        <span className="card-suit-small">{symbol}</span>
      </div>
      <div className="card-center-suit">{symbol}</div>
    </button>
  );
};
