import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import {
  Card,
  createPlayFromContract,
  formatContractText,
  getControllingSeat,
  getLegalPlaysForCurrentTurn,
  groupHandBySuit,
  playCard,
  PlayState,
  Seat,
  SUITS_DISPLAY,
} from '../engine';
import { buildVisibleState, chooseAiCard } from '../ai';
import { DECLARER_DRILLS, DeclarerDrill } from '../data/trainers/declarerDrills';
import { LearningProgress, recordDeclarerResult } from '../storage';
import { formatCardLabel, isRedSuit, SEAT_NAMES_ZH, STRAIN_LABELS, SUIT_SYMBOLS } from '../utils/format';
import { HandDiagram } from '../components/HandDiagram';
import { HandFan } from '../components/HandFan';
import { PlayingCard } from '../components/PlayingCard';

interface DeclarerTrainerPageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

function initDrillPlay(drill: DeclarerDrill): PlayState {
  const initial = createPlayFromContract(drill.deal, drill.contract);
  // Automatically play the scripted opening lead so dummy immediately reveals!
  return playCard(initial, drill.openingLead);
}

export const DeclarerTrainerPage: React.FC<DeclarerTrainerPageProps> = ({
  progress,
  onProgressChange,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const drill = DECLARER_DRILLS[selectedIdx];
  const [state, setState] = useState<PlayState>(() => initDrillPlay(drill));
  const [showSolution, setShowSolution] = useState(false);
  const [recordedId, setRecordedId] = useState<string | null>(null);

  const selectDrill = (idx: number) => {
    setSelectedIdx(idx);
    setState(initDrillPlay(DECLARER_DRILLS[idx]));
    setShowSolution(false);
    setRecordedId(null);
  };

  const controlling = getControllingSeat(state, state.currentTurn);
  const isHumanTurn = state.phase === 'PLAY' && controlling === 'S';
  const legalCards = useMemo(() => getLegalPlaysForCurrentTurn(state), [state]);
  const legalIds = useMemo(() => new Set(legalCards.map((c) => c.id)), [legalCards]);

  // AI Defenders act automatically
  useEffect(() => {
    if (state.phase !== 'PLAY' || isHumanTurn) return;
    const timer = window.setTimeout(() => {
      const vis = buildVisibleState(state);
      const rec = chooseAiCard(vis, 3);
      setState((prev) => playCard(prev, rec.card));
    }, 420);
    return () => window.clearTimeout(timer);
  }, [state, isHumanTurn]);

  // Record completion
  useEffect(() => {
    if (state.phase !== 'COMPLETE') return;
    const key = `${drill.id}-${state.tricks.length}`;
    if (recordedId === key) return;
    setRecordedId(key);
    const made = state.tricksWon.NS >= drill.contract.targetTricks;
    onProgressChange(recordDeclarerResult(drill.id, made));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  const currentTrickNum = state.currentTrick?.number ?? state.tricks.length;
  const activeCheckpoint = drill.checkpoints.find((cp) => cp.trickNumber === currentTrickNum);

  const trickCards = useMemo(() => {
    const map = new Map<Seat, Card>();
    const active =
      state.currentTrick && state.currentTrick.plays.length > 0
        ? state.currentTrick
        : state.tricks[state.tricks.length - 1];
    if (active) {
      for (const p of active.plays) map.set(p.seat, p.card);
    }
    return map;
  }, [state.currentTrick, state.tricks]);

  const isDummyTurn = isHumanTurn && state.currentTurn === 'N';
  const madeContract = state.phase === 'COMPLETE' && state.tricksWon.NS >= drill.contract.targetTricks;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card-panel">
        <h1 className="section-title" style={{ fontSize: 21 }}>
          做庄专项训练（{DECLARER_DRILLS.length} 副经校验牌例）
        </h1>
        <p className="section-sub" style={{ marginBottom: 10 }}>
          跳过叫牌直接进入定约实战，覆盖数赢墩、数输墩、建立长套、进手张、飞牌、清将、将吃、忍让与安全打法。
        </p>

        <div className="chip-row">
          {DECLARER_DRILLS.map((d, idx) => {
            const done = progress.declarer.completedIds.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                className={`chip ${idx === selectedIdx ? 'active' : ''}`}
                onClick={() => selectDrill(idx)}
              >
                {done ? '✓ ' : ''}
                {idx + 1}. {d.theme}
              </button>
            );
          })}
        </div>
      </div>

      {/* Drill Brief */}
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-felt">{drill.theme}</span>
            <span className="badge">{drill.difficulty}</span>
            <strong style={{ fontSize: 16, color: 'var(--navy-900)' }}>{drill.title}</strong>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setShowSolution((s) => !s)}
            >
              <HelpCircle size={14} />
              {showSolution ? '隐藏解题思路' : '查看解题思路'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => selectDrill(selectedIdx)}
            >
              <RotateCcw size={14} />
              重打本副
            </button>
          </div>
        </div>

        <div className="callout" style={{ marginTop: 10 }}>
          <div>
            <strong>定约与目标：</strong>
            {formatContractText(drill.contract)}（南家坐庄 · 目标 {drill.contract.targetTricks} 墩 · 首攻{' '}
            {formatCardLabel(drill.openingLead)}）
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>已知信息：</strong>
            {drill.knownInfo}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>你需要解决：</strong>
            {drill.problemStatement}
          </div>
        </div>

        {activeCheckpoint && state.phase === 'PLAY' && (
          <div className="callout callout-warn" style={{ marginTop: 10 }}>
            <strong>关键节点讲解（第 {activeCheckpoint.trickNumber} 墩 · {activeCheckpoint.title}）：</strong>
            {activeCheckpoint.guidance}
          </div>
        )}

        {showSolution && (
          <div className="callout callout-ok" style={{ marginTop: 10 }}>
            <strong>参考做庄路线：</strong>
            {drill.solutionSummary}
          </div>
        )}
      </div>

      {/* Playable Felt Table */}
      <div className="bridge-felt">
        <div className="table-grid">
          {/* North Dummy */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className={`seat-pill ${isDummyTurn ? 'active-turn' : ''}`}>
                北家 N（明手）{isDummyTurn ? ' · 请点此出牌' : ''}
              </span>
              <span className="seat-pill">
                已赢：{state.tricksWon.NS} / 目标 {drill.contract.targetTricks} 墩
              </span>
              <span className="seat-pill">防守已赢：{state.tricksWon.EW} 墩</span>
            </div>

            <div className="dummy-grid">
              {SUITS_DISPLAY.map((suit) => {
                const sc = groupHandBySuit(state.remainingHands.N)[suit];
                if (sc.length === 0) return null;
                return (
                  <div className="dummy-suit-group" key={suit}>
                    <span
                      className={isRedSuit(suit) ? 'suit-red' : 'suit-black'}
                      style={{ background: '#fff', borderRadius: 4, padding: '0 4px', fontWeight: 800, fontSize: 12 }}
                    >
                      {SUIT_SYMBOLS[suit]}
                    </span>
                    {sc.map((c) => {
                      const canPlay = isDummyTurn && legalIds.has(c.id);
                      return (
                        <PlayingCard
                          key={c.id}
                          card={c}
                          size="sm"
                          playable={canPlay}
                          disabled={isDummyTurn && !canPlay}
                          onClick={canPlay ? () => setState((prev) => playCard(prev, c)) : undefined}
                        />
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Center */}
          <div className="table-middle">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span className={`seat-pill ${state.currentTurn === 'W' && state.phase === 'PLAY' ? 'active-turn' : ''}`}>
                西 W ({state.remainingHands.W.length})
              </span>
            </div>

            <div className="trick-arena">
              {(['N', 'E', 'S', 'W'] as Seat[]).map((s) => {
                const c = trickCards.get(s);
                return (
                  <div className={`trick-slot slot-${s}`} key={s}>
                    {c && <PlayingCard card={c} size="sm" />}
                  </div>
                );
              })}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  fontSize: 11,
                  fontWeight: 700,
                  background: 'rgba(10,24,46,0.7)',
                  padding: '3px 8px',
                  borderRadius: 999,
                }}
              >
                {drill.contract.strain === 'NT' ? 'NT' : `将 ${STRAIN_LABELS[drill.contract.strain]}`}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span className={`seat-pill ${state.currentTurn === 'E' && state.phase === 'PLAY' ? 'active-turn' : ''}`}>
                东 E ({state.remainingHands.E.length})
              </span>
            </div>
          </div>

          {/* South Declarer */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span className={`seat-pill ${isHumanTurn && state.currentTurn === 'S' ? 'active-turn' : ''}`}>
              南家 S（庄家）{isHumanTurn && state.currentTurn === 'S' ? ' · 轮到你出牌' : ''}
            </span>
            <HandFan
              cards={state.remainingHands.S}
              legalCardIds={isHumanTurn && state.currentTurn === 'S' ? legalIds : undefined}
              size="lg"
              disabled={!(isHumanTurn && state.currentTurn === 'S')}
              onCardClick={(c) => setState((prev) => playCard(prev, c))}
            />
          </div>
        </div>
      </div>

      {/* Completion Result */}
      {state.phase === 'COMPLETE' && (
        <div className="card-panel">
          <div className={`callout ${madeContract ? 'callout-ok' : 'callout-warn'}`} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 16 }}>
              <CheckCircle2 size={18} />
              {madeContract
                ? `恭喜完成 ${formatContractText(drill.contract)}！你赢得了 ${state.tricksWon.NS} 墩（目标 ${drill.contract.targetTricks} 墩）。`
                : `本局赢得 ${state.tricksWon.NS} 墩，距目标 ${drill.contract.targetTricks} 墩还差 ${drill.contract.targetTricks - state.tricksWon.NS} 墩，可以重打尝试参考路线！`}
            </div>
            <div style={{ marginTop: 6 }}>
              <strong>教学总结：</strong>
              {drill.solutionSummary}
            </div>
          </div>

          <h3 className="section-title" style={{ fontSize: 15 }}>四家完整牌张复盘</h3>
          <div className="grid-4" style={{ marginBottom: 12 }}>
            {(['N', 'E', 'S', 'W'] as Seat[]).map((s) => (
              <HandDiagram key={s} cards={drill.deal.hands[s]} title={SEAT_NAMES_ZH[s]} compact />
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => selectDrill(selectedIdx)}>
              再练一次
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => selectDrill((selectedIdx + 1) % DECLARER_DRILLS.length)}
            >
              下一副做庄题
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
