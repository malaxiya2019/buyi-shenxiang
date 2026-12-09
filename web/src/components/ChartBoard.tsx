import type { ChartDto } from '../types';
import { BRANCH_AREA, sanFangSiZheng } from '../constants';
import { PalaceCell } from './PalaceCell';
import { CenterPanel } from './CenterPanel';

interface Props {
  chart: ChartDto;
  selected: number | null;
  onSelect: (branch: number | null) => void;
}

export function ChartBoard({ chart, selected, onSelect }: Props) {
  const related = new Set(selected === null ? [] : sanFangSiZheng(selected));
  const byBranch = new Map(chart.palaces.map(p => [p.branch, p]));
  const flow = chart.flow?.yearly;

  return (
    <section className="board-wrap" aria-label="十二宫命盘">
      <div className="board-wrap__cap">
        <span>十二宫 · 三方四正</span>
        <span className="board-wrap__hint">
          {selected === null ? '点击宫位查看详情与三方四正' : '再次点击取消选中'}
        </span>
      </div>

      <div className="board">
        {BRANCH_AREA.map((area, branch) => {
          const palace = byBranch.get(branch);
          if (!palace) return null;
          return (
            <PalaceCell
              key={branch}
              palace={palace}
              area={area}
              selected={selected === branch}
              related={selected !== null && selected !== branch && related.has(branch)}
              flowName={flow?.namesByBranch[branch]}
              isFlowMing={flow?.branch === branch}
              onSelect={b => onSelect(selected === b ? null : b)}
            />
          );
        })}
        <CenterPanel chart={chart} selected={selected} />
      </div>
    </section>
  );
}
