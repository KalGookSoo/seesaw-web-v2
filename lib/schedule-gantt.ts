import type { VEventResponse } from '../types/event.ts';
import { eventTime } from './schedule-insights.ts';

export class ScheduleGantt {
  readonly start: number;
  readonly end: number;

  constructor(start: number, end: number) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) throw new RangeError('Invalid timeline range');
    this.start = start;
    this.end = end;
  }

  position(time: number): number {
    return (time - this.start) / (this.end - this.start) * 100;
  }

  now(time: number): number | null {
    return time >= this.start && time < this.end ? this.position(time) : null;
  }

  layout(events: readonly VEventResponse[]) {
    const rows: Array<{ event: VEventResponse; start: number; end: number | null; left: number; width: number; continuesBefore: boolean; continuesAfter: boolean }> = [];
    const unavailable: VEventResponse[] = [];
    for (const event of events) {
      const start = eventTime(event.dtStart, event.tzid);
      const end = eventTime(event.dtEnd, event.tzid);
      if (start === null) {
        unavailable.push(event);
        continue;
      }
      const validEnd = end !== null && end > start ? end : null;
      if (start >= this.end || (validEnd === null ? start < this.start : validEnd <= this.start)) continue;
      const clippedStart = Math.max(start, this.start);
      const clippedEnd = validEnd === null ? clippedStart : Math.min(validEnd, this.end);
      rows.push({ event, start, end: validEnd, left: this.position(clippedStart), width: this.position(clippedEnd) - this.position(clippedStart), continuesBefore: start < this.start, continuesAfter: validEnd !== null && validEnd > this.end });
    }
    rows.sort((a, b) => a.start - b.start || a.event.id.localeCompare(b.event.id));
    return { rows, unavailable };
  }
}
