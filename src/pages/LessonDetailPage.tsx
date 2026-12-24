import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import { buildAuctionFromCalls, parseCall, parseHand } from '../engine';
import { findLessonById, getNextLesson } from '../data/lessons';
import { LearningProgress, markLessonCompleted, setLastVisitedLesson } from '../storage';
import { BiddingHistory } from '../components/BiddingHistory';
import { HandFan } from '../components/HandFan';
import { LessonInteractiveDemo } from '../components/LessonInteractiveDemo';
import { TermBadge } from '../components/TermPopover';

interface LessonDetailPageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

export const LessonDetailPage: React.FC<LessonDetailPageProps> = ({
  progress,
  onProgressChange,
}) => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const lesson = findLessonById(lessonId ?? 'lesson-01');

  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);

  useEffect(() => {
    setSelectedOpt(null);
    if (lesson) {
      const updated = setLastVisitedLesson(lesson.id);
      onProgressChange(updated);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id]);

  const practiceHand = useMemo(
    () => (lesson?.practice.handSpec ? parseHand(lesson.practice.handSpec) : null),
    [lesson?.practice.handSpec]
  );

  const practiceAuction = useMemo(
    () =>
      lesson?.practice.auctionPreview
        ? buildAuctionFromCalls(
            lesson.practice.auctionPreview.dealer,
            lesson.practice.auctionPreview.calls.map(parseCall)
          )
        : null,
    [lesson?.practice.auctionPreview]
  );

  if (!lesson) {
    return (
      <div className="card-panel">
        <h2>未找到该课程</h2>
        <Link to="/courses" className="btn btn-primary">
          返回课程列表
        </Link>
      </div>
    );
  }

  const isCompleted = progress.completedLessonIds.includes(lesson.id);
  const nextLesson = getNextLesson(lesson.id);
  const isCorrect =
    selectedOpt === lesson.practice.correctOptionId ||
    Boolean(selectedOpt && lesson.practice.acceptableOptionIds?.includes(selectedOpt));

  const handleMarkDone = () => {
    const next = markLessonCompleted(lesson.id);
    onProgressChange(next);
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Header */}
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <Link to="/courses" className="btn btn-ghost btn-sm">
            <ArrowLeft size={16} />
            全部课程
          </Link>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="badge">{lesson.phaseTitle}</span>
            {isCompleted && <span className="badge badge-ok">已完成</span>}
          </div>
        </div>

        <h1 style={{ margin: '12px 0 6px', fontSize: 23, color: 'var(--navy-900)' }}>
          第 {lesson.number} 课：{lesson.title}
        </h1>
        <p className="section-sub" style={{ marginBottom: 12 }}>
          {lesson.subtitle}
        </p>

        {lesson.keyTermIds.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: 12 }}>
              本节术语（点击查看解释）：
            </span>
            {lesson.keyTermIds.map((tid) => (
              <TermBadge
                key={tid}
                termId={tid}
                showEnglish={progress.settings.showEnglishTerms}
              />
            ))}
          </div>
        )}
      </div>

      {/* Teaching Sections */}
      {lesson.sections.map((sec, idx) => (
        <article className="card-panel" key={idx}>
          <h2 className="section-title">{sec.heading}</h2>
          {sec.paragraphs.map((p, pIdx) => (
            <p key={pIdx} style={{ margin: '0 0 10px', fontSize: 15, lineHeight: 1.75, color: 'var(--ink-900)' }}>
              {p}
            </p>
          ))}
          {sec.bullets && (
            <ul style={{ margin: '8px 0 0', paddingLeft: 20, display: 'grid', gap: 7, fontSize: 14, lineHeight: 1.7 }}>
              {sec.bullets.map((b, bIdx) => (
                <li key={bIdx}>{b}</li>
              ))}
            </ul>
          )}
          {sec.callout && (
            <div className="callout" style={{ marginTop: 12 }}>
              {sec.callout}
            </div>
          )}
        </article>
      ))}

      {/* Interactive Demo */}
      <LessonInteractiveDemo key={lesson.id} demo={lesson.demo} />

      {/* Practice Question */}
      <section className="card-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Sparkles size={18} color="var(--felt-800)" />
          <h2 className="section-title" style={{ margin: 0 }}>
            随堂动手小练习
          </h2>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: 15, lineHeight: 1.7 }}>{lesson.practice.prompt}</p>

        {practiceAuction && (
          <div style={{ marginBottom: 12, maxWidth: 420 }}>
            <BiddingHistory dealer={practiceAuction.dealer} entries={practiceAuction.entries} compact />
          </div>
        )}

        {practiceHand && (
          <div style={{ marginBottom: 12 }}>
            <HandFan cards={practiceHand} size="md" />
          </div>
        )}

        <div style={{ display: 'grid', gap: 8 }}>
          {lesson.practice.options.map((opt) => {
            const chosen = selectedOpt === opt.id;
            const optIsCorrect =
              opt.id === lesson.practice.correctOptionId ||
              Boolean(lesson.practice.acceptableOptionIds?.includes(opt.id));
            let border = 'var(--border-strong)';
            let bg = '#fff';
            if (selectedOpt) {
              if (optIsCorrect) {
                border = 'var(--ok)';
                bg = 'var(--ok-bg)';
              } else if (chosen) {
                border = 'var(--danger)';
                bg = 'var(--danger-bg)';
              }
            }
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedOpt(opt.id)}
                style={{
                  textAlign: 'left',
                  padding: '11px 14px',
                  borderRadius: 10,
                  border: `1.5px solid ${border}`,
                  background: bg,
                  fontWeight: chosen ? 700 : 500,
                  fontSize: 14,
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {selectedOpt && (
          <div className={`callout ${isCorrect ? 'callout-ok' : 'callout-danger'}`} style={{ marginTop: 12 }}>
            <strong>{isCorrect ? '回答正确！' : '再想一想：'}</strong> {lesson.practice.explanation}
          </div>
        )}
      </section>

      {/* Common Mistakes */}
      <section className="card-panel">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <AlertTriangle size={18} color="var(--warn)" />
          <h2 className="section-title" style={{ margin: 0 }}>
            新手常见错误
          </h2>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          {lesson.commonMistakes.map((m, i) => (
            <div key={i} className="callout callout-warn">
              <div>
                <strong>误区：</strong>
                {m.wrong}
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>正确理解：</strong>
                {m.fix}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Summary & Completion */}
      <section className="card-panel" style={{ background: 'var(--navy-50)' }}>
        <h2 className="section-title">本节知识总结</h2>
        <ul style={{ margin: '0 0 16px', paddingLeft: 20, display: 'grid', gap: 6, fontSize: 14, lineHeight: 1.65 }}>
          {lesson.summary.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn-outline' : 'btn-felt'}`}
            onClick={handleMarkDone}
          >
            <CheckCircle2 size={17} />
            {isCompleted ? '已掌握本课' : '标记本课已完成'}
          </button>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {lesson.number === 9 && (
              <Link to="/train/bidding" className="btn btn-outline">
                去刷开叫专项训练
              </Link>
            )}
            {nextLesson ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  handleMarkDone();
                  navigate(`/courses/${nextLesson.id}`);
                }}
              >
                完成并进入第 {nextLesson.number} 课
                <ArrowRight size={16} />
              </button>
            ) : (
              <Link to="/play" className="btn btn-primary" onClick={handleMarkDone}>
                学完全部课程 · 去牌桌实战
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
