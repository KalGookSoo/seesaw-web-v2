'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clipboard, Clock3, Link2, MapPin } from 'lucide-react';

import { fetchMonthlyEvents } from '@/lib/home-summary';
import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';
import type { VEventResponse } from '@/types/event';
import { formatEventLocation } from '@/lib/event-location';
import { calendarRange, dateKey, groupEventsByDay, layoutWeekEvents, monthDays, weekDays } from '@/lib/schedule-calendar';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { useScheduleSelection } from '@/components/articles/schedule-selection-context';
import { ScheduleInsights } from '@/components/articles/schedule-insights';
import { ScheduleGanttView } from '@/components/articles/schedule-gantt';
import { EventPreview } from '@/components/articles/event-preview';
import { ScheduleStatusLegendItem } from '@/components/articles/schedule-status-legend-item';
import { scheduleStatus, scheduleStatusStyles } from '@/lib/schedule-status';

type ScheduleCalendarProps = Readonly<{
  categoryId: string;
  query?: string | null;
}>;

function formatMonth(month: Date): string {
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: 'long'
  }).format(month);
}

function formatSelectedDate(date: Date): string {
  return new Intl.DateTimeFormat('ko-KR', {
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  }).format(date);
}

function formatTime(value: string | null | undefined): string {
  if (!value) return '시간 미정';
  return new Intl.DateTimeFormat('ko-KR', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(value));
}

function dayToneClass(dayOfWeek: number): string {
  if (dayOfWeek === 0) return 'text-default-red';
  if (dayOfWeek === 6) return 'text-default-primary';
  return 'text-default-tertiary-label';
}

function eventHref(event: VEventResponse): string | null {
  if (!event.articleId) return null;
  return `/articles/${encodeURIComponent(event.articleId)}`;
}

function EventRow({ event }: Readonly<{ event: VEventResponse }>) {
  const href = eventHref(event);
  const content = (
    <div className="group grid gap-2 bg-default-surface px-4 py-5 transition-colors hover:bg-default-fill sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-4 sm:px-5">
      <p className="text-default-primary flex items-center gap-1.5 text-xs font-semibold">
        <Clock3 aria-hidden className="size-3.5 shrink-0" />{formatTime(event.dtStart)}
      </p>
      <div>
      <p className="text-default-label group-hover:text-default-primary break-words text-base font-semibold transition-colors">
        {event.title ?? '제목 없는 일정'}
      </p>
      {event.statusDescription ? <p className="text-default-tertiary-label mt-1 text-xs">{event.statusDescription}</p> : null}
      {formatEventLocation(event.location, event.locationDetail) ? (
        <p className="text-default-secondary-label mt-2 flex min-w-0 items-start gap-1.5 text-xs leading-5">
          <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{formatEventLocation(event.location, event.locationDetail)}</span>
        </p>
      ) : null}
      {href ? <span className="text-default-primary mt-2 inline-block text-xs font-semibold">일정 보기 <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">↗</span></span> : null}
      </div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export function ScheduleCalendar({ categoryId, query }: ScheduleCalendarProps) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(() => new Date());
  const [mode, setMode] = useState<'calendar' | 'gantt'>('calendar');
  const [calendarPeriod, setCalendarPeriod] = useState<'month' | 'week' | 'day'>('month');
  const view = mode === 'gantt' ? 'gantt' : calendarPeriod;
  const [ganttPeriod, setGanttPeriod] = useState<'day' | 'week'>('week');
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const selection = useScheduleSelection();
  const setSharedSelectedDay = selection?.setSelectedDay;
  const [events, setEvents] = useState<readonly VEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    const refresh = () => setNow(Date.now());
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);

  const selectedDate = useMemo(() => new Date(`${selectedDay}T00:00:00`), [selectedDay]);
  const monthGrid = useMemo(() => monthDays(month), [month]);
  const weekStart = dateKey(weekDays(selectedDate)[0]);
  const weekGrid = useMemo(() => weekDays(new Date(`${weekStart}T00:00:00`)), [weekStart]);
  const days = useMemo(() => view === 'month' ? monthGrid : view === 'week' || (view === 'gantt' && ganttPeriod === 'week') ? weekGrid : [selectedDate], [monthGrid, weekGrid, selectedDate, view, ganttPeriod]);
  const eventsByDay = useMemo(() => groupEventsByDay(days, events), [days, events]);
  const selectedEvents = [...(eventsByDay.get(selectedDay) ?? [])].sort((a, b) => (a.dtStart ?? '').localeCompare(b.dtStart ?? ''));
  const subscriptionUrl = `${APPLICATION_API_BASE_URL}/calendars/categories/${encodeURIComponent(categoryId)}/events.ics`;

  useEffect(() => {
    setSharedSelectedDay?.(selectedDay);
  }, [selectedDay, setSharedSelectedDay]);

  useEffect(() => {
    const controller = new AbortController();
    const range = calendarRange(days);
    setLoading(true);
    setError(null);
    setEvents([]);

    fetchMonthlyEvents(categoryId, range.start, range.end, {
      query,
      signal: controller.signal
    })
      .then((nextEvents) => {
        if (!controller.signal.aborted) setEvents(nextEvents);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : '일정을 조회하지 못했습니다.');
          setEvents([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [categoryId, days, query]);

  function selectDay(day: Date) {
    const nextDay = dateKey(day);
    setSelectedDay(nextDay);
    setSharedSelectedDay?.(nextDay);
  }

  function movePeriod(amount: number) {
    if (view === 'month') {
      const nextMonth = new Date(month.getFullYear(), month.getMonth() + amount, 1);
      setMonth(nextMonth);
      selectDay(nextMonth);
    } else {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + amount * (view === 'week' || (view === 'gantt' && ganttPeriod === 'week') ? 7 : 1));
      setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
      selectDay(next);
    }
  }

  async function copySubscriptionUrl() {
    try {
      await navigator.clipboard.writeText(subscriptionUrl);
      setCopied(true);
      showToast('캘린더 구독 URL을 복사했습니다.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('구독 URL을 복사하지 못했습니다.', 'error');
    }
  }

  return (
    <section className="overflow-hidden border border-[var(--editorial-line-soft)] bg-[var(--editorial-surface)]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--editorial-line-soft)] px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <CalendarDays className="text-default-secondary-label size-5" />
          <div>
            <p className="text-default-tertiary-label text-[0.65rem] font-semibold tracking-[0.18em] uppercase">Schedule / Calendar</p>
            <h2 className="text-default-label mt-1 text-lg font-semibold">{view === 'month' ? formatMonth(month) : (view === 'week' || (view === 'gantt' && ganttPeriod === 'week')) ? `${days[0].getFullYear()}년 ${formatSelectedDate(days[0])} – ${days[6].getFullYear()}년 ${formatSelectedDate(days[6])}` : `${selectedDate.getFullYear()}년 ${formatSelectedDate(selectedDate)}`}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button className="editorial-action" type="button" onClick={() => setSubscriptionOpen(true)}>
            <Link2 className="size-3.5" />
            구독 URL
          </button>
          <div className="border-default-separator flex items-center border-l pl-2">
            <button aria-label={`이전 ${view === 'month' ? '달' : view === 'week' || (view === 'gantt' && ganttPeriod === 'week') ? '주' : '날'}`} className="editorial-action" type="button" onClick={() => movePeriod(-1)}><ChevronLeft className="size-4" /></button>
            <button aria-label={`다음 ${view === 'month' ? '달' : view === 'week' || (view === 'gantt' && ganttPeriod === 'week') ? '주' : '날'}`} className="editorial-action" type="button" onClick={() => movePeriod(1)}><ChevronRight className="size-4" /></button>
          </div>
        </div>
      </header>

      <div role="tablist" aria-label="일정 표시 방식" className="border-default-separator flex border-b px-3 sm:px-5">
        {([['calendar', '캘린더'], ['gantt', '간트']] as const).map(([value, label], index, tabs) => (
          <button key={value} id={`schedule-mode-${value}`} type="button" role="tab" aria-selected={mode === value} aria-controls="calendar-view-panel" tabIndex={mode === value ? 0 : -1} onClick={() => setMode(value)} onKeyDown={(event) => {
            const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
            if (next < 0) return;
            event.preventDefault();
            setMode(tabs[next][0]);
            event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }} className="editorial-tab">{label}</button>
        ))}
      </div>
      {mode === 'calendar' ? <div role="group" aria-label="캘린더 표시 기간" className="border-default-separator flex gap-1 border-b px-4 py-2 sm:px-5">
        {([['month', '월별'], ['week', '주간'], ['day', '일별']] as const).map(([value, label]) => (
          <button key={value} type="button" aria-pressed={calendarPeriod === value} onClick={() => setCalendarPeriod(value)} className={`min-h-11 px-4 text-sm transition-colors ${calendarPeriod === value ? 'bg-default-primary-soft text-default-label font-semibold' : 'text-default-secondary-label hover:bg-default-fill'}`}>{label}</button>
        ))}
      </div> : null}

      <div className="flex flex-wrap gap-x-4 gap-y-1 border-b border-default-separator px-4 py-2 text-xs text-default-secondary-label" aria-label="일정 시간 상태 범례">
        {(['ended', 'ongoing', 'soon', 'upcoming'] as const).map((status) => <ScheduleStatusLegendItem key={status} status={status} />)}
        <span>취소 · 시간 미정은 미리보기에서 확인</span>
      </div>
      <ScheduleInsights categoryId={categoryId} visibleEvents={events} visibleStart={`${dateKey(days[0])}T00:00:00`} visibleEnd={`${dateKey(calendarRange(days).end)}T00:00:00`} visibleLoading={loading} visibleError={error} filtered={Boolean(query?.trim())} />

      <div id="calendar-view-panel" role="tabpanel" aria-labelledby={`schedule-mode-${mode}`}>
      {error ? <p className="text-default-secondary-label px-4 py-10 text-center text-sm">{error}</p> : null}
      {!error && view === 'gantt' ? <ScheduleGanttView days={days} events={events} now={now} loading={loading} period={ganttPeriod} onPeriodChange={setGanttPeriod} /> : null}
      {!error && view !== 'gantt' ? (
        <div>
          {view === 'month' ? <div className="min-w-0 p-3 sm:p-5">
            <div className="grid grid-cols-7 border-t border-l border-default-separator text-center text-[0.65rem] font-semibold tracking-[0.12em] text-default-tertiary-label uppercase">
              {['일', '월', '화', '수', '목', '금', '토'].map((day, index) => <span className={`border-r border-b border-default-separator py-2 ${dayToneClass(index)}`} key={day}>{day}</span>)}
            </div>
            <div aria-busy={loading} className={`border-l border-default-separator ${loading ? 'opacity-50' : ''}`}>
              {Array.from({ length: 6 }, (_, weekIndex) => {
                const week = days.slice(weekIndex * 7, weekIndex * 7 + 7);
                const segments = layoutWeekEvents(week, eventsByDay);
                return <div key={dateKey(week[0])} className="relative grid grid-cols-7">
                  {week.map((day, dayIndex) => {
                    const key = dateKey(day);
                    const dayEvents = eventsByDay.get(key) ?? [];
                    const currentMonth = day.getMonth() === month.getMonth();
                    const selected = selectedDay === key;
                    const today = key === dateKey(new Date());
                    const hiddenCount = segments.filter((segment) => segment.lane >= 2 && segment.start <= dayIndex && segment.end > dayIndex).length;
                    return <div key={key} className={`relative min-h-20 min-w-0 border-r border-b border-default-separator p-1.5 transition sm:min-h-28 sm:p-2 ${selected ? 'bg-default-primary-soft' : currentMonth ? 'bg-default-surface hover:bg-default-fill' : 'bg-default-fill/45 hover:bg-default-fill'}`}>
                      <button type="button" aria-label={`${key}${today ? ' 오늘' : ''}${selected ? ' 선택됨' : ''} 일정 ${dayEvents.length}개`} aria-pressed={selected} aria-current={today ? 'date' : undefined} onClick={() => selectDay(day)} className="absolute inset-0 w-full focus-visible:outline-2 focus-visible:outline-default-primary" />
                      {selected ? <span aria-hidden="true" className="pointer-events-none absolute inset-0 border-2 border-default-primary" /> : null}
                      <span className={`pointer-events-none relative text-sm ${selected ? 'font-bold text-default-label' : `font-medium ${dayToneClass(day.getDay())} ${currentMonth ? '' : 'opacity-60'}`} ${today ? 'underline decoration-2 underline-offset-4' : ''}`}>{day.getDate()}</span>
                      {dayEvents.length ? <span aria-hidden="true" className="pointer-events-none relative mt-2 inline-flex min-w-6 items-center justify-center bg-default-primary-soft px-1 py-0.5 text-xs font-semibold text-default-label sm:hidden">{dayEvents.length}</span> : null}
                      {hiddenCount ? <span className="pointer-events-none absolute left-2 top-[5.75rem] hidden text-xs font-semibold text-default-secondary-label sm:block">+{hiddenCount}개 더</span> : null}
                    </div>;
                  })}
                  <div className="pointer-events-none absolute inset-x-0 top-9 hidden grid-cols-7 grid-rows-2 gap-y-1 sm:grid">
                    {segments.filter((segment) => segment.lane < 2).map(({ event, start, end, lane }) => <EventPreview event={event} now={now} key={event.id}><button type="button" aria-label={`${event.title ?? '제목 없는 일정'} · ${scheduleStatusStyles[scheduleStatus(event, now)].label} 미리보기`} style={{ gridColumn: `${start + 1} / ${end + 1}`, gridRow: lane + 1, borderColor: scheduleStatusStyles[scheduleStatus(event, now)].color }} className={`pointer-events-auto mx-1 block min-w-0 truncate border-l-4 bg-default-fill px-1.5 py-1 text-left text-xs font-medium text-default-label hover:bg-default-primary-soft focus-visible:outline-2 focus-visible:outline-default-primary ${event.status === 'CANCELLED' ? 'line-through' : ''}`}>{formatTime(event.dtStart)} · {event.title ?? '제목 없는 일정'}</button></EventPreview>)}
                  </div>
                </div>;
              })}
            </div>
          </div> : view === 'week' ? <div className="grid grid-cols-7 border-b border-default-separator" aria-label="주간 날짜 선택">
            {days.map((day) => {
              const key = dateKey(day);
              const dayEvents = eventsByDay.get(key) ?? [];
              const count = dayEvents.length;
              return <div key={key} className={`relative min-h-20 min-w-0 border-r border-default-separator px-1 py-3 text-center transition last:border-r-0 ${selectedDay === key ? 'bg-default-primary-soft text-default-label' : 'text-default-secondary-label hover:bg-default-fill'}`}>
                <button type="button" aria-label={`${key} 일정 ${count}개`} aria-pressed={selectedDay === key} onClick={() => selectDay(day)} className="absolute inset-0 w-full focus-visible:outline-2 focus-visible:outline-default-primary" />
                <span className="pointer-events-none relative block text-xs">{['일', '월', '화', '수', '목', '금', '토'][day.getDay()]}</span>
                <span className="pointer-events-none relative mt-1 block text-lg font-semibold tabular-nums">{day.getDate()}</span>
                <span className="pointer-events-none relative mt-1 block text-xs">{loading ? '…' : `${count}개`}</span>
                {dayEvents.length ? <div className="relative mt-2 space-y-1 text-left">{dayEvents.slice(0, 2).map((event) => <EventPreview event={event} now={now} key={event.id}><button type="button" aria-label={`${event.title ?? '제목 없는 일정'} · ${scheduleStatusStyles[scheduleStatus(event, now)].label} 미리보기`} style={{ borderColor: scheduleStatusStyles[scheduleStatus(event, now)].color }} className={`block w-full truncate border-l-4 ${event.status === 'CANCELLED' ? 'line-through' : ''} bg-default-fill px-1 py-1 text-left text-xs text-default-label hover:bg-default-primary-soft focus-visible:outline-2 focus-visible:outline-default-primary`}>{formatTime(event.dtStart)} · {event.title ?? '제목 없는 일정'}</button></EventPreview>)}{count > 2 ? <span className="pointer-events-none block px-1 text-xs">+{count - 2}개 더</span> : null}</div> : null}
              </div>;
            })}
          </div> : null}
          <aside className="border-default-separator border-t">
            <div className="border-default-separator border-b px-4 py-4 sm:px-5">
              <p className="text-default-primary text-[0.65rem] font-semibold tracking-[0.16em] uppercase">Selected day · {String(selectedDate.getDate()).padStart(2, '0')}</p>
              <h3 className="text-default-label mt-1 text-lg font-semibold">{formatSelectedDate(selectedDate)}</h3>
              {!loading ? <p className="text-default-secondary-label mt-1 text-xs">일정 {selectedEvents.length}개</p> : null}
            </div>
            {loading ? <p role="status" className="text-default-secondary-label px-4 py-10 text-center text-sm sm:px-5">일정을 불러오는 중입니다.</p> : selectedEvents.length > 0 ? <div className="divide-y divide-default-separator">{selectedEvents.map((event) => <EventRow event={event} key={event.id} />)}</div> : <p className="text-default-tertiary-label px-4 py-10 text-center text-sm sm:px-5">선택한 날짜에 일정이 없습니다.</p>}
          </aside>
        </div>
      ) : null}
      </div>
      <Modal
        description="외부 캘린더 앱의 URL 구독 기능에 아래 주소를 등록하면 이 카테고리의 일정을 구독할 수 있습니다."
        footer={<button className="bg-default-primary text-white hover:bg-default-primary-muted focus-visible:outline-default-label inline-flex h-10 items-center px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-[-2px]" type="button" onClick={() => setSubscriptionOpen(false)}>닫기</button>}
        open={subscriptionOpen}
        title="캘린더 구독 URL"
        variant="editorial"
        onClose={() => setSubscriptionOpen(false)}
      >
        <label className="text-default-label block text-sm font-medium" htmlFor="schedule-subscription-url">구독 URL</label>
        <div className="mt-2 flex min-w-0 items-stretch">
          <input id="schedule-subscription-url" className="form-control min-h-11 min-w-0 flex-1 text-base" readOnly value={subscriptionUrl} />
          <button aria-label="구독 URL 복사" className="border-default-primary bg-default-primary text-white inline-flex min-h-11 shrink-0 items-center gap-1.5 border px-4 text-sm font-semibold transition hover:bg-default-primary-muted focus-visible:outline-default-label focus-visible:outline-2 focus-visible:outline-offset-[-2px]" type="button" onClick={copySubscriptionUrl}>
            {copied ? <Check className="size-3.5" /> : <Clipboard className="size-3.5" />}
            {copied ? '복사됨' : '복사'}
          </button>
        </div>
        <p className="text-default-tertiary-label mt-3 text-xs leading-5">외부 캘린더의 반영 주기는 서비스 정책에 따라 지연될 수 있습니다.</p>
      </Modal>
    </section>
  );
}
