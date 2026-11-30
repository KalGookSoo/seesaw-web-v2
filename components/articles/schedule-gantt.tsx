'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { formatEventLocation } from '@/lib/event-location';
import { ScheduleGantt } from '@/lib/schedule-gantt';
import { dateKey } from '@/lib/schedule-calendar';
import { eventTime } from '@/lib/schedule-insights';
import type { VEventResponse } from '@/types/event';

const format = (time: number) => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(time);

type Props = Readonly<{ days: Date[]; events: readonly VEventResponse[]; loading: boolean; period: 'day' | 'week'; onPeriodChange: (period: 'day' | 'week') => void }>;


function EventPreview({ event, details, left, width }: Readonly<{ event: VEventResponse; details: string; left: number; width: number }>) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => { if (closeTimer.current !== null) clearTimeout(closeTimer.current); };
  const closeLater = () => { cancelClose(); closeTimer.current = setTimeout(() => setOpen(false), 180); };
  useEffect(() => () => cancelClose(), []);
  const location = formatEventLocation(event.location, event.locationDetail);
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger asChild>
      <button type="button" aria-label={`${event.title ?? '제목 없는 일정'} 미리보기`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') { cancelClose(); setOpen(true); } }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeLater(); }} className="absolute top-2 z-20 h-11 min-w-11 -translate-x-1/2 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-default-label" style={{ left: `clamp(1.375rem, ${left + width / 2}%, calc(100% - 1.375rem))`, width: `${width}%` }} />
    </Popover.Trigger>
    <Popover.Portal><Popover.Content sideOffset={8} collisionPadding={12} onOpenAutoFocus={(e) => e.preventDefault()} onPointerEnter={cancelClose} onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeLater(); }} className="z-50 w-72 max-w-[calc(100vw-2rem)] border border-default-separator bg-default-surface p-4 text-default-label shadow-lg">
      <p className="break-words font-semibold">{event.title ?? '제목 없는 일정'}</p>
      <p className="mt-2 text-sm text-default-secondary-label">{details}</p>
      {location ? <p className="mt-2 break-words text-sm text-default-secondary-label">{location}</p> : null}
      {event.articleId ? <Link className="mt-3 inline-block min-h-11 py-3 text-sm font-semibold text-default-primary underline" href={`/articles/${encodeURIComponent(event.articleId)}`}>일정 상세 보기 ↗</Link> : null}
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}

export function ScheduleGanttView({ days, events, loading, period, onPeriodChange }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    const refresh = () => setNow(Date.now());
    document.addEventListener('visibilitychange', refresh);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  const start = eventTime(`${dateKey(days[0])}T00:00:00`, 'Asia/Seoul')!;
  const chart = useMemo(() => new ScheduleGantt(start, start + days.length * 86400000), [start, days.length]);
  const { rows, unavailable } = useMemo(() => chart.layout(events), [chart, events]);
  const nowPosition = chart.now(now);
  const ticks = period === 'day' ? Array.from({ length: 7 }, (_, i) => ({ position: i / 6 * 100, label: `${String(i * 4).padStart(2, '0')}:00` })) : days.map((day, i) => ({ position: i / 7 * 100, label: `${day.getMonth() + 1}.${day.getDate()} ${['일', '월', '화', '수', '목', '금', '토'][day.getDay()]}` }));
  return <section className="p-4 sm:p-5" aria-label="일정 간트 차트">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-default-primary text-xs font-semibold tracking-widest">TIMELINE · 간트</p><p className="text-default-secondary-label mt-1 text-xs">한국 시간 · 일정의 시작과 종료를 비교합니다.</p></div>
      <div className="flex border border-default-separator" role="group" aria-label="간트 표시 기간">
        {([['day', '일간'], ['week', '주간']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={period === value} onClick={() => onPeriodChange(value)} className={`min-h-11 px-4 text-sm transition-colors ${period === value ? 'bg-default-primary-soft text-default-label font-semibold' : 'text-default-secondary-label hover:bg-default-fill'}`}>{label}</button>)}
      </div>
    </div>
    {loading ? <p role="status" className="py-10 text-center text-sm text-default-secondary-label">일정을 불러오는 중입니다.</p> : <>
      {rows.length || nowPosition !== null ? <div className="overflow-x-auto" tabIndex={0} aria-label="간트 시간표 가로 스크롤 영역">
        <div className="min-w-[44rem]">
          <div className="grid grid-cols-[12rem_minmax(0,1fr)] border-b border-default-separator">
            <span className="pb-3 text-xs text-default-secondary-label">일정 · {rows.length}개</span>
            <div className="relative h-8 border-l border-default-separator">{ticks.map((tick, index) => <span key={index} className={`absolute top-0 whitespace-nowrap text-xs text-default-secondary-label ${tick.position === 100 ? '-translate-x-full' : 'translate-x-1'}`} style={{ left: `${tick.position}%` }}>{tick.label}</span>)}</div>
          </div>
          {rows.map(({ event, start: eventStart, end, left, width, continuesBefore, continuesAfter }) => {
            const details = `${format(eventStart)} – ${end === null ? '종료 시간 미정' : format(end)}${event.statusDescription ? ` · ${event.statusDescription}` : ''}`;
            return <div key={event.id} className="grid grid-cols-[12rem_minmax(0,1fr)] border-b border-default-separator">
              <div className="min-w-0 py-3 pr-3"><p className="break-words text-sm font-semibold text-default-label">{event.articleId ? <Link className="hover:underline focus-visible:outline-2" href={`/articles/${encodeURIComponent(event.articleId)}`}>{event.title ?? '제목 없는 일정'} ↗</Link> : event.title ?? '제목 없는 일정'}</p><p className="mt-1 text-xs text-default-secondary-label">{details}</p></div>
              <div className="relative min-h-16 border-l border-default-separator bg-default-fill/30" aria-label={`${event.title ?? '제목 없는 일정'}: ${details}`}>
                {ticks.filter((tick) => tick.position < 100).map((tick, i) => <span key={i} aria-hidden="true" className="absolute inset-y-0 border-l border-default-separator/50" style={{ left: `${tick.position}%` }} />)}
                {nowPosition !== null ? <span aria-hidden="true" className="absolute inset-y-0 z-10 border-l-2 border-default-primary" style={{ left: `${nowPosition}%` }} /> : null}
                <span aria-hidden="true" className={`absolute top-5 h-6 bg-default-primary ${end === null ? 'w-2 rounded-full' : 'min-w-1'}`} style={{ left: `${left}%`, ...(end === null ? {} : { width: `${width}%` }) }} />
                <EventPreview event={event} details={details} left={left} width={width} />
                {continuesBefore ? <span className="absolute left-0 top-5 text-xs text-white" aria-hidden="true">◀</span> : null}{continuesAfter ? <span className="absolute right-0 top-5 text-xs text-white" aria-hidden="true">▶</span> : null}
              </div>
            </div>;
          })}
          {!rows.length ? <div className="grid grid-cols-[12rem_minmax(0,1fr)] border-b border-default-separator"><p className="py-5 text-sm text-default-secondary-label">이 기간에 일정이 없습니다.</p><div className="relative border-l border-default-separator">{nowPosition !== null ? <span aria-hidden="true" className="absolute inset-y-0 border-l-2 border-default-primary" style={{ left: `${nowPosition}%` }} /> : null}</div></div> : null}
          {nowPosition !== null ? <p className="mt-2 text-xs font-semibold text-default-primary">│ 현재 {format(now)}</p> : null}
        </div>
      </div> : <p className="py-10 text-center text-sm text-default-secondary-label">이 기간에 표시할 일정이 없습니다.</p>}
      {unavailable.length ? <div className="mt-4 border-t border-default-separator pt-4 text-sm text-default-secondary-label"><p>시간대 또는 시작 시각을 확인할 수 없는 일정 {unavailable.length}개</p><ul className="mt-2 space-y-1">{unavailable.map((event) => <li key={event.id}>{event.articleId ? <Link className="underline" href={`/articles/${encodeURIComponent(event.articleId)}`}>{event.title ?? '제목 없는 일정'}</Link> : event.title ?? '제목 없는 일정'}</li>)}</ul></div> : null}
    </>}
  </section>;
}
