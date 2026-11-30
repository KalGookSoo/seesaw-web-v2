import assert from 'node:assert/strict';
import test from 'node:test';
import { eventTime, insightEvents, insightRange, seoulDateTime, weekSummary } from '../lib/schedule-insights.ts';

test('한국 시간 기준으로 연도 경계의 주와 조회 범위를 계산한다', () => {
  const now = new Date('2027-01-02T15:30:00Z');
  const range = insightRange(now);
  assert.equal(seoulDateTime(range.start), '2027-01-03T00:00:00');
  assert.equal(seoulDateTime(range.end), '2027-01-10T00:00:00');
  assert.equal(eventTime('2026-02-30T10:00:00', 'Asia/Seoul'), null);
  assert.equal(eventTime('2026-12-31T10:00:00', 'America/New_York'), null);
});

test('주간 총계는 일정별로 한 번, 날짜별로 겹치는 날마다 세며 취소와 반복을 제외한다', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const events = [
    { id: 'multi', dtStart: '2026-11-30T10:00:00', dtEnd: '2026-12-02T00:00:00' },
    { id: 'cancel', dtStart: '2026-12-01T12:00:00', status: 'CANCELLED' },
    { id: 'repeat', dtStart: '2026-12-01T12:00:00', rrule: { freq: 'WEEKLY' } }
  ];
  const summary = weekSummary(events, now);
  assert.equal(summary.week.length, 1);
  assert.equal(summary.days[1].count, 1);
  assert.equal(summary.days[2].count, 1);
  assert.equal(summary.days[3].count, 0);
  assert.equal(insightEvents([...events, events[0]]).length, 1);
});
