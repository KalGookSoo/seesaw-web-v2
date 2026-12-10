import './static-page.css';

import { StaticPageEnhancer } from '@/components/static-page/static-page-enhancer';
import { sanitizeStaticPageHtml } from '@/lib/static-page';

type StaticPageViewProps = Readonly<{
  html: string;
  /** 색 변수를 덮어쓸 테마 클래스(예: ss-page--editorial) */
  className?: string;
}>;

/** 콘솔 블록 편집기로 게시한 정적 페이지 본문을 공통 블록 CSS(ss-blocks v1)로 표시한다. */
export function StaticPageView({ html, className }: StaticPageViewProps) {
  return <StaticPageEnhancer className={className ? `ss-page ${className}` : 'ss-page'} html={sanitizeStaticPageHtml(html)} />;
}
