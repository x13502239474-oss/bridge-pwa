import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, RotateCcw } from 'lucide-react';
import {
  Card,
  createPlayFromContract,
  formatContractText,
  getLegalPlaysForCurrentTurn,
  groupHandBySuit,
  playCard,
  PlayState,
  Seat,
  SUITS_DISPLAY,
} from '../engine';
import { DEFENSE_DRILLS, DefenseDrill } from '../data/trainers/defenseDrills';
import { LearningProgress, recordDefenseResult } from '../storage';
import { formatCardLabel, isRedSuit, SEAT_NAMES_ZH, STRAIN_LABELS, SUIT_SYMBOLS } from '../utils/format';
import { HandDiagram } from '../components/HandDiagram';
import { HandFan } from '../components/HandFan';
import { PlayingCard } from '../components/PlayingCard';

interface DefenseTrainerPageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

function buildDefenseInitialState(drill: DefenseDrill): PlayState {
  let state = createPlayFromContract(drill.deal, drill.contract);
  for (const p of drill.prefillPlays) {
    state = playCard(state, p.card);
  }
  return state;
}

export const DefenseTrainerPage: React.FC<DefenseTrainerPageProps> = ({
  progress,
  onProgressChange,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const drill = DEFENSE_DRILLS[selectedIdx];
  const [chosenCard, setChosenCard] = useState<Card | null>(null);
  const [revealAll, setRevealAll] = useState(false);

  const state = useMemo(() => buildDefenseInitialState(drill), [drill]);
  const legalCards = useMemo(() => getLegalPlaysForCurrentTurn(state), [state]);
  const legalIds = useMemo(() => new Set(legalCards.map((c) => c.id)), [legalCards]);

  const selectDrill = (idx: number) => {
    setSelectedIdx(idx);
    setChosenCard(null);
    setRevealAll(false);
  };

  const handlePickCard = (card: Card) => {
    if (chosenCard) return;
    setChosenCard(card);
    const isBest = card.id === drill.recommendedCard.id;
    const isAcc = Boolean(drill.acceptableCards?.some((c) => c.id === card.id));
    onProgressChange(recordDefenseResult(drill.id, isBest || isAcc));
  };

  const trickCards = useMemo(() => {
    const map = new Map<Seat, Card>();
    const active = state.currentTrick;
    if (active) {
      for (const p of active.plays) map.set(p.seat, p.card);
    }
    if (chosenCard) {
      map.set('S', chosenCard);
    }
    return map;
  }, [state.currentTrick, chosenCard]);

  const evalStatus = !chosenCard
    ? null
    : chosenCard.id === drill.recommendedCard.id
      ? 'best'
      : drill.acceptableCards?.some((c) => c.id === chosenCard.id)
        ? 'acceptable'
        : 'suboptimal';

  // Dummy is visible ONLY if opening lead has already occurred (dummyRevealed === true)
  const dummySeat = drill.contract.dummy;
  const dummyCardsVisible = state.dummyRevealed ? state.remainingHands[dummySeat] : null;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card-panel">
        <h1 className="section-title" style={{ fontSize: 21 }}>
          防守专项训练（{DEFENSE_DRILLS.length} 副隐蔽暗牌题）
        </h1>
        <p className="section-sub" style={{ marginBottom: 10 }}>
          严格遵守防守视野规则：作答前仅展示你的南家手牌与依法摊开的明手（首攻题明手尚未摊牌），作答后可展开四家完整牌张复盘。
        </p>
        <div className="chip-row">
          {DEFENSE_DRILLS.map((d, idx) => {
            const done = progress.defense.completedIds.includes(d.id);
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

      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-felt">{drill.theme}</span>
            <span className="badge">{drill.difficulty}</span>
            <strong style={{ fontSize: 16, color: 'var(--navy-900)' }}>{drill.title}</strong>
          </div>
          <span className="badge badge-warn">
            定约：{formatContractText(drill.contract)}（{SEAT_NAMES_ZH[drill.contract.declarer]}坐庄）
          </span>
        </div>

        <div className="callout" style={{ marginTop: 10 }}>
          <div>
            <strong>牌局背景：</strong>
            {drill.auctionSummary}
          </div>
          <div style={{ marginTop: 4 }}>
            <strong>你的防守抉择：</strong>
            {drill.scenarioPrompt}
          </div>
        </div>
      </div>

      {/* Defense Table with Strict Legal Visibility */}
      <div className="bridge-felt">
        <div className="table-grid">
          {/* North Partner (strictly hidden until post-mortem) */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span className="seat-pill">北家 N（搭档 · 暗牌不可见）</span>
            <div style={{ display: 'flex', gap: 2 }}>
              {state.remainingHands.N.slice(0, 7).map((c) => (
                <PlayingCard key={c.id} faceDown size="mini" />
              ))}
            </div>
          </div>

          {/* Middle: West / Trick / East */}
          <div className="table-middle">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span className="seat-pill">
                西 W {drill.contract.declarer === 'W' ? '·庄家' : '·明手'}
              </span>
              {dummySeat === 'W' && dummyCardsVisible ? (
                <div style={{ background: 'rgba(255,255,255,0.95)', color: '#111', borderRadius: 8, padding: 5 }}>
                  <HandDiagram cards={dummyCardsVisible} title="明手(已摊)" compact />
                </div>
              ) : (
                <span className="seat-pill" style={{ fontSize: 11 }}>暗牌</span>
              )}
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
                  background: 'rgba(10,24,46,0.72)',
                  padding: '3px 8px',
                  borderRadius: 999,
                }}
              >
                {drill.contract.strain === 'NT' ? 'NT' : `将 ${STRAIN_LABELS[drill.contract.strain]}`}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span className="seat-pill">
                东 E {drill.contract.declarer === 'E' ? '·庄家' : '·明手'}
              </span>
              {dummySeat === 'E' && dummyCardsVisible ? (
                <div style={{ background: 'rgba(255,255,255,0.95)', color: '#111', borderRadius: 8, padding: 5 }}>
                  <HandDiagram cards={dummyCardsVisible} title="明手(已摊)" compact />
                </div>
              ) : (
                <span className="seat-pill" style={{ fontSize: 11 }}>
                  {dummySeat === 'E' ? '首攻后摊牌' : '暗牌'}
                </span>
              )}
            </div>
          </div>

          {/* South Defender Hand */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <span className={`seat-pill ${!chosenCard ? 'active-turn' : ''}`}>
              南家 S（防守方 · 点击一张合法牌作答）
            </span>
            <HandFan
              cards={state.remainingHands.S}
              legalCardIds={!chosenCard ? legalIds : undefined}
              highlightedCardId={chosenCard ? drill.recommendedCard.id : null}
              selectedCardId={chosenCard?.id ?? null}
              size="lg"
              disabled={Boolean(chosenCard)}
              onCardClick={handlePickCard}
            />
          </div>
        </div>
      </div>

      {/* Dummy helper view on narrow mobile screens when dummy is revealed */}
      {dummyCardsVisible && (
        <div className="card-panel" style={{ padding: 12 }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6, color: 'var(--navy-900)' }}>
            当前依法可见的明手牌张（{SEAT_NAMES_ZH[dummySeat]}）：
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {SUITS_DISPLAY.map((s) => {
              const sc = groupHandBySuit(dummyCardsVisible)[s];
              return (
                <span key={s} className={isRedSuit(s) ? 'suit-red' : 'suit-black'} style={{ fontWeight: 700, fontSize: 14 }}>
                  {SUIT_SYMBOLS[s]} {sc.length > 0 ? sc.map((c) => formatCardLabel(c).slice(1)).join(' ') : '—'}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Feedback & Post-mortem Four-Hand Reveal */}
      {chosenCard && (
        <div className="card-panel">
          <div
            className={`callout ${
              evalStatus === 'best'
                ? 'callout-ok'
                : evalStatus === 'acceptable'
                  ? 'callout-warn'
                  : 'callout-danger'
            }`}
          >
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>
              {evalStatus === 'best'
                ? `防守精准！推荐出牌正是 ${formatCardLabel(drill.recommendedCard)}。`
                : evalStatus === 'acceptable'
                  ? `你选择的 ${formatCardLabel(chosenCard)} 同样合理！首选推荐为 ${formatCardLabel(drill.recommendedCard)}。`
                  : `你选择了 ${formatCardLabel(chosenCard)}，推荐防守出牌是 ${formatCardLabel(drill.recommendedCard)}。`}
            </div>
            <div>{drill.explanation}</div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setRevealAll((r) => !r)}
            >
              <Eye size={14} />
              {revealAll ? '收起四家完整牌张' : '展开四家完整牌张复盘'}
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => selectDrill(selectedIdx)}>
              <RotateCcw size={14} />
              重做本题
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => selectDrill((selectedIdx + 1) % DEFENSE_DRILLS.length)}
            >
              下一道防守题
              <ArrowRight size={14} />
            </button>
          </div>

          {revealAll && (
            <div style={{ marginTop: 14 }}>
              <div className="muted" style={{ marginBottom: 6 }}>
                四家完整起手牌（请注意区分：作答时你只能看到南家与已摊开的明手，不能以事后上帝视角苛责合理选择）：
              </div>
              <div className="grid-4">
                {(['N', 'E', 'S', 'W'] as Seat[]).map((s) => (
                  <HandDiagram key={s} cards={drill.deal.hands[s]} title={SEAT_NAMES_ZH[s]} compact />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
