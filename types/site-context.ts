import type { CategoryResponse } from '@/types/category';
import type { SiteResponse } from '@/types/site';

export type SiteContextModel = Readonly<{
  SITE_CONTEXT: SiteResponse;
  ALL_CATEGORIES: Readonly<Record<string, CategoryResponse>>;
  NESTED_CATEGORIES: readonly CategoryResponse[];
}>;

export type CurrentSiteContextModel = SiteContextModel &
  Readonly<{
    /** null은 카테고리가 없는 페이지, undefined는 글의 카테고리를 아직 전달받지 못한 상세 페이지다. */
    CURRENT_CATEGORY: CategoryResponse | null | undefined;
    LAST_CATEGORY: CategoryResponse | null;
    registerArticleCategory: (pathname: string, categoryId: string | null) => void;
  }>;
