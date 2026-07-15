# 布衣神相 — 紫微斗数排盘引擎

> 基于倪海夏《天纪》教学体系的紫微斗数开源算法库。

## 概述

本库从 [ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu)（⭐ 3200+）中提取核心算法与知识库，整理为纯 TypeScript 算法库，去掉前端 UI 依赖。

**已开源内容（MIT 协议）：**

| 模块 | 文件 | 说明 |
|------|------|------|
| **排盘算法** | `lib/ziwei/algorithm.ts` | 安命宫、定五行局、安十四主星、安辅星、排大限流年 |
| **四化系统** | `lib/ziwei/sihua.ts` | 禄权科忌，各天干四化对照，大限/流年/流月四化 |
| **格局知识库** | `lib/ziwei/patterns.ts` | 1100+ 行格局识别：紫府同宫、杀破狼、日月并明等 |
| **合盘分析** | `lib/ziwei/heming-knowledge.ts` | 双盘比对逻辑、倪师合盘方法论 |
| **常量数据** | `lib/ziwei/constants.ts` | 天干地支、十四主星亮度、庙旺利陷表 |
| **倪海夏体系** | `lib/nihai/` | 天纪/人纪/地纪完整数据库，课程章节、引用语录 |
| **古籍原文** | `lib/classics/` | 骨髓赋、紫微斗数全集、紫微斗数全书 |
| **名人命盘** | `lib/ziwei/famous.ts` | 历史名人命盘示例数据 |
| **城市经纬** | `lib/ziwei/cities.ts` | 中国城市经纬度（真太阳时校正） |

## 安装

```bash
npm install buyi-shenxiang
# 或直接从 GitHub
npm install malaxiya2019/buyi-shenxiang
```

## 快速使用

### 排盘

```typescript
import { generateChart } from 'buyi-shenxiang';

const chart = generateChart({
  year: 1990,
  month: 5,
  day: 15,
  hour: 10,      // 24 小时制
  minute: 30,
  gender: 'male', // 'male' | 'female'
  location: '北京',
  isLeapMonth: false,
});

console.log(chart);
// 输出：命盘完整数据（12宫位、主星、辅星、四化、大限等）
```

### 格局识别

```typescript
import { detectPatterns, getMingGongSummary } from 'buyi-shenxiang';

const patterns = detectPatterns(chart);
// 输出命盘中的所有格局（紫府同宫、杀破狼格...）

const summary = getMingGongSummary(chart);
// 输出命宫综合概要
```

### 四化查询

```typescript
import { getDaXianSiHua, getLiuNianSiHua } from 'buyi-shenxiang';

const daxian = getDaXianSiHua(chart, 40);    // 40岁大限四化
const liunian = getLiuNianSiHua(2026);        // 2026流年四化
```

### 古籍原文检索

```typescript
import { searchClassics, getBookBySlug } from 'buyi-shenxiang';

const results = searchClassics('紫府同宫');
// 在骨髓赋、全集、全书中全文搜索
```

### 倪海夏体系查询

```typescript
import { TIANJI_MODULES, NI_HAIXIA_BIO } from 'buyi-shenxiang';

console.log(TIANJI_MODULES);   // 天纪全部课程模块
console.log(NI_HAIXIA_BIO);    // 倪海夏生平简介
```

## 技术栈

- **语言**：TypeScript
- **排盘核心**：基于 [iztro](https://github.com/SylarLong/iztro) + [lunar-javascript](https://github.com/6tail/lunar-javascript)

## 许可

| 内容 | 协议 |
|------|------|
| **代码**（`lib/` 下所有 `.ts` 文件） | [MIT License](./LICENSE) |
| **古籍原文**（骨髓赋、全集、全书） | Public Domain |

---

**原项目**：[Renhuai123/ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu) · **线上体验**：[metisziwei.com](https://metisziwei.com)

## CLI 工具

```bash
# 交互式输入
npx tsx cli/ziwei.ts

# 命令行参数
npx tsx cli/ziwei.ts --year 1990 --month 5 --day 15 --hour 10 --gender male

# 查询名人命盘
npx tsx cli/ziwei.ts --famous
```

输出示例：
```
◆ 命盘基本信息
  命宫位置: 子宫
  五行局:   水二局
  当前年龄: 26岁

◆ 十二宫星曜分布
  ▶ 命宫    子宫 | 破军 (右弼, 天魁, 红鸾, 咸池, 天德)
    夫妻    戌宫 | 武曲化禄 (文昌, 铃星) ← 当前大限
    ...

◆ 命盘格局
  ★ 铃贪格 [excellent] — 贪狼遇铃星，主突发横财
  ★ 武贪格 [excellent] — 武曲贪狼，中年后厚积薄发
  ● 杀破狼 [good]      — 开创闯荡之命格
  ...
```

## Web 工具

```bash
npx tsx server/index.js
# 访问 http://localhost:3456
```

暗色主题的响应式页面，支持：
- 出生信息输入排盘
- 名人命盘一键查询（倪海夏、乔布斯、马斯克等）
- 十二宫星曜可视化棋盘
- 格局自动识别展示
- 大限历程列表
