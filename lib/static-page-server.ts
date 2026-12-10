import type { PublishedStaticPage } from '@/lib/static-page';
import { serverApiFetch } from '@/lib/server-api-fetch';

/** 카테고리에 연결된 게시 정적 페이지를 조회한다. 연결이 없거나 게시 전이면 null */
export async function fetchCategoryStaticPage(categoryId: string): Promise<PublishedStaticPage | null> {
  const response = await serverApiFetch(`/categories/${encodeURIComponent(categoryId)}/static-page`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('정적 페이지를 조회할 수 없습니다.');
  return response.json();
}
