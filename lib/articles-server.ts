import type { ArticleResponse, SearchArticleDetailRequest } from '@/types/article';
import type { PagedModel } from '@/types/common';
import type { ArticleDetailFetchResult, SearchArticlesParams } from '@/lib/articles';
import { serverApiFetch } from '@/lib/server-api-fetch';

function appendOptional(
  params: URLSearchParams,
  name: string,
  value: string | number | null | undefined
) {
  if (value !== null && value !== undefined && String(value).trim()) {
    params.set(name, String(value));
  }
}

function assertOk(response: Response, message: string): void {
  if (!response.ok) {
    throw new Error(`${message} status=${response.status}`);
  }
}

export async function fetchArticles(
  search: SearchArticlesParams
): Promise<PagedModel<ArticleResponse>> {
  const params = new URLSearchParams();
  appendOptional(params, 'categoryId', search.categoryId);
  appendOptional(params, 'categoryType', search.categoryType);
  appendOptional(params, 'keyField', search.keyField);
  appendOptional(params, 'keyWord', search.keyWord);
  appendOptional(params, 'page', search.page ?? 0);
  appendOptional(
    params,
    'size',
    search.size ?? (search.viewType === 'CARD' ? 9 : 8)
  );
  params.append('sort', 'article.createdDate,desc');

  const response = await serverApiFetch(
    `/articles?${params.toString()}`,
    {
      headers: {
        Accept: 'application/json'
      },
      next: {
        revalidate: 0
      }
    }
  );

  assertOk(response, '게시글 목록을 조회할 수 없습니다.');
  return response.json();
}

const HOME_ARTICLES_TIMEOUT_MS = 1500;
const HOME_PLAIN_CONTENT_LENGTH = 300;

/**
 * 홈의 게시판 구역에 처음부터 표시할 최근 글을 조회한다.
 * 실패하거나 제한 시간을 넘기면 null을 반환하고, 화면은 브라우저에서 다시 조회한다.
 */
export async function fetchHomeArticles(
  categoryId: string
): Promise<ArticleResponse[] | null> {
  const params = new URLSearchParams({
    categoryId,
    categoryType: 'BOARD',
    page: '0',
    size: '5',
    sort: 'article.createdDate,desc'
  });

  try {
    const response = await serverApiFetch(`/articles?${params.toString()}`, {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(HOME_ARTICLES_TIMEOUT_MS)
    });
    assertOk(response, '최근 게시글을 조회할 수 없습니다.');
    const page = (await response.json()) as PagedModel<ArticleResponse>;
    return page.content.map(toHomeArticle);
  } catch (error) {
    console.error(`홈 최근 게시글 조회 실패. categoryId=${categoryId}`, error);
    return null;
  }
}

// 본문 전체가 HTML에 실리지 않도록 홈 카드에 필요한 값만 남긴다.
function toHomeArticle(article: ArticleResponse): ArticleResponse {
  const plainContent =
    article.plainContent ?? (article.content ?? '').replace(/<[^>]*>/g, '');
  const thumbnail = article.inlineImages?.find((image) => Boolean(image.id));

  return {
    id: article.id,
    url: article.url,
    title: article.title,
    plainContent: plainContent
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, HOME_PLAIN_CONTENT_LENGTH),
    inlineImages: thumbnail ? [thumbnail] : [],
    maskedAuthor: article.maskedAuthor ?? article.createdBy,
    createdDate: article.createdDate
  };
}

export async function fetchFixedArticles(
  categoryId: string
): Promise<ArticleResponse[]> {
  const params = new URLSearchParams({ categoryId });
  const response = await serverApiFetch(
    `/articles/fixed?${params.toString()}`,
    {
      headers: {
        Accept: 'application/json'
      },
      next: {
        revalidate: 0
      }
    }
  );

  assertOk(response, '고정 게시글을 조회할 수 없습니다.');
  return response.json();
}

export async function fetchStaticContentArticles(
  categoryId: string
): Promise<ArticleResponse[]> {
  const params = new URLSearchParams({ categoryId });
  const response = await serverApiFetch(
    `/articles/static-content?${params.toString()}`,
    {
      headers: {
        Accept: 'application/json'
      },
      next: {
        revalidate: 0
      }
    }
  );

  assertOk(response, '정적 콘텐츠를 조회할 수 없습니다.');
  return response.json();
}

export async function fetchArticleDetail(
  id: string,
  search: SearchArticleDetailRequest
): Promise<ArticleDetailFetchResult> {
  const params = new URLSearchParams();
  appendOptional(params, 'categoryId', search.categoryId);
  appendOptional(params, 'categoryType', search.categoryType);
  appendOptional(params, 'keyField', search.keyField);
  appendOptional(params, 'keyWord', search.keyWord);

  const response = await serverApiFetch(
    `/articles/${encodeURIComponent(id)}?${params.toString()}`,
    {
      headers: {
        Accept: 'application/json'
      },
      cache: 'no-store'
    }
  );

  if (!response.ok) {
    let message = '';

    try {
      const body = (await response.json()) as { message?: unknown };
      if (typeof body.message === 'string') {
        message = body.message;
      }
    } catch {
      message = '';
    }

    return {
      ok: false,
      status: response.status,
      message: message || '게시글 상세 정보를 조회할 수 없습니다.'
    };
  }

  return {
    ok: true,
    status: 200,
    data: await response.json()
  };
}
