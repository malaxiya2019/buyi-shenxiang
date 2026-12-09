import type { PatternDto } from '../types';
import { PATTERN_LEVEL_LABEL } from '../constants';

const LEVEL_ORDER = ['excellent', 'good', 'neutral', 'caution'] as const;

export function PatternList({ patterns }: { patterns: PatternDto[] }) {
  const sorted = [...patterns].sort(
    (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level),
  );

  return (
    <section className="panel panel--patterns">
      <header className="panel__head">
        <h2>命盘格局</h2>
        <span className="panel__count">{patterns.length}</span>
      </header>

      <div className="patterns">
        {sorted.map(p => (
          <details key={p.name} className={`pattern pattern--${p.level}`}>
            <summary>
              <span className="pattern__dot" aria-hidden />
              <span className="pattern__name">{p.name}</span>
              <span className={`pattern__level level--${p.level}`}>
                {PATTERN_LEVEL_LABEL[p.level] ?? p.level}
              </span>
              <span className="pattern__chevron" aria-hidden />
            </summary>
            <div className="pattern__body">
              <p>{p.description}</p>
              {p.conditions?.breaking && p.conditions.breaking.length > 0 && (
                <p className="pattern__breaking">破格：{p.conditions.breaking.join('、')}</p>
              )}
              {p.source && <p className="pattern__source">《{p.source}》</p>}
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
