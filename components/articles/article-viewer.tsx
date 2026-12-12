'use client';

import { useEffect, useRef } from 'react';

import styles from '@/components/articles/article-viewer.module.css';
import '@/components/articles/ss-blocks.css';
import { sanitizeArticleHtml } from '@/lib/sanitize-article-html';
import { enhanceStaticContent } from '@/lib/static-content-enhance';

function addImageLoadingFrames(content: string): string {
  return content.replace(/<img\b[^>]*>/gi, (imageTag) => {
    // 유튜브 썸네일은 동영상 블록이 틀을 그리므로 로딩 틀을 씌우지 않는다.
    if (/\bsrc=["']https:\/\/i\.ytimg\.com\//i.test(imageTag)) {
      return imageTag;
    }

    const imageWithClass = imageTag.includes('class=')
      ? imageTag.replace(/class=["']([^"']*)["']/i, (_match, className: string) => `class="${className} ${styles.viewerImage}"`)
      : imageTag.replace('<img', `<img class="${styles.viewerImage}"`);

    return `<span class="${styles.viewerImageFrame}"><span class="${styles.viewerImageSpinner}" aria-label="이미지 불러오는 중"></span>${imageWithClass}<span class="${styles.viewerImageFallback}">IMAGE / UNAVAILABLE</span></span>`;
  });
}

export function ArticleViewer({
  content,
  variant = 'default'
}: Readonly<{
  content: string;
  variant?: 'default' | 'text';
}>) {
  const sourceContent = variant === 'text'
    ? content.replace(/Previous|Next/gi, '')
    : content;
  const sanitizedContent = sanitizeArticleHtml(sourceContent);
  const displayContent = variant === 'text'
    ? sanitizedContent.replace(/Previous\s*Next/gi, '')
    : sanitizedContent;
  const framedContent = addImageLoadingFrames(displayContent);
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) {
      return;
    }

    const images = Array.from(viewer.querySelectorAll<HTMLImageElement>(`.${styles.viewerImage}`));
    const cleanups = images.map((image) => {
      const frame = image.closest(`.${styles.viewerImageFrame}`);
      if (!(frame instanceof HTMLElement)) {
        return () => undefined;
      }

      const markLoaded = () => frame.classList.add(styles.imageLoaded);
      const markFailed = () => frame.classList.add(styles.imageFailed);

      image.addEventListener('load', markLoaded);
      image.addEventListener('error', markFailed);
      if (image.complete) {
        image.naturalWidth > 0 ? markLoaded() : markFailed();
      }

      return () => {
        image.removeEventListener('load', markLoaded);
        image.removeEventListener('error', markFailed);
      };
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, [framedContent]);

  // 유튜브 동영상 블록의 썸네일을 누르면 재생기로 바꾼다. 다른 정적 컨텐츠 블록 class는 sanitizer가 걸러 낸다.
  useEffect(() => (viewerRef.current ? enhanceStaticContent(viewerRef.current) : undefined), [framedContent]);

  return (
    <div
      ref={viewerRef}
      className={`markdown-body ${styles.viewer} ${variant === 'text' ? styles.textOnly : ''}`}
      data-article-viewer
      dangerouslySetInnerHTML={{ __html: framedContent }}
    />
  );
}
