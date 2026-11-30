'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type Props = { scope: 'categories' | 'articles'; keyword: string; page: number; totalPages: number };

export function SearchPagination({ scope, keyword, page, totalPages }: Props) {
  const router = useRouter();
  const [value, setValue] = useState(String(page));
  const [error, setError] = useState('');
  const href = (target: number) => `/search/${scope}?${new URLSearchParams({ keyword, page: String(target) })}`;
  const buttonClass = 'border border-[var(--editorial-line-soft)] px-3 min-h-11 inline-flex items-center justify-center text-sm transition hover:bg-[var(--editorial-surface-muted)]';

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(target) || target < 1 || target > totalPages) {
      setError(`1부터 ${totalPages}까지의 페이지 번호를 입력해주세요.`);
      return;
    }
    setError('');
    if (target !== page) router.push(href(target));
  }

  return (
    <nav aria-label="검색 결과 페이지 이동" className="mt-6">
      <form onSubmit={submit} className="flex flex-wrap items-center justify-center gap-2">
        {page > 1 ? <Link className={buttonClass} href={href(page - 1)} aria-label="이전 페이지">이전</Link> : <span className={`${buttonClass} opacity-50`} aria-disabled="true">이전</span>}
        <label htmlFor="search-page-number" className="sr-only">이동할 페이지 번호 (현재 {page}페이지)</label>
        <input id="search-page-number" type="text" inputMode="numeric" value={value} onChange={(event) => { setValue(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={error ? 'search-page-error' : undefined} className="border border-[var(--editorial-line-soft)] bg-transparent h-11 w-16 px-2 text-center text-[16px]" />
        <span className="text-sm whitespace-nowrap">/ {totalPages}</span>
        <button type="submit" className={buttonClass}>이동</button>
        {page < totalPages ? <Link className={buttonClass} href={href(page + 1)} aria-label="다음 페이지">다음</Link> : <span className={`${buttonClass} opacity-50`} aria-disabled="true">다음</span>}
      </form>
      {error ? <p id="search-page-error" role="alert" className="mt-2 text-center text-sm text-[var(--editorial-danger)]">{error}</p> : null}
    </nav>
  );
}
