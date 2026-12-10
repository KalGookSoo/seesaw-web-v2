import type { VEventResponse } from '@/types/event';
import { serverApiFetch } from '@/lib/server-api-fetch';

export async function fetchEventsByCategory(categoryId: string): Promise<VEventResponse[]> {
  const response = await serverApiFetch(`/events?categoryId=${encodeURIComponent(categoryId)}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  });
  if (!response.ok) throw new Error('일정 정보를 조회하지 못했습니다.');
  return response.json();
}

export async function fetchEvent(id: string): Promise<VEventResponse> {
  const response = await serverApiFetch(`/events/${encodeURIComponent(id)}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  });
  if (!response.ok) throw new Error('일정 정보를 조회하지 못했습니다.');
  return response.json();
}
