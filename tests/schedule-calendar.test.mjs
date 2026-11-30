import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarRange, dateKey, groupEventsByDay, layoutWeekEvents, monthDays, selectedDateTime, weekDays } from '../lib/schedule-calendar.ts';

test('주간 범위는 일요일에 시작하며 월과 연도 경계를 넘는다', () => {
  const days = weekDays(new Date(2027, 0, 1));
  assert.equal(dateKey(days[0]), '2026-12-27');
  assert.equal(dateKey(days[6]), '2027-01-02');
  assert.equal(dateKey(calendarRange(days).end), '2027-01-03');
});

test('선택한 날짜에 현재 현지 시각을 결합하고 잘못된 날짜를 무시한다', () => {
  const now = new Date(2026, 10, 30, 23, 7);
  assert.equal(selectedDateTime('2026-12-03', now), '2026-12-03T23:07');
  assert.equal(selectedDateTime('2026-11-01', now), '2026-11-01T23:07');
  assert.equal(selectedDateTime('2026-02-30', now), '');
  assert.equal(selectedDateTime('invalid', now), '');
});

test('달력에 표시되는 42일 전체와 배타적 종료 경계를 조회한다', () => {
  const days = monthDays(new Date(2026, 10, 1));
  const range = calendarRange(days);
  assert.equal(days.length, 42);
  assert.equal(dateKey(range.start), '2026-11-01');
  assert.equal(dateKey(range.end), '2026-12-13');
  const yearDays = monthDays(new Date(2027, 0, 1));
  assert.equal(dateKey(yearDays[0]), '2026-12-27');
  assert.equal(dateKey(calendarRange(yearDays).end), '2027-02-07');
});

test('인접 달과 여러 날에 걸친 일정을 겹치는 날짜에 표시한다', () => {
  const days = monthDays(new Date(2026, 10, 1));
  const events = [
    { id: 'adjacent', dtStart: '2026-12-03T19:00:00', dtEnd: '2026-12-03T21:00:00' },
    { id: 'multi', dtStart: '2026-11-30T10:00:00', dtEnd: '2026-12-03T00:00:00' },
    { id: 'instant', dtStart: '2026-12-12T23:59:59' }
  ];
  const grouped = groupEventsByDay(days, events);
  assert.deepEqual(grouped.get('2026-12-03')?.map((event) => event.id), ['adjacent']);
  assert.deepEqual(grouped.get('2026-12-02')?.map((event) => event.id), ['multi']);
  assert.deepEqual(grouped.get('2026-12-12')?.map((event) => event.id), ['instant']);
});


test('여러 날 일정은 주 단위로 연결하고 겹치는 일정은 별도 행에 배치한다', () => {
  const days = monthDays(new Date(2026, 9, 1));
  const events = [
    { id: 'multi', dtStart: '2026-10-05T09:00:00', dtEnd: '2026-10-09T18:00:00' },
    { id: 'overlap', dtStart: '2026-10-06T12:00:00', dtEnd: '2026-10-07T12:00:00' },
    { id: 'cross', dtStart: '2026-10-10T10:00:00', dtEnd: '2026-10-12T00:00:00' }
  ];
  const grouped = groupEventsByDay(days, events);
  const week = layoutWeekEvents(days.slice(7, 14), grouped);
  assert.deepEqual(week.map(({ event, start, end, lane }) => [event.id, start, end, lane]), [
    ['multi', 1, 6, 0], ['overlap', 2, 4, 1], ['cross', 6, 7, 0]
  ]);
  const nextWeek = layoutWeekEvents(days.slice(14, 21), grouped);
  assert.deepEqual(nextWeek.map(({ event, start, end }) => [event.id, start, end]), [['cross', 0, 1]]);
});
