import React from 'react';
import { AuctionEntry, Seat } from '../engine';
import { formatCallLabel, isRedSuit } from '../utils/format';

interface BiddingHistoryProps {
  dealer: Seat;
  entries: readonly AuctionEntry[];
  compact?: boolean;
}

const COLUMNS: Seat[] = ['W', 'N', 'E', 'S'];
const COL_LABEL: Record<Seat, string> = {
  W: '西 W',
  N: '北 N',
  E: '东 E',
  S: '南 S',
};

export const BiddingHistory: React.FC<BiddingHistoryProps> = ({
  dealer,
  entries,
  compact = false,
}) => {
  const startOffset = COLUMNS.indexOf(dealer);
  const cells: (AuctionEntry | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (const e of entries) {
    cells.push(e);
  }
  while (cells.length % 4 !== 0) {
    cells.push(null);
  }

  const rows: (AuctionEntry | null)[][] = [];
  for (let i = 0; i < cells.length; i += 4) {
    rows.push(cells.slice(i, i + 4));
  }

  return (
    <div>
      <table className="auction-table">
        <thead>
          <tr>
            {COLUMNS.map((seat) => (
              <th key={seat}>
                {COL_LABEL[seat]}
                {seat === dealer ? ' *' : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="muted">
                等待 {COL_LABEL[dealer]} 开始叫牌…
              </td>
            </tr>
          ) : (
            rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => {
                  if (!cell) return <td key={cIdx}>—</td>;
                  const label = formatCallLabel(cell.call);
                  const red =
                    cell.call.type === 'BID' && isRedSuit(cell.call.strain)
                      ? 'suit-red'
                      : cell.call.type === 'DOUBLE'
                        ? 'suit-red'
                        : '';
                  return (
                    <td
                      key={cIdx}
                      className={red}
                      style={{ fontWeight: cell.call.type === 'PASS' ? 400 : 700 }}
                      title={cell.explanation}
                    >
                      {label}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>

      {!compact && entries.some((e) => e.explanation) && (
        <div style={{ marginTop: 10, display: 'grid', gap: 6 }}>
          {entries
            .filter((e) => e.explanation)
            .slice(-4)
            .map((e, i) => (
              <div key={i} className="muted" style={{ fontSize: 12 }}>
                <strong>
                  {COL_LABEL[e.seat]} {formatCallLabel(e.call)}：
                </strong>
                {e.explanation}
              </div>
            ))}
        </div>
      )}
    </div>
  );
};
