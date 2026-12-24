import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, X } from 'lucide-react';
import { findTermById, GlossaryTerm } from '../data/glossary';
import { formatTerm } from '../utils/format';

interface TermBadgeProps {
  termId: string;
  showEnglish: boolean;
}

export const TermBadge: React.FC<TermBadgeProps> = ({ termId, showEnglish }) => {
  const [open, setOpen] = useState(false);
  const term = findTermById(termId);
  if (!term) return null;

  return (
    <>
      <button
        type="button"
        className="badge"
        style={{ border: '1px solid var(--border-strong)', cursor: 'pointer' }}
        onClick={() => setOpen(true)}
      >
        <BookOpen size={12} />
        {formatTerm(term.zh, term.en, showEnglish)}
      </button>
      {open && <TermModal term={term} onClose={() => setOpen(false)} />}
    </>
  );
};

export const TermModal: React.FC<{ term: GlossaryTerm; onClose: () => void }> = ({
  term,
  onClose,
}) => (
  <div className="modal-backdrop" onClick={onClose}>
    <div className="modal-card" onClick={(e) => e.stopPropagation()}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <span className="badge badge-felt">{term.category}</span>
          <h3 style={{ margin: '8px 0 2px', fontSize: 20, color: 'var(--navy-900)' }}>
            {term.zh} <span style={{ fontWeight: 500, color: 'var(--ink-500)', fontSize: 15 }}>{term.en}</span>
          </h3>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="关闭">
          <X size={18} />
        </button>
      </div>

      <p style={{ margin: '12px 0', fontSize: 15, lineHeight: 1.7 }}>{term.shortDef}</p>

      <div className="callout" style={{ marginBottom: 16 }}>
        <strong>牌例说明：</strong>
        {term.example}
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        <Link to={`/courses/${term.lessonId}`} className="btn btn-primary btn-sm" onClick={onClose}>
          前往对应课程
        </Link>
        <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
          我知道了
        </button>
      </div>
    </div>
  </div>
);
