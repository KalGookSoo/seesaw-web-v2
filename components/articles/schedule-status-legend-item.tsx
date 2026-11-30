'use client';

import { useState } from 'react';
import {
  autoUpdate,
  flip,
  FloatingPortal,
  offset,
  shift,
  useClick,
  useDismiss,
  useFloating,
  useFocus,
  useHover,
  useInteractions,
  useRole
} from '@floating-ui/react';

import { scheduleStatusStyles } from '@/lib/schedule-status';

type LegendStatus = 'ended' | 'ongoing' | 'soon' | 'upcoming';

const descriptions: Record<LegendStatus, string> = {
  ended: '시작·종료 시간이 유효하고 현재 시각이 종료 시각 이상인 일정입니다.',
  ongoing:
    '시작·종료 시간이 유효하고 현재 시각이 시작 시각 이상, 종료 시각 미만인 일정입니다.',
  soon: '아직 시작하지 않았고 시작까지 24시간 이하 남은 일정입니다.',
  upcoming: '시작까지 24시간을 초과하여 남은 일정입니다.'
};

export function ScheduleStatusLegendItem({
  status
}: Readonly<{ status: LegendStatus }>) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'bottom',
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })]
  });
  const hover = useHover(context, {
    mouseOnly: true,
    move: false,
    delay: { close: 100 }
  });
  const focus = useFocus(context);
  const click = useClick(context, { toggle: false });
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: 'tooltip' });
  const { getReferenceProps, getFloatingProps } = useInteractions([
    hover,
    focus,
    click,
    dismiss,
    role
  ]);

  return (
    <>
      <button
        ref={refs.setReference}
        type="button"
        className="focus-visible:outline-default-primary inline-flex items-center gap-1.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2"
        {...getReferenceProps()}
      >
        <span
          aria-hidden="true"
          className="size-2.5"
          style={{ backgroundColor: scheduleStatusStyles[status].color }}
        />
        {scheduleStatusStyles[status].label}
      </button>
      {open ? (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            className="border-default-separator bg-default-surface text-default-label z-50 max-w-[min(18rem,calc(100vw-1rem))] border px-3 py-2 text-xs leading-relaxed shadow-lg"
            {...getFloatingProps()}
          >
            {descriptions[status]}
          </div>
        </FloatingPortal>
      ) : null}
    </>
  );
}
