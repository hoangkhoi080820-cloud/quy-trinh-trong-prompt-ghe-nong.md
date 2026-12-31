import { useState } from 'react';
import { POS_CODE, POS_NAME } from '../../data/positions';
import { B } from '../../engine/balance';
import { positionFit, ratingIn } from '../../engine/ratings';
import type { MatchState, Side } from '../../engine/types';
import { Sheet, Stamina } from '../bits';

/** Thay người hai bước: chọn người ra, rồi chọn người vào. */
export function SubSheet({ s, side, start, onSub, onClose }: { s: MatchState; side: Side; start: string | null; onSub: (off: string, on: string) => void; onClose: () => void }) {
  const [off, setOff] = useState<string | null>(start);
  const team = s.teams[side];
  const left = B.subs.max - team.subsUsed;
  const pl = (id: string) => s.setup.players[id]!;
  const out = team.on.find((p) => p.id === off);
  const row = 'grid min-h-[52px] w-full items-center gap-2 border-b border-rule px-1 py-1 text-left hover:bg-wash disabled:opacity-45';
  return (
    <Sheet title={out ? 'Ai vào sân?' : 'Ai rời sân?'} onClose={onClose}>
      <p className="mb-2 text-mute">
        {out ? <>Thay cho <b className="text-ink">{pl(out.id).short}</b> ở vị trí {POS_NAME[out.role].toLowerCase()}. </> : null}
        Còn {left} quyền thay người.
      </p>
      {out ? (
        <>
          {[...team.bench].sort((a, b) => ratingIn(pl(b.id), out.role) - ratingIn(pl(a.id), out.role)).map((p) => {
            const d = pl(p.id);
            const fit = positionFit(d, out.role);
            return (
              <button key={p.id} type="button" className={`${row} grid-cols-[34px_minmax(0,1fr)_auto_36px]`} onClick={() => onSub(out.id, p.id)}>
                <span className="num text-xl">{d.number}</span>
                <span className="min-w-0"><b className="block truncate">{d.short}</b><span className="text-sm text-mute">{POS_NAME[d.pos]}</span></span>
                <span className={`text-sm ${fit >= 0.96 ? 'text-good' : 'text-bad'}`}>{fit === 1 ? 'Sở trường' : fit >= 0.96 ? 'Quen vị trí' : 'Trái vị trí'}</span>
                <span className="num text-right text-xl">{Math.round(ratingIn(d, out.role))}</span>
              </button>
            );
          })}
          <button type="button" className="btn-line mt-4" onClick={() => setOff(null)}>Chọn lại người ra</button>
        </>
      ) : (
        [...team.on].sort((a, b) => a.slot - b.slot).map((p) => {
          const d = pl(p.id);
          return (
            <button key={p.id} type="button" disabled={!left} className={`${row} grid-cols-[34px_minmax(0,1fr)_auto]`} onClick={() => setOff(p.id)}>
              <span className="num text-xl">{d.number}</span>
              <span className="min-w-0">
                <b className="block truncate">{d.short}{p.yellow > 0 && <i className="ml-2 inline-block h-3.5 w-2.5 bg-[#f5c518]" title="Thẻ vàng" />}</b>
                <span className="text-sm text-mute">{POS_CODE[p.role]}{p.stats.goals ? `, ${p.stats.goals} bàn` : ''}</span>
              </span>
              <Stamina v={p.stamina} />
            </button>
          );
        })
      )}
    </Sheet>
  );
}
