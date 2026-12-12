'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2, Send } from 'lucide-react';

import { AttachmentUpload } from '@/components/articles/attachment-upload';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import {
  createHelpdeskTicket,
  hasHelpdeskContent,
  type HelpdeskTicketType
} from '@/lib/helpdesk-tickets';

// 모든 화면에 있는 셸에서 쓰므로 편집기는 모달을 열 때만 내려받는다.
const ArticleEditor = dynamic(
  () =>
    import('@/components/articles/article-editor').then(
      (module) => module.ArticleEditor
    ),
  { ssr: false }
);

const REPORT_REASONS = [
  '음란성 또는 청소년에게 부적합한 내용',
  '부적합한 스팸성 내용',
  '기타'
];

const TEXTS: Record<
  HelpdeskTicketType,
  { title: string; description: string; contentLabel: string; success: string }
> = {
  REPORT: {
    title: '신고하기',
    description: '부적절한 콘텐츠나 권리침해 내용을 신고합니다.',
    contentLabel: '상세내용',
    success: '신고가 성공적으로 전송되었습니다.'
  },
  INQUIRY: {
    title: '문의하기',
    description: '서비스 이용 중 궁금한 점을 문의합니다.',
    contentLabel: '내용',
    success: '문의가 성공적으로 전송되었습니다.'
  }
};

type FeedbackModalProps = Readonly<{
  email: string;
  onClose: () => void;
  open: boolean;
  siteId: string;
  siteName: string;
  type: HelpdeskTicketType;
}>;

/** 1:1 문의·신고 접수 모달. 닫았다 열어도 작성하던 내용을 유지한다. */
export function FeedbackModal({
  email,
  onClose,
  open,
  siteId,
  siteName,
  type
}: FeedbackModalProps) {
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [initialContent, setInitialContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [pending, setPending] = useState(false);
  const inlineFiles = useRef(new Map<string, File>());
  const texts = TEXTS[type];
  const formId = `feedback-${type.toLowerCase()}`;

  const close = () => {
    setInitialContent(content);
    onClose();
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasHelpdeskContent(content)) {
      showToast(`${texts.contentLabel}을 입력해주세요.`, 'error');
      return;
    }
    setPending(true);
    try {
      await createHelpdeskTicket({
        siteId,
        type,
        title,
        content,
        files,
        inlineFiles: inlineFiles.current
      });
      showToast(`${texts.success}\n회신은 ${email} 주소로 발송됩니다.`, 'success');
      setTitle('');
      setContent('');
      setInitialContent('');
      setFiles([]);
      inlineFiles.current.clear();
      onClose();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '전송에 실패했습니다.', 'error');
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open={open}
      title={texts.title}
      description={texts.description}
      size="lg"
      variant="editorial"
      onClose={close}
      footer={
        <>
          <button
            className="border-default-separator bg-default-surface text-default-label hover:bg-default-fill border px-4 py-2 text-sm font-semibold transition"
            type="button"
            onClick={close}
          >
            닫기
          </button>
          <button
            className="bg-default-primary text-white inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold transition hover:bg-default-primary-muted disabled:cursor-not-allowed disabled:opacity-50"
            form={formId}
            type="submit"
            disabled={pending}
          >
            {pending ? (
              <Loader2 size={15} className="animate-spin" aria-hidden />
            ) : (
              <Send size={15} aria-hidden />
            )}
            보내기
          </button>
        </>
      }
    >
      <form
        id={formId}
        className="-mx-5 -my-5 max-h-[calc(100dvh-15rem)] space-y-4 overflow-y-auto px-5 py-5"
        onSubmit={submit}
      >
        {type === 'REPORT' ? (
          <label className="block space-y-2">
            <span className="text-default-label text-sm font-medium">홈페이지명</span>
            <input className="form-control" readOnly value={siteName} />
          </label>
        ) : null}
        <label className="block space-y-2">
          <span className="text-default-label text-sm font-medium">이메일</span>
          <input
            className="form-control"
            type="email"
            placeholder="name@example.com"
            name="email"
            value={email}
            readOnly
            required
          />
        </label>
        {type === 'REPORT' ? (
          <fieldset className="space-y-2" disabled={pending}>
            <legend className="text-default-label text-sm font-medium">신고사유</legend>
            {REPORT_REASONS.map((reason) => (
              <label
                key={reason}
                className="text-default-secondary-label flex items-center gap-2 text-sm"
              >
                <input
                  className="form-choice"
                  type="radio"
                  name="reportReason"
                  value={reason}
                  checked={title === reason}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
                {reason}
              </label>
            ))}
          </fieldset>
        ) : (
          <label className="block space-y-2">
            <span className="text-default-label text-sm font-medium">제목</span>
            <input
              className="form-control"
              name="title"
              maxLength={100}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </label>
        )}
        <div className="space-y-2">
          <span className="text-default-label block text-sm font-medium">
            {texts.contentLabel}
          </span>
          {/* 모달 안에서는 편집기 높이를 줄이고, 모바일에서 화면 아래에 붙는 도구 막대를 편집기 위에 고정하고 줄을 바꾼다. */}
          <div className="[&_.simple-editor-wrapper]:h-80! [&_.simple-editor-wrapper]:min-h-0! [&_.tiptap-toolbar]:sticky! [&_.tiptap-toolbar]:top-0! [&_.tiptap-toolbar]:bottom-auto! [&_.tiptap-toolbar]:h-auto! [&_.tiptap-toolbar]:flex-wrap!">
            <ArticleEditor
              initialContent={initialContent}
              onChange={setContent}
              onInlineImage={(file, src) => inlineFiles.current.set(src, file)}
              onInlineVideo={(file, src) => inlineFiles.current.set(src, file)}
              onImageError={(message) => showToast(message, 'error')}
            />
          </div>
        </div>
        <div className="space-y-2">
          <span className="text-default-label block text-sm font-medium">첨부파일</span>
          <AttachmentUpload files={files} onChange={setFiles} />
        </div>
      </form>
    </Modal>
  );
}
