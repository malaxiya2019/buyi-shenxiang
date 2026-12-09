import { useCallback, useEffect, useRef, useState } from 'react';
import type { AiStatusDto, ChartRequest } from '../types';
import { getAiStatus, streamInterpret } from '../api';
import { Markdown } from '../markdown';

type Status = 'idle' | 'preparing' | 'thinking' | 'streaming' | 'done' | 'error';

interface Props {
  request: ChartRequest;
  chartKey: string;
}

export function InterpretPanel({ request, chartKey }: Props) {
  const [ai, setAi] = useState<AiStatusDto | null>(null);
  const [question, setQuestion] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [model, setModel] = useState('');
  const controller = useRef<AbortController | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const streaming = status === 'preparing' || status === 'thinking' || status === 'streaming';

  const checkAi = useCallback(() => {
    setAi(null);
    getAiStatus()
      .then(setAi)
      .catch(e => setAi({ ok: false, model: '', error: e.message }));
  }, []);

  useEffect(() => {
    checkAi();
  }, [checkAi]);

  // 换盘后清空解读
  useEffect(() => {
    controller.current?.abort();
    controller.current = null;
    setText('');
    setError('');
    setStatus('idle');
  }, [chartKey]);

  useEffect(() => {
    const el = outputRef.current;
    if (!el || !streaming) return;
    el.scrollTop = el.scrollHeight;
  }, [text, streaming]);

  const run = async () => {
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    setText('');
    setError('');
    setStatus('preparing');

    try {
      await streamInterpret(
        { ...request, question },
        {
          onMeta: meta => setModel(meta.model),
          onThinking: () => setStatus(s => (s === 'streaming' ? s : 'thinking')),
          onDelta: delta => {
            setStatus('streaming');
            setText(prev => prev + delta);
          },
          onDone: () => setStatus('done'),
        },
        c.signal,
      );
      setStatus(s => (s === 'preparing' || s === 'thinking' ? 'done' : s));
    } catch (e) {
      if (c.signal.aborted) return;
      setError(e instanceof Error ? e.message : String(e));
      setStatus('error');
    }
  };

  const stop = () => {
    controller.current?.abort();
    controller.current = null;
    setStatus(s => (s === 'streaming' ? 'done' : 'idle'));
  };

  const ready = ai?.ok && ai.installed !== false;

  return (
    <section className="panel ai-panel">
      <header className="panel__head">
        <h2>AI 解读</h2>
        <div className="ai-panel__badges">
          {ai === null ? (
            <span className="ai-badge">检查本地模型…</span>
          ) : ready ? (
            <span className="ai-badge ai-badge--on">
              本地 · {model || ai.model}
            </span>
          ) : (
            <button type="button" className="ai-badge ai-badge--off" onClick={checkAi}>
              {ai.error ? 'Ollama 未连接' : ai.installed === false ? `未安装 ${ai.model}` : '模型未就绪'} · 重试
            </button>
          )}
        </div>
      </header>

      <p className="ai-panel__note">
        由本机 Ollama 生成，命盘数据不出本机；解读仅供参考，不构成投资、医疗等决策建议。
      </p>

      <div className="ai-panel__ask">
        <input
          type="text"
          value={question}
          maxLength={200}
          placeholder="想问什么？（可留空做整体解读）如：事业方向 / 感情相处 / 今年注意什么"
          onChange={e => setQuestion(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && ready && !streaming) void run();
          }}
          disabled={streaming}
        />
        {streaming ? (
          <button type="button" className="btn btn--ghost ai-btn" onClick={stop}>
            停止
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary ai-btn"
            onClick={() => void run()}
            disabled={!ready}
            title={!ready ? '请先启动本地 Ollama' : undefined}
          >
            {text ? '重新解读' : '开始解读'}
          </button>
        )}
      </div>

      {error && (
        <div className="ai-error" role="alert">
          {error}
          {ai && !ai.ok && (
            <span className="ai-error__hint">（先运行 `ollama serve`，并确认已安装 {ai.model}）</span>
          )}
        </div>
      )}

      {status === 'thinking' && !text && <p className="ai-thinking">模型思考中…</p>}

      {(text || status === 'streaming') && (
        <div className="ai-output" ref={outputRef} aria-live="polite">
          {text ? <Markdown text={text} /> : null}
          {streaming && <span className="ai-cursor" aria-hidden />}
        </div>
      )}

      {status === 'done' && text && (
        <p className="ai-disclaimer">
          {model ? `由 ${model} 本地生成` : '本地模型生成'} · 命盘事实由排盘引擎提供
        </p>
      )}
    </section>
  );
}
