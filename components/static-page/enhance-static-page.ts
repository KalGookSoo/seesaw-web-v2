/*
 * 정적 페이지 스크립트 블록 처리 — ss-blocks v1
 * 게시 HTML의 data-block 자리표시와 data-viewer 이미지를 브라우저에서 동작하게 바꾼다.
 * 프레임워크에 의존하지 않는 DOM 코드라 seesaw-web-v2, review, fitness에 같은 내용으로 복사해 둔다.
 */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** 썸네일 링크를 누르면 그 자리에서 유튜브 플레이어를 연다(처음부터 iframe을 넣지 않아 페이지가 가볍다). */
function playVideo(block: HTMLElement): boolean {
  const videoId = block.dataset.videoId ?? '';
  if (!YOUTUBE_ID.test(videoId)) return false;
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
  frame.title = '유튜브 동영상';
  frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  block.replaceChildren(frame);
  return true;
}

/** 이미지를 화면 가득 보여 준다. Esc, 닫기 버튼, 바깥 영역 클릭으로 닫는다. */
function openLightbox(image: HTMLImageElement) {
  const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const overlay = document.createElement('div');
  overlay.className = 'ss-lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', image.alt || '이미지 크게 보기');
  const large = document.createElement('img');
  large.src = image.currentSrc || image.src;
  large.alt = image.alt;
  const close = document.createElement('button');
  close.type = 'button';
  close.setAttribute('aria-label', '닫기');
  close.textContent = '×';
  overlay.append(large, close);

  const previousOverflow = document.body.style.overflow;
  const dismiss = () => {
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
    document.body.style.overflow = previousOverflow;
    returnFocus?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') dismiss();
    if (event.key === 'Tab') {
      event.preventDefault();
      close.focus();
    }
  };
  overlay.addEventListener('click', (event) => {
    if (event.target !== large) dismiss();
  });
  document.addEventListener('keydown', onKeyDown);
  document.body.style.overflow = 'hidden';
  document.body.append(overlay);
  close.focus();
}

/** 크게 보기를 켠 블록 안의 이미지인지 확인한다. 링크가 걸린 이미지는 링크가 우선이다. */
function viewerImage(target: EventTarget | null): HTMLImageElement | null {
  if (!(target instanceof HTMLImageElement)) return null;
  if (target.closest('a')) return null;
  return target.closest('[data-viewer="true"]') ? target : null;
}

/** root 안의 스크립트 블록을 활성화하고, 정리 함수를 돌려준다. */
export function enhanceStaticPage(root: HTMLElement): () => void {
  const onClick = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target : null;
    const video = target?.closest<HTMLElement>('[data-block="video"]');
    if (video && root.contains(video) && target?.closest('a') && playVideo(video)) {
      event.preventDefault();
      return;
    }
    const image = viewerImage(event.target);
    if (image) openLightbox(image);
  };
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}
