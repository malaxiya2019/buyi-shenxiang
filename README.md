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
  hour: 5,        // 时辰索引：0=早子 … 11=亥，12=晚子时；5 = 巳时（09–11 点）
  gender: 'male', // 'male' | 'female'
  city: '北京',    // 可选，出生城市
});

console.log(chart);
// 输出：命盘完整数据（12宫位、主星、辅星、四化、大限等）
```

> `generateChart` 的 `hour` 是**时辰索引**，不是 0–23 钟点。需要精确到分钟或真太阳时校正时，先在服务端换算成索引再传入（Web 版 `server/index.js` 已内置换算）。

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

## Web 工具（React + Vite）

UI 位于 `web/`，是独立构建的前端；`server/index.js` 负责 `/api` 与静态产物。视觉为深色鎏金，十二宫采用传统 4×4 环盘（中宫显示命宫/身宫/五行局/当前大限）。

### 开发

```bash
npm run dev:api   # 终端 1：API 服务 http://localhost:3456
npm run dev       # 终端 2：Vite dev http://localhost:5173（/api 代理到 3456）
```

### 构建与运行

```bash
npm run build     # 输出 web/dist
npm start         # http://localhost:3456（优先 serve web/dist，未构建时回退旧版 index.html）
```

### 功能

- 出生信息输入（公历日期 + 时辰 + 精确到分钟的时间；自动处理大小月）
- 出生地选择（31 省 335 城，来自 `lib/ziwei/cities.ts`）+ **真太阳时校正**：经度差（每度 4 分钟）+ 均时差（NOAA 近似式），可开关
- 传统 4×4 环盘：宫名、宫干支、主星亮度、四化、辅星、空宫借星、大限区间
- 点击宫位：高亮三方四正，中宫同时绘出四条方向指示线，下方展开宫位详情（主星、辅星、自化、对宫、流年宫名）
- 流年切换（‹ 年份 ›）：中宫显示流年干支、流年命宫与流年四化；每宫页脚显示流年宫名，流年命宫带「流」标记
- 格局列表（按吉凶排序，展开看描述/破格/出处）
- 大限历程：点击跳到对应宫位，显示本限宫干四化
- 名人命盘（11 位，来自 `lib/ziwei/famous.ts`；出生地未知，自动关闭真太阳时）
- 响应式：桌面环形盘，移动端自动压缩字号与间距

> 真太阳时以 **东经 120°（东八区）** 为基准换算，仅适用于中国出生地；校正后可能跨日或跨时辰，结果以命盘与顶部「真太阳时」注记为准。

### API

| 接口 | 说明 |
|------|------|
| `POST /api/chart` | 入参 `{year,month,day,hour,minute,gender,city?,longitude?,trueSolar?,focusYear?}`；也兼容旧的 `hourIndex`（时辰索引 0–12，缺钟点时按其中点计算）。返回 `solar`（校正前后时间、经度差、均时差、是否跨日）与 `flow`（流年运限） |
| `GET /api/cities` | 省市与经度列表（31 省 335 城） |
| `GET /api/famous` | 名人命盘列表 |
| `GET /api/ai/status` | 本地 Ollama 与模型状态 |
| `POST /api/interpret` | AI 解读，SSE 流式；入参与 `/api/chart` 相同，额外支持 `question` |
| `GET /api/health` | 健康检查 |

### AI 解读（本地 Ollama）

解读在**本机**完成，命盘与出生信息不会离开设备。依赖：

```bash
ollama serve                 # 本地服务（默认 127.0.0.1:11434）
ollama list                  # 确认模型已安装
```

前端「AI 解读」面板调用 `POST /api/interpret`，服务端用同一个排盘引擎重算命盘，生成精简 `chart_json`（约 1.5–2.5k tokens），再交给本地模型流式输出。

| 环境变量 | 默认值 | 说明 |
|---|---|---|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama 地址（旧的 `/v1` 结尾配置会自动兼容） |
| `OLLAMA_MODEL` | `deepseek-r1:latest` | 模型名 |
| `OLLAMA_MAX_TOKENS` | `1800` | 单次输出上限（`num_predict`） |
| `OLLAMA_NUM_CTX` | `8192` | 上下文窗口，需容纳提示词 + chart_json + 输出 |

- 系统提示词：`server/prompts/interpret-system.md`（含安全边界与输出结构）
- 精简规则与流式转发：`server/interpret.js`
- 8B 级模型约需 6 GB 内存；内存较小的机器建议换 `deepseek-r1:1.5b` 或 `qwen2.5:3b`
- 解读仅供参考，不构成投资、医疗等决策建议；危机语句由提示词固定处理

前端组件：`App` → `BirthForm` / `ChartBoard`（`PalaceCell` + `CenterPanel`）/ `PalaceDetail` / `PatternList` / `DaXianList` / `FamousPicker`，样式集中在 `web/src/styles.css`。
