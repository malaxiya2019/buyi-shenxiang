import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const SYSTEM_PROMPT = fs.readFileSync(
  path.join(__dirname, 'prompts', 'interpret-system.md'),
  'utf8',
);

const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRIGHTNESS = { bright: '庙旺', normal: '平', dim: '落陷' };
const PATTERN_LEVEL = { excellent: '上吉', good: '中吉', neutral: '平', caution: '须留意' };

// 使用原生 /api 接口：OpenAI 兼容层无法设置 num_ctx，默认 4096 会截断提示词
const OLLAMA_ORIGIN = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434')
  .replace(/\/+$/, '')
  .replace(/\/v1$/, '');
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'deepseek-r1:latest';
const OLLAMA_MAX_TOKENS = Number(process.env.OLLAMA_MAX_TOKENS || 1800);
/** 上下文窗口：提示词 + chart_json 约 3–4k tokens，留出输出空间 */
const OLLAMA_NUM_CTX = Number(process.env.OLLAMA_NUM_CTX || 8192);

/** DTO → 精简 chart_json（约 1.5–2.5k tokens） */
export function buildCompactChart(dto) {
  const { input, solar, lunar, flow } = dto;
  const currentDaxian = (dto.daXians || []).find(
    d => dto.currentAge >= d.startAge && dto.currentAge <= d.endAge,
  );

  return {
    birth: {
      solar: `${input.year}-${String(input.month).padStart(2, '0')}-${String(input.day).padStart(2, '0')} ${String(input.hour).padStart(2, '0')}:${String(input.minute).padStart(2, '0')}`,
      trueSolar: solar?.enabled ? solar.corrected : null,
      offsetMinutes: solar?.enabled ? solar.offsetMinutes : null,
      gender: input.gender,
      city: input.city || null,
    },
    lunar: `${lunar.lunarYear}年${lunar.isLeapMonth ? '闰' : ''}${lunar.lunarMonth}月${lunar.lunarDay}日`,
    yearGanzhi: STEMS[lunar.yearStem] + BRANCHES[lunar.yearBranch],
    wuxingJu: dto.wuxingJuName,
    mingGong: BRANCHES[dto.mingGongBranch],
    shenGong: BRANCHES[dto.shenGongBranch],
    currentAge: dto.currentAge,
    daxian: currentDaxian
      ? {
          range: `${currentDaxian.startAge}-${currentDaxian.endAge}`,
          palace: currentDaxian.palaceName,
          stem: currentDaxian.stemName,
          sihua: currentDaxian.siHua,
        }
      : null,
    palaces: (dto.palaces || []).map(p => ({
      name: p.name,
      ganzhi: STEMS[p.stem] + BRANCHES[p.branch],
      major: p.stars
        .filter(s => s.type === 'major')
        .map(s => ({
          name: s.name,
          brightness: s.brightness ? BRIGHTNESS[s.brightness] : undefined,
          sihua: s.siHua || null,
        })),
      support: p.stars.filter(s => s.type !== 'major').map(s => s.name),
      empty: p.isEmpty || undefined,
      borrowed: p.borrowedStars?.length ? p.borrowedStars : undefined,
      selfSihua: p.selfSihua?.length
        ? p.selfSihua.map(x => `${x.starName}化${x.siHua}`)
        : undefined,
      daxian: p.daXianAge ? `${p.daXianAge[0]}-${p.daXianAge[1]}岁` : undefined,
      isMingGong: p.isMingGong || undefined,
      isShenGong: p.isShenGong || undefined,
    })),
    flow: flow?.yearly
      ? {
          year: flow.year,
          ganzhi: flow.yearly.stem + flow.yearly.branchName,
          mingPalace: flow.yearly.palaceName,
          sihua: flow.yearly.mutagen,
        }
      : null,
    patterns: (dto.patterns || []).map(p => ({
      name: p.name,
      level: PATTERN_LEVEL[p.level] || p.level,
      palaces: p.palaces,
    })),
  };
}

export function buildUserMessage({ question, focusYear, chartJson }) {
  const q = (question || '').trim();
  return [
    '请为以下命盘提供解读。',
    '',
    `用户关注的问题：${q || '（无，请做整体解读）'}`,
    `当前查看的流年：${focusYear ?? '未指定'}`,
    '',
    '命盘数据：',
    JSON.stringify(chartJson),
  ].join('\n');
}

/** 检查本地 Ollama 是否可用 */
export async function ollamaStatus() {
  try {
    const r = await fetch(`${OLLAMA_ORIGIN}/api/tags`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!r.ok) return { ok: false, model: OLLAMA_MODEL, error: `HTTP ${r.status}` };
    const data = await r.json();
    const models = (data.models || []).map(m => m.name);
    const installed =
      models.includes(OLLAMA_MODEL) ||
      models.some(name => name === `${OLLAMA_MODEL}:latest`);
    return {
      ok: true,
      model: OLLAMA_MODEL,
      installed,
      models,
    };
  } catch (e) {
    return {
      ok: false,
      model: OLLAMA_MODEL,
      error: e?.message || String(e),
    };
  }
}

/** 调用 Ollama 原生 /api/chat（可控制 num_ctx），把增量转发为 SSE */
export async function streamInterpret({ messages, res, signal }) {
  let upstream;
  try {
    upstream = await fetch(`${OLLAMA_ORIGIN}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages,
        stream: true,
        options: {
          num_ctx: OLLAMA_NUM_CTX,
          num_predict: OLLAMA_MAX_TOKENS,
          temperature: 0.5,
        },
      }),
      signal,
    });
  } catch (e) {
    throw new Error(`无法连接本地 Ollama（${OLLAMA_ORIGIN}）：${e?.message || e}`);
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => '');
    throw new Error(`Ollama 返回 HTTP ${upstream.status}：${text.slice(0, 200)}`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      let j;
      try {
        j = JSON.parse(line);
      } catch {
        continue;
      }
      if (j.error) throw new Error(String(j.error));
      if (j.message?.thinking) {
        res.write(`data: ${JSON.stringify({ thinking: true })}\n\n`);
      }
      if (j.message?.content) {
        res.write(`data: ${JSON.stringify({ delta: j.message.content })}\n\n`);
      }
      if (j.done) {
        res.write(
          `data: ${JSON.stringify({ done: true, reason: j.done_reason || 'stop' })}\n\n`,
        );
        return;
      }
    }
  }

  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
}
