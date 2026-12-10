import type {
  ArticleDetailResponse,
  ArticleResponse,
  CreateArticleRequest,
  SearchArticleDetailRequest,
  UpdateArticleRequest
} from '@/types/article';
import { authorizedFetch } from '@/lib/api-fetch';

export type ArticleViewType = 'TABLE' | 'CARD';
export type ScheduleViewType = 'CALENDAR' | 'TABLE' | 'CARD';

export type SearchArticlesParams = Readonly<{
  categoryId: string;
  categoryType?: string;
  viewType?: ArticleViewType;
  scheduleView?: ScheduleViewType;
  keyField?: string;
  keyWord?: string;
  page?: number;
  size?: number;
}>;

export type ArticleDetailFetchResult =
  | Readonly<{
      ok: true;
      status: 200;
      data: ArticleDetailResponse;
    }>
  | Readonly<{
      ok: false;
      status: number;
      message: string;
    }>;

export function toArticleDetailHref(
  id: string,
  search: SearchArticleDetailRequest
): string {
  return `/articles/${encodeURIComponent(id)}`;
}

export function toArticleHref(article: ArticleResponse): string {
  return `/articles/${article.id}`;
}

export type ArticleFieldError = Readonly<{
  field: string;
  message: string;
}>;

export type ArticleMutationSuccess = Readonly<{ ok: true }>;

export type ArticleMutationFailure = Readonly<{
  ok: false;
  status: number;
  message: string;
  errors: ArticleFieldError[];
}>;

export type ArticleMutationResult =
  | ArticleMutationSuccess
  | ArticleMutationFailure;

function buildArticleFormData(
  command: CreateArticleRequest | UpdateArticleRequest
): FormData {
  const formData = new FormData();
  formData.set('categoryId', command.categoryId);
  formData.set('type', command.type);
  formData.set('title', command.title);
  formData.set('content', command.content);
  formData.set('fixed', String(command.fixed ?? false));
  (command.multipartFiles ?? []).forEach((file) =>
    formData.append('multipartFiles', file)
  );
  (command.inlineImages ?? []).forEach((file) =>
    formData.append('inlineImages', file)
  );
  (command.inlineVideos ?? []).forEach((file) =>
    formData.append('inlineVideos', file)
  );
  return formData;
}

async function toMutationResult(
  response: Response
): Promise<ArticleMutationResult> {
  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 422) {
    const body = (await response.json().catch(() => null)) as {
      errors?: ArticleFieldError[];
    } | null;
    return {
      ok: false,
      status: 422,
      message: '입력값을 확인해주세요.',
      errors: body?.errors ?? []
    };
  }

  const text = await response.text().catch(() => '');
  return {
    ok: false,
    status: response.status,
    message: text || '요청을 처리할 수 없습니다.',
    errors: []
  };
}

export async function createArticle(
  command: CreateArticleRequest
): Promise<ArticleMutationResult> {
  const response = await authorizedFetch(`/api/articles`, {
    method: 'POST',
    body: buildArticleFormData(command)
  });

  return toMutationResult(response);
}

export async function updateArticle(
  id: string,
  command: UpdateArticleRequest
): Promise<ArticleMutationResult> {
  const response = await authorizedFetch(
    `/api/articles/${encodeURIComponent(id)}`,
    {
      method: 'POST',
      body: buildArticleFormData(command)
    }
  );

  return toMutationResult(response);
}
