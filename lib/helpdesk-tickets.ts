import { authorizedFetch } from '@/lib/api-fetch';

export type HelpdeskTicketType = 'INQUIRY' | 'REPORT';

type CreateHelpdeskTicketCommand = Readonly<{
  siteId: string;
  type: HelpdeskTicketType;
  title: string;
  content: string;
  files: readonly File[];
  /** 본문의 blob: 주소와 원본 파일 */
  inlineFiles: ReadonlyMap<string, File>;
}>;

/** 본문에 남아 있는 blob: 파일을 나오는 순서대로 고른다. 서버가 같은 순서로 첨부파일 주소로 바꾼다. */
function collectInlineFiles(
  document: Document,
  selector: string,
  inlineFiles: ReadonlyMap<string, File>
): File[] {
  return Array.from(document.querySelectorAll(selector))
    .map((element) => inlineFiles.get(element.getAttribute('src') ?? ''))
    .filter((file): file is File => Boolean(file));
}

export function hasHelpdeskContent(content: string): boolean {
  const document = new DOMParser().parseFromString(content, 'text/html');
  return (
    Boolean(document.body.textContent?.trim()) ||
    document.querySelector('img, video, [data-youtube]') !== null
  );
}

/** 1:1 문의·신고를 접수한다. 실패하면 사용자에게 보일 메시지로 예외를 던진다. */
export async function createHelpdeskTicket(
  command: CreateHelpdeskTicketCommand
): Promise<void> {
  const document = new DOMParser().parseFromString(command.content, 'text/html');
  const formData = new FormData();
  formData.set('siteId', command.siteId);
  formData.set('type', command.type);
  formData.set('title', command.title);
  formData.set('content', command.content);
  command.files.forEach((file) => formData.append('multipartFiles', file));
  collectInlineFiles(document, 'img[src^="blob:"]', command.inlineFiles).forEach(
    (file) => formData.append('inlineImages', file)
  );
  collectInlineFiles(document, 'video[src^="blob:"]', command.inlineFiles).forEach(
    (file) => formData.append('inlineVideos', file)
  );

  const response = await authorizedFetch('/api/helpdesk-tickets', {
    method: 'POST',
    body: formData
  });
  if (response.ok) {
    return;
  }
  if (response.status === 422) {
    const body = (await response.json().catch(() => null)) as {
      errors?: { message?: string }[];
    } | null;
    throw new Error(body?.errors?.[0]?.message ?? '입력값을 확인해주세요.');
  }
  if (response.status === 413) {
    throw new Error('첨부한 파일의 전체 크기가 너무 큽니다.');
  }
  throw new Error('전송에 실패했습니다. 잠시 후 다시 시도해주세요.');
}
