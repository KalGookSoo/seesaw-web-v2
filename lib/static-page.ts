import sanitizeHtml from 'sanitize-html';

/** 게시된 정적 페이지(GET /api/sites/{siteId}/static-pages/{slug}, /api/categories/{id}/static-page 응답) */
export type PublishedStaticPage = Readonly<{
  id: string;
  slug: string;
  title: string;
  html: string;
  metaDescription: string | null;
  ogImageUrl: string | null;
  publishedAt: string | null;
}>;

// 서버 StaticPageHtmlSanitizer와 같은 허용 목록이다. 규격: KalGookSoo/seesaw docs/static-page.md
const ALLOWED_TAGS = [
  'section', 'div', 'figure', 'figcaption', 'h2', 'h3', 'h4', 'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
  'a', 'span', 'ul', 'ol', 'li', 'img', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col'
];

const DATA_ATTRIBUTES = [
  'data-block', 'data-layout', 'data-viewer', 'data-video-id', 'data-provider', 'data-autoplay',
  'data-lat', 'data-lng', 'data-name', 'data-address'
];

/** 서버에서 정제한 게시 HTML을 화면에 넣기 전에 한 번 더 정제한다. */
export function sanitizeStaticPageHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': ['class', ...DATA_ATTRIBUTES],
      a: ['href', 'title', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      ol: ['start'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan']
    },
    allowedClasses: { '*': ['ss-*'] },
    allowedSchemes: ['http', 'https'],
    allowedSchemesByTag: { a: ['http', 'https', 'mailto', 'tel'], img: ['http', 'https'] },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard'
  });
}
