import { clubById } from '../../data/clubs';
import { isOver, myFixture, resultOf, ROUNDS, tableOf } from '../../store/season';
import { useGame } from '../../store/game';
import { Crest } from '../Crest';
import { Form, LeagueTable, Scorers } from '../league';
import { Head } from '../bits';
import { Wrap } from '../Shell';

export function Home() {
  const save = useGame((g) => g.save)!;
  const go = useGame((g) => g.go);
  const beginMatch = useGame((g) => g.beginMatch);
  const simulating = useGame((g) => g.simulating);
  const table = tableOf(save);
  const rank = (id: string) => table.findIndex((r) => r.clubId === id) + 1;
  const f = isOver(save) ? undefined : myFixture(save);
  const last = save.last && resultOf(save, save.last.fixtureId);
  const waiting = !!f && !!resultOf(save, f.id);
  const foe = f && clubById(f.home === save.clubId ? f.away : f.home);

  return (
    <>
      <section className="rays rays-top overflow-hidden">
        <Wrap className="pt-5 pb-5 md:pt-10 md:pb-12">
          {f && foe ? (
            <div className="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:items-end md:gap-12">
              <div>
                <p className="flex justify-between text-[17px] font-extrabold"><span>Vòng {f.round}/{ROUNDS}</span><span>{f.home === save.clubId ? 'Sân nhà' : 'Sân khách'}</span></p>
                <div className="my-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
                  {[f.home, f.away].map((id, i) => {
                    const c = clubById(id);
                    return (
                      <div key={id} className={`flex flex-col gap-2 ${i ? 'items-end text-right' : 'items-start'}`}>
                        <Crest club={c} size={96} className="md:size-36" />
                        <h1 className="poster text-[32px] leading-[1.2] sm:text-5xl md:text-6xl">{c.short}</h1>
                      </div>
                    );
                  })}
                </div>
                <p className="mb-4 leading-snug md:mb-0 md:text-lg">
                  {clubById(f.home).stadium}. {foe.short} {table[0]!.played ? `đang đứng thứ ${rank(foe.id)}, ` : ''}đá theo lối {foe.style.label.toLowerCase()}.
                </p>
              </div>
              <div>
                <button type="button" className="btn-main min-h-17! text-[30px]!" disabled={waiting || simulating} onClick={() => (save.live ? beginMatch() : go('truoctran'))}>
                  {waiting || simulating ? 'Đang đá nốt vòng này' : 'Vào trận'}
                </button>
                {save.live && <p className="mt-2 text-center font-semibold">Trận đang đá dở, vào là đá tiếp.</p>}
              </div>
            </div>
          ) : (
            <div className="md:max-w-xl">
              <h1 className="poster text-6xl">Hết mùa</h1>
              <p className="my-4 text-lg">{clubById(save.clubId).name} cán đích ở vị trí thứ {rank(save.clubId)}.</p>
              <button type="button" className="btn-main" onClick={() => go('hetmua')}>Xem tổng kết mùa</button>
            </div>
          )}
        </Wrap>
      </section>
      <Wrap className="grid gap-8 py-6 md:grid-cols-2 md:gap-12 md:py-10">
        <section>
          <Head right={<button type="button" className="-my-2 min-h-11 font-body text-[15px] font-semibold normal-case underline underline-offset-4" onClick={() => go('giaidau')}>Cả bảng</button>}>Bảng xếp hạng</Head>
          <LeagueTable table={table} me={save.clubId} near={2} />
        </section>
        <section>
          <Head right={<Form form={table[rank(save.clubId) - 1]!.form} />}>Kết quả gần nhất</Head>
          {last ? (
            <div className="grid gap-3 py-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                {[last.home, last.away].map((id, i) => (
                  <span key={id} className={`flex min-w-0 items-center gap-2 font-semibold ${i ? 'order-3 flex-row-reverse text-right' : ''}`}><Crest club={clubById(id)} size={40} />{clubById(id).short}</span>
                ))}
                <span className="poster order-2 text-4xl whitespace-nowrap">{last.score[0]} - {last.score[1]}</span>
              </div>
              <Scorers r={last} players={save.players} />
            </div>
          ) : (
            <p className="py-3 text-mute">Mùa giải chưa bắt đầu. {clubById(save.clubId).intro}</p>
          )}
        </section>
      </Wrap>
    </>
  );
}
