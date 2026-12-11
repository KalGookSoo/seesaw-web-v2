'use client';

import { useEffect, useRef } from 'react';

import '@/components/articles/ss-blocks.css';
import { enhanceStaticContent } from '@/lib/static-content-enhance';
import { sanitizeStaticContentHtml } from '@/lib/sanitize-static-content-html';
import type { ArticleResponse } from '@/types/article';

const pageHref = (categoryId: string) => `/articles?categoryId=${encodeURIComponent(categoryId)}`;

/** 정적 컨텐츠 블록(게시글)을 순서대로 그리고 슬라이드·동영상·크게 보기 동작을 붙인다. */
export function StaticContentBlocks({ articles }: Readonly<{ articles: readonly ArticleResponse[] }>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => (ref.current ? enhanceStaticContent(ref.current, { pageHref }) : undefined), [articles]);

  return (
    <div ref={ref} className="divide-default-separator divide-y">
      {articles.map((article) => (
        <section
          key={article.id}
          aria-label={article.title || undefined}
          className="ss-content py-8 sm:py-10"
          dangerouslySetInnerHTML={{ __html: sanitizeStaticContentHtml(article.content ?? '') }}
        />
      ))}
    </div>
  );
}
