# 布衣神相 · 架构分析与逆向文档

> 基于对 [ziwei-doushu](https://github.com/Renhuai123/ziwei-doushu) 前端源码的分析，
> 整理其 AI 解读系统、API 接口格式、Prompt 模板与整体架构。

---

## 目录

1. [整体架构概览](#1-整体架构概览)
2. [API 接口格式](#2-api-接口格式)
3. [AI 解读 Prompt 模板](#3-ai-解读-prompt-模板)
4. [SSE 流式响应格式](#4-sse-流式响应格式)
5. [页面路由与组件结构](#5-页面路由与组件结构)
6. [合盘分析流程](#6-合盘分析流程)
7. [数据流与状态管理](#7-数据流与状态管理)
8. [环境变量与配置](#8-环境变量与配置)

---

## 1. 整体架构概览

```
┌─────────────────────────────────────────────────────┐
│                    Next.js 14 App                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  app/     │  │ compo-   │  │  lib/ (开源)      │  │
│  │  (pages)  │  │ nents/   │  │  · algorithm.ts   │  │
│  │           │  │          │  │  · patterns.ts    │  │
│  │  /chart   │  │ Insight  │  │  · sihua.ts       │  │
│  │  /heming  │  │ Panel    │  │  · heming-know..  │  │
│  │  /library │  │ Chart    │  │  · constants.ts   │  │
│  │  /know-   │  │ Board    │  │  · types.ts       │  │
│  │   ledge   │  │ Chat     │  │  · nihai/         │  │
│  │           │  │ Panel    │  │  · classics/      │  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
│                        │                            │
│                        ▼                            │
│            ┌────────────────────┐                    │
│            │   API Routes       │                    │
│            │  (未开源)           │                    │
│            │                    │                    │
│            │  /api/interpret    │────────── LLM      │
│            │  /api/generate     │    (DeepSeek/      │
│            │  /api/heming       │     OpenAI 兼容)   │
│            └────────────────────┘                    │
└─────────────────────────────────────────────────────┘
```

### 分层说明

| 层级 | 开源状态 | 说明 |
|------|:--------:|------|
| **排盘引擎** (`lib/ziwei/`) | ✅ MIT 开源 | 安星算法、格局识别、四化、合盘知识 |
| **倪海夏体系** (`lib/nihai/`) | ✅ MIT 开源 | 天/人/地纪完整数据库 |
| **古籍原文** (`lib/classics/`) | ✅ Public Domain | 骨髓赋、全集、全书 |
| **前端 UI 组件** (`components/`) | ✅ MIT 开源 | InsightPanel, ChatPanel, ChartBoard 等 |
| **前端页面** (`app/`) | ✅ MIT 开源 | 路由、布局、交互逻辑 |
| **后端 API 路由** (`/api/*`) | ❌ 未开源 | interpret, generate, heming |
| **AI System Prompt** | ❌ 未开源 | 定义 AI 角色的核心指令 |
| **用户系统** | ❌ 未开源 | 登录、会员、支付 |

---

## 2. API 接口格式

### 2.1 `/api/interpret` — AI 命盘解读

**前端来源**: `InsightPanel.tsx:279`、`ChatPanel.tsx:44`

```
POST /api/interpret
Content-Type: application/json

{
  "chart": ZiweiChart,      // 完整命盘对象（由 generateChart() 生成）
  "messages": [              // 对话历史
    { "role": "user",      "content": "..." },
    { "role": "assistant", "content": "..." }
  ]
}
```

**响应**: SSE (Server-Sent Events) 流式

```
data: {"delta":{"text":"【命格定性】"}}
data: {"delta":{"text":"\n用一句话概括这个命"}}
data: {"delta":{"text":"盘的核心格局"}}
data: {"delta":{"text":"。"}}
...
data: [DONE]
```

> **注意**: 服务端会拼接一个**系统级 System Prompt**（未开源），定义 AI 的命理师角色，
> 然后将 `chart` + `messages` 一起发给 LLM。前端发送的只是对话消息，
> System Prompt 在服务端注入。

### 2.2 `/api/generate` — 命盘生成

**前端来源**: `app/heming/page.tsx:72`

```
POST /api/generate
Content-Type: application/json

{
  "year": 1990,
  "month": 5,
  "day": 15,
  "hour": 10,
  "minute": 30,
  "gender": "male",
  "location": "北京",
  "isLeapMonth": false
}
```

**响应**: JSON (ZiweiChart)

```json
{
  "birthInfo": { ... },
  "lunarInfo": { ... },
  "mingGongBranch": 7,
  "shenGongBranch": 3,
  "wuxingJu": 3,
  "wuxingJuName": "火六局",
  "palaces": [ ... ],
  "daXians": [ ... ],
  "currentAge": 35,
  "currentDaXianIndex": 3
}
```

> **注意**: 开源版已经在 `app/chart/page.tsx` 中直接调用 `generateChart()` (纯前端)，
> 不需要走此 API。此 API 可能用于服务端缓存或防篡改校验。

### 2.3 `/api/heming` — 合盘分析

**前端来源**: `app/heming/page.tsx:117`

```
POST /api/heming
Content-Type: application/json

{
  "chartA": ZiweiChart,     // 第一人命盘
  "chartB": ZiweiChart,     // 第二人命盘
  "question": "可选问题"    // 用户可选的追问
}
```

**响应**: SSE 流式（与 `/api/interpret` 格式相同）

```
data: {"delta":{"text":"【感情匹配度】"}}
data: {"delta":{"text":"\n两人命盘..."}}
...
data: [DONE]
```

---

## 3. AI 解读 Prompt 模板

以下 Prompt 完全暴露在前端 `InsightPanel.tsx` 中。前端在用户选择主题/点击宫位/点击四化时，
将对应 Prompt 作为 **user message** 发送，服务端再拼接 System Prompt 发给 LLM。

### 3.1 六大主题模板

| key | label | 用途 |
|-----|-------|------|
| `overview` | 命格 | 页面加载时自动触发 |
| `love` | 感情 | 点击"感情"按钮 |
| `career` | 事业 | 点击"事业"按钮 |
| `wealth` | 财运 | 点击"财运"按钮 |
| `health` | 健康 | 点击"健康"按钮 |
| `personality` | 性格 | 点击"性格"按钮 |

#### 命格总览 (`overview`)

```markdown
请生成命格总览，按以下结构输出：

**【命格定性】**
用一句话概括这个命盘的核心格局与命主气质。

**【主星解读】**
命宫主星的核心特质，引用倪海夏原话或观点。

**【三方四正】**
财、官、迁三宫的联动分析及整体格局。

**【当前大限】**
当下大限运势方向与最值得关注的事项。

**【优势与注意】**
命盘天赋优势，以及需要注意的风险或功课。
```

#### 感情婚姻 (`love`)

```markdown
请深度分析感情婚姻运，按以下结构输出：

**【感情格局】**
一句话定性感情命格。

**【夫妻宫分析】**
夫妻宫主星、四化，以及倪海夏体系的具体解读。

**【三方联动】**
相关宫位对感情的影响。

**【当前大限感情运】**
当下10年感情走向与关键节点。

**【实际建议】**
具体可行的感情建议。
```

#### 事业 (`career`)

```markdown
请深度分析事业运，按以下结构输出：

**【事业格局】**
一句话定性事业命格，宜任职或宜创业。

**【官禄宫分析】**
官禄宫主星、四化，以及倪师对这种配置的判断。

**【财帛宫联动】**
财运与事业的关系，财路来源分析。

**【当前大限事业运】**
当下10年事业走向。

**【实际建议】**
适合的方向、行业与策略。
```

#### 财运 (`wealth`)

```markdown
请深度分析财运，按以下结构输出：

**【财运格局】**
一句话定性财运模式，是主动财还是被动财。

**【财帛宫分析】**
财帛宫主星、四化，财富来源与流动模式。

**【田宅宫（财库）】**
积蓄能力与不动产运势分析。

**【当前大限财运】**
当下财运走向与注意事项。

**【理财建议】**
具体的财务建议。
```

#### 健康 (`health`)

```markdown
请分析健康运势，按以下结构输出：

**【疾厄宫主星】**
疾厄宫星曜与健康含义。

**【主要风险】**
结合倪海夏子午流注理论，分析主要健康隐患与需关注的部位。

**【大限健康走势】**
当下健康趋势与关键时间段。

**【预防建议】**
具体注意事项与养生方向。
```

#### 性格 (`personality`)

```markdown
请深度解析性格特质，按以下结构输出：

**【命宫主星性格】**
命宫主星的核心性格特质，引用倪师原话。

**【三方性格综合】**
财、官、迁三宫对性格的影响，全貌描绘。

**【人际关系模式】**
与他人互动方式、待人处世风格。

**【优势与人生课题】**
天赋优势，以及需要面对的人生功课。
```

### 3.2 宫位点击 Prompt

当用户在命盘棋盘上点击某个宫位时触发：

```typescript
const PALACE_ROLES: Record<string, string> = {
  '命宫':   '自我、性格、先天格局',
  '兄弟宫': '兄弟关系、合伙人',
  '夫妻宫': '感情关系、婚姻状态',
  '子女宫': '子女缘分、下属关系',
  '财帛宫': '财运来源、收入方式',
  '疾厄宫': '身体健康、意外',
  '迁移宫': '外出机遇、人际格局',
  '交友宫': '朋友圈、贵人、小人',
  '官禄宫': '事业成就、社会地位',
  '田宅宫': '不动产、家庭环境',
  '福德宫': '精神享受、内心福分',
  '父母宫': '父母关系、文书契约',
};

// 动态拼接的 Prompt:
const prompt = `请重点分析【${palaceName}】（主管：${role}），该宫主星为${starDesc}，按以下结构输出：

**【宫位定性】**
${palaceName}在命盘中的意义，以及这种星曜配置的整体判断。

**【主星解读】**
主星在此宫的倪海夏体系解读，引用具体观点。

**【三方四正联动】**
三方四正宫位对此宫的影响。

**【实际建议】**
基于此宫的具体建议。`;
```

### 3.3 四化飞化 Prompt

当用户在大限/流年视图下点击某个四化星时触发：

```typescript
const prompt = `请分析【${viewLabel}${starName}化${siHua}】的飞化影响，按以下结构输出：

**【化${siHua}基本含义】**
化${siHua}在倪海夏体系中的核心含义，以及${starName}化${siHua}的特殊含义。

**【落宫影响】**
${starName}化${siHua}落在【${palaceName}】，该宫主管的领域受到何种影响，倪师如何解读。

**【三方四正飞化路径】**
化${siHua}入${palaceName}后，对其三方四正（对宫、两个三合宫）的联动影响。

**【当前运势影响】**
在${viewLabel}时间维度下，此化${siHua}对命主近期运势的具体影响。

**【实际建议】**
基于此四化的具体可操作建议。`;
```

### 3.4 ChatPanel 预设问题

```typescript
const PRESET_QUESTIONS = [
  '我的整体命格如何？性格特点是什么？',
  '我的感情婚姻运势如何？',
  '我的事业财运如何？适合什么方向？',
  '我现在的大限运势如何？',
  '我的健康需要注意什么？',
  '今年的流年运势如何？',
];
```

### 3.5 AI 输出 Markdown 格式

AI 回复使用结构化 Markdown：

```markdown
**【章节标题】**          ← 渲染为金色粗体小标题
普通文本段落
**粗体关键词**          ← 渲染为强调色
空行                     ← 渲染为间距
```

---

## 4. SSE 流式响应格式

```typescript
// 前端接收逻辑（InsightPanel.tsx）
const res = await fetch('/api/interpret', { method: 'POST', ... });
const reader = res.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const chunk = decoder.decode(value, { stream: true });
  for (const line of chunk.split('\n')) {
    if (!line.startsWith('data: ')) continue;
    const data = line.slice(6);
    if (data === '[DONE]') break;
    try {
      const delta = JSON.parse(data).delta?.text ?? '';
      // 累积文本并更新 UI
      assistantText += delta;
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: 'assistant', content: assistantText };
        return updated;
      });
    } catch { /* skip parse errors */ }
  }
}
```

**格式总结**:

```
每个 SSE 事件行: data: <json>
JSON 结构:       { "delta": { "text": "<字符片段>" } }
结束标记:        data: [DONE]
```

> 这符合 OpenAI 流式 Chat Completion API 的格式（`stream: true`），
> 可以直接对接 OpenAI / DeepSeek / Claude 等 API。

---

## 5. 页面路由与组件结构

### 5.1 路由表

| 路由 | 文件 | 说明 |
|------|------|------|
| `/` | `app/page.tsx` | 首页（营销落地页） |
| `/chart` | `app/chart/page.tsx` | **排盘工作台**（核心） |
| `/heming` | `app/heming/page.tsx` | 合盘分析页 |
| `/library` | `app/library/page.tsx` | 古籍库首页 |
| `/library/[book]` | `app/library/[book]/page.tsx` | 古籍详情 |
| `/library/[book]/[chapter]` | 古籍章节 |
| `/library/search` | 古籍全文搜索 |
| `/knowledge` | `app/knowledge/page.tsx` | 命理百科首页 |
| `/knowledge/[star]/[topic]` | 14主星×13主题详情页 |
| `/preview` | 命盘预览（分享卡片） |
| `/privacy` | 隐私政策 |
| `/terms` | 服务条款 |

### 5.2 核心组件树（排盘页面）

```
ChartPage
├── BirthForm          ← 出生信息表单
├── ChartBoard         ← 命盘棋盘（12宫位网格）
│   └── PalaceCell ×12← 每个宫位单元格
│       └── StarField ← 星曜图标渲染
├── TimeNav            ← 本命/大限/流年切换
│   (TimeView: 'mingpan' | 'daxian' | 'liunian')
├── InsightPanel       ← AI 解读面板（带话题按钮+输入框）
│   ├── Topic buttons  ← 6 个话题按钮
│   ├── Message list   ← 对话历史
│   └── Input          ← 追问输入框
├── StarDetailPanel    ← 主星详情弹窗
├── PatternsCard       ← 格局卡片
├── ChartSummary       ← 命盘摘要
├── ShareModal         ← 分享卡片
└── ShareCardCanvas    ← 分享图片渲染
```

### 5.3 合盘页面组件

```
HemingPage
├── BirthForm ×2       ← 两人出生表单
├── ChartBoard ×2      ← 双命盘并排
├── AnalysisPanel      ← 合盘结果（SSE 流式）
└── ShareModal         ← 分享
```

---

## 6. 合盘分析流程

```
用户填写双方出生信息
       │
       ▼
并发调用 /api/generate (或本地 generateChart)
       │
       ▼
组装请求体:
  { chartA: ZiweiChart, chartB: ZiweiChart, question?: string }
       │
       ▼
调用 /api/heming (POST)
       │
       ▼
服务端获取两人的命盘数据后：
  1. 比对夫妻宫主星兼容性
  2. 比对命宫三方四正交互
  3. 四化飞星交叉影响分析
  4. 输出结构化合盘报告（SSE 流式）
```

**开源合盘知识**：`lib/ziwei/heming-knowledge.ts` 包含：

```typescript
// 夫妻宫星曜解读表
STAR_IN_FUQI_GU: Record<string, { ... }>

// 四化入夫妻宫的含义
SIHUA_IN_FUQI_GU: Record<string, string>

// 合盘方法论文本
HEMING_METHODOLOGY: string

// 合盘评分标准
HEMING_SCORE_CRITERIA: { ... }

// 婚姻相关星曜简释
MARRIAGE_STARS_BRIEF: Record<string, string>
```

---

## 7. 数据流与状态管理

### 7.1 排盘流程

```
用户输入出生信息
       │
       ▼
BirthForm.onSubmit(info)
       │
       ▼
generateChart(info)  ← 纯前端，不经过 API
       │               (来自 lib/ziwei/algorithm.ts)
       ▼
ZiweiChart {
  birthInfo,          // 原始出生信息
  lunarInfo,          // 农历信息
  mingGongBranch,     // 命宫地支索引
  shenGongBranch,     // 身宫地支索引
  wuxingJu,           // 五行局数字
  wuxingJuName,       // 五行局名称（如"水二局"）
  palaces[12],        // 十二宫位
  daXians[12],        // 十二大限
  currentAge,         // 当前年龄
  currentDaXianIndex, // 当前大限索引
}
       │
       ▼
detectPatterns(chart)  ← 格局识别（纯前端）
       │
       ▼
渲染命盘棋盘 + 格局卡片 + AI 解读
```

### 7.2 时间视图切换

```typescript
type TimeView = 'mingpan' | 'daxian' | 'liunian';

// mingpan: 本命盘（默认）
// daxian:  大限盘（当前10年宫位四化）
// liunian: 流年盘（指定年份的宫位四化）
```

切换时：
- `daxian` → 计算 `getDaXianSiHua(chart, currentAge)`
- `liunian` → 计算 `getLiuNianSiHua(year)`
- 重新渲染宫位高亮和四化标注

### 7.3 AI 对话状态

```
InsightPanel 状态:
  messages: Message[]      // [{role, content, hidden}]
  loading: boolean         // 流式加载中
  activeTopic: string      // 当前话题
  autoLoaded: boolean      // 是否已自动加载命格总览

ChatPanel 状态:
  messages: Message[]
  loading: boolean

流式加载:
  1. 发送 POST 请求
  2. 创建空 assistant message 占位
  3. 持续读取 SSE 流，逐帧更新最后一条消息
  4. 完成后设置为 loading=false
```

---

## 8. 环境变量与配置

```bash
# .env.local

# AI 推理（OpenAI 兼容协议）
AI_PROVIDER=deepseek                    # 或 mimo
DEEPSEEK_API_KEY=sk-xxxxx               # DeepSeek API Key

# 或其他 OpenAI 兼容模型
# AI_PROVIDER=mimo
# MIMO_API_KEY=xxx
# MIMO_BASE_URL=https://your-provider/v1
# MIMO_MODEL=model-name

# 站点
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **关键发现**: 服务端支持多供应商切换（DeepSeek / Mimo / 任意 OpenAI 兼容 API），
> 通过 `.env` 配置。这意味着后端 `/api/interpret` 是一个 LLM 代理路由，
> 而非绑定特定模型。

---

## 附录：关键文件索引

| 路径 | 类型 | 行数 | 说明 |
|------|------|:----:|------|
| `lib/ziwei/algorithm.ts` | 开源 | 181 | 排盘算法核心 |
| `lib/ziwei/patterns.ts` | 开源 | 1,118 | 格局知识库 |
| `lib/ziwei/sihua.ts` | 开源 | 198 | 四化系统 |
| `lib/ziwei/heming-knowledge.ts` | 开源 | 329 | 合盘知识 |
| `lib/ziwei/constants.ts` | 开源 | 144 | 常量数据 |
| `lib/ziwei/types.ts` | 开源 | 90 | 类型定义 |
| `lib/nihai/` | 开源 | 1,696 | 倪海夏体系 |
| `lib/classics/` | 开源 | 559 | 古籍原文 |
| `components/InsightPanel.tsx` | 开源 | ~300 | AI 解读面板（含全部 Prompt） |
| `components/ChatPanel.tsx` | 开源 | ~100 | 对话面板 |
| `app/heming/page.tsx` | 开源 | ~150 | 合盘页面 |
| `/api/interpret` | ❌ 闭源 | — | AI 解读 API |
| `/api/generate` | ❌ 闭源 | — | 服务端排盘 API |
| `/api/heming` | ❌ 闭源 | — | 合盘分析 API |
| System Prompt | ❌ 闭源 | — | AI 角色定义 |

---

> **文档版本**: v1.0 · 2026-07-15
> **基于项目**: Renhuai123/ziwei-doushu (commit `main`)
> **整理**: buyi-shenxiang
