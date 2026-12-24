import React, { useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, RotateCcw, ArrowRight } from 'lucide-react';
import {
  buildAuctionFromCalls,
  Call,
  callToString,
  evaluateHand,
  parseCall,
  parseHand,
} from '../engine';
import {
  BIDDING_DRILL_CATEGORIES,
  BIDDING_DRILLS,
  BiddingDrillCategory,
} from '../data/trainers/biddingDrills';
import {
  LearningProgress,
  recordBiddingResult,
  toggleBiddingBookmark,
} from '../storage';
import { BiddingBox } from '../components/BiddingBox';
import { BiddingHistory } from '../components/BiddingHistory';
import { HandFan } from '../components/HandFan';

interface BiddingTrainerPageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

type FilterMode = 'ALL' | 'MISTAKES' | 'BOOKMARKS' | BiddingDrillCategory;

export const BiddingTrainerPage: React.FC<BiddingTrainerPageProps> = ({
  progress,
  onProgressChange,
}) => {
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [index, setIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState<string | null>(null);

  const filteredDrills = useMemo(() => {
    if (filter === 'ALL') return BIDDING_DRILLS;
    if (filter === 'MISTAKES') {
      return BIDDING_DRILLS.filter((d) => progress.bidding.mistakeIds.includes(d.id));
    }
    if (filter === 'BOOKMARKS') {
      return BIDDING_DRILLS.filter((d) => progress.bidding.bookmarkIds.includes(d.id));
    }
    return BIDDING_DRILLS.filter((d) => d.category === filter);
  }, [filter, progress.bidding.mistakeIds, progress.bidding.bookmarkIds]);

  const safeIdx = filteredDrills.length > 0 ? index % filteredDrills.length : 0;
  const drill = filteredDrills[safeIdx];

  const handCards = useMemo(() => (drill ? parseHand(drill.handSpec) : []), [drill]);
  const handEval = useMemo(() => evaluateHand(handCards), [handCards]);
  const auction = useMemo(
    () =>
      drill
        ? buildAuctionFromCalls(drill.dealer, drill.auctionBefore.map(parseCall))
        : null,
    [drill]
  );

  const handleFilterChange = (nextFilter: FilterMode) => {
    setFilter(nextFilter);
    setIndex(0);
    setUserAnswer(null);
  };

  const submitAnswer = (answer: string) => {
    if (!drill || userAnswer !== null) return;
    setUserAnswer(answer);
    const isExact = answer === drill.recommended;
    const isAcceptable = Boolean(drill.acceptableAlternatives?.includes(answer));
    const nextProgress = recordBiddingResult(drill.id, drill.category, isExact || isAcceptable);
    onProgressChange(nextProgress);
  };

  const handleCallPick = (call: Call) => {
    submitAnswer(callToString(call));
  };

  const isBookmarked = drill ? progress.bidding.bookmarkIds.includes(drill.id) : false;
  const accuracy =
    progress.bidding.attempted > 0
      ? Math.round((progress.bidding.correct / progress.bidding.attempted) * 100)
      : 0;

  const evalStatus =
    userAnswer === null || !drill
      ? null
      : userAnswer === drill.recommended
        ? 'exact'
        : drill.acceptableAlternatives?.includes(userAnswer)
          ? 'acceptable'
          : 'wrong';

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 className="section-title" style={{ fontSize: 21 }}>
              叫牌专项训练（{BIDDING_DRILLS.length} 题全覆盖）
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              聚焦高张点、牌型、开叫、应叫、再叫、成局与竞争叫牌，无需打完 13 墩，即选即评。
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-felt">累计作答：{progress.bidding.attempted}</span>
            <span className="badge badge-ok">正确率：{accuracy}%</span>
            <span className="badge badge-warn">错题：{progress.bidding.mistakeIds.length}</span>
          </div>
        </div>

        <div className="chip-row" style={{ marginTop: 12 }}>
          <button
            type="button"
            className={`chip ${filter === 'ALL' ? 'active' : ''}`}
            onClick={() => handleFilterChange('ALL')}
          >
            全部 ({BIDDING_DRILLS.length})
          </button>
          <button
            type="button"
            className={`chip ${filter === 'MISTAKES' ? 'active' : ''}`}
            onClick={() => handleFilterChange('MISTAKES')}
          >
            错题重练 ({progress.bidding.mistakeIds.length})
          </button>
          <button
            type="button"
            className={`chip ${filter === 'BOOKMARKS' ? 'active' : ''}`}
            onClick={() => handleFilterChange('BOOKMARKS')}
          >
            已收藏 ({progress.bidding.bookmarkIds.length})
          </button>
          {BIDDING_DRILL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${filter === cat ? 'active' : ''}`}
              onClick={() => handleFilterChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {!drill ? (
        <div className="card-panel" style={{ textAlign: 'center', padding: 32 }}>
          <p className="muted" style={{ marginBottom: 12 }}>
            当前筛选分组暂无题目（{filter === 'MISTAKES' ? '太棒了，目前没有错题！' : '可点击右上角收藏按钮添加题目'}）。
          </p>
          <button type="button" className="btn btn-primary" onClick={() => handleFilterChange('ALL')}>
            查看全部 36 题
          </button>
        </div>
      ) : (
        <div className="card-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-felt">{drill.category}</span>
              <span className="badge">
                第 {safeIdx + 1} / {filteredDrills.length} 题
              </span>
              <strong style={{ color: 'var(--navy-900)' }}>{drill.title}</strong>
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onProgressChange(toggleBiddingBookmark(drill.id))}
            >
              {isBookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              {isBookmarked ? '已收藏' : '收藏本题'}
            </button>
          </div>

          <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.7 }}>{drill.prompt}</p>

          <div className="grid-2" style={{ alignItems: 'start', marginBottom: 14 }}>
            <div>
              {auction && (drill.auctionBefore.length > 0 || drill.questionType === 'BID') && (
                <div style={{ marginBottom: 12 }}>
                  <div className="muted" style={{ marginBottom: 4 }}>已有叫牌过程（轮到南家 S）：</div>
                  <BiddingHistory dealer={auction.dealer} entries={auction.entries} compact />
                </div>
              )}
              <div className="muted" style={{ marginBottom: 4 }}>
                你的南家手牌
                {userAnswer !== null && `（${handEval.hcp} HCP · ${handEval.shapeString}）`}：
              </div>
              <HandFan cards={handCards} size="md" />
            </div>

            <div>
              {drill.questionType === 'BID' && auction ? (
                <BiddingBox
                  auction={auction}
                  disabled={userAnswer !== null}
                  highlightedCallKey={userAnswer !== null ? drill.recommended : null}
                  onSelectCall={handleCallPick}
                />
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {(drill.choices ?? []).map((ch) => {
                    const picked = userAnswer === ch;
                    const right = ch === drill.recommended;
                    let border = 'var(--border-strong)';
                    let bg = '#fff';
                    if (userAnswer !== null) {
                      if (right) {
                        border = 'var(--ok)';
                        bg = 'var(--ok-bg)';
                      } else if (picked) {
                        border = 'var(--danger)';
                        bg = 'var(--danger-bg)';
                      }
                    }
                    return (
                      <button
                        key={ch}
                        type="button"
                        disabled={userAnswer !== null}
                        onClick={() => submitAnswer(ch)}
                        style={{
                          textAlign: 'left',
                          padding: '12px 14px',
                          borderRadius: 10,
                          border: `1.5px solid ${border}`,
                          background: bg,
                          fontWeight: 600,
                        }}
                      >
                        {ch}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {userAnswer !== null && (
            <div
              className={`callout ${
                evalStatus === 'exact'
                  ? 'callout-ok'
                  : evalStatus === 'acceptable'
                    ? 'callout-warn'
                    : 'callout-danger'
              }`}
              style={{ display: 'grid', gap: 6 }}
            >
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {evalStatus === 'exact'
                  ? `回答准确！推荐答案：${drill.recommended}`
                  : evalStatus === 'acceptable'
                    ? `你的选择（${userAnswer}）也属于合理方案！本体系首选：${drill.recommended}`
                    : `你的选择是 ${userAnswer}，本体系推荐：${drill.recommended}`}
              </div>
              <div>
                <strong>1. 点力依据：</strong>
                {drill.hcpReason}
              </div>
              <div>
                <strong>2. 牌型依据：</strong>
                {drill.shapeReason}
              </div>
              <div>
                <strong>3. 为什么不选其他叫品：</strong>
                {drill.whyNotOthers}
              </div>
              {drill.nuanceNote && (
                <div>
                  <strong>4. 合理弹性说明：</strong>
                  {drill.nuanceNote}
                </div>
              )}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14, flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setUserAnswer(null)}
              disabled={userAnswer === null}
            >
              <RotateCcw size={14} />
              重做本题
            </button>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setIndex((i) => (i - 1 + filteredDrills.length) % filteredDrills.length);
                  setUserAnswer(null);
                }}
              >
                上一题
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setIndex((i) => (i + 1) % filteredDrills.length);
                  setUserAnswer(null);
                }}
              >
                下一题
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
