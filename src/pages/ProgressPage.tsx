import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, Trash2, Upload } from 'lucide-react';
import { AI_DIFFICULTIES, AiDifficulty } from '../ai';
import { ALL_LESSONS, PHASE_META } from '../data/lessons';
import {
  exportAllData,
  importAllData,
  LearningProgress,
  loadProgress,
  multiplayerStub,
  resetAllData,
  updateSettings,
} from '../storage';

interface ProgressPageProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ progress, onProgressChange }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClearStep, setConfirmClearStep] = useState<0 | 1>(0);

  const completedSet = new Set(progress.completedLessonIds);
  const nextLesson = ALL_LESSONS.find((l) => !completedSet.has(l.id)) ?? ALL_LESSONS[0];
  const biddingAcc =
    progress.bidding.attempted > 0
      ? Math.round((progress.bidding.correct / progress.bidding.attempted) * 100)
      : 0;

  const handleExport = async () => {
    const json = await exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bridge-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('已导出学习进度与全部本地牌谱备份文件。');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importedReplays } = await importAllData(text);
      onProgressChange(loadProgress());
      setStatusMsg(`导入成功！已恢复学习进度与 ${importedReplays} 副牌谱。`);
    } catch (err) {
      setStatusMsg(`导入失败：${err instanceof Error ? err.message : 'JSON 文件无效'}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmedClear = async () => {
    const fresh = await resetAllData();
    onProgressChange(fresh);
    setConfirmClearStep(0);
    setStatusMsg('已清空所有本地学习进度与牌谱记录。');
  };

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {/* Overview */}
      <div className="card-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h1 className="section-title" style={{ fontSize: 21 }}>
              我的学习进度与设置
            </h1>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              所有数据纯本地保存在当前浏览器，不上传服务器，可随时导出备份。
            </p>
          </div>
          <Link to={`/courses/${nextLesson.id}`} className="btn btn-primary">
            推荐下一课：第 {nextLesson.number} 课
            <ArrowRight size={16} />
          </Link>
        </div>

        <div className="grid-4" style={{ marginTop: 14 }}>
          <StatTile label="已完成课程" value={`${progress.completedLessonIds.length} / ${ALL_LESSONS.length}`} />
          <StatTile label="叫牌训练正确率" value={`${biddingAcc}% (${progress.bidding.correct}/${progress.bidding.attempted})`} />
          <StatTile label="做庄 / 防守通关" value={`${progress.declarer.completedIds.length}/12 · ${progress.defense.completedIds.length}/10`} />
          <StatTile label="已完成实战副数" value={`${progress.gamesCompleted} 副`} />
        </div>
      </div>

      {/* Phase Breakdown */}
      <div className="card-panel">
        <h2 className="section-title">各阶段课程掌握情况</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {PHASE_META.map((p) => {
            const lessons = ALL_LESSONS.filter((l) => l.phase === p.phase);
            const done = lessons.filter((l) => completedSet.has(l.id)).length;
            const pct = Math.round((done / lessons.length) * 100);
            return (
              <div key={p.phase}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <strong>{p.title}</strong>
                  <span className="muted">
                    {done} / {lessons.length} 课（{pct}%）
                  </span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preferences */}
      <div className="card-panel">
        <h2 className="section-title">交互与学习偏好设置</h2>
        <div style={{ display: 'grid', gap: 12, fontSize: 14 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span>术语显示模式（开启中英对照 / 关闭纯中文）</span>
            <input
              type="checkbox"
              checked={progress.settings.showEnglishTerms}
              onChange={(e) => onProgressChange(updateSettings({ showEnglishTerms: e.target.checked }))}
            />
          </label>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span>手机牌桌单击直接出牌（关闭则需要点击选牌再确认，防误触）</span>
            <input
              type="checkbox"
              checked={progress.settings.singleTapPlay}
              onChange={(e) => onProgressChange(updateSettings({ singleTapPlay: e.target.checked }))}
            />
          </label>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span>手牌花色红黑交替排列（♠ ♥ ♣ ♦，视觉辨识更清晰）</span>
            <input
              type="checkbox"
              checked={progress.settings.sortAlternatingColors}
              onChange={(e) =>
                onProgressChange(updateSettings({ sortAlternatingColors: e.target.checked }))
              }
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>AI 出牌动画速度</span>
            <div className="chip-row">
              {(['slow', 'normal', 'fast'] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  className={`chip ${progress.settings.aiSpeed === spd ? 'active' : ''}`}
                  onClick={() => onProgressChange(updateSettings({ aiSpeed: spd }))}
                >
                  {spd === 'slow' ? '舒缓' : spd === 'normal' ? '适中' : '较快'}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>默认实战 AI 难度</span>
            <div className="chip-row">
              {AI_DIFFICULTIES.map((d) => (
                <button
                  key={d.level}
                  type="button"
                  className={`chip ${progress.settings.defaultDifficulty === d.level ? 'active' : ''}`}
                  onClick={() =>
                    onProgressChange(updateSettings({ defaultDifficulty: d.level as AiDifficulty }))
                  }
                >
                  {d.badge} {d.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Backup / Import / Two-step Clear */}
      <div className="card-panel">
        <h2 className="section-title">本地数据导出、导入与清除</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleExport}>
            <Download size={15} />
            导出学习数据 (JSON)
          </button>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            导入备份文件
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />

          {confirmClearStep === 0 ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ color: 'var(--danger)', borderColor: '#fecaca' }}
              onClick={() => setConfirmClearStep(1)}
            >
              <Trash2 size={15} />
              清除全部本地数据
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--danger)', fontWeight: 700, fontSize: 13 }}>
                二次确认：此操作将不可逆地清空全部课程进度与牌谱！
              </span>
              <button type="button" className="btn btn-danger btn-sm" onClick={handleConfirmedClear}>
                确认永久清除
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setConfirmClearStep(0)}
              >
                取消
              </button>
            </div>
          )}
        </div>

        {statusMsg && (
          <div className="callout" style={{ marginTop: 12 }}>
            {statusMsg}
          </div>
        )}
      </div>

      {/* Honest Future Extension Status */}
      <div className="card-panel" style={{ background: '#f8fafc' }}>
        <h2 className="section-title" style={{ fontSize: 15 }}>
          关于联机与赛事扩展接口（诚实说明）
        </h2>
        <p className="muted" style={{ margin: 0, lineHeight: 1.65 }}>
          {multiplayerStub.statusMessage} 不涉及任何真钱、下注或赌博功能。
        </p>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div
    style={{
      padding: 12,
      borderRadius: 12,
      border: '1px solid var(--border)',
      background: 'var(--navy-50)',
    }}
  >
    <div className="muted" style={{ fontSize: 12 }}>
      {label}
    </div>
    <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--navy-900)', marginTop: 4 }}>
      {value}
    </div>
  </div>
);
