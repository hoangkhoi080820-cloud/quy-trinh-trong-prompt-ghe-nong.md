import { useState } from 'react';
import { CLUBS, clubById } from '../../data/clubs';
import { useGame } from '../../store/game';
import { Crest } from '../Crest';
import { BackBar } from '../Shell';

const roll = (n: number) => Math.floor(Math.random() * n);

/** Chọn hai đội cho trận giao hữu do hai HLV AI cầm. */
export function Watch() {
  const watch = useGame((g) => g.watch);
  const [pair, setPair] = useState<[string, string]>(() => {
    const a = roll(CLUBS.length);
    return [CLUBS[a]!.id, CLUBS[(a + 1 + roll(CLUBS.length - 1)) % CLUBS.length]!.id];
  });
  const set = (i: 0 | 1, id: string) => setPair((p) => (p[i === 0 ? 1 : 0] === id ? [p[1], p[0]] : i === 0 ? [id, p[1]] : [p[0], id]));
  return (
    <div className="flex min-h-dvh flex-col">
      <BackBar title="Chỉ xem AI đấu" to="batdau" />
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-5">
        <div className="grid flex-1 content-center gap-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2 text-center">
            {([0, 1] as const).map((i) => {
              const c = clubById(pair[i]);
              return (
                <div key={i} className={`grid justify-items-center gap-3 ${i ? 'order-3' : ''}`}>
                  <Crest club={c} size={116} />
                  <h2 className="poster min-h-[2.500em] text-[26px] sm:text-4xl">{c.short}</h2>
                  <label className="grid w-full gap-1 text-sm font-semibold">
                    {i ? 'Đội khách' : 'Đội chủ nhà'}
                    <select value={pair[i]} onChange={(e) => set(i, e.target.value)} className="h-12 w-full min-w-0 border-2 border-ink bg-white px-2 text-base font-semibold">
                      {CLUBS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </select>
                  </label>
                  <p className="text-sm leading-snug text-mute">HLV {c.coach}. {c.style.label}.</p>
                </div>
              );
            })}
            <span className="poster order-2 mt-8 text-4xl">gặp</span>
          </div>
        </div>
        <p className="mt-6 mb-3 text-center text-[15px] text-mute">Hai huấn luyện viên AI tự quyết mọi thứ. Trận này không tính vào mùa giải và không được lưu.</p>
        <button type="button" className="btn-main" onClick={() => watch(pair[0], pair[1], roll(2 ** 31))}>Xem trận này</button>
      </div>
    </div>
  );
}
