'use client';

import { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';

import { useSiteContext } from '@/app/site-context-provider';

/** 상세 페이지가 조회한 글의 카테고리를 전역 사이드바에 알린다. */
export function ArticleCategoryRegistrar({ categoryId }: Readonly<{ categoryId: string | null }>) {
  const pathname = usePathname();
  const { registerArticleCategory } = useSiteContext();

  useLayoutEffect(() => {
    registerArticleCategory(pathname, categoryId);
  }, [categoryId, pathname, registerArticleCategory]);

  return null;
}
