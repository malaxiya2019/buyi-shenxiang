import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateChart, STEMS, BRANCHES } from '../lib/index.ts';

interface Case {
  id: string;
  birth: {
    raw: string;
    gender: '男' | '女';
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
  };
  expected: {
    lunar: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeap: boolean };
    yearGanzhi: [string, string];
    fiveElementsClass: string;
    soulBranch: string;
    bodyBranch: string;
  };
}

const here = path.dirname(fileURLToPath(import.meta.url));
const cases: Case[] = JSON.parse(
  readFileSync(path.join(here, 'fixtures', 'mingli-32.json'), 'utf8'),
);

/** 钟点 → 时辰索引（与 server / CLI 一致） */
const toHourIndex = (hour: number) => (hour === 23 ? 12 : Math.floor((hour + 1) / 2));

for (const c of cases) {
  test(`命盘回归 ${c.id} · ${c.birth.raw}`, () => {
    const chart = generateChart({
      year: c.birth.year,
      month: c.birth.month,
      day: c.birth.day,
      hour: toHourIndex(c.birth.hour),
      gender: c.birth.gender === '男' ? 'male' : 'female',
    });

    // 农历
    assert.equal(chart.lunarInfo.lunarYear, c.expected.lunar.lunarYear, '农历年');
    assert.equal(chart.lunarInfo.lunarMonth, c.expected.lunar.lunarMonth, '农历月');
    assert.equal(chart.lunarInfo.lunarDay, c.expected.lunar.lunarDay, '农历日');
    assert.equal(chart.lunarInfo.isLeapMonth, c.expected.lunar.isLeap, '闰月');

    // 年干支
    assert.equal(
      `${STEMS[chart.lunarInfo.yearStem]}${BRANCHES[chart.lunarInfo.yearBranch]}`,
      c.expected.yearGanzhi.join(''),
      '年干支',
    );

    // 五行局
    assert.equal(chart.wuxingJuName, c.expected.fiveElementsClass, '五行局');

    // 命宫 / 身宫
    assert.equal(BRANCHES[chart.mingGongBranch], c.expected.soulBranch, '命宫地支');
    assert.equal(BRANCHES[chart.shenGongBranch], c.expected.bodyBranch, '身宫地支');

    // 结构完整性
    assert.equal(chart.palaces.length, 12, '十二宫');
    assert.equal(chart.daXians.length, 12, '十二大限');
  });
}
