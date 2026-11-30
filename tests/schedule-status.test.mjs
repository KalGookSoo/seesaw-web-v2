import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventTime } from '../lib/schedule-insights.ts';
import { scheduleStatus } from '../lib/schedule-status.ts';

const now = eventTime('2026-12-03T12:00:00');
const event = (start, end, status) => ({ id: 'event', dtStart: start, dtEnd: end, status });
test('일정 상태는 시작 및 종료 경계와 24시간 기준을 따른다', () => {
  assert.equal(scheduleStatus(event('2026-12-04T12:01:00', '2026-12-04T13:00:00'), now), 'upcoming');
  assert.equal(scheduleStatus(event('2026-12-04T12:00:00', '2026-12-04T13:00:00'), now), 'soon');
  assert.equal(scheduleStatus(event('2026-12-03T12:00:00', '2026-12-03T13:00:00'), now), 'ongoing');
  assert.equal(scheduleStatus(event('2026-12-03T11:00:00', '2026-12-03T12:00:00'), now), 'ended');
});
test('취소를 우선하고 종료 미정과 해석할 수 없는 시간을 구분한다', () => {
  assert.equal(scheduleStatus(event('2026-12-03T11:00:00', null, 'CANCELLED'), now), 'cancelled');
  assert.equal(scheduleStatus(event('2026-12-03T11:00:00', null), now), 'endUnknown');
  assert.equal(scheduleStatus(event('2026-12-03T13:00:00', null), now), 'soon');
  assert.equal(scheduleStatus({ id: 'foreign', dtStart: '2026-12-03T13:00:00', tzid: 'America/New_York' }, now), 'unknown');
});
