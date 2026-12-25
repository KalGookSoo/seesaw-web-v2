'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import type { CurrentSiteContextModel, SiteContextModel } from '@/types/site-context';

type ArticleCategory = Readonly<{ pathname: string; categoryId: string | null }>;

function isArticleDetailPath(pathname: string): boolean {
  return /^\/articles\/[^/]+$/.test(pathname) && pathname !== '/articles/new';
}

const SiteContext = createContext<CurrentSiteContextModel | null>(null);

export function SiteContextProvider({
  children,
  siteContext
}: Readonly<{
  children: React.ReactNode;
  siteContext: SiteContextModel;
}>) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // 상세 URL에는 categoryId가 없으므로 상세 페이지가 조회한 글의 카테고리를 전달받는다.
  const [articleCategory, setArticleCategory] = useState<ArticleCategory | null>(null);
  const registerArticleCategory = useCallback((articlePathname: string, articleCategoryId: string | null) => {
    setArticleCategory({ pathname: articlePathname, categoryId: articleCategoryId });
  }, []);
  const registeredCategoryId = articleCategory?.pathname === pathname ? articleCategory.categoryId : undefined;
  const categoryId = registeredCategoryId ?? searchParams.get('categoryId');
  const isCategoryPending = !categoryId && registeredCategoryId === undefined && isArticleDetailPath(pathname);
  const currentCategory = isCategoryPending
    ? undefined
    : categoryId
      ? (siteContext.ALL_CATEGORIES[categoryId] ?? null)
      : null;
  // 카테고리를 알 수 없는 오류 화면에서 목록으로 돌아갈 때 쓰도록 마지막으로 머문 카테고리를 기억한다.
  const [lastCategory, setLastCategory] = useState<CurrentSiteContextModel['LAST_CATEGORY']>(null);
  if (currentCategory && currentCategory !== lastCategory) {
    setLastCategory(currentCategory);
  }
  const value = useMemo<CurrentSiteContextModel>(
    () => ({
      ...siteContext,
      CURRENT_CATEGORY: currentCategory,
      LAST_CATEGORY: currentCategory ?? lastCategory,
      registerArticleCategory
    }),
    [currentCategory, lastCategory, registerArticleCategory, siteContext]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSiteContext(): CurrentSiteContextModel {
  const siteContext = useContext(SiteContext);
  if (!siteContext) {
    throw new Error('SiteContextProvider 내부에서만 useSiteContext를 사용할 수 있습니다.');
  }
  return siteContext;
}
