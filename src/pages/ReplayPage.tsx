import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  Play,
  Trash2,
} from 'lucide-react';
import {
  Card,
  evaluateHand,
  formatContractText,
  restoreFromSnapshot,
  rewindState,
  Seat,
} from '../engine';
import {
  deleteGameRecord,
  listGameRecords,
  SavedGameRecord,
  toggleBookmarkRecord,
} from '../storage';
import { SEAT_NAMES_ZH, STRAIN_LABELS, VULNERABILITY_ZH } from '../utils/format';
import { BiddingHistory } from '../components/BiddingHistory';
import { HandDiagram } from '../components/HandDiagram';
import { PlayingCard } from '../components/PlayingCard';
import { ScoreBreakdown } from '../components/ScoreBreakdown';

export const ReplayPage: React.FC = () => {
  const [records, setRecords] = useState<SavedGameRecord[]>([]);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [viewPerspective, setViewPerspective] = useState<'ALL' | 'VISIBLE_ONLY'>('ALL');

  const refresh = async () => {
    const list = await listGameRecords();
    setRecords(list);
    if (!selectedId && list.length > 0) {
      setSelectedId(list[0].id);
      setStep(list[0].auctionEntries.length);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = onlyBookmarked ? records.filter((r) => r.bookmarked) : records;
  const activeRecord = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const fullState = useMemo(
    () => (activeRecord ? restoreFromSnapshot(activeRecord.snapshot) : null),
    [activeRecord]
  );

  const maxStep = activeRecord
    ? activeRecord.snapshot.auctionCalls.length + activeRecord.snapshot.playedCards.length
    : 0;

  const replayedState = useMemo(() => {
    if (!fullState) return null;
    return rewindState(fullState, Math.min(step, maxStep));
  }, [fullState, step, maxStep]);

  const selectRecord = (rec: SavedGameRecord) => {
    setSelectedId(rec.id);
    setStep(rec.snapshot.auctionCalls.length);
  };

  const handleBookmark = async (id: string) => {
    await toggleBookmarkRecord(id);
    await refresh();
  };

  const handleDelete = async (id: string) => {
    await deleteGameRecord(id);
    setSelectedId(null);
    await refresh();
  };

  const handleExportRecord = (rec: SavedGameRecord) => {
    const blob = new Blob([JSON.stringify(rec, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bridge-replay-board-${rec.deal.boardNumber}-${rec.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const trickCards = useMemo(() => {
    const map = new Map<Seat, Card>();
    if (!replayedState) return map;
    const t =
      replayedState.currentTrick && replayedState.currentTrick.plays.length > 0
        ? replayedState.currentTrick
        : replayedState.tricks[replayedState.tricks.length - 1];
    if (t) {
      for (const p of t.plays) map.set(p.seat, p.card);
    }
    return map;
  }, [replayedState]);

  const isSeatVisibleInStep = (seat: Seat): boolean => {
    if (viewPerspective === 'ALL') return true;
    if (seat === 'S') return true;
    if (replayedState?.dummyRevealed && replayedState.contract?.dummy === seat) return true;
    if (replayedState?.phase === 'COMPLETE') return true;
    return false;
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 className="section-title" style={{ fontSize: 21 }}>
              牌谱与逐步复盘（已保存 {records.length} 副）
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              支持从叫牌开始逐步回放、直跳任意一墩、切换「四家全视角 / 当时可见信息视角」，并可从关键位置一键重练。
            </p>
          </div>
          <div className="chip-row">
            <button
              type="button"
              className={`chip ${!onlyBookmarked ? 'active' : ''}`}
              onClick={() => setOnlyBookmarked(false)}
            >
              全部牌谱 ({records.length})
            </button>
            <button
              type="button"
              className={`chip ${onlyBookmarked ? 'active' : ''}`}
              onClick={() => setOnlyBookmarked(true)}
            >
              已收藏 ({records.filter((r) => r.bookmarked).length})
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card-panel" style={{ textAlign: 'center', padding: 36 }}>
          <p className="muted" style={{ marginBottom: 14 }}>
            {records.length === 0
              ? '你还没有已完成的实战牌谱。打完任意一副实战牌局后，系统会自动完整保存到这里！'
              : '还没有收藏的精彩牌谱。'}
          </p>
          <Link to="/play" className="btn btn-felt">
            <Play size={16} />
            立即开始一局实战
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {/* Saved Games List */}
          <div className="card-panel" style={{ padding: 12 }}>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
              {filtered.map((rec) => {
                const active = activeRecord?.id === rec.id;
                const contractTxt = rec.contract ? formatContractText(rec.contract) : '流局';
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => selectRecord(rec)}
                    style={{
                      flex: '0 0 auto',
                      textAlign: 'left',
                      padding: '9px 12px',
                      borderRadius: 10,
                      border: `1.5px solid ${active ? 'var(--navy-900)' : 'var(--border)'}`,
                      background: active ? 'var(--navy-50)' : '#fff',
                      minWidth: 165,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 13, fontWeight: 700 }}>
                      <span>
                        第 {rec.deal.boardNumber} 副 · {contractTxt}
                      </span>
                      {rec.bookmarked && <span style={{ color: '#d97706' }}>★</span>}
                    </div>
                    <div className="muted" style={{ fontSize: 11, marginTop: 3 }}>
                      南北 {rec.score ? (rec.score.nsScore >= 0 ? `+${rec.score.nsScore}` : rec.score.nsScore) : 0} ·{' '}
                      {new Date(rec.playedAt).toLocaleDateString('zh-CN')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Replay Viewer */}
          {activeRecord && replayedState && (
            <>
              <div className="card-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="badge badge-felt">
                      第 {activeRecord.deal.boardNumber} 副 · {VULNERABILITY_ZH[activeRecord.deal.vulnerability]}
                    </span>
                    <span className="badge">
                      定约：{activeRecord.contract ? formatContractText(activeRecord.contract) : '四家 Pass 流局'}
                    </span>
                    <span className="badge">
                      步骤：{step} / {maxStep}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setViewPerspective((v) => (v === 'ALL' ? 'VISIBLE_ONLY' : 'ALL'))
                      }
                    >
                      {viewPerspective === 'ALL' ? <Eye size={14} /> : <EyeOff size={14} />}
                      {viewPerspective === 'ALL' ? '当前：四家明牌视角' : '当前：当时可见信息视角'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleBookmark(activeRecord.id)}
                    >
                      {activeRecord.bookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                      {activeRecord.bookmarked ? '已收藏' : '收藏'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleExportRecord(activeRecord)}
                    >
                      <Download size={14} />
                      导出
                    </button>
                    <Link
                      to={`/play?replayRetry=${activeRecord.id}&step=${step}`}
                      className="btn btn-felt btn-sm"
                    >
                      <Play size={14} />
                      从此位置重练
                    </Link>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(activeRecord.id)}
                      title="删除此牌谱"
                    >
                      <Trash2 size={14} color="var(--danger)" />
                    </button>
                  </div>
                </div>

                {/* Step & Jump-to-Trick Controls */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={step <= 0}
                    onClick={() => setStep((s) => Math.max(0, s - 1))}
                  >
                    <ChevronLeft size={15} />
                    上一步
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={step >= maxStep}
                    onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
                  >
                    下一步
                    <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setStep(0)}
                  >
                    叫牌起点
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setStep(activeRecord.snapshot.auctionCalls.length)}
                  >
                    首攻起点
                  </button>
                  {activeRecord.tricks.map((t) => {
                    const trickStartStep =
                      activeRecord.snapshot.auctionCalls.length + (t.number - 1) * 4 + 4;
                    return (
                      <button
                        key={t.number}
                        type="button"
                        className={`chip ${step === trickStartStep ? 'active' : ''}`}
                        style={{ padding: '3px 8px', fontSize: 12 }}
                        onClick={() => setStep(trickStartStep)}
                      >
                        第{t.number}墩
                      </button>
                    );
                  })}
                </div>

                {/* Perspective Reminder */}
                <div className="callout" style={{ marginBottom: 12, fontSize: 13 }}>
                  <strong>复盘原则：</strong>
                  请切换「当时可见信息视角」与「四家明牌视角」对比！依据当时可见牌张作出的合理选择不应被事后上帝视角苛责为失误。
                </div>

                {/* Replay Table + Hands */}
                <div className="grid-2" style={{ alignItems: 'start' }}>
                  <div>
                    <div className="bridge-felt" style={{ padding: 14, marginBottom: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 8 }}>
                        <span className="seat-pill">南北赢墩：{replayedState.tricksWon.NS}</span>
                        <span className="seat-pill">东西赢墩：{replayedState.tricksWon.EW}</span>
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
                        {replayedState.contract && (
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
                            {replayedState.contract.strain === 'NT'
                              ? 'NT'
                              : `将 ${STRAIN_LABELS[replayedState.contract.strain]}`}
                          </div>
                        )}
                      </div>
                    </div>

                    <BiddingHistory
                      dealer={replayedState.auction.dealer}
                      entries={replayedState.auction.entries}
                      compact
                    />
                  </div>

                  <div className="grid-2">
                    {(['N', 'E', 'S', 'W'] as Seat[]).map((s) =>
                      isSeatVisibleInStep(s) ? (
                        <HandDiagram
                          key={s}
                          cards={replayedState.remainingHands[s]}
                          title={`${SEAT_NAMES_ZH[s]}（余 ${replayedState.remainingHands[s].length} 张 · 起手 ${evaluateHand(activeRecord.deal.hands[s]).hcp} 点）`}
                          compact
                        />
                      ) : (
                        <div
                          key={s}
                          className="hand-diagram"
                          style={{ display: 'grid', placeItems: 'center', minHeight: 112, color: 'var(--ink-400)' }}
                        >
                          {SEAT_NAMES_ZH[s]}（此时暗牌不可见 · 余 {replayedState.remainingHands[s].length} 张）
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>

              {activeRecord.keyMoments.length > 0 && (
                <div className="card-panel">
                  <h2 className="section-title" style={{ fontSize: 16 }}>
                    关键差异节点（点击可跳至该步骤或直接重练）
                  </h2>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {activeRecord.keyMoments.map((km, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          padding: '10px 12px',
                          borderRadius: 10,
                          border: '1px solid var(--border)',
                          background: '#fafbfd',
                          fontSize: 13,
                        }}
                      >
                        <div>
                          <strong>
                            第 {km.stepIndex + 1} 步（{km.phase === 'AUCTION' ? '叫牌' : '出牌'}）：
                          </strong>
                          实战 <strong>{km.userAction}</strong> vs 常规推荐 <strong>{km.recommendedAction}</strong>
                          <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                            {km.visibleContextNote}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setStep(km.stepIndex)}
                          >
                            跳至此步
                          </button>
                          <Link
                            to={`/play?replayRetry=${activeRecord.id}&step=${km.stepIndex}`}
                            className="btn btn-felt btn-sm"
                          >
                            重练此处
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeRecord.score && (
                <ScoreBreakdown
                  score={activeRecord.score}
                  contract={activeRecord.contract}
                  vulnerability={activeRecord.deal.vulnerability}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
