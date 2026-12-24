import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Eye,
  HelpCircle,
  History,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import {
  Call,
  callToString,
  Card,
  createGame,
  dealCards,
  evaluateHand,
  exportSnapshot,
  formatContractText,
  getControllingSeat,
  getLegalPlaysForCurrentTurn,
  getTotalActionCount,
  groupHandBySuit,
  makeBid,
  playCard,
  PlayState,
  restoreFromSnapshot,
  rewindState,
  Seat,
  SUITS_DISPLAY,
} from '../engine';
import {
  AI_DIFFICULTIES,
  AiDifficulty,
  buildVisibleState,
  chooseAiBid,
  chooseAiCard,
  getProgressiveHint,
  ThreeTierHint,
} from '../ai';
import { TUTORIAL_DEALS } from '../data/trainers/tutorialDeals';
import {
  incrementGamesCompleted,
  LearningProgress,
  listGameRecords,
  loadActiveSession,
  PlayMode,
  ReplayKeyMoment,
  saveActiveSession,
  SavedGameRecord,
  saveGameRecord,
  updateSettings,
} from '../storage';
import {
  aiSpeedToMs,
  formatCallLabel,
  formatCardLabel,
  isRedSuit,
  SEAT_NAMES_ZH,
  SEAT_SHORT_ZH,
  STRAIN_LABELS,
  SUIT_SYMBOLS,
  VULNERABILITY_ZH,
} from '../utils/format';
import { BiddingBox } from '../components/BiddingBox';
import { BiddingHistory } from '../components/BiddingHistory';
import { HandDiagram } from '../components/HandDiagram';
import { HandFan } from '../components/HandFan';
import { PlayingCard } from '../components/PlayingCard';
import { ScoreBreakdown } from '../components/ScoreBreakdown';
import { TermBadge } from '../components/TermPopover';

interface TablePageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

const MODE_LABELS: Record<PlayMode, { name: string; desc: string }> = {
  TEACHING: {
    name: '模式A：零基础教学局',
    desc: '精选教学牌局 · 三级渐进提示 · 可撤销与查看推荐理由',
  },
  ASSISTED: {
    name: '模式B：辅助实战',
    desc: '随机发牌 · 主动请求提示 · 结束后完整复盘分析',
  },
  FORMAL: {
    name: '模式C：正式实战',
    desc: '严格隐蔽暗牌 · 无实时提示与撤销 · 结束后解锁全牌谱',
  },
};

export const TablePage: React.FC<TablePageProps> = ({ progress, onProgressChange }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [mode, setMode] = useState<PlayMode>('TEACHING');
  const [difficulty, setDifficulty] = useState<AiDifficulty>(progress.settings.defaultDifficulty);
  const [tutorialIdx, setTutorialIdx] = useState(0);
  const [spectateMode, setSpectateMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  const [game, setGame] = useState<PlayState>(() => createGame(TUTORIAL_DEALS[0].deal));
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastAiNote, setLastAiNote] = useState<string | null>(null);
  const [keyMoments, setKeyMoments] = useState<ReplayKeyMoment[]>([]);

  const [showAuctionModal, setShowAuctionModal] = useState(false);
  const [showTricksModal, setShowTricksModal] = useState(false);
  const [exitConfirmTarget, setExitConfirmTarget] = useState<string | null>(null);
  const savedCompletionRef = useRef<string | null>(null);

  // Resume session or retry from Replay checkpoint on mount
  useEffect(() => {
    const resume = searchParams.get('resume');
    const replayId = searchParams.get('replayRetry');
    const stepParam = searchParams.get('step');
    const modeParam = searchParams.get('mode') as PlayMode | null;

    if (replayId) {
      listGameRecords().then((records) => {
        const rec = records.find((r) => r.id === replayId);
        if (!rec) return;
        const fullState = restoreFromSnapshot(rec.snapshot);
        const targetStep = stepParam ? Number(stepParam) : rec.auctionEntries.length;
        const rewound = rewindState(fullState, targetStep);
        setMode('ASSISTED');
        setDifficulty(rec.aiDifficulty);
        setGame(rewound);
        setKeyMoments([]);
        setToastMsg(`已从历史牌谱第 ${targetStep} 步载入，继续重练！`);
      });
      return;
    }

    if (resume === '1') {
      loadActiveSession().then((sess) => {
        if (!sess) return;
        setMode(sess.mode);
        setDifficulty(sess.aiDifficulty);
        setSpectateMode(sess.spectateMode);
        setGame(restoreFromSnapshot(sess.snapshot));
        setKeyMoments(sess.keyMoments ?? []);
        setToastMsg('已恢复上次未完成的对局。');
      });
      return;
    }

    if (modeParam && (modeParam === 'TEACHING' || modeParam === 'ASSISTED' || modeParam === 'FORMAL')) {
      setMode(modeParam);
      if (modeParam === 'TEACHING') {
        setGame(createGame(TUTORIAL_DEALS[0].deal));
      } else {
        setGame(createGame(dealCards(progress.nextBoardNumber)));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Determine whether it is the human user's turn right now
  const controllingSeat = getControllingSeat(game, game.currentTurn);
  const isHumanTurn =
    !spectateMode &&
    !paused &&
    (game.phase === 'AUCTION' || game.phase === 'PLAY') &&
    controllingSeat === 'S';

  const isSouthDummyUnderNorthDeclarer =
    game.phase === 'PLAY' && game.contract?.declarer === 'N' && game.contract?.dummy === 'S';

  const legalCards = useMemo(() => getLegalPlaysForCurrentTurn(game), [game]);
  const legalCardIds = useMemo(() => new Set(legalCards.map((c) => c.id)), [legalCards]);

  // Progressive hint (never computed/shown in FORMAL mode)
  const currentHint: ThreeTierHint | null = useMemo(() => {
    if (mode === 'FORMAL' || !isHumanTurn || hintTier === 0) return null;
    return getProgressiveHint(game, Math.max(difficulty, 3) as AiDifficulty);
  }, [game, mode, isHumanTurn, hintTier, difficulty]);

  // Persist active in-progress session automatically
  useEffect(() => {
    if (game.phase === 'AUCTION' || game.phase === 'PLAY') {
      const actionCount = getTotalActionCount(game);
      if (actionCount > 0) {
        saveActiveSession({
          savedAt: new Date().toISOString(),
          mode,
          aiDifficulty: difficulty,
          spectateMode,
          tutorialDealId: mode === 'TEACHING' ? TUTORIAL_DEALS[tutorialIdx]?.id : undefined,
          snapshot: exportSnapshot(game),
          keyMoments,
        }).catch(() => {});
      }
    } else if (game.phase === 'COMPLETE' || game.phase === 'PASSED_OUT') {
      saveActiveSession(null).catch(() => {});
    }
  }, [game, mode, difficulty, spectateMode, tutorialIdx, keyMoments]);

  // Auto-save completed game record to IndexedDB once per deal completion
  useEffect(() => {
    if (game.phase !== 'COMPLETE' && game.phase !== 'PASSED_OUT') return;
    const sig = `${game.deal.boardNumber}-${game.auction.entries.length}-${game.tricks.length}-${game.deal.hands.S[0]?.id}`;
    if (savedCompletionRef.current === sig) return;
    savedCompletionRef.current = sig;

    const record: SavedGameRecord = {
      id: `game-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playedAt: new Date().toISOString(),
      mode,
      aiDifficulty: difficulty,
      deal: game.deal,
      auctionEntries: game.auction.entries,
      contract: game.contract,
      tricks: game.tricks,
      score: game.score,
      snapshot: exportSnapshot(game),
      bookmarked: false,
      keyMoments,
    };
    saveGameRecord(record).catch(() => {});
    const updatedProgress = incrementGamesCompleted();
    onProgressChange(updatedProgress);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase]);

  // AI Turn Timer (strictly uses buildVisibleState — zero hidden-hand peeking!)
  useEffect(() => {
    if (paused) return;
    if (game.phase !== 'AUCTION' && game.phase !== 'PLAY') return;
    if (isHumanTurn) return;

    const delay = aiSpeedToMs(progress.settings.aiSpeed);
    const timer = window.setTimeout(() => {
      const visible = buildVisibleState(game);
      if (game.phase === 'AUCTION') {
        const rec = chooseAiBid(visible, difficulty);
        setLastAiNote(
          `${SEAT_NAMES_ZH[game.currentTurn]}叫 ${formatCallLabel(rec.call)}：${rec.explanation}`
        );
        setGame((prev) => makeBid(prev, rec.call, rec.explanation));
      } else if (game.phase === 'PLAY') {
        const rec = chooseAiCard(visible, difficulty);
        setLastAiNote(
          `${SEAT_NAMES_ZH[game.currentTurn]}出 ${formatCardLabel(rec.card)}：${rec.explanation}`
        );
        setGame((prev) => playCard(prev, rec.card));
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [game, paused, isHumanTurn, difficulty, progress.settings.aiSpeed]);

  const startNewDeal = (
    nextMode: PlayMode = mode,
    nextTutIdx: number = tutorialIdx,
    forceRandom = false
  ) => {
    savedCompletionRef.current = null;
    setSelectedCardId(null);
    setHintTier(0);
    setToastMsg(null);
    setLastAiNote(null);
    setKeyMoments([]);
    setPaused(false);
    setMode(nextMode);
    setTutorialIdx(nextTutIdx);

    if (nextMode === 'TEACHING' && !forceRandom) {
      const preset = TUTORIAL_DEALS[nextTutIdx % TUTORIAL_DEALS.length];
      setGame(createGame(preset.deal));
    } else {
      setGame(createGame(dealCards(progress.nextBoardNumber)));
    }
    setSetupOpen(false);
  };

  const handleUserBid = (call: Call) => {
    if (!isHumanTurn || game.phase !== 'AUCTION') return;
    const stepIdx = getTotalActionCount(game);
    const visible = buildVisibleState(game);
    const reference = chooseAiBid(visible, 3);

    if (callToString(call) !== callToString(reference.call)) {
      setKeyMoments((prev) => [
        ...prev,
        {
          stepIndex: stepIdx,
          phase: 'AUCTION',
          userAction: formatCallLabel(call),
          recommendedAction: formatCallLabel(reference.call),
          visibleContextNote: `按当时可见信息：${reference.explanation}`,
        },
      ]);
      if (mode === 'TEACHING') {
        setToastMsg(
          `你选择了 ${formatCallLabel(call)}（本体系常规推荐 ${formatCallLabel(reference.call)}：${reference.explanation}）。如需重试可点「撤销一步」。`
        );
      }
    } else {
      setToastMsg(mode === 'TEACHING' ? `叫得很好！${formatCallLabel(call)}：${reference.explanation}` : null);
    }

    setHintTier(0);
    setGame((prev) => makeBid(prev, call, '你的选择'));
  };

  const commitUserCard = (card: Card) => {
    if (!isHumanTurn || game.phase !== 'PLAY') return;
    if (!legalCardIds.has(card.id)) {
      setToastMsg('不能出这张牌：手里还有首引花色时必须优先跟牌！');
      return;
    }

    const stepIdx = getTotalActionCount(game);
    const visible = buildVisibleState(game);
    const reference = chooseAiCard(visible, 3);
    if (card.id !== reference.card.id && legalCards.length > 1) {
      setKeyMoments((prev) => [
        ...prev,
        {
          stepIndex: stepIdx,
          phase: 'PLAY',
          userAction: formatCardLabel(card),
          recommendedAction: formatCardLabel(reference.card),
          visibleContextNote: `仅依据当时可见牌张：${reference.explanation}`,
        },
      ]);
    }

    setSelectedCardId(null);
    setHintTier(0);
    setToastMsg(null);
    setGame((prev) => playCard(prev, card));
  };

  const handleCardTap = (card: Card) => {
    if (!isHumanTurn || game.phase !== 'PLAY') return;
    if (progress.settings.singleTapPlay) {
      commitUserCard(card);
    } else {
      if (selectedCardId === card.id) {
        commitUserCard(card);
      } else {
        setSelectedCardId(card.id);
      }
    }
  };

  const handleUndo = () => {
    if (mode === 'FORMAL') return;
    const total = getTotalActionCount(game);
    if (total === 0) return;

    // Rewind backwards until it is South's turn again (or step 0)
    let target = total - 1;
    while (target > 0) {
      const candidate = rewindState(game, target);
      if (getControllingSeat(candidate, candidate.currentTurn) === 'S') {
        setGame(candidate);
        setSelectedCardId(null);
        setHintTier(0);
        setToastMsg('已撤销至你的上一步操作，可以重新尝试。');
        return;
      }
      target--;
    }
    setGame(rewindState(game, 0));
    setSelectedCardId(null);
    setHintTier(0);
    setToastMsg('已退回本副开局。');
  };

  const handleSafeExit = (to: string) => {
    if ((game.phase === 'AUCTION' || game.phase === 'PLAY') && getTotalActionCount(game) > 0) {
      setExitConfirmTarget(to);
    } else {
      navigate(to);
    }
  };

  const southEval = useMemo(() => evaluateHand(game.deal.hands.S), [game.deal.hands.S]);
  const activeDiffMeta = AI_DIFFICULTIES.find((d) => d.level === difficulty) ?? AI_DIFFICULTIES[1];
  const currentTrickPlays = useMemo(() => {
    const map = new Map<Seat, Card>();
    const active =
      game.currentTrick && game.currentTrick.plays.length > 0
        ? game.currentTrick
        : game.tricks[game.tricks.length - 1];
    if (active) {
      for (const p of active.plays) map.set(p.seat, p.card);
    }
    return map;
  }, [game.currentTrick, game.tricks]);

  const showNorthOpen =
    game.phase === 'COMPLETE' ||
    spectateMode ||
    (game.contract?.dummy === 'N' && game.dummyRevealed);
  const showWestOpen =
    game.phase === 'COMPLETE' ||
    spectateMode ||
    (game.contract?.dummy === 'W' && game.dummyRevealed);
  const showEastOpen =
    game.phase === 'COMPLETE' ||
    spectateMode ||
    (game.contract?.dummy === 'E' && game.dummyRevealed);

  const isDummyTurnControlledBySouth =
    isHumanTurn && game.phase === 'PLAY' && game.contract?.dummy === 'N' && game.currentTurn === 'N';

  const currentTutorial = mode === 'TEACHING' ? TUTORIAL_DEALS[tutorialIdx] : null;

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {/* Top Status & Controls Bar */}
      <div
        className="card-panel"
        style={{
          padding: '10px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="badge badge-felt">{MODE_LABELS[mode].name}</span>
          <span className="badge">第 {game.deal.boardNumber} 副 · {VULNERABILITY_ZH[game.deal.vulnerability]}</span>
          <span className="badge">AI {activeDiffMeta.badge} {activeDiffMeta.name}</span>
          {game.contract ? (
            <span className="badge badge-warn">
              定约：{formatContractText(game.contract)}（{SEAT_NAMES_ZH[game.contract.declarer]}坐庄 · 目标 {game.contract.targetTricks} 墩）
            </span>
          ) : (
            <span className="badge">阶段：{game.phase === 'AUCTION' ? '叫牌中' : '流局'}</span>
          )}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAuctionModal(true)}>
            <History size={14} />
            叫牌记录
          </button>
          {game.tricks.length > 0 && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowTricksModal(true)}>
              已打 {game.tricks.length} 墩
            </button>
          )}
          <button
            type="button"
            className={`btn btn-sm ${spectateMode ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setSpectateMode((v) => !v)}
            title="开启后由四位 AI 自动叫牌与打牌，方便观摩学习"
          >
            <Eye size={14} />
            {spectateMode ? '观战中' : '观战'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play size={14} /> : <Pause size={14} />}
            {paused ? '继续' : '暂停'}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setSetupOpen(true)}>
            切换模式 / 新局
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleSafeExit('/')}>
            保存退出
          </button>
        </div>
      </div>

      {/* Mode A Teaching Banner */}
      {mode === 'TEACHING' && currentTutorial && game.phase !== 'COMPLETE' && (
        <div className="callout" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <strong>{currentTutorial.title}：</strong>
            {currentTutorial.focusGoal}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <TermBadge termId="contract" showEnglish={progress.settings.showEnglishTerms} />
            <TermBadge termId="hcp" showEnglish={progress.settings.showEnglishTerms} />
            <TermBadge termId="dummy" showEnglish={progress.settings.showEnglishTerms} />
          </div>
        </div>
      )}

      {/* South is Dummy Notice */}
      {isSouthDummyUnderNorthDeclarer && (
        <div className="callout callout-warn">
          <strong>提示（明手规则）：</strong>本副由你的搭档北家坐庄，你作为明手（Dummy）不能独立决定出牌，当前由北家 AI 统一指挥南北两手牌，你可以观摩学习！
        </div>
      )}

      {/* Main Bridge Felt Table */}
      <div className="bridge-felt">
        <div className="table-grid">
          {/* NORTH SEAT */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className={`seat-pill ${game.currentTurn === 'N' && (game.phase === 'AUCTION' || game.phase === 'PLAY') ? 'active-turn' : ''}`}>
                北家 N（搭档）
                {game.contract?.declarer === 'N' && ' · 庄家'}
                {game.contract?.dummy === 'N' && ' · 明手'}
              </span>
              <span className="seat-pill">南北赢墩：{game.tricksWon.NS}</span>
              <span className="seat-pill">东西赢墩：{game.tricksWon.EW}</span>
            </div>

            {showNorthOpen ? (
              <div className="dummy-grid">
                {SUITS_DISPLAY.map((suit) => {
                  const sc = groupHandBySuit(game.remainingHands.N)[suit];
                  if (sc.length === 0) return null;
                  return (
                    <div className="dummy-suit-group" key={suit}>
                      <span
                        className={isRedSuit(suit) ? 'suit-red' : 'suit-black'}
                        style={{ background: '#fff', borderRadius: 4, padding: '0 4px', fontWeight: 800, fontSize: 12 }}
                      >
                        {SUIT_SYMBOLS[suit]}
                      </span>
                      {sc.map((card) => {
                        const playableHere = isDummyTurnControlledBySouth && legalCardIds.has(card.id);
                        const disabledHere = isDummyTurnControlledBySouth && !legalCardIds.has(card.id);
                        return (
                          <PlayingCard
                            key={card.id}
                            card={card}
                            size="sm"
                            playable={playableHere}
                            selected={selectedCardId === card.id}
                            highlighted={
                              hintTier === 3 &&
                              currentHint?.recommendedActionLabel === formatCardLabel(card) &&
                              isDummyTurnControlledBySouth
                            }
                            disabled={disabledHere}
                            onClick={playableHere ? () => handleCardTap(card) : undefined}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 2 }}>
                {game.remainingHands.N.slice(0, 8).map((c) => (
                  <PlayingCard key={c.id} faceDown size="mini" />
                ))}
                <span className="seat-pill" style={{ marginLeft: 4 }}>
                  {game.remainingHands.N.length} 张
                </span>
              </div>
            )}
          </div>

          {/* MIDDLE ROW: WEST + CENTER TRICK ARENA + EAST */}
          <div className="table-middle">
            {/* WEST */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span className={`seat-pill ${game.currentTurn === 'W' && (game.phase === 'AUCTION' || game.phase === 'PLAY') ? 'active-turn' : ''}`}>
                西 W
                {game.contract?.declarer === 'W' ? '·庄' : game.contract?.dummy === 'W' ? '·明' : ''}
              </span>
              {showWestOpen ? (
                <div style={{ fontSize: 11, background: 'rgba(255,255,255,0.94)', color: '#111', borderRadius: 8, padding: 5 }}>
                  <HandDiagram cards={game.remainingHands.W} compact />
                </div>
              ) : (
                <span className="seat-pill">{game.remainingHands.W.length} 张</span>
              )}
            </div>

            {/* CENTER ARENA */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              {game.phase === 'AUCTION' ? (
                <div
                  style={{
                    width: '100%',
                    maxWidth: 360,
                    background: 'rgba(255,255,255,0.95)',
                    color: 'var(--ink-900)',
                    borderRadius: 12,
                    padding: 10,
                  }}
                >
                  <BiddingHistory dealer={game.auction.dealer} entries={game.auction.entries} compact />
                </div>
              ) : (
                <div className="trick-arena">
                  {(['N', 'E', 'S', 'W'] as Seat[]).map((seat) => {
                    const c = currentTrickPlays.get(seat);
                    return (
                      <div className={`trick-slot slot-${seat}`} key={seat}>
                        {c && <PlayingCard card={c} size="sm" />}
                      </div>
                    );
                  })}
                  {game.contract && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        fontSize: 11,
                        fontWeight: 700,
                        background: 'rgba(10,24,46,0.68)',
                        padding: '3px 8px',
                        borderRadius: 999,
                      }}
                    >
                      {game.contract.strain === 'NT' ? 'NT' : `将 ${STRAIN_LABELS[game.contract.strain]}`}
                    </div>
                  )}
                </div>
              )}

              {lastAiNote && (
                <div
                  style={{
                    fontSize: 12,
                    background: 'rgba(10, 24, 46, 0.72)',
                    padding: '4px 10px',
                    borderRadius: 999,
                    maxWidth: '100%',
                    textAlign: 'center',
                  }}
                >
                  {lastAiNote}
                </div>
              )}
            </div>

            {/* EAST */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span className={`seat-pill ${game.currentTurn === 'E' && (game.phase === 'AUCTION' || game.phase === 'PLAY') ? 'active-turn' : ''}`}>
                东 E
                {game.contract?.declarer === 'E' ? '·庄' : game.contract?.dummy === 'E' ? '·明' : ''}
              </span>
              {showEastOpen ? (
                <div style={{ fontSize: 11, background: 'rgba(255,255,255,0.94)', color: '#111', borderRadius: 8, padding: 5 }}>
                  <HandDiagram cards={game.remainingHands.E} compact />
                </div>
              ) : (
                <span className="seat-pill">{game.remainingHands.E.length} 张</span>
              )}
            </div>
          </div>

          {/* SOUTH SEAT (USER HAND) */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <span className={`seat-pill ${game.currentTurn === 'S' && (game.phase === 'AUCTION' || game.phase === 'PLAY') ? 'active-turn' : ''}`}>
                南家 S（你）
                {game.contract?.declarer === 'S' && ' · 庄家'}
                {game.contract?.dummy === 'S' && ' · 明手'}
              </span>
              <span className="seat-pill">
                起手 {southEval.hcp} HCP · {southEval.shapeString}
              </span>
              {isDummyTurnControlledBySouth && (
                <span className="seat-pill active-turn">请点击上方明手（北家）出牌</span>
              )}
            </div>

            <HandFan
              cards={game.remainingHands.S}
              legalCardIds={
                isHumanTurn && game.phase === 'PLAY' && game.currentTurn === 'S'
                  ? legalCardIds
                  : undefined
              }
              selectedCardId={selectedCardId}
              highlightedCardId={
                hintTier === 3 &&
                game.phase === 'PLAY' &&
                game.currentTurn === 'S' &&
                currentHint
                  ? game.remainingHands.S.find(
                      (c) => formatCardLabel(c) === currentHint.recommendedActionLabel
                    )?.id
                  : null
              }
              alternatingColors={progress.settings.sortAlternatingColors}
              size="lg"
              disabled={!(isHumanTurn && game.phase === 'PLAY' && game.currentTurn === 'S')}
              onCardClick={handleCardTap}
            />
          </div>
        </div>
      </div>

      {/* Confirm Selected Card Bar (when two-tap play is enabled) */}
      {selectedCardId && isHumanTurn && game.phase === 'PLAY' && !progress.settings.singleTapPlay && (
        <div
          className="card-panel"
          style={{
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            background: '#fffbeb',
            borderColor: '#fcd34d',
          }}
        >
          <span style={{ fontWeight: 700 }}>
            已选牌张：
            {formatCardLabel(
              legalCards.find((c) => c.id === selectedCardId) ?? legalCards[0]
            )}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-felt btn-sm"
              onClick={() => {
                const chosen = legalCards.find((c) => c.id === selectedCardId);
                if (chosen) commitUserCard(chosen);
              }}
            >
              确认出牌
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedCardId(null)}>
              取消选择
            </button>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toastMsg && (
        <div className="callout callout-warn" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span>{toastMsg}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setToastMsg(null)}>
            <X size={15} />
          </button>
        </div>
      )}

      {/* Action Panel: Bidding Box OR Teaching/Assist Controls */}
      {game.phase === 'AUCTION' && isHumanTurn && (
        <div className="card-panel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ color: 'var(--navy-900)' }}>轮到你（南家）叫牌</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {mode !== 'FORMAL' && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setHintTier((t) => (t >= 3 ? 3 : ((t + 1) as 1 | 2 | 3)))}
                >
                  <HelpCircle size={14} />
                  {hintTier === 0 ? '请求提示（一级）' : hintTier === 1 ? '查看判断依据（二级）' : '查看推荐叫品（三级）'}
                </button>
              )}
              {mode !== 'FORMAL' && getTotalActionCount(game) > 0 && (
                <button type="button" className="btn btn-outline btn-sm" onClick={handleUndo}>
                  <Undo2 size={14} />
                  撤销一步
                </button>
              )}
            </div>
          </div>

          <BiddingBox
            auction={game.auction}
            highlightedCallKey={hintTier === 3 ? currentHint?.recommendedActionLabel : null}
            onSelectCall={handleUserBid}
            onIllegalAttempt={(_c, reason) => setToastMsg(`非法叫品：${reason}`)}
          />
        </div>
      )}

      {/* Play-Phase Assist Bar */}
      {game.phase === 'PLAY' && (
        <div
          className="card-panel"
          style={{
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div className="muted">
            {isHumanTurn
              ? `轮到你控制 ${SEAT_SHORT_ZH[game.currentTurn]} 出牌（高亮边框为合法可出牌张）`
              : `正在等待 ${SEAT_SHORT_ZH[game.currentTurn]} AI 行动…`}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {mode !== 'FORMAL' && isHumanTurn && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setHintTier((t) => (t >= 3 ? 3 : ((t + 1) as 1 | 2 | 3)))}
              >
                <Sparkles size={14} />
                {hintTier === 0 ? '一级提示：关注点' : hintTier === 1 ? '二级提示：依据' : '三级提示：为什么这样出'}
              </button>
            )}
            {mode !== 'FORMAL' && getTotalActionCount(game) > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={handleUndo}>
                <Undo2 size={14} />
                撤销一步
              </button>
            )}
          </div>
        </div>
      )}

      {/* Progressive 3-Tier Hint Card */}
      {currentHint && hintTier > 0 && mode !== 'FORMAL' && (
        <div className="card-panel" style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <strong style={{ color: 'var(--navy-900)' }}>渐进式教学提示（第 {hintTier} / 3 级）</strong>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHintTier(0)}>
              收起
            </button>
          </div>
          <div style={{ display: 'grid', gap: 6, fontSize: 14, lineHeight: 1.65 }}>
            <div>
              <span className="badge">一级·关注点</span> {currentHint.level1Focus}
            </div>
            {hintTier >= 2 && (
              <div>
                <span className="badge badge-warn">二级·判断依据</span> {currentHint.level2Rationale}
              </div>
            )}
            {hintTier >= 3 && (
              <div>
                <span className="badge badge-ok">三级·推荐操作</span> {currentHint.level3Recommendation}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Post-Game Complete Panel: Score Breakdown + Full 4-Hand Reveal + Replay Link */}
      {(game.phase === 'COMPLETE' || game.phase === 'PASSED_OUT') && game.score && (
        <div style={{ display: 'grid', gap: 12 }}>
          <ScoreBreakdown
            score={game.score}
            contract={game.contract}
            vulnerability={game.deal.vulnerability}
          />

          <div className="card-panel">
            <h3 className="section-title">本副四家完整起手牌（已自动保存至「牌谱复盘」）</h3>
            <div className="grid-4">
              {(['N', 'E', 'S', 'W'] as Seat[]).map((s) => (
                <HandDiagram
                  key={s}
                  cards={game.deal.hands[s]}
                  title={`${SEAT_NAMES_ZH[s]} (${evaluateHand(game.deal.hands[s]).hcp}点)`}
                  compact
                />
              ))}
            </div>

            {keyMoments.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <strong style={{ fontSize: 14 }}>本副关键差异节点（基于当时可见信息评估）：</strong>
                <div style={{ display: 'grid', gap: 6, marginTop: 6 }}>
                  {keyMoments.slice(0, 5).map((km, idx) => (
                    <div key={idx} className="callout" style={{ fontSize: 13 }}>
                      第 {km.stepIndex + 1} 步（{km.phase === 'AUCTION' ? '叫牌' : '出牌'}）：你选择了{' '}
                      <strong>{km.userAction}</strong>，常规推荐 <strong>{km.recommendedAction}</strong>。
                      {km.visibleContextNote}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-felt"
                onClick={() =>
                  startNewDeal(mode, mode === 'TEACHING' ? (tutorialIdx + 1) % TUTORIAL_DEALS.length : 0)
                }
              >
                <RotateCcw size={16} />
                下一副牌
              </button>
              <Link to="/replay" className="btn btn-primary">
                <History size={16} />
                去牌谱复盘逐步回放
              </Link>
              <button type="button" className="btn btn-outline" onClick={() => setSetupOpen(true)}>
                切换模式 / AI 难度
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Setup Modal: Mode, Tutorial Deal, AI Difficulty, Controls */}
      {setupOpen && (
        <div className="modal-backdrop" onClick={() => setSetupOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, color: 'var(--navy-900)' }}>实战模式与 AI 设置</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSetupOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 14 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>1. 选择实战模式</div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {(['TEACHING', 'ASSISTED', 'FORMAL'] as PlayMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      style={{
                        textAlign: 'left',
                        padding: 11,
                        borderRadius: 10,
                        border: `1.5px solid ${mode === m ? 'var(--navy-900)' : 'var(--border)'}`,
                        background: mode === m ? 'var(--navy-50)' : '#fff',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{MODE_LABELS[m].name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{MODE_LABELS[m].desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {mode === 'TEACHING' && (
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>精选零基础教学牌局</div>
                  <div style={{ display: 'grid', gap: 6 }}>
                    {TUTORIAL_DEALS.map((td, idx) => (
                      <button
                        key={td.id}
                        type="button"
                        onClick={() => setTutorialIdx(idx)}
                        style={{
                          textAlign: 'left',
                          padding: 9,
                          borderRadius: 10,
                          border: `1.5px solid ${tutorialIdx === idx ? 'var(--felt-800)' : 'var(--border)'}`,
                          background: tutorialIdx === idx ? 'var(--felt-100)' : '#fff',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{td.title}</div>
                        <div className="muted" style={{ fontSize: 12 }}>{td.subtitle}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                  2. 选择 AI 难度（全档严禁偷看暗牌）
                </div>
                <div className="chip-row" style={{ marginBottom: 8 }}>
                  {AI_DIFFICULTIES.map((d) => (
                    <button
                      key={d.level}
                      type="button"
                      className={`chip ${difficulty === d.level ? 'active' : ''}`}
                      onClick={() => {
                        setDifficulty(d.level);
                        onProgressChange(updateSettings({ defaultDifficulty: d.level }));
                      }}
                    >
                      {d.badge} {d.name}
                    </button>
                  ))}
                </div>
                <div className="callout" style={{ fontSize: 12 }}>
                  <div>
                    <strong>当前算法：</strong>
                    {activeDiffMeta.algorithmNote}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <strong>如实说明限制：</strong>
                    {activeDiffMeta.honestLimitation}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                  <input
                    type="checkbox"
                    checked={progress.settings.singleTapPlay}
                    onChange={(e) =>
                      onProgressChange(updateSettings({ singleTapPlay: e.target.checked }))
                    }
                  />
                  单击直接出牌（关闭则需要点击选牌再确认）
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => setSetupOpen(false)}>
                  取消
                </button>
                <button type="button" className="btn btn-felt" onClick={() => startNewDeal(mode, tutorialIdx)}>
                  发新牌开始
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auction History Modal */}
      {showAuctionModal && (
        <div className="modal-backdrop" onClick={() => setShowAuctionModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>完整叫牌记录</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAuctionModal(false)}>
                <X size={18} />
              </button>
            </div>
            <BiddingHistory dealer={game.auction.dealer} entries={game.auction.entries} />
          </div>
        </div>
      )}

      {/* Completed Tricks Modal */}
      {showTricksModal && (
        <div className="modal-backdrop" onClick={() => setShowTricksModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>已打出牌张记录（{game.tricks.length} 墩）</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTricksModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              {game.tricks.map((t) => (
                <div
                  key={t.number}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    fontSize: 13,
                  }}
                >
                  <strong>第 {t.number} 墩</strong>
                  <div style={{ display: 'flex', gap: 10 }}>
                    {t.plays.map((p) => (
                      <span
                        key={p.seat}
                        className={isRedSuit(p.card.suit) ? 'suit-red' : 'suit-black'}
                        style={{ fontWeight: p.seat === t.winner ? 800 : 500 }}
                      >
                        {p.seat}:{formatCardLabel(p.card)}
                      </span>
                    ))}
                  </div>
                  <span className="badge badge-felt">{t.winner ? `${t.winner} 赢` : ''}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Safe Exit Confirmation Modal */}
      {exitConfirmTarget && (
        <div className="modal-backdrop" onClick={() => setExitConfirmTarget(null)}>
          <div className="modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 8px' }}>确认离开当前对局？</h3>
            <p className="muted" style={{ margin: '0 0 16px', lineHeight: 1.6 }}>
              当前对局进度已自动保存到本地浏览器，你随时可以从首页点击「继续上次对局」恢复。
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-outline" onClick={() => setExitConfirmTarget(null)}>
                留在牌桌
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const dest = exitConfirmTarget;
                  setExitConfirmTarget(null);
                  navigate(dest);
                }}
              >
                <Save size={15} />
                确认保存并返回
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
