import type { SiHua, StarDto } from '../types';
import { BRIGHTNESS_LABEL } from '../constants';

export function SiHuaBadge({ value }: { value: SiHua }) {
  return (
    <span className={`sihua sihua--${value}`} title={`化${value}`}>
      {value}
    </span>
  );
}

const BRIGHTNESS_SHORT: Record<NonNullable<StarDto['brightness']>, string> = {
  bright: '庙',
  normal: '平',
  dim: '陷',
};

function Brightness({ level }: { level: NonNullable<StarDto['brightness']> }) {
  return (
    <span className={`bright bright--${level}`} title={BRIGHTNESS_LABEL[level]}>
      {BRIGHTNESS_SHORT[level]}
    </span>
  );
}

export function MajorStar({ star }: { star: StarDto }) {
  return (
    <div className={`star-major star-major--${star.brightness ?? 'normal'}`}>
      <span className="star-major__name">{star.name}</span>
      {star.siHua && <SiHuaBadge value={star.siHua} />}
      {star.brightness && <Brightness level={star.brightness} />}
    </div>
  );
}

export function MinorStar({ star }: { star: StarDto }) {
  const tone = star.type === 'sha' ? 'sha' : star.type === 'lucky' ? 'lucky' : 'minor';
  return (
    <span className={`star-chip star-chip--${tone}`}>
      {star.name}
      {star.siHua && <SiHuaBadge value={star.siHua} />}
    </span>
  );
}
