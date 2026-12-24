import React, { useMemo, useState } from 'react';
import {
  buildAuctionFromCalls,
  Call,
  callToString,
  cardHcp,
  determineTrickWinner,
  evaluateHand,
  parseCall,
  parseCard,
  parseHand,
  Seat,
  SUITS_DISPLAY,
} from '../engine';
import { LessonDemoConfig } from '../data/lessons';
import { formatCallLabel, SEAT_SHORT_ZH, STRAIN_LABELS, SUIT_NAMES_ZH, SUIT_SYMBOLS } from '../utils/format';
import { BiddingBox } from './BiddingBox';
import { BiddingHistory } from './BiddingHistory';
import { HandFan } from './HandFan';
import { PlayingCard } from './PlayingCard';

export const LessonInteractiveDemo: React.FC<{ demo: LessonDemoConfig }> = ({ demo }) => {
  switch (demo.type) {
    case 'trick-walkthrough':
      return <TrickWalkthroughDemo demo={demo} />;
    case 'hcp-calculator':
      return <HcpCalculatorDemo demo={demo} />;
    case 'shape-analyzer':
      return <ShapeAnalyzerDemo demo={demo} />;
    case 'bidding-board':
      return <BiddingBoardDemo demo={demo} />;
    case 'winner-loser-board':
      return <WinnerLoserDemo demo={demo} />;
  }
};

const TrickWalkthroughDemo: React.FC<{
  demo: Extract<LessonDemoConfig, { type: 'trick-walkthrough' }>;
}> = ({ demo }) => {
  const [step, setStep] = useState(1);

  const visiblePlays = demo.plays.slice(0, step);
  const parsedPlays = visiblePlays.map((p) => ({
    seat: p.seat,
    card: parseCard(p.cardCode),
    note: p.note,
  }));

  const winnerSeat: Seat | null =
    step === demo.plays.length
      ? determineTrickWinner(
          parsedPlays.map((p) => ({ seat: p.seat, card: p.card })),
          demo.strain
        )
      : null;

  const bySeat = new Map(parsedPlays.map((p) => [p.seat, p.card]));
  const activeNote = parsedPlays[parsedPlays.length - 1]?.note;

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{demo.title}</strong>
        <span className="badge badge-felt">
          {demo.strain === 'NT' ? '无将 NT' : `将牌：${STRAIN_LABELS[demo.strain]}`}
        </span>
      </div>

      <div className="bridge-felt" style={{ padding: 14 }}>
        <div className="trick-arena" style={{ height: 185, maxWidth: 260 }}>
          {(['N', 'E', 'S', 'W'] as Seat[]).map((seat) => {
            const card = bySeat.get(seat);
            const isWin = winnerSeat === seat;
            return (
              <div className={`trick-slot slot-${seat}`} key={seat}>
                <span className={`seat-pill ${isWin ? 'active-turn' : ''}`} style={{ fontSize: 11, padding: '2px 7px' }}>
                  {SEAT_SHORT_ZH[seat]} {isWin ? '赢' : ''}
                </span>
                {card && <PlayingCard card={card} size="sm" highlighted={isWin} />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="callout" style={{ marginTop: 12 }}>
        <strong>第 {step} / {demo.plays.length} 张牌：</strong>
        {activeNote}
        {step === demo.plays.length && (
          <div style={{ marginTop: 6, color: 'var(--ok)', fontWeight: 600 }}>{demo.conclusion}</div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={step <= 1}
          onClick={() => setStep((s) => Math.max(1, s - 1))}
        >
          上一步
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={step >= demo.plays.length}
          onClick={() => setStep((s) => Math.min(demo.plays.length, s + 1))}
        >
          {step >= demo.plays.length ? '演示完成' : '出下一张牌'}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(1)}>
          重新演示
        </button>
      </div>
    </div>
  );
};

const HcpCalculatorDemo: React.FC<{
  demo: Extract<LessonDemoConfig, { type: 'hcp-calculator' }>;
}> = ({ demo }) => {
  const cards = useMemo(() => parseHand(demo.handSpec), [demo.handSpec]);
  const evaluation = useMemo(() => evaluateHand(cards), [cards]);
  const [revealedIds, setRevealedIds] = useState<string[]>(() =>
    cards.filter((c) => c.rank === 14).map((c) => c.id)
  );

  const toggleCard = (id: string) => {
    setRevealedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const revealAllHonors = () => {
    setRevealedIds(cards.filter((c) => cardHcp(c.rank) > 0).map((c) => c.id));
  };

  const selectedSum = cards
    .filter((c) => revealedIds.includes(c.id))
    .reduce((sum, c) => sum + cardHcp(c.rank), 0);

  const badges: Record<string, string> = {};
  for (const c of cards) {
    if (revealedIds.includes(c.id)) {
      const pts = cardHcp(c.rank);
      badges[c.id] = pts > 0 ? `+${pts}` : '0';
    }
  }

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{demo.title}</strong>
      <p className="muted" style={{ margin: '6px 0 8px' }}>
        {demo.prompt}
      </p>

      <HandFan
        cards={cards}
        size="md"
        cardBadges={badges}
        onCardClick={(card) => toggleCard(card.id)}
      />

      <div
        style={{
          marginTop: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-felt">已点选累计：{selectedSum} 点</span>
          <span className="badge">整手实际总高张点：{evaluation.hcp} 点</span>
          <span className="badge">牌型：{evaluation.shapeString}</span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={revealAllHonors}>
            标出全部大牌点
          </button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setRevealedIds([])}>
            清空标记
          </button>
        </div>
      </div>
    </div>
  );
};

const ShapeAnalyzerDemo: React.FC<{
  demo: Extract<LessonDemoConfig, { type: 'shape-analyzer' }>;
}> = ({ demo }) => {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = demo.presets[presetIdx];
  const cards = useMemo(() => parseHand(preset.handSpec), [preset.handSpec]);
  const ev = useMemo(() => evaluateHand(cards), [cards]);

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{demo.title}</strong>
      <div className="chip-row" style={{ margin: '10px 0' }}>
        {demo.presets.map((p, idx) => (
          <button
            key={p.label}
            type="button"
            className={`chip ${idx === presetIdx ? 'active' : ''}`}
            onClick={() => setPresetIdx(idx)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <HandFan cards={cards} size="sm" />

      <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
        {SUITS_DISPLAY.map((s) => {
          const cnt = ev.suitCounts[s];
          const pct = Math.round((cnt / 7) * 100);
          return (
            <div key={s} style={{ display: 'grid', gridTemplateColumns: '66px 1fr 48px', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span className={s === 'H' || s === 'D' ? 'suit-red' : 'suit-black'} style={{ fontWeight: 700 }}>
                {SUIT_SYMBOLS[s]} {SUIT_NAMES_ZH[s]}
              </span>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <span style={{ textAlign: 'right', fontWeight: 700 }}>{cnt} 张</span>
            </div>
          );
        })}
      </div>

      <div className="callout" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <span className="badge badge-felt">牌型：{ev.shapeString}</span>
          <span className={`badge ${ev.isBalanced ? 'badge-ok' : 'badge-warn'}`}>
            {ev.isBalanced ? '标准均型' : '非均型'}
          </span>
          <span className="badge">大牌点：{ev.hcp} HCP</span>
        </div>
        {preset.note}
      </div>
    </div>
  );
};

const BiddingBoardDemo: React.FC<{
  demo: Extract<LessonDemoConfig, { type: 'bidding-board' }>;
}> = ({ demo }) => {
  const auction = useMemo(
    () => buildAuctionFromCalls(demo.dealer, demo.initialCalls.map(parseCall)),
    [demo.dealer, demo.initialCalls]
  );
  const handCards = useMemo(() => (demo.handSpec ? parseHand(demo.handSpec) : null), [demo.handSpec]);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);

  const handleSelect = (call: Call) => {
    const key = callToString(call);
    const custom = demo.explanations[key];
    setFeedback({
      kind: 'ok',
      text: custom ?? `合法叫品：${formatCallLabel(call)}（高于当前最高叫品，符合递增顺序）。`,
    });
  };

  const handleIllegal = (call: Call, reason: string) => {
    setFeedback({
      kind: 'warn',
      text: `不合法（${formatCallLabel(call)}）：${reason}`,
    });
  };

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{demo.title}</strong>
      <p className="muted" style={{ margin: '6px 0 10px' }}>
        {demo.prompt}
      </p>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div>
          <BiddingHistory dealer={auction.dealer} entries={auction.entries} compact />
          {handCards && (
            <div style={{ marginTop: 10 }}>
              <div className="muted" style={{ marginBottom: 4 }}>
                你的手牌（{evaluateHand(handCards).hcp} 点 · {evaluateHand(handCards).shapeString}）：
              </div>
              <HandFan cards={handCards} size="sm" />
            </div>
          )}
        </div>

        <div>
          {!auction.isComplete ? (
            <BiddingBox
              auction={auction}
              onSelectCall={handleSelect}
              onIllegalAttempt={handleIllegal}
            />
          ) : (
            <div className="callout">
              本段演示叫牌已结束：
              {Object.entries(demo.explanations).map(([k, v]) => (
                <div key={k} style={{ marginTop: 4 }}>
                  <strong>{k}：</strong>
                  {v}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div className={`callout ${feedback.kind === 'ok' ? 'callout-ok' : 'callout-warn'}`} style={{ marginTop: 12 }}>
          {feedback.text}
        </div>
      )}
    </div>
  );
};

const WinnerLoserDemo: React.FC<{
  demo: Extract<LessonDemoConfig, { type: 'winner-loser-board' }>;
}> = ({ demo }) => {
  const declarerCards = useMemo(() => parseHand(demo.declarerHandSpec), [demo.declarerHandSpec]);
  const dummyCards = useMemo(() => parseHand(demo.dummyHandSpec), [demo.dummyHandSpec]);
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const toggle = (id: string) => {
    setChecked(false);
    setMarkedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const badges: Record<string, string> = {};
  for (const id of markedIds) {
    badges[id] = demo.mode === 'winners' ? '赢' : '输';
  }

  const matchedCount = markedIds.filter((id) => demo.solutionCardIds.includes(id)).length;
  const isPerfect =
    matchedCount === demo.solutionCardIds.length && markedIds.length === demo.solutionCardIds.length;

  return (
    <div className="card-panel" style={{ background: '#f8fafc' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{demo.title}</strong>
        <span className="badge badge-felt">{demo.contractLabel}</span>
      </div>

      <div style={{ marginTop: 10 }}>
        <div className="muted">明手（北家 N）— 点击标记顶张{demo.mode === 'winners' ? '赢墩' : '输墩'}：</div>
        <HandFan cards={dummyCards} size="sm" cardBadges={badges} onCardClick={(c) => toggle(c.id)} />
      </div>

      <div style={{ marginTop: 8 }}>
        <div className="muted">庄家（南家 S）：</div>
        <HandFan cards={declarerCards} size="sm" cardBadges={badges} onCardClick={(c) => toggle(c.id)} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <span className="badge">已标记：{markedIds.length} 张</span>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setChecked(true)}>
          核对答案
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setMarkedIds(demo.solutionCardIds);
            setChecked(true);
          }}
        >
          显示参考标记
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setMarkedIds([]);
            setChecked(false);
          }}
        >
          清空
        </button>
      </div>

      {checked && (
        <div className={`callout ${isPerfect ? 'callout-ok' : 'callout-warn'}`} style={{ marginTop: 10 }}>
          <strong>{isPerfect ? '全部找准！' : `命中 ${matchedCount} / ${demo.solutionCardIds.length} 个参考关键张：`}</strong>{' '}
          {demo.explanation}
        </div>
      )}
    </div>
  );
};
