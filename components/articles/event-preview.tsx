'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { formatEventLocation } from '@/lib/event-location';
import { eventTime } from '@/lib/schedule-insights';
import { scheduleStatus, scheduleStatusStyles } from '@/lib/schedule-status';
import type { VEventResponse } from '@/types/event';

function eventDetails(event: VEventResponse): string {
  const format = (value: string | null | undefined) => {
    const time = eventTime(value, event.tzid);
    return time === null ? null : new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(time);
  };
  const start = format(event.dtStart);
  const end = format(event.dtEnd);
  return [start ? `${start} – ${end ?? '종료 시간 미정'}` : '시간 확인 불가', event.statusDescription].filter(Boolean).join(' · ');
}

export function EventPreview({ event, now, details, children }: Readonly<{ event: VEventResponse; now: number; details?: string; children: ReactElement }>) {
  const [open, setOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = () => { if (closeTimer.current !== null) clearTimeout(closeTimer.current); };
  const closeLater = () => { cancelClose(); closeTimer.current = setTimeout(() => setOpen(false), 180); };
  useEffect(() => () => cancelClose(), []);
  const location = formatEventLocation(event.location, event.locationDetail);
  return <Popover.Root open={open} onOpenChange={setOpen}>
    <Popover.Trigger asChild onPointerEnter={(e) => { if (e.pointerType === 'mouse') { cancelClose(); setOpen(true); } }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeLater(); }}>
      {children}
    </Popover.Trigger>
    <Popover.Portal><Popover.Content sideOffset={8} collisionPadding={12} onOpenAutoFocus={(e) => e.preventDefault()} onPointerEnter={cancelClose} onPointerLeave={(e) => { if (e.pointerType === 'mouse') closeLater(); }} className="z-50 w-72 max-w-[calc(100vw-2rem)] border border-default-separator bg-default-surface p-4 text-default-label shadow-lg">
      <p className="break-words font-semibold">{event.title ?? '제목 없는 일정'}</p>
      <p className="mt-2 text-sm font-semibold" style={{ color: scheduleStatusStyles[scheduleStatus(event, now)].color }}>{scheduleStatusStyles[scheduleStatus(event, now)].label}</p>
      <p className="mt-2 text-sm text-default-secondary-label">{details ?? eventDetails(event)}</p>
      {location ? <p className="mt-2 break-words text-sm text-default-secondary-label">{location}</p> : null}
      {event.articleId ? <Link className="mt-3 inline-block min-h-11 py-3 text-sm font-semibold text-default-primary underline" href={`/articles/${encodeURIComponent(event.articleId)}`}>일정 상세 보기 ↗</Link> : null}
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}
