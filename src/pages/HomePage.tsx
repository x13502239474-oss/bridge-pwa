import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  History,
  Play,
  Shield,
  Spade,
  Swords,
  Target,
} from 'lucide-react';
import { ALL_LESSONS, findLessonById, PHASE_META } from '../data/lessons';
import { ActiveTableSession, LearningProgress, loadActiveSession } from '../storage';

interface HomePageProps {
  progress: LearningProgress;
}

export const HomePage: React.FC<HomePageProps> = ({ progress }) => {
  const [activeSession, setActiveSession] = useState<ActiveTableSession | null>(null);

  useEffect(() => {
    loadActiveSession()
      .then((s) => setActiveSession(s))
      .catch(() => setActiveSession(null));
  }, []);

  const completedCount = progress.completedLessonIds.length;
  const totalLessons = ALL_LESSONS.length;
  const nextLesson =
    ALL_LESSONS.find((l) => !progress.completedLessonIds.includes(l.id)) ?? ALL_LESSONS[0];
  const lastLesson = progress.lastLessonId ? findLessonById(progress.lastLessonId) : nextLesson;
  const currentPhaseInfo =
    PHASE_META.find((p) => p.phase === (nextLesson?.phase ?? 1)) ?? PHASE_META[0];
  const pct = Math.round((completedCount / totalLessons) * 100);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Hero Banner with Two Prominent Primary Actions */}
      <section
        style={{
          background: 'linear-gradient(135deg, var(--navy-950) 0%, var(--navy-800) 62%, var(--felt-900) 100%)',
          color: '#f8fafc',
          borderRadius: 20,
          padding: '24px 20px',
          boxShadow: 'var(--shadow-md)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ maxWidth: 620 }}>
            <div style={{ fontSize: 12, color: '#9ec5fe', fontWeight: 600, letterSpacing: '0.06em', marginBottom: 6 }}>
              零基础中文定约桥牌自学与实战平台 · 纯本地离线可用
            </div>
            <h1 style={{ margin: '0 0 8px', fontSize: 26, lineHeight: 1.25 }}>
              桥牌学院 Bridge Academy
            </h1>
            <p style={{ margin: 0, color: '#d7e3f3', fontSize: 14, lineHeight: 1.65 }}>
              不默认你懂任何桥牌术语。从 52 张牌与第一墩讲起，循序掌握自然叫牌、做庄思路、合作防守与复盘提高。
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link to={`/courses/${nextLesson.id}`} className="btn btn-felt" style={{ padding: '12px 20px', fontSize: 15 }}>
              <BookOpen size={18} />
              从零开始
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/play"
              className="btn"
              style={{
                padding: '12px 20px',
                fontSize: 15,
                background: '#fff',
                color: 'var(--navy-900)',
              }}
            >
              <Play size={18} />
              开始一局
            </Link>
          </div>
        </div>

        {/* Top Status Strip: Continue Study, Continue Game, Current Phase, Mastered */}
        <div className="grid-4" style={{ marginTop: 20 }}>
          <Link
            to={`/courses/${(lastLesson ?? nextLesson).id}`}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 12,
              padding: '11px 12px',
            }}
          >
            <div style={{ fontSize: 11, color: '#b8cce6' }}>继续上次学习</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
              第 {(lastLesson ?? nextLesson).number} 课：{(lastLesson ?? nextLesson).title}
            </div>
          </Link>

          <Link
            to={activeSession ? '/play?resume=1' : '/play?mode=TEACHING'}
            style={{
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 12,
              padding: '11px 12px',
            }}
          >
            <div style={{ fontSize: 11, color: '#b8cce6' }}>继续上次对局</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
              {activeSession
                ? `第 ${activeSession.snapshot.deal.boardNumber} 副进行中 · 点击继续`
                : '暂无未完成对局 · 开一局教学局'}
            </div>
          </Link>

          <div
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 12,
              padding: '11px 12px',
            }}
          >
            <div style={{ fontSize: 11, color: '#b8cce6' }}>当前学习阶段</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>{currentPhaseInfo.title}</div>
          </div>

          <div
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: '1px solid rgba(255,255,255,0.14)',
              borderRadius: 12,
              padding: '11px 12px',
            }}
          >
            <div style={{ fontSize: 11, color: '#b8cce6' }}>已掌握知识点</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
              {completedCount} / {totalLessons} 课（{pct}%）· 实战 {progress.gamesCompleted} 副
            </div>
          </div>
        </div>
      </section>

      {/* Core 8 Real Functional Entries */}
      <section>
        <h2 className="section-title">学院学习与实战入口</h2>
        <div className="grid-4">
          <EntryCard
            to="/courses"
            icon={<BookOpen size={20} />}
            title="零基础入门"
            desc="6 大阶段 26 课，含动态牌例与互动练习"
            tag={`${completedCount}/${totalLessons} 课`}
          />
          <EntryCard
            to="/play"
            icon={<Spade size={20} />}
            title="开始实战"
            desc="教学局 / 辅助实战 / 正式实战，5 档 AI"
            tag="真实牌桌"
          />
          <EntryCard
            to="/train/bidding"
            icon={<Target size={20} />}
            title="叫牌训练"
            desc="36 道全分类叫牌题，含错题本与多解说明"
            tag={
              progress.bidding.attempted > 0
                ? `正确率 ${Math.round((progress.bidding.correct / progress.bidding.attempted) * 100)}%`
                : '12 大分类'
            }
          />
          <EntryCard
            to="/train/declarer"
            icon={<Swords size={20} />}
            title="做庄训练"
            desc="12 副经校验牌例，逐墩操练与关键点停顿讲解"
            tag={`${progress.declarer.completedIds.length}/12 副`}
          />
          <EntryCard
            to="/train/defense"
            icon={<Shield size={20} />}
            title="防守训练"
            desc="10 副严格隐藏暗牌的防守题，完成后四家复盘"
            tag={`${progress.defense.completedIds.length}/10 副`}
          />
          <EntryCard
            to="/tips"
            icon={<Compass size={20} />}
            title="桥牌技巧"
            desc="自然叫牌体系手册、实用心法与中文词典"
            tag="含词典"
          />
          <EntryCard
            to="/replay"
            icon={<History size={20} />}
            title="牌谱复盘"
            desc="逐步回放每副实战，跳墩、收藏与关键位重练"
            tag="自动存档"
          />
          <EntryCard
            to="/progress"
            icon={<BarChart3 size={20} />}
            title="我的学习进度"
            desc="掌握度统计、操作设置与备份导入导出"
            tag="数据管理"
          />
        </div>
      </section>
    </div>
  );
};

const EntryCard: React.FC<{
  to: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  tag: string;
}> = ({ to, icon, title, desc, tag }) => (
  <Link
    to={to}
    className="card-panel"
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      gap: 10,
      padding: 15,
      transition: 'border-color 0.15s ease, transform 0.15s ease',
    }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          background: 'var(--navy-50)',
          color: 'var(--navy-900)',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {icon}
      </div>
      <span className="badge">{tag}</span>
    </div>
    <div>
      <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--navy-900)', marginBottom: 4 }}>
        {title}
      </div>
      <div className="muted" style={{ fontSize: 12, lineHeight: 1.55 }}>
        {desc}
      </div>
    </div>
  </Link>
);
