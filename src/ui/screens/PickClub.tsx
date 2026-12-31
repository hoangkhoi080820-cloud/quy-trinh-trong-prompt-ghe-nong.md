import { useState } from 'react';
import { CLUBS, clubById } from '../../data/clubs';
import { ROUNDS } from '../../store/season';
import { useGame } from '../../store/game';
import { Crest } from '../Crest';
import { BackBar } from '../Shell';

export function PickClub({ id, onPick }: { id: string; onPick: (id: string) => void }) {
  const save = useGame((g) => g.save);
  const status = useGame((g) => g.loadStatus);
  const start = useGame((g) => g.start);
  // Hạt giống của ván mới là chỗ duy nhất trong game lấy số ngẫu nhiên từ bên ngoài.
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const c = clubById(id);
  return (
    <div className="flex min-h-dvh flex-col">
      <BackBar title="Chọn câu lạc bộ" to="batdau" />
      <div className="mx-auto w-full max-w-6xl flex-1 pb-28 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8 lg:px-6 lg:pt-6 lg:pb-6">
        <div role="radiogroup" aria-label="Câu lạc bộ" className="grid grid-cols-5 gap-px border-b-4 border-ink bg-rule lg:grid-cols-2 lg:border-2 lg:self-start">
          {CLUBS.map((x) => (
            <button
              key={x.id} type="button" role="radio" aria-checked={x.id === id} onClick={() => onPick(x.id)}
              className="flex min-h-19 flex-col items-center justify-center gap-0.5 bg-paper p-1 aria-checked:bg-club aria-checked:text-on-club lg:flex-row lg:justify-start lg:gap-3 lg:px-3"
            >
              <Crest club={x} size={42} />
              <span className="text-[11.500px] leading-tight font-semibold lg:hidden">{x.short}</span>
              <span className="hidden text-left leading-tight lg:block"><b className="block">{x.name}</b><span className="text-sm">{x.province}</span></span>
            </button>
          ))}
        </div>
        <article key={id} className="lg:self-start lg:border-2 lg:border-ink">
          <div className="rays rays-top flex items-center gap-4 px-4 py-5 lg:px-6 lg:py-8">
            <Crest club={c} size={92} />
            <div className="min-w-0">
              <h2 className="poster text-[32px] lg:text-[46px]">{c.name}</h2>
              <p className="font-semibold">{c.province}</p>
            </div>
          </div>
          <div className="grid gap-4 px-4 py-4 lg:px-6">
            <p className="text-lg leading-snug font-semibold">{c.intro}</p>
            <dl className="grid grid-cols-3 border-y-2 border-ink text-center">
              {[['Sức mạnh', c.rating], ['Thử thách', c.difficulty], ['Khán đài', `${c.capacity / 1000} nghìn`]].map(([k, v], i) => (
                <div key={k} className={`py-2 ${i ? 'border-l border-rule' : ''}`}><dd className="poster text-2xl">{v}</dd><dt className="text-sm text-mute">{k}</dt></div>
              ))}
            </dl>
            <p><b>{c.style.label}.</b> {c.style.desc} Sân nhà là {c.stadium.replace('Sân', 'sân')}.</p>
          </div>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-ink bg-paper p-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:static lg:border-t-0 lg:px-6 lg:pb-6">
            {save && <p className="mb-2 text-sm leading-snug">Ván đang chơi với <b>{clubById(save.clubId).short}</b> (mùa {save.season}, vòng {Math.min(save.round, ROUNDS)}) sẽ bị xóa.</p>}
            {status === 'newer' && <p className="mb-2 text-sm leading-snug">Ván đã lưu từ phiên bản mới hơn sẽ bị xóa.</p>}
            <button type="button" className="btn-main" onClick={() => start(id, seed)}>{save || status === 'newer' ? 'Xóa ván cũ, ' : ''}Nhận ghế</button>
          </div>
        </article>
      </div>
    </div>
  );
}
