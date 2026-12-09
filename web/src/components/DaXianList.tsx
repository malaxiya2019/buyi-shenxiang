import type { ChartDto } from '../types';

interface Props {
  chart: ChartDto;
  onFocusPalace: (branch: number) => void;
}

export function DaXianList({ chart, onFocusPalace }: Props) {
  const current = chart.daXians.find(
    d => chart.currentAge >= d.startAge && chart.currentAge <= d.endAge,
  );

  return (
    <section className="panel panel--daxian">
      <header className="panel__head">
        <h2>大限历程</h2>
        <span className="panel__count">{chart.daXians.length} 限</span>
      </header>

      <ol className="daxian">
        {chart.daXians.map(d => {
          const isCurrent = current === d;
          return (
            <li key={`${d.startAge}-${d.endAge}`}>
              <button
                type="button"
                className={`daxian__item${isCurrent ? ' is-current' : ''}`}
                onClick={() => onFocusPalace(d.palaceBranch)}
                aria-current={isCurrent || undefined}
              >
                <span className="daxian__age">
                  {d.startAge}–{d.endAge}
                </span>
                <span className="daxian__palace">{d.palaceName}</span>
                <span className="daxian__stem">{d.stemName ? `${d.stemName}干` : ''}</span>
              </button>
            </li>
          );
        })}
      </ol>

      {current?.siHua && (
        <div className="daxian__sihua">
          <span className="daxian__sihua-label">本限四化</span>
          <span className="daxian__sihua-item sihua-text--禄">禄 {current.siHua.lu}</span>
          <span className="daxian__sihua-item sihua-text--权">权 {current.siHua.quan}</span>
          <span className="daxian__sihua-item sihua-text--科">科 {current.siHua.ke}</span>
          <span className="daxian__sihua-item sihua-text--忌">忌 {current.siHua.ji}</span>
        </div>
      )}
    </section>
  );
}
