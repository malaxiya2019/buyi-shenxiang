export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;

/** 地支索引 → 4×4 环盘网格区域名（上南下北古法：巳午未申 在上） */
export const BRANCH_AREA = [
  'zi', 'chou', 'yin', 'mao', 'chen', 'si',
  'wu', 'wei', 'shen', 'you', 'xu', 'hai',
] as const;

export const HOUR_OPTIONS = [
  { value: 0, label: '早子时', short: '00–01', range: '00:00–01:00' },
  { value: 1, label: '丑时', short: '01–03', range: '01:00–03:00' },
  { value: 2, label: '寅时', short: '03–05', range: '03:00–05:00' },
  { value: 3, label: '卯时', short: '05–07', range: '05:00–07:00' },
  { value: 4, label: '辰时', short: '07–09', range: '07:00–09:00' },
  { value: 5, label: '巳时', short: '09–11', range: '09:00–11:00' },
  { value: 6, label: '午时', short: '11–13', range: '11:00–13:00' },
  { value: 7, label: '未时', short: '13–15', range: '13:00–15:00' },
  { value: 8, label: '申时', short: '15–17', range: '15:00–17:00' },
  { value: 9, label: '酉时', short: '17–19', range: '17:00–19:00' },
  { value: 10, label: '戌时', short: '19–21', range: '19:00–21:00' },
  { value: 11, label: '亥时', short: '21–23', range: '21:00–23:00' },
  { value: 12, label: '晚子时', short: '23–24', range: '23:00–24:00' },
] as const;

/** 地支在 4×4 环盘中的行列（1-based，中宫占 2–3 行、2–3 列） */
export const PALACE_POS: Record<number, { row: number; col: number }> = {
  5: { row: 1, col: 1 },
  6: { row: 1, col: 2 },
  7: { row: 1, col: 3 },
  8: { row: 1, col: 4 },
  4: { row: 2, col: 1 },
  9: { row: 2, col: 4 },
  3: { row: 3, col: 1 },
  10: { row: 3, col: 4 },
  2: { row: 4, col: 1 },
  1: { row: 4, col: 2 },
  0: { row: 4, col: 3 },
  11: { row: 4, col: 4 },
};

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;

/** 三方四正：本宫、对宫、两个三合宫 */
export function sanFangSiZheng(branch: number): number[] {
  const b = ((branch % 12) + 12) % 12;
  return [b, (b + 6) % 12, (b + 4) % 12, (b + 8) % 12];
}

/** 钟点 → 时辰索引（与 server 保持一致） */
export function deriveHourIndex(hour: number): number {
  if (hour === 23) return 12;
  return Math.floor((hour + 1) / 2);
}

/** 时辰索引 → 该时辰中点钟点 */
export function hourIndexMidpoint(index: number): { hour: number; minute: number } {
  if (index === 0) return { hour: 0, minute: 30 };
  if (index === 12) return { hour: 23, minute: 30 };
  return { hour: index * 2, minute: 0 };
}

export const pad2 = (n: number) => String(n).padStart(2, '0');
export const formatClock = (hour: number, minute: number) => `${pad2(hour)}:${pad2(minute)}`;

export const PATTERN_LEVEL_LABEL: Record<string, string> = {
  excellent: '上吉',
  good: '中吉',
  neutral: '平',
  caution: '须留意',
};

export const BRIGHTNESS_LABEL: Record<string, string> = {
  bright: '庙旺',
  normal: '平',
  dim: '落陷',
};

export function lunarText(l: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeapMonth: boolean }): string {
  return `${l.lunarYear}年${l.isLeapMonth ? '闰' : ''}${l.lunarMonth}月${l.lunarDay}日`;
}
