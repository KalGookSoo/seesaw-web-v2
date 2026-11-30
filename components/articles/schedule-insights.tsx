'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import type { VEventResponse } from '@/types/event';
import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';
import { currentAndUpcoming, eventTime, insightRange, overlappingEvents, seoulDateTime, weekSummary } from '@/lib/schedule-insights';
import { formatEventLocation } from '@/lib/event-location';

function label(epoch: number, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', ...options }).format(new Date(epoch));
}

export function ScheduleInsights({ categoryId, visibleEvents, visibleStart, visibleEnd, visibleLoading, visibleError, filtered }: Readonly<{
  categoryId: string;
  visibleEvents: readonly VEventResponse[];
  visibleStart: string;
  visibleEnd: string;
  visibleLoading: boolean;
  visibleError: string | null;
  filtered: boolean;
}>) {
  const [now, setNow] = useState(() => new Date());
  const [events, setEvents] = useState<readonly VEventResponse[]>([]);
  const [state, setState] = useState<'loading' | 'success' | 'error'>('loading');
  const range = insightRange(now);
  const reuseVisible = !filtered && visibleStart <= seoulDateTime(range.start) && visibleEnd >= seoulDateTime(range.end);

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);

  useEffect(() => {
    if (reuseVisible) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ categoryId, start: seoulDateTime(range.start), end: seoulDateTime(range.end) });
    setState('loading');
    fetch(`${APPLICATION_API_BASE_URL}/events?${params}`, { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then((response) => { if (!response.ok) throw new Error('일정을 불러오지 못했습니다.'); return response.json() as Promise<VEventResponse[]>; })
      .then((data) => { if (!controller.signal.aborted) { setEvents(data); setState('success'); } })
      .catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [categoryId, range.start, range.end, reuseVisible]);

  const source = reuseVisible ? visibleEvents : events;
  const displayState = reuseVisible ? visibleLoading ? 'loading' : visibleError ? 'error' : 'success' : state;
  const summary = useMemo(() => weekSummary(source, now), [source, now]);
  const current = useMemo(() => currentAndUpcoming(source, now), [source, now]);
  const overlaps = useMemo(() => overlappingEvents(source, range.start, range.end), [source, range.start, range.end]);
  return (
    <section aria-label="이번 주 일정 브리핑" className="border-default-separator border-b">
      {displayState === 'loading' ? <p role="status" className="text-default-secondary-label px-4 py-4 text-sm sm:px-6">이번 주 일정을 불러오는 중입니다.</p> : displayState === 'error' ? <p role="alert" className="text-default-red px-4 py-4 text-sm sm:px-6">이번 주 일정을 불러오지 못했습니다.</p> : <details className="group/briefing">
        <summary className="briefing-summary flex min-h-16 cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 sm:px-6">
          <span className="text-default-primary text-[0.65rem] font-bold tracking-[0.16em] uppercase">This week</span>
          <span className="text-default-label text-sm font-semibold">이번 주 {summary.week.length}개 일정</span>
          <span className="text-default-secondary-label min-w-0 flex-1 truncate text-sm">{current.ongoing.length ? `지금 진행 중 · ${current.ongoing[0].title ?? '제목 없는 일정'}` : summary.next ? `다음 일정 · ${summary.next.title ?? '제목 없는 일정'}` : '이번 주에 남은 일정이 없습니다.'}</span>
          {overlaps.length > 0 ? <span className="text-default-red text-xs font-semibold">겹침 {overlaps.length}건</span> : null}
          <span className="text-default-secondary-label text-xs font-semibold"><span className="group-open/briefing:hidden">자세히 보기 ↓</span><span className="hidden group-open/briefing:inline">접기 ↑</span></span>
        </summary>
        <div className="border-default-separator border-t px-4 pb-5 pt-4 sm:px-6">
        <p className="text-default-secondary-label text-xs">{label(summary.start, { month: 'long', day: 'numeric' })} – {label(summary.end - 1, { month: 'long', day: 'numeric' })} · 한국 시간 · 현재 카테고리</p>
        <ul className="mt-4 grid grid-cols-7 gap-1" aria-label="요일별 일정 수">
          {summary.days.map((day) => <li key={day.start} className="bg-default-fill px-1 py-2 text-center text-xs"><span className="block text-default-secondary-label">{label(day.start, { weekday: 'short' })}</span><strong className="mt-1 block">{day.count}개</strong></li>)}
        </ul>
        <div className="border-default-separator mt-5 border-t pt-4">
          <h4 className="text-default-label text-sm font-semibold">지금 진행 중 / 24시간 이내 시작</h4>
          {current.ongoing.length === 0 ? <p className="text-default-secondary-label mt-2 text-sm">지금 진행 중인 일정이 없습니다.</p> : <ul className="mt-2 space-y-2">
            {current.ongoing.map((event) => <li key={event.id} className="text-default-label text-sm"><strong>진행 중</strong> · {event.title ?? '제목 없는 일정'} · {Math.ceil((eventTime(event.dtEnd, event.tzid)! - now.getTime()) / 60_000)}분 후 종료{event.articleId ? <> · <Link className="underline" href={`/articles/${encodeURIComponent(event.articleId)}`}>상세 보기</Link></> : null}</li>)}
          </ul>}
        </div>
        <div className="border-default-separator mt-5 border-t pt-4">
          <h4 className="text-default-label text-sm font-semibold">예정된 일정 · 앞으로 24시간</h4>
          {current.upcoming.length === 0 ? <p className="text-default-secondary-label mt-2 text-sm">현재 카테고리에서 24시간 이내 시작하는 일정이 없습니다.</p> : <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {current.upcoming.map((event) => {
              const start = eventTime(event.dtStart, event.tzid)!;
              const end = eventTime(event.dtEnd, event.tzid);
              const location = formatEventLocation(event.location, event.locationDetail);
              return <article key={event.id} className="border-default-separator bg-default-surface min-w-0 border p-4">
                <h5 className="text-default-label break-words text-sm font-semibold">{event.title ?? '제목 없는 일정'}</h5>
                <p className="text-default-primary mt-1 text-xs font-semibold">{Math.ceil((start - now.getTime()) / 60_000)}분 후 시작</p>
                <p className="text-default-secondary-label mt-2 text-sm">{label(start, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}{end !== null && end > start ? ` – ${label(end, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` : ' · 종료 시간 미정'}</p>
                <p className="text-default-secondary-label mt-1 break-words text-sm">장소: {location || '미정'}</p>
                <p className="text-default-secondary-label mt-1 text-xs">상태: {event.statusDescription || (event.status === 'TENTATIVE' ? '예정' : event.status === 'CONFIRMED' ? '확정' : '미정')}</p>
                {event.articleId ? <Link href={`/articles/${encodeURIComponent(event.articleId)}`} className="text-default-primary mt-3 inline-block text-sm font-semibold underline">일정 자세히 보기</Link> : null}
              </article>;
            })}
          </div>}
        </div>
        {overlaps.length > 0 ? <div className="border-default-separator mt-5 border-t pt-4">
          <h4 className="text-default-label text-sm font-semibold">시간이 겹치는 일정</h4>
          <p className="text-default-secondary-label mt-1 text-xs">현재 카테고리 · 조회 범위 {label(range.start, { year: 'numeric', month: 'numeric', day: 'numeric' })} – {label(range.end - 1, { year: 'numeric', month: 'numeric', day: 'numeric' })} · 한국 시간</p>
          <ul className="mt-3 space-y-2">
            {overlaps.map(({ first, second }) => <li key={`${first.id}:${second.id}`} className="border-default-separator border p-3 text-sm">
              {[first, second].map((event) => <div key={event.id} className="text-default-label break-words py-1"><span className="text-default-secondary-label">{label(eventTime(event.dtStart, event.tzid)!, { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span> · {event.articleId ? <Link className="underline" href={`/articles/${encodeURIComponent(event.articleId)}`}>{event.title ?? '제목 없는 일정'}</Link> : event.title ?? '제목 없는 일정'}</div>)}
            </li>)}
          </ul>
          <p className="text-default-tertiary-label mt-2 text-xs">종료 시간이 없거나 잘못된 일정은 비교하지 않습니다.</p>
        </div> : null}
        <p className="text-default-tertiary-label mt-3 text-xs">취소·반복 일정과 한국 이외 시간대 일정은 제외됩니다.</p>
        </div>
      </details>}
    </section>
  );
}
