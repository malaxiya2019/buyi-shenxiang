/**
 * 布衣神相 — 紫微斗数排盘引擎
 *
 * 基于倪海夏《天纪》体系的开源紫微斗数算法库。
 * 含完整排盘算法、四化系统、格局知识库、合盘分析、古籍原文数据。
 */

// === 排盘引擎核心 ===
export { generateChart, getLunarInfo } from './ziwei/algorithm';
export type { BirthInfo, LunarInfo, Star, Palace, DaXian, DaXianSiHua, ZiweiChart, SiHua, SelfSihuaMark } from './ziwei/types';

// === 常用常量 ===
export {
  STEMS, BRANCHES, SHICHEN, PALACE_NAMES_ORDER,
  NAYIN_ELEMENTS, ELEMENT_TO_JU, JU_NAMES,
  SI_HUA_TABLE, TIANKUI_TABLE, LUCUN_TABLE, TIANMA_TABLE,
  STAR_BRIGHTNESS, STAR_DESCRIPTIONS,
} from './ziwei/constants';

// === 四化系统 ===
export {
  getSiHuaByStem, buildStarSiHuaMap, getYearStemIndex, getYearBranchIndex,
  getDaXianSiHua, getLiuNianSiHua, getLiuYueSiHua, getLiuYueStemIndex,
  detectSelfSihua, buildAllSelfSihua, findIncomingPalaces,
  buildOverlayForStar,
} from './ziwei/sihua';

// === 格局识别（1100+ 行知识库）===
export { detectPatterns, getMingGongSummary } from './ziwei/patterns';
export type { Pattern, PatternCondition } from './ziwei/patterns';

// === 合盘分析 ===
export {
  STAR_IN_FUQI_GU, SIHUA_IN_FUQI_GU, HEMING_METHODOLOGY,
  MARRIAGE_STARS_BRIEF, HEMING_SCORE_CRITERIA,
} from './ziwei/heming-knowledge';

// === 城市经纬度（真太阳时校正）===
export { PROVINCES } from './ziwei/cities';
export type { CityInfo, ProvinceInfo } from './ziwei/cities';

// === 历史名人命盘 ===
export { FAMOUS_PERSONS, getFamousByCategory, FAMOUS_CATEGORIES } from './ziwei/famous';
export type { FamousPerson } from './ziwei/famous';

// === 倪海夏体系数据库 ===
export {
  TIANJI_MODULES, RENJI_MODULES, DIJI_MODULES,
  HEXAGRAMS, FENGSHUI_ENTRIES, TIANJI_EPISODES, TIANJI_QUOTES,
  ACU_EXPERIENCES, TRANS_NEEDLING, HANTANG_FORMULAS, CLASSIC_FORMULAS,
  SANJI_CATEGORIES, NI_HAIXIA_BIO,
} from './nihai';

// === 古籍原文 ===
export { ALL_BOOKS, TOTAL_PARAGRAPHS, getBookBySlug, getChapter, getParagraphById, searchClassics } from './classics';

// === SEO / 知识数据 ===
export {
  ALL_STARS, ALL_TOPICS, STAR_TO_SLUG, SLUG_TO_STAR,
  getKnowledge, getAllKnowledgeRoutes, STAR_BRIEF_SEO,
} from './seo/knowledge';
export { TOPIC_PALACE_NAME, TOPIC_LABEL } from './ziwei/db-analysis';
export type { TopicKey } from './ziwei/db-analysis';
