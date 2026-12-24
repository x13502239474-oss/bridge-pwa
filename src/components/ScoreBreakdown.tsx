import React from 'react';
import { Contract, ScoreResult, Vulnerability } from '../engine';
import { SEAT_NAMES_ZH, VULNERABILITY_ZH } from '../utils/format';

interface ScoreBreakdownProps {
  score: ScoreResult;
  contract: Contract | null;
  vulnerability: Vulnerability;
}

export const ScoreBreakdown: React.FC<ScoreBreakdownProps> = ({
  score,
  contract,
  vulnerability,
}) => {
  const resultLabel = !contract
    ? '四家不叫流局'
    : score.delta === 0
      ? '刚好完成定约（=）'
      : score.delta > 0
        ? `完成并超 ${score.delta} 墩（+${score.delta}）`
        : `未完成，宕 ${Math.abs(score.delta)} 墩（${score.delta}）`;

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--navy-900)' }}>
            {score.contractText}
            {contract ? ` · ${SEAT_NAMES_ZH[contract.declarer]}坐庄` : ''}
          </div>
          <div className="muted">
            局况：{VULNERABILITY_ZH[vulnerability]} · {resultLabel}
            {contract ? `（实际 ${score.tricksTaken} 墩 / 目标 ${score.targetTricks} 墩）` : ''}
          </div>
        </div>
        <div
          className={`badge ${score.nsScore > 0 ? 'badge-ok' : score.nsScore < 0 ? 'badge-danger' : ''}`}
          style={{ fontSize: 15, padding: '6px 12px' }}
        >
          南北得分：{score.nsScore > 0 ? `+${score.nsScore}` : score.nsScore}
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
        {score.breakdown.map((item, idx) => (
          <div
            key={idx}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '7px 10px',
              background: '#fff',
              borderRadius: 8,
              border: '1px solid var(--border)',
              fontSize: 13,
            }}
          >
            <div>
              <strong>{item.label}</strong>
              <span className="muted" style={{ marginLeft: 8 }}>
                {item.formula}
              </span>
            </div>
            <strong style={{ color: item.points >= 0 ? 'var(--ok)' : 'var(--danger)' }}>
              {item.points >= 0 ? `+${item.points}` : item.points}
            </strong>
          </div>
        ))}
      </div>

      <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>
        提示：桥牌最终得分按「定约阶数 + 完成结果 + 局况」逐项计算，与发牌阶段估算牌力用的高张点（HCP）不是同一个概念。
      </div>
    </div>
  );
};
