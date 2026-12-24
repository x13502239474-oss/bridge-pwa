import React from 'react';
import { Card, groupHandBySuit, rankToLabel, Suit, SUITS_DISPLAY } from '../engine';
import { isRedSuit, SUIT_SYMBOLS } from '../utils/format';

interface HandDiagramProps {
  cards: readonly Card[];
  title?: string;
  compact?: boolean;
}

export const HandDiagram: React.FC<HandDiagramProps> = ({ cards, title, compact = false }) => {
  const grouped = groupHandBySuit(cards);

  return (
    <div className="hand-diagram" style={{ padding: compact ? '7px 10px' : '10px 14px' }}>
      {title && (
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--navy-900)', marginBottom: 4 }}>
          {title}
        </div>
      )}
      {SUITS_DISPLAY.map((suit: Suit) => {
        const sc = grouped[suit];
        const red = isRedSuit(suit);
        return (
          <div className="hand-diagram-row" key={suit}>
            <span
              className={red ? 'suit-red' : 'suit-black'}
              style={{ width: 18, fontWeight: 700, fontSize: 15 }}
            >
              {SUIT_SYMBOLS[suit]}
            </span>
            <span style={{ letterSpacing: '0.06em', fontWeight: 600 }}>
              {sc.length > 0 ? sc.map((c) => rankToLabel(c.rank)).join(' ') : '—（缺门）'}
            </span>
          </div>
        );
      })}
    </div>
  );
};
