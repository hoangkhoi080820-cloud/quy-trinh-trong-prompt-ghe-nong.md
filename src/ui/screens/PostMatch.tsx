import { useMemo } from 'react';
import { clubById } from '../../data/clubs';
import { POS_NAME } from '../../data/positions';
import { generateLeague } from '../../data/squads';
import type { DecisionRecord, MatchResult, Player } from '../../engine/types';
import { kitsFor } from '../../render/color';
import { isOver, resultOf, roundFixtures, tableOf } from '../../store/season';
import { useGame } from '../../store/game';
import { Head } from '../bits';
import { Crest } from '../Crest';
import { MatchRow, Scorers } from '../league';
import { StatsView } from '../match/StatsView';
import { Wrap } from '../Shell';

function headline(r: MatchResult, me: string | null): string {
  const side = me === null ? null : r.home === me ? 0 : 1;
  const [a, b] = r.score;
  if (side === null) return a === b ? 'Bất phân thắng bại' : `${clubById(a > b ? r.home : r.away).short} thắng`;
  const d = r.score[side] - r.score[side === 0 ? 1 : 0];
  if (d >= 3) return 'Thắng tưng bừng';
  if (d === 2) return 'Thắng gọn gàng';
  if (d === 1) return 'Thắng sát nút';
  if (d === 0) return a + b >= 4 ? 'Hòa mưa bàn thắng' : a === 0 ? 'Hòa không bàn thắng' : 'Chia điểm';
  if (d === -1) return 'Thua sát nút';
  return d === -2 ? 'Thua đau' : 'Ghế đang rất nóng';
}

const TONE = { good: ['Có lợi', 'text-good'], bad: ['Trả giá', 'text-bad'], flat: ['Không rõ rệt', 'text-mute'] } as const;

function Decisions({ list }: { list: DecisionRecord[] }) {
  if (!list.length) return <p className="py-3 text-mute">Trận này không có quyết định nào.</p>;
  return (
    <ol>
      {list.map((d, i) => (
        <li key={i} className="grid grid-cols-[52px_minmax(0,1fr)] gap-2 border-b border-rule py-3">
          <span className="num text-2xl leading-none">{d.minute}'</span>
          <div className="leading-snug">
            <p><b>{d.title.replace(/[!?.]$/, "")}:</b> {d.label}{d.auto ? ' (trợ lý chọn)' : ''}</p>
            {d.outcome && <p className="mt-0.5 text-[15px]"><b className={TONE[d.tone][1]}>{TONE[d.tone][0]}.</b> {d.outcome}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PostMatch() {
  const { save, friendly, simulating, go } = useGame();
  const watching = !!friendly?.result;
  const r = watching ? friendly.result! : resultOf(save!, save!.last!.fixtureId)!;
  const players: Record<string, Player> = useMemo(() => (watching ? generateLeague(friendly!.seed) : save!.players), [watching, friendly, save]);
  const me = watching ? null : save!.clubId;
  const [h, a] = [clubById(r.home), clubById(r.away)];
  const motm = players[r.motm]!;
  const others = watching ? [] : roundFixtures(save!, r.round).filter((f) => f.id !== r.fixtureId);
  const left = others.filter((f) => !resultOf(save!, f.id)).length;
  const rank = me && !left ? tableOf(save!).findIndex((x) => x.clubId === me) + 1 : 0;
  const mg = r.goals.filter((g) => g.scorer === motm.id).length;
  const ma = r.goals.filter((g) => g.assist === motm.id).length;
  const over = !watching && !left && isOver(save!);

  return (
    <div className="min-h-dvh pb-28">
      <section className="rays rays-top">
        <Wrap className="py-6 text-center md:py-10">
          <h1 className="poster text-[40px] md:text-7xl">{headline(r, me)}</h1>
          <div className="my-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 md:gap-8">
            {[h, a].map((c, i) => (
              <div key={c.id} className={`grid justify-items-center gap-1 ${i ? 'order-3' : ''}`}><Crest club={c} size={72} /><b className="leading-tight">{c.short}</b></div>
            ))}
            <p className="poster order-2 text-[76px] leading-[1.15] whitespace-nowrap md:text-[120px]">{r.score[0]} - {r.score[1]}</p>
          </div>
          <Scorers r={r} players={players} light />
        </Wrap>
      </section>
      <Wrap className="grid gap-8 py-6 md:grid-cols-2 md:gap-12 md:py-10">
        <div className="grid content-start gap-8">
          <section>
            <Head>Hay nhất trận</Head>
            <div className="flex items-center gap-4 py-3">
              <Crest club={clubById(motm.clubId)} size={56} />
              <p className="min-w-0 flex-1 leading-snug"><b className="block text-xl">{motm.name}</b>{POS_NAME[motm.pos]}{mg ? `, ${mg} bàn` : ''}{ma ? `, ${ma} kiến tạo` : ''}</p>
              <span className="poster text-5xl">{r.ratings[motm.id]!.toFixed(1).replace('.', ',')}</span>
            </div>
          </section>
          {!watching && <section><Head>Quyết định của bạn</Head><Decisions list={save!.last!.decisions} /></section>}
          {!watching && (
            <section>
              <Head right={<span className="font-body text-[15px] font-semibold normal-case" aria-live="polite">{simulating || left ? `Còn ${left} trận` : `Bạn đứng thứ ${rank}`}</span>}>Cùng vòng {r.round}</Head>
              {others.map((f) => <MatchRow key={f.id} f={f} r={resultOf(save!, f.id)} />)}
            </section>
          )}
        </div>
        <section><Head>Thống kê</Head><div className="-mx-3"><StatsView stats={r.stats} kits={kitsFor(h.colors, a.colors)} names={[h.short, a.short]} /></div></section>
      </Wrap>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-ink bg-paper p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md gap-2">
          {watching ? (
            <>
              <button type="button" className="btn-line shrink-0" onClick={() => go('batdau')}>Thoát</button>
              <button type="button" className="btn-main" onClick={() => go('xemai')}>Xem trận khác</button>
            </>
          ) : (
            <button type="button" className="btn-main" disabled={left > 0} onClick={() => go(over ? 'hetmua' : 'trangchu')}>{left > 0 ? 'Đợi các sân khác' : over ? 'Tổng kết mùa' : 'Về trang chủ'}</button>
          )}
        </div>
      </div>
    </div>
  );
}
