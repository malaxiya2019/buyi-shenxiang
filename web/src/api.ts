import type {
  AiStatusDto,
  ChartDto,
  ChartRequest,
  FamousPersonDto,
  InterpretRequest,
  ProvinceDto,
} from './types';

async function readJson<T>(res: Response): Promise<T> {
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok || data.error) {
    throw new Error(data.error || `请求失败（HTTP ${res.status}）`);
  }
  return data;
}

export async function postChart(input: ChartRequest): Promise<ChartDto> {
  const res = await fetch('/api/chart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return readJson<ChartDto>(res);
}

export async function getFamous(): Promise<FamousPersonDto[]> {
  const res = await fetch('/api/famous');
  return readJson<FamousPersonDto[]>(res);
}

export async function getCities(): Promise<ProvinceDto[]> {
  const res = await fetch('/api/cities');
  return readJson<ProvinceDto[]>(res);
}

export async function getAiStatus(): Promise<AiStatusDto> {
  const res = await fetch('/api/ai/status');
  return readJson<AiStatusDto>(res);
}

export async function streamInterpret(
  req: InterpretRequest,
  handlers: {
    onMeta?: (meta: { model: string; mode: string }) => void;
    onThinking?: () => void;
    onDelta: (text: string) => void;
    onDone?: () => void;
  },
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch('/api/interpret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });

  if (!res.ok) {
    const data = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as {
      error?: string;
    };
    throw new Error(data.error || `请求失败（HTTP ${res.status}）`);
  }
  if (!res.body) throw new Error('浏览器不支持流式响应');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const block of events) {
      const line = block.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload) continue;
      const event = JSON.parse(payload) as {
        meta?: { model: string; mode: string };
        delta?: string;
        thinking?: boolean;
        error?: string;
        done?: boolean;
      };
      if (event.meta) handlers.onMeta?.(event.meta);
      if (event.thinking) handlers.onThinking?.();
      if (event.delta) handlers.onDelta(event.delta);
      if (event.error) throw new Error(event.error);
      if (event.done) handlers.onDone?.();
    }
  }
}
