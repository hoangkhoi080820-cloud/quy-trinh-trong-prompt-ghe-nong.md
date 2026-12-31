import { useEffect, useRef } from 'react';
import type { PendingDecision } from '../../engine/types';

export function DecisionCard({ q, minute, countdown, onPick }: { q: PendingDecision; minute: string; countdown: number | null; onPick: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, [q]);
  return (
    <div
      ref={box} tabIndex={-1} role="dialog" aria-label={`Quyết định: ${q.title}`}
      className="rise fixed inset-x-0 bottom-0 z-40 flex max-h-[74dvh] flex-col bg-paper shadow-[0_-10px_40px_rgb(0_0_0/0.45)] outline-none lg:absolute lg:inset-0 lg:max-h-none lg:shadow-none"
    >
      {countdown !== null && (
        <div className="h-2 bg-rule" role="timer" aria-label={`Còn ${Math.ceil(countdown)} giây`}>
          <div className="h-full bg-bad" style={{ width: `${Math.max(0, countdown) * 10}%`, transition: 'width 1s linear' }} />
        </div>
      )}
      <div className="rays rays-top px-4 pt-3 pb-3 lg:px-6 lg:pt-6 lg:pb-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="poster text-[27px] lg:text-[36px]">{q.title}</h2>
          <span className="num text-2xl whitespace-nowrap">{countdown !== null ? `${Math.ceil(countdown)} giây` : `${minute}'`}</span>
        </div>
        <p className="text-[15px] leading-snug lg:text-[17px]">{q.text}</p>
      </div>
      <div className="grid gap-2 overflow-y-auto p-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:content-start lg:gap-3 lg:p-6">
        {q.options.map((o, i) => (
          <button
            key={o.label} type="button" onClick={() => onPick(i)}
            className="group grid min-h-[72px] w-full gap-x-3 border-2 border-ink bg-white px-3 py-2 text-left hover:bg-ink hover:text-white focus-visible:bg-ink focus-visible:text-white"
          >
            <span className="flex items-center gap-2 text-[17px] leading-tight font-extrabold">
              <kbd className="num hidden size-6 place-items-center border-2 border-current text-base leading-none lg:grid">{i + 1}</kbd>
              {o.label}
            </span>
            <span className="mt-0.5 grid text-[14px] leading-snug">
              <span><b className="text-good group-hover:text-inherit group-focus-visible:text-inherit">Được:</b> {o.gain}</span>
              <span><b className="text-bad group-hover:text-inherit group-focus-visible:text-inherit">Mất:</b> {o.cost}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
