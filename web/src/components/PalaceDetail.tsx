import type { FlowYearlyDto, PalaceDto } from '../types';
import { BRANCHES, BRIGHTNESS_LABEL, STEMS } from '../constants';
import { SiHuaBadge } from './Stars';

interface Props {
  palace: PalaceDto;
  palaces: PalaceDto[];
  flow?: FlowYearlyDto | null;
  flowName?: string;
  onClose: () => void;
}

export function PalaceDetail({ palace, palaces, flow, flowName, onClose }: Props) {
  const ganZhi = `${STEMS[palace.stem] ?? '?'}${BRANCHES[palace.branch]}`;
  const opposite =
    palace.oppositeBranch !== undefined
      ? palaces.find(p => p.branch === palace.oppositeBranch)
      : palaces.find(p => p.branch === (palace.branch + 6) % 12);

  const majors = palace.stars.filter(s => s.type === 'major');
  const rest = palace.stars.filter(s => s.type !== 'major');

  return (
    <section className="panel detail">
      <header className="panel__head detail__head">
        <div className="detail__title">
          <h2>
            {palace.name} <span className="detail__ganzhi">{ganZhi}</span>
          </h2>
          <div className="detail__tags">
            {palace.isMingGong && <em className="tag tag--ming">命宫</em>}
            {palace.isShenGong && <em className="tag tag--shen">身宫</em>}
            {palace.isCurrentDaXian && <em className="tag tag--daxian">当前大限</em>}
            {flow && flow.branch === palace.branch && <em className="tag tag--flow">流年命宫</em>}
            {palace.isEmpty && <em className="tag">空宫借星</em>}
          </div>
        </div>
        <button type="button" className="detail__close" onClick={onClose} aria-label="关闭宫位详情">
          ×
        </button>
      </header>

      <div className="detail__meta">
        {palace.daXianAge && (
          <span>
            大限 {palace.daXianAge[0]}–{palace.daXianAge[1]} 岁
          </span>
        )}
        {opposite && (
          <span>
            对宫 {opposite.name}（{STEMS[opposite.stem] ?? '?'}
            {BRANCHES[opposite.branch]}）
          </span>
        )}
        {palace.selfSihua.length > 0 && (
          <span>
            宫干自化 {palace.selfSihua.map(s => `${s.starName}化${s.siHua}`).join('、')}
          </span>
        )}
        {flow && (
          <span>
            流年 {flow.stem}
            {flow.branchName} · {flowName ?? '—'}
          </span>
        )}
      </div>

      <div className="detail__body">
        <div className="detail__group">
          <h3>主星</h3>
          {majors.length === 0 ? (
            <p className="detail__none">
              空宫{palace.borrowedStars.length > 0 ? `，借对宫 ${palace.borrowedStars.join('、')}` : ''}
            </p>
          ) : (
            <ul className="detail__stars">
              {majors.map(s => (
                <li key={s.name}>
                  <span className={`detail__star-name star--${s.brightness ?? 'normal'}`}>{s.name}</span>
                  {s.brightness && (
                    <span className="detail__bright">{BRIGHTNESS_LABEL[s.brightness]}</span>
                  )}
                  {s.siHua && <SiHuaBadge value={s.siHua} />}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="detail__group">
          <h3>辅星 · 杂曜</h3>
          {rest.length === 0 ? (
            <p className="detail__none">无</p>
          ) : (
            <ul className="detail__chips">
              {rest.map(s => (
                <li key={s.name} className={`detail__chip detail__chip--${s.type}`}>
                  {s.name}
                  {s.siHua && <SiHuaBadge value={s.siHua} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
