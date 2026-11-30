import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { decode } from 'entities';

import { APPLICATION_API_BASE_URL } from '@/lib/application-constants';
import { SearchEmptyState, SearchErrorState } from '@/components/search/search-empty-state';
import { SearchHighlight } from '@/components/search/search-highlight';
import { SearchPagination } from '@/components/search/search-pagination';
import { ContentContainer } from '@/components/layout/content-container';
import editorial from '@/app/style-guide/editorial/editorial.module.css';

const PAGE_SIZE = 10;

type SearchScope = 'categories' | 'articles';
type SearchResponse = {
  keyword: string;
  categories?: { id: string; name: string; description?: string | null; url?: string | null }[] | null;
  articles?: { id: string; title: string; preview?: string | null; url?: string | null }[] | null;
  meta?: { page: number; limit: number; categoryTotalCount: number; articleTotalCount: number } | null;
};

function toPlainText(value: string | null | undefined): string {
  if (!value) return '';
  return decode(value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
async function fetchSearch(siteId: string, keyword: string, page: number): Promise<SearchResponse | null> {
  try {
    const query = new URLSearchParams({ siteId, keyword, page: String(page - 1), limit: String(PAGE_SIZE) });
    const response = await fetch(`${APPLICATION_API_BASE_URL}/search?${query.toString()}`, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    return response.ok ? (await response.json() as SearchResponse) : null;
  } catch {
    return null;
  }
}

export async function renderSearchScopePage(scope: SearchScope, siteId: string, keyword: string, page: number) {
  const result = keyword ? await fetchSearch(siteId, keyword, page) : null;
  const items = scope === 'categories' ? result?.categories ?? [] : result?.articles ?? [];
  const totalCount = scope === 'categories' ? result?.meta?.categoryTotalCount ?? 0 : result?.meta?.articleTotalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const title = scope === 'categories' ? '카테고리 전체 검색' : '게시글 전체 검색';

  return (
    <div className={`${editorial.theme} min-h-full`}>
      <ContentContainer className="py-10">
        <main>
        <Link href={`/search?keyword=${encodeURIComponent(keyword)}`} className={`${editorial.label} text-[var(--editorial-ink-muted)] hover:text-[var(--editorial-ink)] inline-flex items-center gap-2 transition`}><ArrowLeft size={16} aria-hidden /> 통합검색으로 돌아가기</Link>
        <header className="mt-8 border-b pb-8" style={{ borderColor: 'var(--editorial-line-soft)' }}><p className={`${editorial.label} text-[var(--editorial-primary)]`}>{scope === 'categories' ? 'Search · Categories' : 'Search · Articles'}</p><h1 className={`${editorial.display} mt-4 text-xl sm:text-3xl`} style={{ lineHeight: 0.95 }}>“{keyword}” {title}</h1><p className={`${editorial.body} mt-4 text-base leading-7 text-[var(--editorial-ink-soft)]`}>전체 {totalCount}건 · 페이지 {page} / {totalPages}</p></header>
        {!keyword ? <div className="py-8"><SearchEmptyState title="검색어를 입력해주세요" description="통합검색으로 돌아가 검색어를 입력하면 결과를 확인할 수 있습니다." /></div> : null}
        {keyword && !result ? <div className="py-8"><SearchErrorState /></div> : null}
        {result && items.length === 0 ? <div className="py-8"><SearchEmptyState title="검색 결과가 없습니다" description="다른 검색어로 다시 시도해보세요." /></div> : null}
        {result && items.length > 0 ? <div className="py-6 sm:py-8">
          <div className="mb-4 flex items-end justify-between border-b pb-3" style={{ borderColor: 'var(--editorial-line-soft)' }}><p className={editorial.label}>{scope === 'categories' ? 'Index · Categories' : 'Archive · Articles'}</p><span className={`${editorial.label} text-[var(--editorial-ink-muted)]`}>{items.length}건 표시</span></div>
          <ul className="border-y" style={{ borderColor: 'var(--editorial-line)' }}>{scope === 'categories' ? items.map((item, index) => <li key={item.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--editorial-line-soft)' }}><Link href={item.url || '#'} className="group block p-5 transition-[background-color,box-shadow,transform] hover:translate-x-0.5 hover:bg-[var(--editorial-surface-muted)] hover:shadow-[inset_3px_0_0_var(--editorial-primary)] sm:p-7" style={{ borderColor: 'var(--editorial-line)' }}><span className={`${editorial.label} text-[var(--editorial-ink-muted)] group-hover:text-[var(--editorial-primary)]`}>{String(index + 1).padStart(2, '0')}</span><span className="mt-6 block text-xl font-black tracking-tight">{item.name || '이름 없는 카테고리'}</span><span className={`${editorial.body} mt-2 block text-sm leading-6 text-[var(--editorial-ink-soft)]`}>{item.description || '카테고리'}</span></Link></li>) : items.map((item, index) => <li key={item.id} className="border-b last:border-b-0" style={{ borderColor: 'var(--editorial-line-soft)' }}><Link href={item.url || '#'} className="group block p-5 transition-[background-color,box-shadow,transform] hover:translate-x-0.5 hover:bg-[var(--editorial-surface-muted)] hover:shadow-[inset_3px_0_0_var(--editorial-primary)] sm:p-7" style={{ borderColor: 'var(--editorial-line)' }}><span className={`${editorial.label} text-[var(--editorial-ink-muted)] group-hover:text-[var(--editorial-primary)]`}>{String(index + 1).padStart(2, '0')}</span><span className="mt-6 block text-xl font-black tracking-tight">{item.title ? <SearchHighlight text={item.title} keyword={keyword} /> : '제목 없는 게시글'}</span><span className={`${editorial.body} mt-2 block line-clamp-3 text-sm leading-7 text-[var(--editorial-ink-soft)]`}>{item.preview ? <SearchHighlight text={toPlainText(item.preview)} keyword={keyword} /> : '본문 미리보기 없음'}</span></Link></li>)}</ul>
          <SearchPagination key={page} scope={scope} keyword={keyword} page={page} totalPages={totalPages} />
        </div> : null}
        </main>
      </ContentContainer>
    </div>
  );
}
