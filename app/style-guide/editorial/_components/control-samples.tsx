'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Link2 } from 'lucide-react';

export function ControlSamples() {
  const [selected, setSelected] = useState(0);
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const error = submitted && !value.trim();

  return (
    <div className="space-y-8">
      <section className="border-default-separator border p-5 sm:p-6">
        <p className="text-default-primary text-xs font-bold tracking-[0.16em] uppercase">01 · View switcher</p>
        <div className="border-default-separator mt-4 flex border-b" role="tablist" aria-label="샘플 보기 방식">
          {['월별', '주간', '일별'].map((name, index, tabs) => <button key={name} type="button" role="tab" aria-selected={selected === index} aria-controls="sample-tab-panel" id={`sample-tab-${index}`} tabIndex={selected === index ? 0 : -1} className="editorial-tab" onClick={() => setSelected(index)} onKeyDown={(event) => {
            const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
            if (next < 0) return;
            event.preventDefault();
            setSelected(next);
            event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }}><span aria-hidden="true" className="text-default-tertiary-label mr-2 text-[0.65rem]">0{index + 1}</span>{name}</button>)}
        </div>
        <p id="sample-tab-panel" role="tabpanel" aria-labelledby={`sample-tab-${selected}`} className="text-default-secondary-label mt-4 text-sm">{['월간 일정의 분포를 살펴봅니다.', '일주일의 흐름을 살펴봅니다.', '하루의 일정을 시간순으로 살펴봅니다.'][selected]}</p>
      </section>

      <section className="border-default-separator border p-5 sm:p-6">
        <p className="text-default-primary text-xs font-bold tracking-[0.16em] uppercase">02 · Actions &amp; navigation</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="editorial-action bg-default-label text-default-surface hover:bg-default-primary hover:text-default-primary-contrast">글쓰기 <ArrowRight aria-hidden className="size-4" /></button>
          <button type="button" className="editorial-action"><Link2 aria-hidden className="size-4" /> 구독 URL</button>
          <span className="border-default-separator flex border-l pl-2"><button type="button" className="editorial-action" aria-label="이전 예시"><ArrowLeft aria-hidden className="size-4" /></button><button type="button" className="editorial-action" aria-label="다음 예시"><ArrowRight aria-hidden className="size-4" /></button></span>
          <button type="button" disabled className="editorial-action">사용 불가</button>
        </div>
      </section>

      <form className="border-default-separator border p-5 sm:p-6" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
        <p className="text-default-primary text-xs font-bold tracking-[0.16em] uppercase">03 · Input &amp; feedback</p>
        <label className="text-default-label mt-4 block text-sm font-semibold" htmlFor="editorial-sample-input">일정 이름</label>
        <input id="editorial-sample-input" value={value} onChange={(event) => setValue(event.target.value)} aria-invalid={error} aria-describedby={error ? 'editorial-sample-error' : undefined} className={`form-control mt-2 text-base ${error ? 'form-error' : ''}`} placeholder="어떤 모임인가요?" />
        {error ? <p id="editorial-sample-error" role="alert" className="text-default-red mt-2 text-xs">일정 이름을 입력해주세요.</p> : submitted ? <p role="status" className="text-default-primary mt-2 text-xs">입력 상태를 확인했습니다.</p> : <p className="text-default-tertiary-label mt-2 text-xs">포커스와 오류 상태를 직접 확인해보세요.</p>}
        <button type="submit" className="editorial-action mt-4 bg-default-label text-default-surface hover:bg-default-primary hover:text-default-primary-contrast">확인 <ArrowRight aria-hidden className="size-4" /></button>
      </form>
    </div>
  );
}
