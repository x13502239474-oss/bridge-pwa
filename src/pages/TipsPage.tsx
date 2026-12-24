import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { BIDDING_SYSTEM_DISCLAIMER, BIDDING_SYSTEM_SECTIONS } from '../data/biddingSystemDoc';
import { GLOSSARY_TERMS } from '../data/glossary';
import { BRIDGE_TIPS } from '../data/tips';

export const TipsPage: React.FC = () => {
  const [tab, setTab] = useState<'TIPS' | 'SYSTEM' | 'GLOSSARY'>('TIPS');
  const [tipCat, setTipCat] = useState<string>('ALL');
  const [query, setQuery] = useState('');

  const tipCategories = ['ALL', '叫牌技巧', '做庄技巧', '防守技巧', '记牌与推理', '新手避坑'];
  const visibleTips =
    tipCat === 'ALL' ? BRIDGE_TIPS : BRIDGE_TIPS.filter((t) => t.category === tipCat);

  const visibleTerms = GLOSSARY_TERMS.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      t.zh.toLowerCase().includes(q) ||
      t.en.toLowerCase().includes(q) ||
      t.shortDef.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card-panel">
        <h1 className="section-title" style={{ fontSize: 21 }}>
          桥牌技巧、叫牌体系手册与中文词典
        </h1>
        <div className="chip-row">
          <button
            type="button"
            className={`chip ${tab === 'TIPS' ? 'active' : ''}`}
            onClick={() => setTab('TIPS')}
          >
            实用桥牌技巧 ({BRIDGE_TIPS.length})
          </button>
          <button
            type="button"
            className={`chip ${tab === 'SYSTEM' ? 'active' : ''}`}
            onClick={() => setTab('SYSTEM')}
          >
            自然叫牌体系说明
          </button>
          <button
            type="button"
            className={`chip ${tab === 'GLOSSARY' ? 'active' : ''}`}
            onClick={() => setTab('GLOSSARY')}
          >
            中文桥牌词典 ({GLOSSARY_TERMS.length})
          </button>
        </div>
      </div>

      {tab === 'TIPS' && (
        <>
          <div className="chip-row">
            {tipCategories.map((c) => (
              <button
                key={c}
                type="button"
                className={`chip ${tipCat === c ? 'active' : ''}`}
                onClick={() => setTipCat(c)}
              >
                {c === 'ALL' ? '全部技巧' : c}
              </button>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {visibleTips.map((tip) => (
              <article className="card-panel" key={tip.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span className="badge badge-felt">{tip.category}</span>
                  <Link
                    to={`/courses/${tip.relatedLessonId}`}
                    style={{ fontSize: 12, fontWeight: 600, color: 'var(--navy-700)' }}
                  >
                    查看对应课程 →
                  </Link>
                </div>
                <h2 style={{ margin: '4px 0 6px', fontSize: 17, color: 'var(--navy-900)' }}>
                  {tip.title}
                </h2>
                <p className="muted" style={{ margin: '0 0 10px', fontSize: 14 }}>
                  {tip.summary}
                </p>
                <ol style={{ margin: '0 0 10px', paddingLeft: 20, display: 'grid', gap: 5, fontSize: 14, lineHeight: 1.65 }}>
                  {tip.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
                <div className="callout" style={{ fontSize: 13 }}>
                  {tip.exampleNote}
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {tab === 'SYSTEM' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div className="callout callout-warn">{BIDDING_SYSTEM_DISCLAIMER}</div>
          {BIDDING_SYSTEM_SECTIONS.map((sec) => (
            <section className="card-panel" key={sec.id}>
              <h2 className="section-title">{sec.title}</h2>
              <p className="section-sub">{sec.summary}</p>
              <div style={{ display: 'grid', gap: 8 }}>
                {sec.rules.map((r, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                      background: '#fafbfd',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{r.condition}</div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{r.note}</div>
                    </div>
                    <span className="badge badge-felt" style={{ fontSize: 14, padding: '5px 11px' }}>
                      {r.bid}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {tab === 'GLOSSARY' && (
        <div className="card-panel">
          <div style={{ position: 'relative', marginBottom: 14 }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索中英文桥牌术语，如 庄家 / Dummy / 飞牌 / HCP / 忍让…"
              style={{
                width: '100%',
                padding: '10px 12px 10px 36px',
                borderRadius: 10,
                border: '1px solid var(--border-strong)',
              }}
            />
          </div>

          <div className="grid-2">
            {visibleTerms.map((term) => (
              <div
                key={term.id}
                style={{
                  padding: 13,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: '#fafbfd',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div>
                    <strong style={{ color: 'var(--navy-900)', fontSize: 15 }}>{term.zh}</strong>{' '}
                    <span className="muted">{term.en}</span>
                  </div>
                  <span className="badge">{term.category}</span>
                </div>
                <p style={{ margin: '7px 0', fontSize: 13, lineHeight: 1.6 }}>{term.shortDef}</p>
                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                  例：{term.example}
                </div>
                <Link
                  to={`/courses/${term.lessonId}`}
                  style={{ fontSize: 12, fontWeight: 600, color: 'var(--navy-700)' }}
                >
                  前往对应课程 →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
