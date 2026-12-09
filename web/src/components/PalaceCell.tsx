import type { PalaceDto } from '../types';
import { BRANCHES, STEMS } from '../constants';
import { MajorStar, MinorStar } from './Stars';

interface Props {
  palace: PalaceDto;
  area: string;
  selected: boolean;
  related: boolean;
  flowName?: string;
  isFlowMing?: boolean;
  onSelect: (branch: number) => void;
}

export function PalaceCell({
  palace,
  area,
  selected,
  related,
  flowName,
  isFlowMing,
  onSelect,
}: Props) {
  const majors = palace.stars.filter(s => s.type === 'major');
  const minors = palace.stars.filter(s => s.type !== 'major');
  const ganZhi = `${STEMS[palace.stem] ?? '?'}${BRANCHES[palace.branch] ?? '?'}`;

  const cls = [
    'palace',
    palace.isMingGong ? 'is-ming' : '',
    palace.isShenGong ? 'is-shen' : '',
    palace.isCurrentDaXian ? 'is-current' : '',
    palace.isEmpty ? 'is-empty' : '',
    selected ? 'is-selected' : '',
    related ? 'is-related' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type="button"
      className={cls}
      onClick={() => onSelect(palace.branch)}
      aria-pressed={selected}
      title={`${palace.name} · ${ganZhi}${flowName ? ` · 流年${flowName}` : ''}`}
      style={{ gridArea: area }}
    >
      <span className="palace__branch" aria-hidden>
        {BRANCHES[palace.branch]}
      </span>

      <header className="palace__head">
        <span className="palace__name">{palace.name}</span>
        <span className="palace__tags">
          {palace.isMingGong && <em className="tag tag--ming">命</em>}
          {palace.isShenGong && <em className="tag tag--shen">身</em>}
          {palace.isCurrentDaXian && <em className="tag tag--daxian">限</em>}
          {isFlowMing && (
            <em className="tag tag--flow" title="流年命宫">
              流
            </em>
          )}
        </span>
        <span className="palace__ganzhi">{ganZhi}</span>
      </header>

      <div className="palace__stars">
        {majors.length > 0 ? (
          majors.map(s => <MajorStar key={s.name} star={s} />)
        ) : (
          <div className="palace__empty">
            <span>空宫</span>
            {palace.borrowedStars.length > 0 && (
              <span className="palace__borrowed">借 {palace.borrowedStars.join(' · ')}</span>
            )}
          </div>
        )}

        {minors.length > 0 && (
          <div className="palace__minors">
            {minors.map(s => (
              <MinorStar key={s.name} star={s} />
            ))}
          </div>
        )}
      </div>

      <footer className="palace__foot">
        {flowName ? (
          <span className="palace__flow">流 {flowName}</span>
        ) : palace.selfSihua.length > 0 ? (
          <span className="palace__self" title="宫干自化">
            自化 {palace.selfSihua.map(s => `${s.starName}${s.siHua}`).join(' ')}
          </span>
        ) : (
          <span />
        )}
        {palace.daXianAge && (
          <span className="palace__age">
            {palace.daXianAge[0]}–{palace.daXianAge[1]} 岁
          </span>
        )}
      </footer>
    </button>
  );
}
