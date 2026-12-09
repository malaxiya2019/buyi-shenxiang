export type SiHua = '禄' | '权' | '科' | '忌';
export type StarType = 'major' | 'minor' | 'lucky' | 'sha';
export type Brightness = 'bright' | 'normal' | 'dim';
export type Gender = 'male' | 'female';

export interface StarDto {
  name: string;
  type: StarType;
  siHua?: SiHua;
  brightness?: Brightness;
}

export interface SelfSihuaDto {
  siHua: SiHua;
  starName: string;
}

export interface PalaceDto {
  name: string;
  branch: number;
  stem: number;
  stars: StarDto[];
  isMingGong: boolean;
  isShenGong: boolean;
  isCurrentDaXian: boolean;
  isEmpty: boolean;
  borrowedStars: string[];
  daXianAge?: [number, number];
  oppositeBranch?: number;
  selfSihua: SelfSihuaDto[];
}

export interface DaXianSiHuaDto {
  lu: string;
  quan: string;
  ke: string;
  ji: string;
}

export interface DaXianDto {
  startAge: number;
  endAge: number;
  palaceName: string;
  palaceBranch: number;
  stemName?: string;
  siHua?: DaXianSiHuaDto;
}

export type PatternLevel = 'excellent' | 'good' | 'neutral' | 'caution';

export interface PatternDto {
  name: string;
  level: PatternLevel;
  description: string;
  palaces?: string[];
  source?: string;
  conditions?: {
    required?: string[];
    bonus?: string[];
    breaking?: string[];
  };
}

export interface LunarDto {
  lunarYear: number;
  lunarMonth: number;
  lunarDay: number;
  yearStem: number;
  yearBranch: number;
  isLeapMonth: boolean;
}

export interface FlowYearlyDto {
  branch: number;
  stem: string;
  branchName: string;
  palaceName: string;
  mutagen: DaXianSiHuaDto;
  namesByBranch: string[];
}

export interface FlowDto {
  year: number;
  yearly: FlowYearlyDto;
  error?: string;
}

export interface SolarDto {
  enabled: boolean;
  city?: string;
  longitude?: number;
  clock?: string;
  corrected?: string;
  offsetMinutes?: number;
  longitudeOffset?: number;
  equationOfTime?: number;
  dateShifted?: boolean;
  correctedDate?: string;
  reason?: string;
}

export interface ChartInputDto {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  hourIndex: number;
  gender: Gender;
  city?: string;
  longitude?: number;
  trueSolar?: boolean;
  effectiveDate?: string;
}

export interface ChartDto {
  input: ChartInputDto;
  solar?: SolarDto | null;
  flow?: FlowDto | null;
  lunar: LunarDto;
  mingGongBranch: number;
  shenGongBranch: number;
  wuxingJu: number;
  wuxingJuName: string;
  ziweiPos: number;
  currentAge: number;
  currentDaXianIndex: number;
  palaces: PalaceDto[];
  daXians: DaXianDto[];
  patterns: PatternDto[];
}

export interface ChartRequest {
  year: number;
  month: number;
  day: number;
  /** 出生钟点（0–23） */
  hour: number;
  minute: number;
  gender: Gender;
  city?: string;
  longitude?: number;
  /** 是否做真太阳时校正 */
  trueSolar?: boolean;
  /** 流年焦点年份，仅影响运限信息 */
  focusYear?: number;
}

export interface InterpretRequest extends ChartRequest {
  question?: string;
}

export interface AiStatusDto {
  ok: boolean;
  model: string;
  installed?: boolean;
  models?: string[];
  error?: string;
}

export interface CityDto {
  name: string;
  longitude: number;
}

export interface ProvinceDto {
  name: string;
  cities: CityDto[];
}

export interface FamousPersonDto {
  id: string;
  name: string;
  category: string;
  description: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: Gender;
  notable: string;
}
