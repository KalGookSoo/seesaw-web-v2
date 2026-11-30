'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';

import { useCategoryCreatePermission } from '@/hooks/use-category-create-permission';
import { useScheduleSelection } from '@/components/articles/schedule-selection-context';

export function ArticleListActions({
  categoryId,
  categoryType,
  className,
  useSelectedDay = false
}: Readonly<{ categoryId: string; categoryType: string; className: string; useSelectedDay?: boolean }>) {
  const { canCreate } = useCategoryCreatePermission(categoryId);
  const selection = useScheduleSelection();
  const params = new URLSearchParams({ categoryId, categoryType });
  if (useSelectedDay && categoryType === 'SCHEDULE' && selection?.selectedDay) {
    params.set('date', selection.selectedDay);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {canCreate ? (
        <Link
          className={`${className} bg-default-primary text-default-primary-contrast hover:bg-default-primary-muted font-semibold`}
          href={`/articles/new?${params}`}
        >
          <Pencil className="size-4" />
          글쓰기
        </Link>
      ) : null}
    </div>
  );
}
