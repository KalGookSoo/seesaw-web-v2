import './static-page-theme.css';

import { ContentContainer } from '@/components/layout/content-container';
import { StaticPageView } from '@/components/static-page/static-page-view';
import type { PublishedStaticPage as PublishedStaticPageData } from '@/lib/static-page';
import editorial from '@/app/style-guide/editorial/editorial.module.css';

type PublishedStaticPageProps = Readonly<{
  page: PublishedStaticPageData;
}>;

/** 카테고리에 연결된 게시 정적 페이지 화면 */
export function PublishedStaticPage({ page }: PublishedStaticPageProps) {
  return (
    <main className={`${editorial.theme} min-h-full`}>
      <ContentContainer className="py-10">
        <h1 className={`${editorial.display} mb-8 text-xl break-words sm:text-3xl`}>{page.title}</h1>
        <StaticPageView html={page.html} className="ss-page--editorial" />
      </ContentContainer>
    </main>
  );
}
