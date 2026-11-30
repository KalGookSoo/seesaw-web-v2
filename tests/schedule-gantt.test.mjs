import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ScheduleGantt } from '../lib/schedule-gantt.ts';
import { eventTime } from '../lib/schedule-insights.ts';

const time = (value) => eventTime(value, 'Asia/Seoul');
const chart = new ScheduleGantt(time('2026-12-03T00:00:00'), time('2026-12-04T00:00:00'));

test('clips events crossing the visible interval and keeps open-ended events as points', () => {
  const events = [
    { id: 'before', dtStart: '2026-12-02T23:00:00', dtEnd: '2026-12-03T06:00:00' },
    { id: 'after', dtStart: '2026-12-03T18:00:00', dtEnd: '2026-12-04T02:00:00' },
    { id: 'point', dtStart: '2026-12-03T12:00:00' },
    { id: 'outside', dtStart: '2026-12-04T00:00:00' }
  ];
  const { rows } = chart.layout(events);
  assert.deepEqual(rows.map((row) => row.event.id), ['before', 'point', 'after']);
  assert.equal(rows[0].continuesBefore, true);
  assert.equal(rows[0].left, 0);
  assert.equal(rows[1].width, 0);
  assert.equal(rows[1].left, 50);
  assert.equal(rows[2].continuesAfter, true);
  assert.equal(rows[2].width, 25);
});

test('marks now only inside the half-open range and exposes unsupported times', () => {
  assert.equal(chart.now(time('2026-12-03T12:00:00')), 50);
  assert.equal(chart.now(time('2026-12-04T00:00:00')), null);
  assert.equal(chart.layout([{ id: 'foreign', dtStart: '2026-12-03T12:00:00', tzid: 'America/New_York' }]).unavailable.length, 1);
});
