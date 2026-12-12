import sanitizeHtml from 'sanitize-html';
import { decodeHTML } from 'entities';

// 자체 에디터(components/editor)가 실제로 만들어내는 태그/속성만 허용한다.
// 새 서식을 에디터에 추가하면 이 화이트리스트도 함께 넓혀야 한다.
const ALLOWED_TAGS = [
  'p',
  'div',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'pre',
  'code',
  'hr',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'b',
  'strong',
  'i',
  'em',
  's',
  'del',
  'strike',
  'span',
  'a',
  'img',
  'video',
  'input'
];

const ALLOWED_ATTRIBUTES = {
  '*': ['style'],
  div: ['data-block', 'data-youtube', 'data-address'],
  a: ['href'],
  img: ['src', 'alt'],
  video: ['src', 'controls', 'aria-label'],
  input: ['type', 'checked', 'disabled'],
  code: ['class']
};

// 유튜브 동영상 블록(div.ss-video[data-youtube] > a.ss-video-link > img)과
// 지도 블록(div.ss-map[data-address] > strong.ss-map-name, p.ss-map-address, a.ss-map-link).
// 서버 ArticleHtmlSanitizer도 허용하며, data-* 값은 200자까지만 남긴다.
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const DATA_VALUE_MAX_LENGTH = 200;

const LENGTH = '(?:0|[0-9]{1,3}(?:\\.[0-9]+)?(?:px|pt)|[0-9](?:\\.[0-9]+)?(?:em|rem)|(?:100|[0-9]{1,2})(?:\\.[0-9]+)?%)';
const COLOR = '(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]{1,20}|rgba?\\([0-9.,%\\s]+\\))';
const BOX = `${LENGTH}(?:\\s+${LENGTH}){0,3}`;
const css = (value: string) => new RegExp(`^${value}$`);

export const ALLOWED_ARTICLE_STYLES = {
  '*': {
    color: [css(COLOR)],
    'background-color': [css(COLOR)],
    'font-size': [css(LENGTH)],
    'line-height': [css(`(?:[0-9](?:\\.[0-9]+)?|${LENGTH})`)],
    'font-weight': [/^(?:normal|bold|[1-9]00)$/],
    'font-style': [/^(?:normal|italic)$/],
    'text-align': [/^(?:left|right|center|justify)$/],
    'text-decoration': [/^(?:none|underline|line-through)$/],
    margin: [css(`(?:auto|${BOX})`)],
    'margin-top': [css(LENGTH)],
    'margin-bottom': [css(LENGTH)],
    padding: [css(BOX)],
    'padding-bottom': [css(LENGTH)],
    'border-radius': [css(BOX)],
    border: [css(`${LENGTH}\\s+(?:solid|dashed|dotted)\\s+${COLOR}`)],
    'border-left': [css(`${LENGTH}\\s+(?:solid|dashed|dotted)\\s+${COLOR}`)],
    'border-bottom': [css(`${LENGTH}\\s+(?:solid|dashed|dotted)\\s+${COLOR}`)],
    'max-width': [css(LENGTH)],
    width: [css(LENGTH)]
  }
};

export function sanitizeArticleHtml(html: string): string {
  // 일부 기존 게시글은 HTML 태그가 한 번 더 엔티티로 인코딩되어 저장되어 있다.
  // 먼저 한 번만 디코딩한 뒤 sanitizer를 적용해야 정상적인 HTML로 표시하면서
  // 인코딩된 script/event 태그도 허용 목록에서 제거할 수 있다.
  const decodedHtml = decodeHTML(html);

  return sanitizeHtml(decodedHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedClasses: {
      code: ['language-*'],
      div: ['ss-block', 'ss-video', 'ss-map'],
      strong: ['ss-map-name'],
      p: ['ss-map-address'],
      a: ['ss-video-link', 'ss-map-link']
    },
    allowedStyles: ALLOWED_ARTICLE_STYLES,
    allowedSchemes: ['http', 'https'],
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    transformTags: {
      div: (tagName, attribs) => {
        const { 'data-youtube': youtube, 'data-address': address, ...rest } = attribs;
        return {
          tagName,
          attribs: {
            ...rest,
            ...(youtube !== undefined && YOUTUBE_ID.test(youtube) ? { 'data-youtube': youtube } : {}),
            ...(address !== undefined && address.length <= DATA_VALUE_MAX_LENGTH ? { 'data-address': address } : {})
          }
        };
      }
    }
  });
}
