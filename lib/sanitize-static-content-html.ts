import sanitizeHtml from 'sanitize-html';
import { decodeHTML } from 'entities';

import { ALLOWED_ARTICLE_STYLES } from '@/lib/sanitize-article-html';

// 정적 컨텐츠 블록(콘솔 페이지 구성)이 만드는 태그·속성. 서버 ArticleHtmlSanitizer와 같은 목록을 유지한다.
const DATA_ATTRIBUTES = [
  'data-block',
  'data-layout',
  'data-columns',
  'data-viewer',
  'data-style',
  'data-size',
  'data-variant',
  'data-effect',
  'data-interval',
  'data-autoplay',
  'data-youtube',
  'data-address',
  'data-zoom',
  'data-action',
  'data-category-id',
  'data-type',
  'data-checked'
];

const ALLOWED_TAGS = [
  'p', 'div', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code', 'hr', 'ul', 'ol', 'li',
  'table', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike',
  'span', 'a', 'img', 'video', 'figure', 'figcaption'
];

export function sanitizeStaticContentHtml(html: string): string {
  return sanitizeHtml(decodeHTML(html), {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': ['style', ...DATA_ATTRIBUTES],
      a: ['href'],
      img: ['src', 'alt'],
      video: ['src', 'controls', 'aria-label'],
      ol: ['start'],
      th: ['colspan', 'rowspan'],
      td: ['colspan', 'rowspan']
    },
    allowedClasses: { '*': ['ss-*'] },
    allowedStyles: ALLOWED_ARTICLE_STYLES,
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'sms'],
    allowedSchemesByTag: { img: ['http', 'https'], video: ['http', 'https'] },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard'
  });
}
