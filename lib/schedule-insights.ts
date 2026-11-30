import type { VEventResponse } from '../types/event.ts';

const SEOUL_OFFSET = 9 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export function seoulDayStart(now: Date): number {
  const local = new Date(now.getTime() + SEOUL_OFFSET);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - SEOUL_OFFSET;
}

export function seoulWeekStart(now: Date): number {
  const start = seoulDayStart(now);
  return start - new Date(start + SEOUL_OFFSET).getUTCDay() * DAY;
}

export function seoulDateTime(epoch: number): string {
  return new Date(epoch + SEOUL_OFFSET).toISOString().slice(0, 19);
}

export function insightRange(now: Date): { start: number; end: number } {
  const start = seoulWeekStart(now);
  return { start, end: Math.max(start + 7 * DAY, seoulDayStart(now) + 2 * DAY) };
}

export function eventTime(value: string | null | undefined, tzid?: string | null): number | null {
  if (!value || (tzid && tzid !== 'Asia/Seoul')) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute, second = '0'] = match;
  const utc = Date.UTC(+year, +month - 1, +day, +hour, +minute, +second);
  const checked = new Date(utc);
  if (checked.getUTCFullYear() !== +year || checked.getUTCMonth() !== +month - 1 || checked.getUTCDate() !== +day || checked.getUTCHours() !== +hour || checked.getUTCMinutes() !== +minute || checked.getUTCSeconds() !== +second) return null;
  return utc - SEOUL_OFFSET;
}

export function insightEvents(events: readonly VEventResponse[]): VEventResponse[] {
  const unique = new Map<string, VEventResponse>();
  for (const event of events) {
    if (event.status === 'CANCELLED' || event.rrule?.freq || eventTime(event.dtStart, event.tzid) === null) continue;
    unique.set(event.id, event);
  }
  return [...unique.values()].sort((a, b) => eventTime(a.dtStart, a.tzid)! - eventTime(b.dtStart, b.tzid)!);
}

export function currentAndUpcoming(events: readonly VEventResponse[], now: Date) {
  const time = now.getTime();
  const eligible = insightEvents(events);
  return {
    ongoing: eligible.filter((event) => {
      const start = eventTime(event.dtStart, event.tzid)!;
      const end = eventTime(event.dtEnd, event.tzid);
      return end !== null && end > start && start <= time && time < end;
    }),
    upcoming: eligible.filter((event) => {
      const start = eventTime(event.dtStart, event.tzid)!;
      return start > time && start <= time + DAY;
    })
  };
}

export function overlappingEvents(events: readonly VEventResponse[], rangeStart = -Infinity, rangeEnd = Infinity): Array<{ first: VEventResponse; second: VEventResponse }> {
  const eligible = insightEvents(events).filter((event) => {
    const start = eventTime(event.dtStart, event.tzid)!;
    const end = eventTime(event.dtEnd, event.tzid);
    return end !== null && end > start;
  });
  const overlaps: Array<{ first: VEventResponse; second: VEventResponse }> = [];
  for (let i = 0; i < eligible.length; i++) {
    const first = eligible[i];
    const firstEnd = eventTime(first.dtEnd, first.tzid)!;
    for (let j = i + 1; j < eligible.length; j++) {
      const second = eligible[j];
      const secondStart = eventTime(second.dtStart, second.tzid)!;
      if (secondStart >= firstEnd) break;
      const secondEnd = eventTime(second.dtEnd, second.tzid)!;
      if (Math.max(secondStart, rangeStart) < Math.min(firstEnd, secondEnd, rangeEnd)) overlaps.push({ first, second });
    }
  }
  return overlaps;
}

export function eventOverlaps(event: VEventResponse, start: number, end: number): boolean {
  const eventStart = eventTime(event.dtStart, event.tzid);
  if (eventStart === null) return false;
  const eventEnd = eventTime(event.dtEnd, event.tzid);
  return eventStart < end && (eventEnd !== null && eventEnd > eventStart ? eventEnd > start : eventStart >= start);
}

export function weekSummary(events: readonly VEventResponse[], now: Date) {
  const start = seoulWeekStart(now);
  const week = insightEvents(events).filter((event) => eventOverlaps(event, start, start + 7 * DAY));
  const days = Array.from({ length: 7 }, (_, index) => ({
    start: start + index * DAY,
    count: week.filter((event) => eventOverlaps(event, start + index * DAY, start + (index + 1) * DAY)).length
  }));
  const next = week.find((event) => {
    const startTime = eventTime(event.dtStart, event.tzid)!;
    const endTime = eventTime(event.dtEnd, event.tzid);
    return startTime >= now.getTime() || (endTime !== null && endTime > startTime && endTime > now.getTime());
  });
  return { start, end: start + 7 * DAY, week, days, next };
}
