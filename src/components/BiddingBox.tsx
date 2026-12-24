import React from 'react';
import { AuctionState, BidLevel, Call, isCallLegal, STRAINS_ORDER } from '../engine';
import { isRedSuit, STRAIN_LABELS } from '../utils/format';

interface BiddingBoxProps {
  auction: AuctionState;
  disabled?: boolean;
  highlightedCallKey?: string | null;
  onSelectCall: (call: Call) => void;
  /** Optional callback when user taps an illegal bid in educational demos */
  onIllegalAttempt?: (call: Call, reason: string) => void;
}

export const BiddingBox: React.FC<BiddingBoxProps> = ({
  auction,
  disabled = false,
  highlightedCallKey,
  onSelectCall,
  onIllegalAttempt,
}) => {
  const levels: BidLevel[] = [1, 2, 3, 4, 5, 6, 7];

  const handleTap = (call: Call) => {
    if (disabled) return;
    const check = isCallLegal(auction, call);
    if (!check.legal) {
      onIllegalAttempt?.(call, check.reason ?? '该叫品当前不合法');
      return;
    }
    onSelectCall(call);
  };

  const passCheck = isCallLegal(auction, { type: 'PASS' });
  const dblCheck = isCallLegal(auction, { type: 'DOUBLE' });
  const rdblCheck = isCallLegal(auction, { type: 'REDOUBLE' });

  return (
    <div>
      <div className="bidding-grid">
        {levels.map((level) =>
          STRAINS_ORDER.map((strain) => {
            const call: Call = { type: 'BID', level, strain };
            const check = isCallLegal(auction, call);
            const key = `${level}${strain}`;
            const isHighlighted = highlightedCallKey === key;
            const red = isRedSuit(strain);
            const isBtnDisabled = disabled || (!check.legal && !onIllegalAttempt);

            return (
              <button
                key={key}
                type="button"
                className={`bid-btn ${red ? 'suit-red' : 'suit-black'}`}
                disabled={isBtnDisabled}
                style={{
                  opacity: check.legal ? 1 : 0.42,
                  outline: isHighlighted ? '2px solid #d97706' : undefined,
                  background: isHighlighted ? '#fffbeb' : undefined,
                }}
                onClick={() => handleTap(call)}
              >
                {level}
                {STRAIN_LABELS[strain]}
              </button>
            );
          })
        )}
      </div>

      <div className="bid-special-row">
        <button
          type="button"
          className="bid-btn bid-pass"
          disabled={disabled || (!passCheck.legal && !onIllegalAttempt)}
          style={{ outline: highlightedCallKey === 'Pass' ? '3px solid #f59e0b' : undefined }}
          onClick={() => handleTap({ type: 'PASS' })}
        >
          Pass（不叫）
        </button>
        <button
          type="button"
          className="bid-btn bid-dbl"
          disabled={disabled || (!dblCheck.legal && !onIllegalAttempt)}
          style={{
            opacity: dblCheck.legal ? 1 : 0.35,
            outline: highlightedCallKey === 'X' ? '3px solid #f59e0b' : undefined,
          }}
          onClick={() => handleTap({ type: 'DOUBLE' })}
        >
          X 加倍
        </button>
        <button
          type="button"
          className="bid-btn bid-rdbl"
          disabled={disabled || (!rdblCheck.legal && !onIllegalAttempt)}
          style={{
            opacity: rdblCheck.legal ? 1 : 0.35,
            outline: highlightedCallKey === 'XX' ? '3px solid #f59e0b' : undefined,
          }}
          onClick={() => handleTap({ type: 'REDOUBLE' })}
        >
          XX 再加倍
        </button>
      </div>
    </div>
  );
};
