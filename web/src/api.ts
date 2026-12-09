import type { ChartDto, ChartRequest, FamousPersonDto, ProvinceDto } from './types';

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
