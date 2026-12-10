'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { useSiteContext } from '@/app/site-context-provider';

/**
 * 게시글 목록으로 돌아가는 링크.
 * href를 모르면 클라이언트가 마지막으로 머문 카테고리 목록으로, 그마저 없으면 홈으로 보낸다.
 */
export function ArticleListLink({
  children,
  className,
  href
}: Readonly<{
  children: ReactNode;
  className?: string;
  href: string | null;
}>) {
  const { LAST_CATEGORY } = useSiteContext();
  const resolvedHref =
    href ??
    (LAST_CATEGORY
      ? `/articles?categoryId=${encodeURIComponent(LAST_CATEGORY.id)}`
      : '/');

  return (
    <Link className={className} href={resolvedHref}>
      {children}
    </Link>
  );
}
