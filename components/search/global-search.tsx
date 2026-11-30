'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, X } from 'lucide-react';
import { autoUpdate, flip, offset, shift, size, useFloating } from '@floating-ui/react';
import { useIsBreakpoint } from '@/hooks/use-is-breakpoint';
import { useSiteContext } from '@/app/site-context-provider';

type SearchCategory = {
  id: string;
  name: string;
  description?: string | null;
  url: string;
};

type SearchArticle = {
  id: string;
  title: string;
  preview?: string | null;
  url: string;
};

type SearchResponse = {
  keyword: string;
  categories?: SearchCategory[] | null;
  articles?: SearchArticle[] | null;
};

function normalizeSearchResponse(response: Partial<SearchResponse> | null | undefined): SearchResponse {
  return {
    keyword: response?.keyword ?? '',
    categories: Array.isArray(response?.categories) ? response.categories : [],
    articles: Array.isArray(response?.articles) ? response.articles : []
  };
}

function buildSearchUrl(siteId: string, keyword: string, limit = 5): string {
  return `/api/search?${new URLSearchParams({ siteId, keyword, limit: String(limit) })}`;
}

export function GlobalSearch() {
  const { SITE_CONTEXT } = useSiteContext();
  const isMobile = useIsBreakpoint('max', 640);
  const { refs, floatingStyles } = useFloating({
    placement: 'bottom-end',
    strategy: 'fixed',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(8),
      flip({ padding: 8 }),
      shift({ padding: 8 }),
      size({
        padding: 8,
        apply({ availableWidth, availableHeight, elements }) {
          elements.floating.style.setProperty('--search-available-width', `${Math.max(0, availableWidth)}px`);
          elements.floating.style.setProperty('--search-available-height', `${Math.max(0, availableHeight)}px`);
        }
      })
    ]
  });
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [composing, setComposing] = useState(false);
  const [panelHeight, setPanelHeight] = useState<number>();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const cacheRef = useRef(new Map<string, { result: SearchResponse; expires: number }>());

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); inputRef.current?.blur(); }
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const updateHeight = () => {
      const viewport = window.visualViewport;
      const top = panelRef.current?.getBoundingClientRect().top;
      if (top !== undefined) setPanelHeight(Math.max(0, (viewport ? viewport.offsetTop + viewport.height : window.innerHeight) - top - 8));
    };
    updateHeight();
    window.visualViewport?.addEventListener('resize', updateHeight);
    window.visualViewport?.addEventListener('scroll', updateHeight);
    window.addEventListener('resize', updateHeight);
    return () => {
      window.visualViewport?.removeEventListener('resize', updateHeight);
      window.visualViewport?.removeEventListener('scroll', updateHeight);
      window.removeEventListener('resize', updateHeight);
    };
  }, [open, keyword]);

  useEffect(() => {
    const normalizedKeyword = keyword.trim();
    setError(false);
    if (!open || composing || Array.from(normalizedKeyword).length < 2 || !SITE_CONTEXT.id) {
      setResult(null);
      setLoading(false);
      return;
    }

    const cacheKey = `${SITE_CONTEXT.id}:${normalizedKeyword}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached && cached.expires > Date.now()) {
      setResult(cached.result);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setResult(null);
    setLoading(true);
    const timer = window.setTimeout(() => {
      fetch(buildSearchUrl(SITE_CONTEXT.id, normalizedKeyword), {
        headers: { Accept: 'application/json' },
        signal: controller.signal
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error('검색 결과를 불러오지 못했습니다.');
          }
          return normalizeSearchResponse(await response.json() as Partial<SearchResponse>);
        })
        .then((data) => {
          if (controller.signal.aborted) return;
          if (cacheRef.current.size >= 50) cacheRef.current.delete(cacheRef.current.keys().next().value!);
          cacheRef.current.set(cacheKey, { result: data, expires: Date.now() + 60_000 });
          setResult(data);
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setResult(null);
            setError(true);
          }
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [SITE_CONTEXT.id, keyword, open, composing]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedKeyword = keyword.trim();
    if (normalizedKeyword) {
      window.location.href = `/search?keyword=${encodeURIComponent(normalizedKeyword)}`;
    }
  };

  const close = () => {
    setOpen(false);
    setKeyword('');
    setResult(null);
  };

  const resultPanel = open && keyword.trim() ? (
    <div ref={panelRef} style={{ maxHeight: panelHeight === undefined ? '32rem' : Math.min(448, panelHeight) }} className="border-default-separator bg-default-surface overflow-y-auto border-t p-3 sm:border sm:shadow-2xl" id="global-search-results">
      {loading ? <p role="status" className="text-default-tertiary-label flex items-center gap-2 px-3 py-5 text-sm"><Loader2 className="size-4 animate-spin" aria-hidden />검색 중…</p> : null}
      {error ? <p role="alert" className="text-default-tertiary-label px-3 py-5 text-sm">검색 결과를 불러오지 못했습니다.</p> : null}
      {!composing && Array.from(keyword.trim()).length < 2 ? <p className="text-default-tertiary-label px-3 py-5 text-sm">미리보기는 두 글자부터 검색합니다.</p> : null}
      {!loading && result && result.categories.length === 0 && result.articles.length === 0 ? (
        <p className="text-default-tertiary-label px-3 py-5 text-sm">검색 결과가 없습니다.</p>
      ) : null}
      {result?.categories?.length ? (
        <section aria-labelledby="global-search-categories">
          <h2 id="global-search-categories" className="text-default-tertiary-label px-3 pb-2 text-[0.65rem] font-semibold tracking-[0.16em] uppercase">카테고리</h2>
          {result.categories.map((category) => <Link key={category.id} href={category.url || '#'} onClick={close} className="hover:bg-default-fill block px-3 py-2 transition"><span className="text-default-label line-clamp-2 text-sm font-medium">{category.name || '이름 없는 카테고리'}</span><span className="text-default-tertiary-label block truncate text-xs">{category.description || '카테고리'}</span></Link>)}
        </section>
      ) : null}
      {result?.articles?.length ? (
        <section aria-labelledby="global-search-articles" className="border-default-separator mt-3 border-t pt-3">
          <h2 id="global-search-articles" className="text-default-tertiary-label px-3 pb-2 text-[0.65rem] font-semibold tracking-[0.16em] uppercase">게시글</h2>
          {result.articles.map((article) => <Link key={article.id} href={article.url || '#'} onClick={close} className="hover:bg-default-fill block px-3 py-2 transition"><span className="text-default-label line-clamp-2 text-sm font-medium">{article.title || '제목 없는 게시글'}</span><span className="text-default-tertiary-label block truncate text-xs">{article.preview || '본문 미리보기 없음'}</span></Link>)}
        </section>
      ) : null}
      <Link href={`/search?keyword=${encodeURIComponent(keyword.trim())}`} onClick={close} className="border-default-separator text-default-secondary-label hover:text-default-label mt-3 flex items-center justify-between border-t px-3 pt-3 text-xs transition"><span>전체 결과 보기</span></Link>
    </div>
  ) : null;

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button ref={refs.setReference} className="border-default-separator bg-default-surface text-default-secondary-label hover:bg-default-fill hover:text-default-label inline-flex size-10 items-center justify-center rounded-full border transition sm:hidden" type="button" aria-label={open ? '통합 검색 닫기' : '통합 검색 열기'} aria-expanded={open} onClick={() => { if (open) close(); else { setOpen(true); requestAnimationFrame(() => inputRef.current?.focus()); } }}>
        {open ? <X size={18} aria-hidden /> : <Search size={18} aria-hidden />}
      </button>
      <div ref={refs.setFloating} style={isMobile ? floatingStyles : undefined} className={`${open ? 'block' : 'hidden'} z-50 w-[min(24rem,calc(100vw-1rem))] max-w-[var(--search-available-width,100vw)] max-h-[var(--search-available-height,100dvh)] overflow-y-auto sm:static sm:block sm:w-[min(26rem,32vw)] sm:max-h-none sm:max-w-none sm:overflow-visible`}>
      <form onSubmit={submit} className="border-default-separator bg-default-surface flex items-center gap-2 border p-2 shadow-xl sm:border-0 sm:p-0 sm:shadow-none">
        <button className="text-default-tertiary-label hover:text-default-label inline-flex size-8 shrink-0 items-center justify-center transition" type="submit" aria-label="검색">
          <Search size={16} aria-hidden />
        </button>
        <input ref={inputRef} value={keyword} onFocus={() => setOpen(true)} onChange={(event) => setKeyword(event.target.value)} onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} className="text-default-label placeholder:text-default-tertiary-label focus:border-default-label min-w-0 flex-1 border-b border-transparent bg-transparent px-1 py-2 text-[16px] outline-none transition sm:text-sm" placeholder="콘텐츠 검색" aria-label="통합 검색어" aria-expanded={open && Boolean(keyword.trim())} aria-controls="global-search-results" />
      </form>
      <div className="sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[min(30rem,calc(100vw-2rem))]">{resultPanel}</div>
      </div>
    </div>
  );
}
