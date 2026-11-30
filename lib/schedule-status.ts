import type { VEventResponse } from '../types/event.ts';
import { eventTime } from './schedule-insights.ts';

export type ScheduleStatus = 'cancelled' | 'unknown' | 'ended' | 'ongoing' | 'soon' | 'upcoming' | 'endUnknown';

export const scheduleStatusStyles: Record<ScheduleStatus, { label: string; color: string }> = {
  cancelled: { label: '취소', color: '#666666' },
  unknown: { label: '시간 확인 불가', color: '#666666' },
  ended: { label: '종료', color: '#666666' },
  ongoing: { label: '진행 중', color: '#386048' },
  soon: { label: '곧 시작', color: '#905700' },
  upcoming: { label: '예정', color: '#496779' },
  endUnknown: { label: '종료 시간 미정', color: '#666666' }
};

export function scheduleStatus(event: VEventResponse, now: number): ScheduleStatus {
  if (event.status === 'CANCELLED') return 'cancelled';
  const start = eventTime(event.dtStart, event.tzid);
  if (start === null) return 'unknown';
  const end = eventTime(event.dtEnd, event.tzid);
  if (start > now) return start - now <= 24 * 60 * 60 * 1000 ? 'soon' : 'upcoming';
  if (end === null || end <= start) return 'endUnknown';
  return now < end ? 'ongoing' : 'ended';
}
