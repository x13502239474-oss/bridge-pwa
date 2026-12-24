import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen,
  GraduationCap,
  History,
  Home,
  Languages,
  Search,
  Spade,
  Target,
  X,
} from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';
import { LearningProgress, updateSettings } from '../storage';

interface LayoutProps {
  progress: LearningProgress;
  onProgressChange: (next: LearningProgress) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ progress, onProgressChange, children }) => {
  const location = useLocation();
  const isTablePage = location.pathname.startsWith('/play');
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [query, setQuery] = useState('');

  const showEnglish = progress.settings.showEnglishTerms;

  const toggleLanguageMode = () => {
    const updated = updateSettings({ showEnglishTerms: !showEnglish });
    onProgressChange(updated);
  };

  const filteredTerms = GLOSSARY_TERMS.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      t.zh.toLowerCase().includes(q) ||
      t.en.toLowerCase().includes(q) ||
      t.shortDef.toLowerCase().includes(q)
    );
  });

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="brand-link">
            <div className="brand-mark" aria-hidden="true">
              ♠
            </div>
            <div>
              <div className="brand-title">桥牌学院</div>
              <div className="brand-sub">Bridge Academy</div>
            </div>
          </Link>

          <nav className="desktop-nav" aria-label="主导航">
            <NavLink to="/" end>
              首页
            </NavLink>
            <NavLink to="/courses">零基础入门</NavLink>
            <NavLink to="/play">开始实战</NavLink>
            <NavLink to="/train/bidding">叫牌训练</NavLink>
            <NavLink to="/train/declarer">做庄训练</NavLink>
            <NavLink to="/train/defense">防守训练</NavLink>
            <NavLink to="/tips">技巧词典</NavLink>
            <NavLink to="/replay">牌谱复盘</NavLink>
            <NavLink to="/progress">进度</NavLink>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-pill-btn"
              onClick={toggleLanguageMode}
              title="切换纯中文或中英对照术语"
            >
              <Languages size={14} />
              {showEnglish ? '中英对照' : '纯中文'}
            </button>
            <button
              type="button"
              className="icon-pill-btn"
              onClick={() => setGlossaryOpen(true)}
              title="随时查询桥牌术语词典"
            >
              <BookOpen size={14} />
              词典
            </button>
          </div>
        </div>
      </header>

      <main className={`app-main ${isTablePage ? 'table-full' : ''}`}>{children}</main>

      <nav className="mobile-nav" aria-label="底部导航">
        <NavLink to="/" end>
          <Home size={19} />
          <span>首页</span>
        </NavLink>
        <NavLink to="/courses">
          <GraduationCap size={19} />
          <span>课程</span>
        </NavLink>
        <NavLink to="/play">
          <Spade size={19} />
          <span>实战</span>
        </NavLink>
        <NavLink to="/train/bidding">
          <Target size={19} />
          <span>训练</span>
        </NavLink>
        <NavLink to="/replay">
          <History size={19} />
          <span>复盘</span>
        </NavLink>
      </nav>

      {glossaryOpen && (
        <div className="modal-backdrop" onClick={() => setGlossaryOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, color: 'var(--navy-900)' }}>
                中文桥牌术语词典（{GLOSSARY_TERMS.length} 词）
              </h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGlossaryOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ position: 'relative', marginBottom: 12 }}>
              <Search
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }}
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索中文或英文术语，如 飞牌 / HCP / 忍让 / Finesse…"
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  borderRadius: 10,
                  border: '1px solid var(--border-strong)',
                  outline: 'none',
                }}
              />
            </div>

            <div style={{ display: 'grid', gap: 10 }}>
              {filteredTerms.map((term) => (
                <div
                  key={term.id}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    background: '#fafbfd',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div>
                      <strong style={{ color: 'var(--navy-900)' }}>{term.zh}</strong>{' '}
                      <span className="muted">{term.en}</span>
                    </div>
                    <span className="badge">{term.category}</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: 13, lineHeight: 1.6 }}>{term.shortDef}</p>
                  <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                    例：{term.example}
                  </div>
                  <Link
                    to={`/courses/${term.lessonId}`}
                    onClick={() => setGlossaryOpen(false)}
                    style={{ fontSize: 12, color: 'var(--navy-700)', fontWeight: 600 }}
                  >
                    查看对应课程 →
                  </Link>
                </div>
              ))}
              {filteredTerms.length === 0 && (
                <div className="muted" style={{ textAlign: 'center', padding: 20 }}>
                  没有找到匹配的桥牌术语。
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
