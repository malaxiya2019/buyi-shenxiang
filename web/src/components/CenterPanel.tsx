import type { ChartDto } from '../types';
import { BRANCHES, PALACE_POS, lunarText, sanFangSiZheng } from '../constants';

interface Props {
  chart: ChartDto;
  selected: number | null;
}

export function CenterPanel({ chart, selected }: Props) {
  const current =
    chart.daXians.find(d => chart.currentAge >= d.startAge && chart.currentAge <= d.endAge) ??
    chart.daXians[chart.currentDaXianIndex];

  const flow = chart.flow?.yearly;

  // 三方四正指示线：从中宫中心指向四个宫位的方向，到中宫边缘为止
  const rays =
    selected === null
      ? []
      : sanFangSiZheng(selected).map(branch => {
          const pos = PALACE_POS[branch];
          const dx = pos.col - 2.5;
          const dy = pos.row - 2.5;
          const base = Math.max(Math.abs(dx), Math.abs(dy));
          const t0 = 30 / base;
          const t1 = 46 / base;
          return {
            branch,
            x0: 50 + dx * t0,
            y0: 50 + dy * t0,
            x1: 50 + dx * t1,
            y1: 50 + dy * t1,
            active: branch === selected,
          };
        });

  return (
    <div className="center" style={{ gridArea: 'cen' }}>
      {rays.length > 0 && (
        <svg
          className="center__rays"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          {rays.map(r => (
            <g key={r.branch} className={r.active ? 'is-active' : ''}>
              <line x1={r.x0} y1={r.y0} x2={r.x1} y2={r.y1} />
              <circle cx={r.x1} cy={r.y1} r={r.active ? 0.8 : 0.5} />
            </g>
          ))}
        </svg>
      )}

      <div className="center__seal" aria-hidden>
        <span>紫</span>
        <span>微</span>
      </div>

      <div className="center__stats">
        <div className="center__stat">
          <span className="center__label">命宫</span>
          <span className="center__value">{BRANCHES[chart.mingGongBranch]}宫</span>
        </div>
        <div className="center__stat">
          <span className="center__label">身宫</span>
          <span className="center__value">{BRANCHES[chart.shenGongBranch]}宫</span>
        </div>
        <div className="center__stat">
          <span className="center__label">五行局</span>
          <span className="center__value">{chart.wuxingJuName}</span>
        </div>
        <div className="center__stat">
          <span className="center__label">当前年龄</span>
          <span className="center__value">{chart.currentAge} 岁</span>
        </div>
      </div>

      <div className="center__lunar">农历 {lunarText(chart.lunar)}</div>

      {current && (
        <div className="center__daxian">
          <span className="center__daxian-label">当前大限</span>
          <span className="center__daxian-value">
            {current.startAge}–{current.endAge} 岁 · {current.palaceName}
            {current.stemName ? ` · ${current.stemName}干` : ''}
          </span>
        </div>
      )}

      {flow && (
        <div className="center__flow">
          <span className="center__daxian-label">流年</span>
          <span className="center__flow-year">
            {chart.flow?.year} {flow.stem}
            {flow.branchName} · 命宫在{BRANCHES[flow.branch]}
          </span>
          <span className="center__flow-sihua">
            <em className="sihua-text--禄">禄 {flow.mutagen.lu}</em>
            <em className="sihua-text--权">权 {flow.mutagen.quan}</em>
            <em className="sihua-text--科">科 {flow.mutagen.ke}</em>
            <em className="sihua-text--忌">忌 {flow.mutagen.ji}</em>
          </span>
        </div>
      )}
    </div>
  );
}
