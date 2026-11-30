'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clipboard, Clock3, Link2, MapPin } from 'lucide-react';

import { fetchMonthlyEvents } from '@/lib/home-summary';
import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';
import type { VEventResponse } from '@/types/event';
import { formatEventLocation } from '@/lib/event-location';
import { calendarRange, dateKey, groupEventsByDay, monthDays } from '@/lib/schedule-calendar';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { useScheduleSelection } from '@/components/articles/schedule-selection-context';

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
    <div className="group bg-default-surface px-4 py-4">
      <p className="text-default-tertiary-label flex items-center gap-1.5 text-xs">
        <Clock3 aria-hidden className="size-3.5 shrink-0" />{formatTime(event.dtStart)}
      </p>
      <p className="text-default-label group-hover:text-default-secondary-label mt-2 break-words text-sm font-semibold transition-colors">
        {event.title ?? '제목 없는 일정'}
      </p>
      {event.statusDescription ? <p className="text-default-tertiary-label mt-1 text-xs">{event.statusDescription}</p> : null}
      {formatEventLocation(event.location, event.locationDetail) ? (
        <p className="text-default-secondary-label mt-2 flex min-w-0 items-start gap-1.5 text-xs leading-5">
          <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{formatEventLocation(event.location, event.locationDetail)}</span>
        </p>
      ) : null}
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export function ScheduleCalendar({ categoryId, query }: ScheduleCalendarProps) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => dateKey(new Date()));
  const selection = useScheduleSelection();
  const setSharedSelectedDay = selection?.setSelectedDay;
  const [events, setEvents] = useState<readonly VEventResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subscriptionOpen, setSubscriptionOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const days = useMemo(() => monthDays(month), [month]);
  const eventsByDay = useMemo(() => groupEventsByDay(days, events), [days, events]);
  const selectedDate = new Date(`${selectedDay}T00:00:00`);
  const selectedEvents = eventsByDay.get(selectedDay) ?? [];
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

  function moveMonth(amount: number) {
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + amount, 1);
    setMonth(nextMonth);
    const nextDay = dateKey(nextMonth);
    setSelectedDay(nextDay);
    setSharedSelectedDay?.(nextDay);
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
            <h2 className="text-default-label mt-1 text-lg font-semibold">{formatMonth(month)}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button className="border-default-separator text-default-secondary-label hover:bg-default-fill focus-visible:outline-default-label inline-flex h-9 items-center gap-1.5 border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2" type="button" onClick={() => setSubscriptionOpen(true)}>
            <Link2 className="size-3.5" />
            구독 URL
          </button>
          <div className="flex items-center border border-default-separator">
            <button aria-label="이전 달" className="text-default-secondary-label hover:bg-default-fill focus-visible:outline-default-label p-2 transition focus-visible:outline-2 focus-visible:outline-offset-[-2px]" type="button" onClick={() => moveMonth(-1)}><ChevronLeft className="size-4" /></button>
            <button aria-label="다음 달" className="text-default-secondary-label hover:bg-default-fill focus-visible:outline-default-label border-l border-default-separator p-2 transition focus-visible:outline-2 focus-visible:outline-offset-[-2px]" type="button" onClick={() => moveMonth(1)}><ChevronRight className="size-4" /></button>
          </div>
        </div>
      </header>

      {error ? <p className="text-default-secondary-label px-4 py-10 text-center text-sm">{error}</p> : null}
      {!error ? (
        <div className="grid lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.8fr)]">
          <div className="min-w-0 p-3 sm:p-5">
            <div className="grid grid-cols-7 border-t border-l border-default-separator text-center text-[0.65rem] font-semibold tracking-[0.12em] text-default-tertiary-label uppercase">
              {['일', '월', '화', '수', '목', '금', '토'].map((day, index) => <span className={`border-r border-b border-default-separator py-2 ${dayToneClass(index)}`} key={day}>{day}</span>)}
            </div>
            <div aria-busy={loading} className={`grid grid-cols-7 border-l border-default-separator ${loading ? 'opacity-50' : ''}`}>
              {days.map((day) => {
                const key = dateKey(day);
                const dayEvents = eventsByDay.get(key) ?? [];
                const currentMonth = day.getMonth() === month.getMonth();
                const selected = selectedDay === key;
                const today = key === dateKey(new Date());
                return (
                  <button
                    aria-label={`${key}${today ? ' 오늘' : ''}${selected ? ' 선택됨' : ''} 일정 ${dayEvents.length}개`}
                    aria-pressed={selected}
                    aria-current={today ? 'date' : undefined}
                    className={`relative flex min-h-20 min-w-0 flex-col items-start border-r border-b border-default-separator p-1.5 text-left transition sm:min-h-28 sm:p-2 ${selected ? 'bg-default-primary-soft' : currentMonth ? 'bg-default-surface hover:bg-default-fill' : 'bg-default-fill/45 hover:bg-default-fill'}`}
                    key={key}
                    type="button"
                    onClick={() => { setSelectedDay(key); setSharedSelectedDay?.(key); }}
                  >
                    {selected ? <span aria-hidden="true" className="pointer-events-none absolute inset-0 border-2 border-default-primary" /> : null}
                    <span className={`text-sm ${selected ? 'font-bold text-default-label' : `font-medium ${dayToneClass(day.getDay())} ${currentMonth ? '' : 'opacity-60'}`} ${today ? 'underline decoration-2 underline-offset-4' : ''}`}>{day.getDate()}</span>
                    {dayEvents.length > 0 ? (
                      <>
                        <span aria-hidden="true" className="bg-default-primary-soft text-default-label mt-2 inline-flex min-w-6 items-center justify-center px-1 py-0.5 text-xs font-semibold sm:hidden">{dayEvents.length}</span>
                        <span aria-hidden="true" className="mt-2 hidden w-full min-w-0 space-y-1 sm:block">
                          {dayEvents.slice(0, 2).map((event) => <span className="bg-default-fill text-default-label block truncate border-l-2 border-default-primary px-1.5 py-1 text-xs font-medium" key={event.id}>{formatTime(event.dtStart)} · {event.title ?? '제목 없는 일정'}</span>)}
                          {dayEvents.length > 2 ? <span className="text-default-secondary-label block px-1 text-xs font-semibold">+{dayEvents.length - 2}개 더</span> : null}
                        </span>
                      </>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
          <aside className="border-default-separator border-t lg:border-t-0 lg:border-l">
            <div className="border-default-separator border-b px-4 py-4 sm:px-5">
              <p className="text-default-tertiary-label text-[0.65rem] font-semibold tracking-[0.16em] uppercase">선택한 날짜 · Selected day</p>
              <h3 className="text-default-label mt-1 text-base font-semibold">{formatSelectedDate(selectedDate)}</h3>
              {!loading ? <p className="text-default-secondary-label mt-1 text-xs">일정 {selectedEvents.length}개</p> : null}
            </div>
            {loading ? <p role="status" className="text-default-secondary-label px-4 py-10 text-center text-sm sm:px-5">일정을 불러오는 중입니다.</p> : selectedEvents.length > 0 ? <div className="divide-y divide-default-separator">{selectedEvents.map((event) => <EventRow event={event} key={event.id} />)}</div> : <p className="text-default-tertiary-label px-4 py-10 text-center text-sm sm:px-5">선택한 날짜에 일정이 없습니다.</p>}
          </aside>
        </div>
      ) : null}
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
