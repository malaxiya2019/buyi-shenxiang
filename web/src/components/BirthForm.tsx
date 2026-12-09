import { useEffect, useState } from 'react';
import type { ChartRequest, Gender, ProvinceDto } from '../types';
import {
  HOUR_OPTIONS,
  deriveHourIndex,
  formatClock,
  hourIndexMidpoint,
} from '../constants';
import { getCities } from '../api';

interface Props {
  value: ChartRequest;
  onChange: (value: ChartRequest) => void;
  onSubmit: () => void;
  onOpenFamous: () => void;
  loading: boolean;
}

/** 城市接口不可用时的最小回退 */
const FALLBACK_PROVINCES: ProvinceDto[] = [
  { name: '北京市', cities: [{ name: '北京', longitude: 116.4 }] },
  { name: '上海市', cities: [{ name: '上海', longitude: 121.5 }] },
  { name: '广东省', cities: [{ name: '广州', longitude: 113.3 }, { name: '深圳', longitude: 114.1 }] },
  { name: '四川省', cities: [{ name: '成都', longitude: 104.1 }] },
  { name: '新疆维吾尔自治区', cities: [{ name: '乌鲁木齐', longitude: 87.6 }] },
  { name: '黑龙江省', cities: [{ name: '哈尔滨', longitude: 126.6 }] },
];

export function BirthForm({ value, onChange, onSubmit, onOpenFamous, loading }: Props) {
  const [provinces, setProvinces] = useState<ProvinceDto[]>(FALLBACK_PROVINCES);

  useEffect(() => {
    let alive = true;
    getCities()
      .then(list => {
        if (alive && list.length > 0) setProvinces(list);
      })
      .catch(() => {
        /* 保留回退城市 */
      });
    return () => {
      alive = false;
    };
  }, []);

  const patch = (part: Partial<ChartRequest>) => onChange({ ...value, ...part });

  const daysInMonth = new Date(value.year, value.month, 0).getDate();
  const hourIndex = deriveHourIndex(value.hour);
  const cityKey =
    value.city !== undefined && value.longitude !== undefined
      ? `${value.city}@${value.longitude}`
      : '';

  /** 改年月时把日收进当月天数，避免 2 月 30 日这类日期 */
  const patchDate = (part: Partial<ChartRequest>) => {
    const next = { ...value, ...part };
    const maxDay = new Date(next.year, next.month, 0).getDate();
    if (next.day > maxDay) next.day = maxDay;
    onChange(next);
  };

  return (
    <form
      className="form"
      onSubmit={e => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="form__fields">
        <div className="field field--year">
          <label htmlFor="birth-year">出生年</label>
          <input
            id="birth-year"
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            value={value.year}
            onChange={e => patchDate({ year: Number(e.target.value) })}
          />
        </div>

        <div className="field">
          <label htmlFor="birth-month">月</label>
          <select
            id="birth-month"
            value={value.month}
            onChange={e => patchDate({ month: Number(e.target.value) })}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1} 月
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="birth-day">日</label>
          <select
            id="birth-day"
            value={value.day}
            onChange={e => patch({ day: Number(e.target.value) })}
          >
            {Array.from({ length: daysInMonth }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1} 日
              </option>
            ))}
          </select>
        </div>

        <div className="field field--hour">
          <label htmlFor="birth-hour">时辰</label>
          <select
            id="birth-hour"
            value={hourIndex}
            onChange={e => patch(hourIndexMidpoint(Number(e.target.value)))}
          >
            {HOUR_OPTIONS.map(h => (
              <option key={h.value} value={h.value}>
                {h.label} {h.short}
              </option>
            ))}
          </select>
        </div>

        <div className="field field--gender">
          <span className="field__label">性别</span>
          <div className="segmented" role="group" aria-label="性别">
            {(['male', 'female'] as Gender[]).map(g => (
              <button
                key={g}
                type="button"
                className={value.gender === g ? 'is-active' : ''}
                onClick={() => patch({ gender: g })}
                aria-pressed={value.gender === g}
              >
                {g === 'male' ? '乾造 · 男' : '坤造 · 女'}
              </button>
            ))}
          </div>
        </div>

        <div className="field field--city">
          <label htmlFor="birth-city">出生地</label>
          <select
            id="birth-city"
            value={cityKey}
            onChange={e => {
              const [name, lon] = e.target.value.split('@');
              patch({ city: name, longitude: Number(lon) });
            }}
          >
            {cityKey === '' && <option value="">未选择出生地</option>}
            {provinces.map(pr => (
              <optgroup key={pr.name} label={pr.name}>
                {pr.cities.map(c => (
                  <option key={`${pr.name}/${c.name}`} value={`${c.name}@${c.longitude}`}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="field field--time">
          <label htmlFor="birth-time">
            出生时间 <span className="field__hint">按分钟计</span>
          </label>
          <input
            id="birth-time"
            type="time"
            value={formatClock(value.hour, value.minute)}
            onChange={e => {
              const [h, m] = e.target.value.split(':').map(Number);
              if (Number.isFinite(h)) patch({ hour: h, minute: Number.isFinite(m) ? m : 0 });
            }}
          />
        </div>
      </div>

      <div className="form__actions">
        <label className="check" title="按出生地经度与均时差换算真太阳时">
          <input
            type="checkbox"
            checked={value.trueSolar !== false}
            onChange={e => patch({ trueSolar: e.target.checked })}
          />
          <span>真太阳时</span>
          <em className="check__hint">经度差 + 均时差</em>
        </label>

        <div className="form__buttons">
          <button className="btn btn--primary" type="submit" disabled={loading}>
            {loading ? <span className="btn__spinner" aria-hidden /> : <span aria-hidden>✦</span>}
            {loading ? '推算中…' : '起盘'}
          </button>
          <button className="btn btn--ghost" type="button" onClick={onOpenFamous}>
            名人命盘
          </button>
        </div>
      </div>
    </form>
  );
}
