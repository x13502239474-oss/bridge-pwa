import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Clock, ArrowRight } from 'lucide-react';
import { ALL_LESSONS, PHASE_META } from '../data/lessons';
import { LearningProgress } from '../storage';

export const CoursesPage: React.FC<{ progress: LearningProgress }> = ({ progress }) => {
  const [selectedPhase, setSelectedPhase] = useState<number | 'ALL'>('ALL');
  const completedSet = new Set(progress.completedLessonIds);
  const nextLesson = ALL_LESSONS.find((l) => !completedSet.has(l.id)) ?? ALL_LESSONS[0];

  const visiblePhases =
    selectedPhase === 'ALL'
      ? PHASE_META
      : PHASE_META.filter((p) => p.phase === selectedPhase);

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1 className="section-title" style={{ fontSize: 22 }}>
              零基础桥牌课程体系（共 26 课）
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              按循序渐进的 6 个阶段编排，每课均含中文图解、互动牌例、动手练习与避坑总结。可随时回看或重学任意课程。
            </p>
          </div>
          <Link to={`/courses/${nextLesson.id}`} className="btn btn-primary">
            推荐下一课：第 {nextLesson.number} 课
            <ArrowRight size={16} />
          </Link>
        </div>

        <div style={{ marginTop: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
            <span>总体学习进度</span>
            <strong>
              {progress.completedLessonIds.length} / {ALL_LESSONS.length} 课已完成
            </strong>
          </div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{
                width: `${Math.round((progress.completedLessonIds.length / ALL_LESSONS.length) * 100)}%`,
              }}
            />
          </div>
        </div>

        <div className="chip-row" style={{ marginTop: 14 }}>
          <button
            type="button"
            className={`chip ${selectedPhase === 'ALL' ? 'active' : ''}`}
            onClick={() => setSelectedPhase('ALL')}
          >
            全部阶段
          </button>
          {PHASE_META.map((p) => (
            <button
              key={p.phase}
              type="button"
              className={`chip ${selectedPhase === p.phase ? 'active' : ''}`}
              onClick={() => setSelectedPhase(p.phase)}
            >
              阶段 {p.phase}
            </button>
          ))}
        </div>
      </div>

      {visiblePhases.map((phaseInfo) => {
        const lessons = ALL_LESSONS.filter((l) => l.phase === phaseInfo.phase);
        const phaseDone = lessons.filter((l) => completedSet.has(l.id)).length;
        return (
          <section className="card-panel" key={phaseInfo.phase}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <h2 className="section-title" style={{ marginBottom: 2 }}>
                  {phaseInfo.title}
                </h2>
                <div className="muted">{phaseInfo.desc}</div>
              </div>
              <span className={`badge ${phaseDone === lessons.length ? 'badge-ok' : ''}`}>
                {phaseDone} / {lessons.length}
              </span>
            </div>

            <div className="grid-2">
              {lessons.map((lesson) => {
                const done = completedSet.has(lesson.id);
                return (
                  <Link
                    key={lesson.id}
                    to={`/courses/${lesson.id}`}
                    style={{
                      display: 'flex',
                      gap: 12,
                      alignItems: 'flex-start',
                      padding: 13,
                      borderRadius: 12,
                      border: `1px solid ${done ? '#bbf7d0' : 'var(--border)'}`,
                      background: done ? '#f6fef9' : '#fff',
                    }}
                  >
                    <div style={{ marginTop: 2, color: done ? 'var(--ok)' : 'var(--ink-400)' }}>
                      {done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
                        <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>
                          第 {lesson.number} 课：{lesson.title}
                        </strong>
                        <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12 }}>
                          <Clock size={12} />
                          {lesson.durationMin}分
                        </span>
                      </div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5 }}>
                        {lesson.subtitle}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};
