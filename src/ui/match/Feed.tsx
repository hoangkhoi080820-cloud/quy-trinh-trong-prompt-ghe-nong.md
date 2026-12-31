import { memo } from 'react';
import type { Line } from '../../data/commentary';
import type { Side } from '../../engine/types';
import type { Kit } from '../../render/color';

const TAG: Partial<Record<Line['tone'], string>> = { good: 'Hậu quả', bad: 'Hậu quả', flat: 'Hậu quả', coach: 'HLV đối phương' };

/** Dòng diễn biến, mới nhất ở trên. */
export const Feed = memo(function Feed({ lines, kits, human }: { lines: Line[]; count: number; kits: [Kit, Kit]; human: Side | null }) {
  return (
    <ol className="text-[15px] leading-snug" aria-live="polite" aria-relevant="additions">
      {lines.slice(0, 90).map((l) => {
        const k = kits[l.side];
        const big = l.tone === 'goal';
        const mine = l.tone === 'you';
        const out = l.tone === 'good' || l.tone === 'bad' || l.tone === 'flat';
        const style = big ? { background: k.main, color: k.text } : undefined;
        const tag = l.tone === 'coach' && (human === null || l.side === human) ? (human === null ? 'HLV' : 'Trợ lý') : TAG[l.tone];
        return (
          <li
            key={l.n} style={style}
            className={`grid grid-cols-[44px_minmax(0,1fr)] gap-2 border-b border-rule px-3 py-2 ${mine ? 'bg-ink text-white' : ''} ${l.tone === 'good' ? 'bg-[#dcefdf]' : l.tone === 'bad' ? 'bg-[#fbdedb]' : l.tone === 'flat' ? 'bg-wash' : ''}`}
          >
            <span className="num text-[17px] leading-tight whitespace-nowrap">{l.minute}'</span>
            <span className={big ? 'text-[17px] font-extrabold' : l.tone === 'card' || l.tone === 'whistle' || mine ? 'font-semibold' : l.tone === 'plain' ? 'text-mute' : ''}>
              {tag && <b className={`mr-1 ${out ? (l.tone === 'good' ? 'text-good' : l.tone === 'bad' ? 'text-bad' : '') : ''}`}>{tag}:</b>}
              {l.type === 'yellow' && <i className="mr-1.5 inline-block h-3.5 w-2.5 translate-y-0.5 bg-[#f5c518]" />}
              {(l.type === 'red' || l.type === 'secondyellow') && <i className="mr-1.5 inline-block h-3.5 w-2.5 translate-y-0.5 bg-[#d3222a]" />}
              {l.text}
            </span>
          </li>
        );
      })}
    </ol>
  );
});
