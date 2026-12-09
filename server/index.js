import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SYSTEM_PROMPT,
  buildCompactChart,
  buildUserMessage,
  ollamaStatus,
  streamInterpret,
} from './interpret.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'web', 'dist');
const PORT = Number(process.env.PORT || 3456);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > limit) {
        reject(new Error('请求体过大'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/** 钟点 (0-23) → iztro 时辰索引 (0=早子 … 11=亥, 12=晚子) */
function toHourIndex(hour) {
  const h = Number(hour);
  if (!Number.isFinite(h) || h < 0 || h > 23) return 6;
  return h === 23 ? 12 : Math.floor((h + 1) / 2);
}

/** 真太阳时均时差（分钟），NOAA 近似式，精度约 ±0.5 分钟 */
function equationOfTime(year, month, day) {
  const date = Date.UTC(year, month - 1, day);
  const start = Date.UTC(year, 0, 1);
  const n = Math.floor((date - start) / 86400000) + 1;
  const b = (2 * Math.PI * (n - 81)) / 364;
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

const pad2 = n => String(n).padStart(2, '0');
const fmtTime = (h, m) => `${pad2(h)}:${pad2(m)}`;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/** 时辰索引 → 该时辰中点钟点（用于只有时辰、没有精确分钟时做真太阳时校正） */
function indexToMidpoint(index) {
  const i = clamp(Number(index) || 0, 0, 12);
  if (i === 0) return { hour: 0, minute: 30 };
  if (i === 12) return { hour: 23, minute: 30 };
  return { hour: i * 2, minute: 0 };
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
    });
    res.end(content);
  });
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

/** 统一解析出生信息 → 命盘、格局、流年、真太阳时元数据 */
async function resolveChart(input) {
  const civilYear = Number(input.year);
  const civilMonth = Number(input.month);
  const civilDay = Number(input.day);
  const gender = input.gender === 'female' ? 'female' : 'male';

  if (!civilYear || civilYear < 1900 || civilYear > 2100 || !civilMonth || !civilDay) {
    throw new Error('出生日期不完整或超出支持范围（1900–2100）');
  }

  // ── 出生钟点：优先精确时间；否则退回到时辰中点 ──
  let hour;
  let minute;
  if (Number.isFinite(Number(input.hour)) && input.hour !== null && input.hour !== '') {
    hour = clamp(Math.floor(Number(input.hour)), 0, 23);
    minute = clamp(Math.floor(Number(input.minute) || 0), 0, 59);
  } else if (Number.isInteger(input.hourIndex)) {
    ({ hour, minute } = indexToMidpoint(input.hourIndex));
  } else {
    hour = 12;
    minute = 0;
  }
  const clockHour = hour;
  const clockMinute = minute;

  // ── 真太阳时校正：经度差（每度 4 分钟）+ 均时差 ──
  let year = civilYear;
  let month = civilMonth;
  let day = civilDay;
  let solar = null;
  const longitude = Number(input.longitude);
  const trueSolar = input.trueSolar !== false;
  if (trueSolar && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180) {
    const eot = equationOfTime(civilYear, civilMonth, civilDay);
    const lonOffset = 4 * (longitude - 120);
    const offset = lonOffset + eot;
    const base = new Date(civilYear, civilMonth - 1, civilDay, hour, minute, 0, 0);
    const corrected = new Date(base.getTime() + offset * 60000);
    const cYear = corrected.getFullYear();
    const cMonth = corrected.getMonth() + 1;
    const cDay = corrected.getDate();
    const cHour = corrected.getHours();
    const cMinute = corrected.getMinutes();
    solar = {
      enabled: true,
      city: typeof input.city === 'string' ? input.city : '',
      longitude,
      clock: fmtTime(hour, minute),
      corrected: fmtTime(cHour, cMinute),
      offsetMinutes: Math.round(offset * 10) / 10,
      longitudeOffset: Math.round(lonOffset * 10) / 10,
      equationOfTime: Math.round(eot * 10) / 10,
      dateShifted: cYear !== civilYear || cMonth !== civilMonth || cDay !== civilDay,
      correctedDate: `${cYear}-${pad2(cMonth)}-${pad2(cDay)}`,
    };
    year = cYear;
    month = cMonth;
    day = cDay;
    hour = cHour;
    minute = cMinute;
  } else if (trueSolar) {
    solar = { enabled: false, reason: '未提供出生地经度' };
  }

  const hourIndex = toHourIndex(hour);

  const { generateChart, detectPatterns, getSiHuaByStem, STEMS } = await import('../lib/index.ts');
  const chart = generateChart({
    year,
    month,
    day,
    hour: hourIndex,
    gender,
    city: input.city,
    longitude: Number.isFinite(longitude) ? longitude : undefined,
  });
  const patterns = detectPatterns(chart);

  const focusYear = Number.isInteger(input.focusYear)
    ? Math.max(1900, Math.min(2100, input.focusYear))
    : new Date().getFullYear();
  let flow = null;
  try {
    flow = await computeFlow({ year, month, day }, hourIndex, gender, focusYear);
  } catch (e) {
    flow = { year: focusYear, error: e?.message || String(e) };
  }

  const dto = {
    flow,
    solar,
    input: {
      year: civilYear,
      month: civilMonth,
      day: civilDay,
      hour: clockHour,
      minute: clockMinute,
      hourIndex,
      gender,
      city: input.city,
      longitude: Number.isFinite(longitude) ? longitude : undefined,
      trueSolar,
      effectiveDate: `${year}-${pad2(month)}-${pad2(day)}`,
    },
    lunar: chart.lunarInfo,
    mingGongBranch: chart.mingGongBranch,
    shenGongBranch: chart.shenGongBranch,
    wuxingJu: chart.wuxingJu,
    wuxingJuName: chart.wuxingJuName,
    ziweiPos: chart.ziweiPos,
    currentAge: chart.currentAge,
    currentDaXianIndex: chart.currentDaXianIndex,
    palaces: chart.palaces.map(p => ({
      name: p.name,
      branch: p.branch,
      stem: p.stem,
      stars: p.stars.map(s => ({
        name: s.name,
        type: s.type,
        siHua: s.siHua || undefined,
        brightness: s.brightness,
      })),
      isMingGong: !!p.isMingGong,
      isShenGong: !!p.isShenGong,
      isCurrentDaXian: !!p.isCurrentDaXian,
      isEmpty: !!p.isEmpty,
      borrowedStars: p.borrowedStars || [],
      daXianAge: p.daXianAge,
      oppositeBranch: p.oppositeBranch,
      selfSihua: p.selfSihua || [],
    })),
    daXians: (chart.daXians || []).map(d => {
      // 大限四化 = 大限所在宫的宫干四化
      const palace = chart.palaces.find(p => p.branch === d.palaceBranch);
      const stem = palace?.stem;
      const byStem = stem !== undefined && stem >= 0 ? getSiHuaByStem(stem) : null;
      return {
        startAge: d.startAge,
        endAge: d.endAge,
        palaceName: d.palaceName,
        palaceBranch: d.palaceBranch,
        stemName: stem !== undefined ? STEMS[stem] : undefined,
        siHua: byStem
          ? { lu: byStem['禄'], quan: byStem['权'], ke: byStem['科'], ji: byStem['忌'] }
          : undefined,
      };
    }),
    patterns: patterns.map(p => ({
      name: p.name,
      level: p.level,
      description: p.description,
      palaces: p.palaces,
      source: p.source,
      conditions: p.conditions,
    })),
  };

  return { chart, patterns, dto };
}

async function handleChart(req, res) {
  const raw = await readBody(req);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return json(res, 400, { error: '请求体不是合法 JSON' });
  }
  try {
    const { dto } = await resolveChart(input);
    json(res, 200, dto);
  } catch (e) {
    json(res, 400, { error: e?.message || String(e) });
  }
}

/** AI 解读（本地 Ollama，SSE 流式） */
async function handleInterpret(req, res) {
  const raw = await readBody(req, 256 * 1024);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return json(res, 400, { error: '请求体不是合法 JSON' });
  }

  const question =
    typeof input.question === 'string' ? input.question.slice(0, 500).trim() : '';

  let dto;
  try {
    ({ dto } = await resolveChart(input));
  } catch (e) {
    return json(res, 400, { error: e?.message || String(e) });
  }

  const chartJson = buildCompactChart(dto);
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: buildUserMessage({
        question,
        focusYear: dto.flow?.year,
        chartJson,
      }),
    },
  ];

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  res.write(
    `data: ${JSON.stringify({
      meta: { model: process.env.OLLAMA_MODEL || 'deepseek-r1:latest', mode: 'local' },
    })}\n\n`,
  );

  const controller = new AbortController();
  req.on('close', () => controller.abort());

  try {
    await streamInterpret({ messages, res, signal: controller.signal });
  } catch (e) {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: e?.message || String(e) })}\n\n`);
    }
  } finally {
    if (!res.writableEnded) res.end();
  }
}

/** 流年运限：iztro 宫位索引 i 对应地支 (i + 2) % 12 */
async function computeFlow(input, hourIndex, gender, focusYear) {
  const { astro } = await import('iztro');
  const astrolabe = astro.bySolar(
    `${input.year}-${input.month}-${input.day}`,
    hourIndex,
    gender === 'male' ? '男' : '女',
    true,
    'zh-CN',
  );
  // 取该年年中，仅用于确定流年干支；流月/流日不在本次范围
  const horoscope = astrolabe.horoscope(`${focusYear}-06-15`);

  const namesByBranch = new Array(12);
  horoscope.yearly.palaceNames.forEach((name, i) => {
    namesByBranch[(i + 2) % 12] = name;
  });

  const m = horoscope.yearly.mutagen ?? [];
  return {
    year: focusYear,
    yearly: {
      branch: (horoscope.yearly.index + 2) % 12,
      stem: horoscope.yearly.heavenlyStem,
      branchName: horoscope.yearly.earthlyBranch,
      palaceName: horoscope.yearly.palaceNames[horoscope.yearly.index],
      mutagen: { lu: m[0], quan: m[1], ke: m[2], ji: m[3] },
      namesByBranch,
    },
  };
}

async function handleFamous(res) {
  const { FAMOUS_PERSONS } = await import('../lib/ziwei/famous.ts');
  json(res, 200, FAMOUS_PERSONS);
}

async function handleCities(res) {
  const { PROVINCES } = await import('../lib/ziwei/cities.ts');
  json(res, 200, PROVINCES);
}

const srv = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname === '/api/chart' && req.method === 'POST') {
      await handleChart(req, res);
      return;
    }
    if (url.pathname === '/api/famous' && req.method === 'GET') {
      await handleFamous(res);
      return;
    }
    if (url.pathname === '/api/cities' && req.method === 'GET') {
      await handleCities(res);
      return;
    }
    if (url.pathname === '/api/ai/status' && req.method === 'GET') {
      json(res, 200, await ollamaStatus());
      return;
    }
    if (url.pathname === '/api/interpret' && req.method === 'POST') {
      await handleInterpret(req, res);
      return;
    }
    if (url.pathname === '/api/health') {
      json(res, 200, { ok: true });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      json(res, 405, { error: 'Method Not Allowed' });
      return;
    }

    let reqPath;
    try {
      reqPath = decodeURIComponent(url.pathname);
    } catch {
      return json(res, 400, { error: 'Bad Request' });
    }
    if (reqPath === '/') reqPath = '/index.html';

    // 1) Vite 构建产物
    const distFile = path.normalize(path.join(DIST, reqPath));
    if (distFile.startsWith(DIST + path.sep) && isFile(distFile)) {
      return serveFile(res, distFile);
    }

    // 2) 未构建时退回旧的单文件页面
    if (reqPath === '/index.html' && isFile(path.join(ROOT, 'index.html'))) {
      return serveFile(res, path.join(ROOT, 'index.html'));
    }

    // 3) SPA 路由回退
    const distIndex = path.join(DIST, 'index.html');
    if (isFile(distIndex)) {
      return serveFile(res, distIndex);
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found\n提示：开发模式请运行 npm run dev；生产模式先 npm run build。');
  } catch (e) {
    json(res, 400, { error: e?.message || String(e) });
  }
});

srv.listen(PORT, () => {
  const mode = isFile(path.join(DIST, 'index.html')) ? 'web/dist' : 'legacy index.html';
  console.log(`布衣神相 Web: http://localhost:${PORT}  (${mode})`);
});
