import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChartDto, ChartRequest, FamousPersonDto } from './types';
import { postChart } from './api';
import {
  HOUR_OPTIONS,
  MAX_YEAR,
  MIN_YEAR,
  formatClock,
  hourIndexMidpoint,
} from './constants';
import { BirthForm } from './components/BirthForm';
import { ChartBoard } from './components/ChartBoard';
import { PalaceDetail } from './components/PalaceDetail';
import { PatternList } from './components/PatternList';
import { DaXianList } from './components/DaXianList';
import { FamousPicker } from './components/FamousPicker';
import { InterpretPanel } from './components/InterpretPanel';

const THIS_YEAR = new Date().getFullYear();

const DEFAULT_INPUT: ChartRequest = {
  year: 2000,
  month: 1,
  day: 1,
  hour: 12,
  minute: 0,
  gender: 'male',
  city: '北京',
  longitude: 116.4,
  trueSolar: true,
  focusYear: THIS_YEAR,
};

export default function App() {
  const [input, setInput] = useState<ChartRequest>(DEFAULT_INPUT);
  const [chart, setChart] = useState<ChartDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [famousOpen, setFamousOpen] = useState(false);
  const requestSeq = useRef(0);

  const run = useCallback(async (req: ChartRequest) => {
    const id = ++requestSeq.current;
    setLoading(true);
    setError('');
    try {
      const next = await postChart(req);
      if (id !== requestSeq.current) return;
      setChart(next);
      setSelected(null);
    } catch (e) {
      if (id === requestSeq.current) {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      if (id === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void run(DEFAULT_INPUT);
  }, [run]);

  const changeYear = (nextYear: number) => {
    const y = Math.max(MIN_YEAR, Math.min(MAX_YEAR, nextYear));
    const req: ChartRequest = { ...input, focusYear: y };
    setInput(req);
    void run(req);
  };

  const pickFamous = (person: FamousPersonDto) => {
    const mid = hourIndexMidpoint(person.hour);
    const req: ChartRequest = {
      year: person.year,
      month: person.month,
      day: person.day,
      hour: mid.hour,
      minute: mid.minute,
      gender: person.gender,
      // 名人出生地未知，不做真太阳时校正
      trueSolar: false,
      focusYear: THIS_YEAR,
    };
    setInput(req);
    setFamousOpen(false);
    void run(req);
  };

  const selectedPalace =
    chart && selected !== null ? chart.palaces.find(p => p.branch === selected) ?? null : null;

  const interpretRequest: ChartRequest | null = chart
    ? {
        year: chart.input.year,
        month: chart.input.month,
        day: chart.input.day,
        hour: chart.input.hour,
        minute: chart.input.minute,
        gender: chart.input.gender,
        city: chart.input.city,
        longitude: chart.input.longitude,
        trueSolar: chart.input.trueSolar,
        focusYear: input.focusYear,
      }
    : null;

  const chartKey = chart
    ? `${chart.input.year}-${chart.input.month}-${chart.input.day}-${chart.input.hourIndex}-${chart.input.gender}-${chart.flow?.year ?? ''}`
    : '';

  return (
    <div className="app">
      <header className="masthead">
        <div className="masthead__seal" aria-hidden>
          相
        </div>
        <div className="masthead__title">
          <h1>布衣神相</h1>
          <p>紫微斗数 · 倪海夏《天纪》体系</p>
        </div>
        <div className="masthead__meta">本地排盘 · 开源算法</div>
      </header>

      <main className="shell">
        <section className="card form-card">
          <div className="form-card__head">
            <h2>出生信息</h2>
            <p>按农历时辰排盘，年月日为公历。</p>
          </div>
          <BirthForm
            value={input}
            onChange={setInput}
            onSubmit={() => void run(input)}
            onOpenFamous={() => setFamousOpen(true)}
            loading={loading}
          />
        </section>

        {error && (
          <div className="alert" role="alert">
            <span>排盘失败：{error}</span>
            <button type="button" onClick={() => setError('')} aria-label="关闭提示">
              ×
            </button>
          </div>
        )}

        <section className={`chart-area${loading && chart ? ' is-loading' : ''}`} aria-busy={loading}>
          {chart ? (
            <>
              <div className="chart-meta">
                <div className="chart-meta__birth">
                  <span>
                    {chart.input.year} 年 {chart.input.month} 月 {chart.input.day} 日 ·{' '}
                    {chart.input.gender === 'male' ? '乾造' : '坤造'} ·{' '}
                    {formatClock(chart.input.hour, chart.input.minute)}
                    {chart.solar?.enabled
                      ? ' 平太阳时'
                      : ` · ${HOUR_OPTIONS[chart.input.hourIndex]?.label ?? '时辰不详'}`}
                  </span>
                  <span className="chart-meta__solar">
                    {chart.solar?.enabled ? (
                      <>
                        真太阳时 {chart.solar.corrected} ·{' '}
                        {HOUR_OPTIONS[chart.input.hourIndex]?.label ?? '时辰不详'} ·{' '}
                        {chart.solar.city || '自定义经度'} {chart.solar.longitude}°E · 校正{' '}
                        {(chart.solar.offsetMinutes ?? 0) > 0 ? '+' : ''}
                        {Math.round(chart.solar.offsetMinutes ?? 0)} 分
                        {chart.solar.dateShifted ? ` · 日期 ${chart.solar.correctedDate}` : ''}
                      </>
                    ) : (
                      '未做真太阳时校正'
                    )}
                  </span>
                </div>

                <div className="year-switch" role="group" aria-label="流年切换">
                  <span className="year-switch__label">流年</span>
                  <button
                    type="button"
                    onClick={() => changeYear((input.focusYear ?? THIS_YEAR) - 1)}
                    disabled={loading}
                    aria-label="上一年"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="year-switch__value"
                    onClick={() => changeYear(THIS_YEAR)}
                    disabled={loading}
                    title="回到今年"
                  >
                    {input.focusYear ?? THIS_YEAR}
                  </button>
                  <button
                    type="button"
                    onClick={() => changeYear((input.focusYear ?? THIS_YEAR) + 1)}
                    disabled={loading}
                    aria-label="下一年"
                  >
                    ›
                  </button>
                </div>
              </div>
              <ChartBoard chart={chart} selected={selected} onSelect={setSelected} />
            </>
          ) : (
            <BoardSkeleton />
          )}
        </section>

        {chart && selectedPalace && (
          <PalaceDetail
            palace={selectedPalace}
            palaces={chart.palaces}
            flow={chart.flow?.yearly}
            flowName={chart.flow?.yearly?.namesByBranch[selectedPalace.branch]}
            onClose={() => setSelected(null)}
          />
        )}

        {chart && interpretRequest && (
          <InterpretPanel request={interpretRequest} chartKey={chartKey} />
        )}

        {chart && (
          <div className="columns">
            <PatternList patterns={chart.patterns} />
            <DaXianList chart={chart} onFocusPalace={setSelected} />
          </div>
        )}

        <footer className="footer">
          <span>布衣神相 · 基于倪海夏《天纪》体系</span>
          <span>MIT 开源 · 数据本地计算，不上传出生信息</span>
        </footer>
      </main>

      <FamousPicker open={famousOpen} onClose={() => setFamousOpen(false)} onPick={pickFamous} />
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="board-skeleton" aria-label="命盘载入中">
      <div className="board-skeleton__cap" />
      <div className="board-skeleton__grid">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="board-skeleton__cell" />
        ))}
        <div className="board-skeleton__center" />
      </div>
    </div>
  );
}
