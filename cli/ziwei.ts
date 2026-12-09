/**
 * 布衣神相 CLI — 紫微斗数排盘命令行工具
 *
 * 用法：
 *   npx tsx cli/ziwei.ts                   # 交互式输入
 *   npx tsx cli/ziwei.ts --year 1990 --month 5 --day 15 --hour 10 --minute 30 --gender male
 */

import { createInterface } from 'readline';
import { generateChart, detectPatterns, FAMOUS_PERSONS } from '../lib/index';

// ─── ANSI 颜色 ───────────────────────────────────────────
const C = {
  reset:   '\x1b[0m',
  bold:    '\x1b[1m',
  dim:     '\x1b[2m',
  gold:    '\x1b[38;5;214m',
  cyan:    '\x1b[38;5;117m',
  green:   '\x1b[38;5;78m',
  red:     '\x1b[38;5;203m',
  yellow:  '\x1b[38;5;227m',
  blue:    '\x1b[38;5;75m',
  purple:  '\x1b[38;5;141m',
  gray:    '\x1b[38;5;244m',
  bgDark:  '\x1b[48;5;235m',
};

/** 钟点 (0-23) → 时辰索引（generateChart 的 hour 字段是索引，不是钟点） */
const clockToIndex = (h: number) => (h === 23 ? 12 : Math.floor((h + 1) / 2));

// ─── 交互式输入 ──────────────────────────────────────────
function ask(query: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(`${C.cyan}${query}${C.reset}`, (ans: string) => {
      rl.close();
      resolve(ans.trim());
    });
  });
}

async function interactiveInput() {
  console.log(`\n${C.bold}${C.gold}╔══════════════════════════════╗${C.reset}`);
  console.log(`${C.bold}${C.gold}║   布衣神相 · 紫微斗数排盘   ║${C.reset}`);
  console.log(`${C.bold}${C.gold}╚══════════════════════════════╝${C.reset}\n`);

  const year   = parseInt(await ask('出生年 (如 1990): '));
  const month  = parseInt(await ask('出生月 (1-12): '));
  const day    = parseInt(await ask('出生日 (1-31): '));
  const hourClock = parseInt(await ask('出生时 (0-23): '));
  const minute = parseInt(await ask('出生分 (0-59, 默认0): ') || '0');
  const gender = (await ask('性别 (male/female): ')).toLowerCase() || 'male';
  const loc    = await ask('出生地 (可选, 如 北京): ');

  return { year, month, day, hour: clockToIndex(hourClock), minute, gender: gender as 'male' | 'female', location: loc || '北京', isLeapMonth: false };
}

// ─── 命令行参数 ──────────────────────────────────────────
function parseArgs(): Record<string, any> {
  const args = process.argv.slice(2);
  const opts: Record<string, any> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      opts[key] = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
      if (opts[key] !== true) i++;
    }
  }
  return opts;
}

// ─── 显示函数 ────────────────────────────────────────────
const BAR = `${C.gray}${'─'.repeat(50)}${C.reset}`;

function printHeader(text: string) {
  console.log(`\n${C.bold}${C.gold}◆ ${text}${C.reset}`);
  console.log(BAR);
}

function printChart(chart: any) {
  // 命盘基本信息
  printHeader('命盘基本信息');
  const branches = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];
  const gongNames = ['命宫','兄弟','夫妻','子女','财帛','疾厄','迁移','交友','官禄','田宅','福德','父母'];
  console.log(`  ${C.bold}命宫位置${C.reset}: ${C.cyan}${branches[chart.mingGongBranch]}${C.reset} (${branches[chart.mingGongBranch]}宫)`);
  console.log(`  ${C.bold}身宫位置${C.reset}: ${C.cyan}${branches[chart.shenGongBranch]}${C.reset}`);
  console.log(`  ${C.bold}五行局${C.reset}:   ${C.yellow}${chart.wuxingJuName || chart.wuxingJu + '局'}${C.reset}`);
  console.log(`  ${C.bold}当前年龄${C.reset}:  ${C.green}${chart.currentAge || '?'}岁${C.reset}`);
  if (chart.currentDaXianIndex !== undefined) {
    const dx = chart.daXians?.[chart.currentDaXianIndex];
    if (dx) console.log(`  ${C.bold}当前大限${C.reset}: ${C.purple}${dx.startAge}-${dx.endAge}岁 ${dx.palaceName}${C.reset}`);
  }

  // 十二宫位
  printHeader('十二宫星曜分布');
  for (const p of chart.palaces) {
    const majorStars = p.stars.filter((s: any) => s.type === 'major');
    const allStars = p.stars;
    const starStr = majorStars.map((s: any) => {
      let name = s.name;
      if (s.siHua) name += `${C.red}化${s.siHua}${C.reset}`;
      return `${C.gold}${name}${C.reset}`;
    }).join(', ');
    const otherStars = allStars.filter((s: any) => s.type !== 'major').map((s: any) => s.name);
    const prefix = p.isMingGong ? `${C.bold}▶${C.reset}` : ' ';
    const daXianTag = p.isCurrentDaXian ? ` ${C.yellow}← 当前大限${C.reset}` : '';
    console.log(`  ${prefix} ${C.bold}${p.name.padEnd(6)}${C.reset} ${branches[p.branch]}宫 | ${starStr || `${C.dim}空宫${C.reset}`}${otherStars.length ? ` ${C.gray}(${otherStars.join(', ')})${C.reset}` : ''}${daXianTag}`);
  }

  // 四化分布
  const sihuaPalaces = chart.palaces.filter((p: any) =>
    p.stars.some((s: any) => s.siHua)
  );
  if (sihuaPalaces.length) {
    printHeader('四化分布');
    for (const p of sihuaPalaces) {
      const sihuaStars = p.stars.filter((s: any) => s.siHua);
      for (const s of sihuaStars) {
        const color = s.siHua === '禄' ? C.green : s.siHua === '权' ? C.blue : s.siHua === '科' ? C.yellow : C.red;
        console.log(`  ${C.bold}${p.name}${C.reset}: ${color}${s.name}化${s.siHua}${C.reset}`);
      }
    }
  }

  // 格局
  const patterns = detectPatterns(chart);
  if (patterns.length) {
    printHeader('命盘格局');
    for (const p of patterns) {
      const levelColor = p.level === 'excellent' ? C.green : p.level === 'good' ? C.cyan : p.level === 'caution' ? C.red : C.gray;
      const levelTag = p.level === 'excellent' ? '★' : p.level === 'good' ? '●' : p.level === 'caution' ? '⚠' : '○';
      console.log(`  ${levelColor}${levelTag} ${C.bold}${p.name}${C.reset} ${levelColor}[${p.level}]${C.reset}`);
      console.log(`    ${C.gray}${p.description.substring(0, 60)}${p.description.length > 60 ? '…' : ''}${C.reset}`);
    }
  }

  // 大限
  if (chart.daXians?.length) {
    printHeader('大限历程');
    for (let i = 0; i < chart.daXians.length && i < 12; i++) {
      const dx = chart.daXians[i];
      const isCurrent = dx.startAge <= chart.currentAge && dx.endAge >= chart.currentAge;
      const marker = isCurrent ? `${C.yellow}← 当前${C.reset}` : '';
      console.log(`  ${isCurrent ? C.yellow : C.gray}${String(dx.startAge).padStart(2)}-${String(dx.endAge).padStart(2)}岁${C.reset} ${C.bold}${(gongNames[dx.palaceIndex] || dx.palaceName || '?').padEnd(6)}${C.reset} ${C.gray}${dx.palaceBranch !== undefined ? branches[dx.palaceBranch] + '宫' : ''}${C.reset} ${marker}`);
    }
  }
}

// ─── 查找同名命盘 ──────────────────────────────────────
function checkFamous(chart: any) {
  const birthStr = `${chart.birthInfo.year}-${String(chart.birthInfo.month).padStart(2, '0')}-${String(chart.birthInfo.day).padStart(2, '0')}`;
  const matches = FAMOUS_PERSONS.filter((f: any) =>
    f.year === chart.birthInfo.year &&
    f.month === chart.birthInfo.month &&
    f.day === chart.birthInfo.day
  );
  if (matches.length) {
    printHeader('同日生名人');
    for (const m of matches) {
      console.log(`  ${C.gold}${m.name}${C.reset} ${C.gray}(${m.category || '?'})${C.reset}`);
      if (m.description) console.log(`    ${C.dim}${m.description}${C.reset}`);
    }
  }
}

// ─── 主入口 ──────────────────────────────────────────────
async function main() {
  const args = parseArgs();

  let input;
  if (args.year && args.month && args.day) {
    input = {
      year: parseInt(args.year),
      month: parseInt(args.month),
      day: parseInt(args.day),
      hour: clockToIndex(parseInt(args.hour || '12')),
      minute: parseInt(args.minute || '0'),
      gender: (args.gender || 'male') as 'male' | 'female',
      location: args.location || '北京',
      isLeapMonth: false,
    };
  } else if (args.famous || args.f) {
    // 查名人命盘
    const famousList = FAMOUS_PERSONS.slice(0, 20);
    console.log(`${C.gold}知名人物命盘:${C.reset}`);
    famousList.forEach((f: any, i: number) => console.log(`  ${C.cyan}${i + 1}${C.reset}. ${C.bold}${f.name}${C.reset} ${C.gray}${f.year}-${f.month}-${f.day}${C.reset}`));
    const sel = parseInt(await ask('\n选择编号: '));
    const f = famousList[sel - 1];
    if (!f) { console.log(`${C.red}无效选择${C.reset}`); return; }
    input = {
      year: f.year, month: f.month, day: f.day,
      hour: f.hour ?? 12, minute: f.minute ?? 0,
      gender: f.gender || 'male', location: '北京', isLeapMonth: false,
    };
    console.log(`${C.gold}✓${C.reset} 已选择: ${C.bold}${f.name}${C.reset}\n`);
  } else {
    input = await interactiveInput();
  }

  console.log(`${C.gray}正在排盘...${C.reset}`);
  const chart = generateChart(input);

  printChart(chart);
  checkFamous(chart);

  console.log(`\n${C.dim}${'─'.repeat(50)}${C.reset}`);
  console.log(`${C.gray}布衣神相 · 紫微斗数排盘引擎 ${C.reset}`);
  console.log(`${C.gray}基于倪海夏《天纪》体系 ${C.reset}`);
  console.log();
}

main().catch(console.error);
