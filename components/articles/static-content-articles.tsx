import type { ArticleResponse } from '@/types/article';
import { ArticleViewer } from '@/components/articles/article-viewer';
import { ContentContainer } from '@/components/layout/content-container';

type StaticContentArticlesProps = Readonly<{
  articles: readonly ArticleResponse[];
  categoryName: string;
  categoryDescription?: string | null;
}>;

/**
 * 정적 컨텐츠 카테고리의 게시글을 API가 준 순서(고정순서)대로 이어 붙여 한 페이지로 보여 준다.
 */
export function StaticContentArticles({ articles, categoryName, categoryDescription }: StaticContentArticlesProps) {
  return (
    <ContentContainer className="py-10 sm:py-14">
      <header className="border-default-separator border-b pb-8">
        <h1 className="text-default-label text-2xl font-black tracking-[-0.04em] text-balance sm:text-3xl">{categoryName}</h1>
        {categoryDescription ? (
          <p className="text-default-secondary-label mt-4 max-w-2xl text-sm leading-7 sm:text-base">{categoryDescription}</p>
        ) : null}
      </header>

      {articles.length === 0 ? (
        <p className="text-default-secondary-label py-16 text-center text-sm">아직 준비 중인 페이지입니다.</p>
      ) : (
        <div className="divide-default-separator divide-y">
          {articles.map((article) => (
            <section key={article.id} aria-label={article.title || undefined} className="py-8 sm:py-10">
              <ArticleViewer content={article.content ?? ''} />
            </section>
          ))}
        </div>
      )}
    </ContentContainer>
  );
}
