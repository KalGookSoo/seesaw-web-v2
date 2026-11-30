import type { VEventResponse } from '../types/event.ts';

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function selectedDateTime(day: string, now: Date): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return '';
  const parsed = new Date(`${day}T00:00:00`);
  if (!Number.isFinite(parsed.getTime()) || dateKey(parsed) !== day) return '';
  return `${day}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function monthDays(month: Date): Date[] {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  firstDay.setDate(firstDay.getDate() - firstDay.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(firstDay);
    day.setDate(firstDay.getDate() + index);
    return day;
  });
}

export function weekDays(date: Date): Date[] {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

export function calendarRange(days: Date[]): { start: Date; end: Date } {
  const start = new Date(days[0]);
  const end = new Date(days[days.length - 1]);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export function groupEventsByDay(days: Date[], events: readonly VEventResponse[]): Map<string, VEventResponse[]> {
  const grouped = new Map<string, VEventResponse[]>();
  for (const day of days) {
    const nextDay = new Date(day);
    nextDay.setDate(nextDay.getDate() + 1);
    const dayEvents = events.filter((event) => {
      if (!event.dtStart) return false;
      const start = new Date(event.dtStart).getTime();
      const end = event.dtEnd ? new Date(event.dtEnd).getTime() : start;
      if (!Number.isFinite(start)) return false;
      return start < nextDay.getTime() && (Number.isFinite(end) && end > start ? end > day.getTime() : start >= day.getTime());
    });
    if (dayEvents.length) grouped.set(dateKey(day), dayEvents);
  }
  return grouped;
}

export function layoutWeekEvents(days: Date[], eventsByDay: Map<string, VEventResponse[]>) {
  const segments = new Map<string, { event: VEventResponse; start: number; end: number; lane: number }>();
  days.forEach((day, index) => {
    for (const event of eventsByDay.get(dateKey(day)) ?? []) {
      const segment = segments.get(event.id);
      if (segment) segment.end = index + 1;
      else segments.set(event.id, { event, start: index, end: index + 1, lane: 0 });
    }
  });
  const sorted = [...segments.values()].sort((a, b) => a.start - b.start || b.end - a.end || a.event.id.localeCompare(b.event.id));
  const laneEnds: number[] = [];
  for (const segment of sorted) {
    let lane = laneEnds.findIndex((end) => end <= segment.start);
    if (lane < 0) lane = laneEnds.length;
    laneEnds[lane] = segment.end;
    segment.lane = lane;
  }
  return sorted;
}
