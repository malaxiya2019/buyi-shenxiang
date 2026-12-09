import { useEffect, useMemo, useState } from 'react';
import type { FamousPersonDto } from '../types';
import { HOUR_OPTIONS } from '../constants';
import { getFamous } from '../api';

interface Props {
  open: boolean;
  onClose: () => void;
  onPick: (person: FamousPersonDto) => void;
}

export function FamousPicker({ open, onClose, onPick }: Props) {
  const [people, setPeople] = useState<FamousPersonDto[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || people.length > 0) return;
    setLoading(true);
    getFamous()
      .then(setPeople)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, people.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const groups = useMemo(() => {
    const map = new Map<string, FamousPersonDto[]>();
    for (const p of people) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return [...map.entries()];
  }, [people]);

  if (!open) return null;

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="名人命盘" onClick={onClose}>
      <div className="modal__panel" onClick={e => e.stopPropagation()}>
        <header className="modal__head">
          <div>
            <h2>名人命盘</h2>
            <p>出生时间多为文献估算，仅供命理对照</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="关闭">
            ×
          </button>
        </header>

        <div className="modal__body">
          {loading && <p className="modal__hint">载入中…</p>}
          {error && <p className="modal__error">{error}</p>}
          {groups.map(([category, list]) => (
            <section key={category} className="modal__group">
              <h3>{category}</h3>
              <div className="modal__grid">
                {list.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    className="person"
                    onClick={() => onPick(p)}
                  >
                    <span className="person__name">{p.name}</span>
                    <span className="person__desc">{p.description}</span>
                    <span className="person__meta">
                      {p.year}-{p.month}-{p.day} · {HOUR_OPTIONS[p.hour]?.label ?? '时辰不详'}
                    </span>
                    <span className="person__notable">{p.notable}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
