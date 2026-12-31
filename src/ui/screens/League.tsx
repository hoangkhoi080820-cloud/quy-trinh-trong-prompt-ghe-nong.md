import { useState } from 'react';
import { clubById } from '../../data/clubs';
import type { MatchResult } from '../../engine/types';
import { kitsFor } from '../../render/color';
import { leaders, resultOf, roundFixtures, ROUNDS, tableOf, type PlayerSeason } from '../../store/season';
import { useGame } from '../../store/game';
import { Seg, Sheet } from '../bits';
import { Crest } from '../Crest';
import { LeagueTable, MatchRow, Scorers } from '../league';
import { StatsView } from '../match/StatsView';
import { Wrap } from '../Shell';

type Tab = 'bang' | 'lich' | 'ghiban' | 'kientao';
const TABS = [['bang', 'Bảng'], ['lich', 'Lịch đấu'], ['ghiban', 'Ghi bàn'], ['kientao', 'Kiến tạo']] as const;

export function League() {
  const save = useGame((g) => g.save)!;
  const [tab, setTab] = useState<Tab>('bang');
  const [round, setRound] = useState(Math.min(save.round, ROUNDS));
  const [open, setOpen] = useState<MatchResult | null>(null);
  return (
    <Wrap className="max-w-4xl! py-5 md:py-10">
      <h1 className="poster mb-3 text-[40px] md:text-6xl">Giải đấu mùa {save.season}</h1>
      <Seg<Tab> label="Mục" value={tab} items={TABS} onPick={setTab} />
      <div className="mt-4">
        {tab === 'bang' && (
          <>
            <LeagueTable table={tableOf(save)} me={save.clubId} full />
            <p className="mt-3 text-sm text-mute">Bằng điểm thì xét hiệu số, bàn thắng rồi tới đối đầu.</p>
          </>
        )}
        {tab === 'lich' && (
          <>
            <div className="mb-1 flex items-center justify-between">
              <button type="button" className="btn-line w-13 text-xl" disabled={round <= 1} onClick={() => setRound(round - 1)} aria-label="Vòng trước">‹</button>
              <label className="poster flex items-center gap-2 text-2xl">Vòng
                <select value={round} onChange={(e) => setRound(Number(e.target.value))} className="h-11 border-2 border-ink bg-white px-2" aria-label="Chọn vòng">
                  {Array.from({ length: ROUNDS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              <button type="button" className="btn-line w-13 text-xl" disabled={round >= ROUNDS} onClick={() => setRound(round + 1)} aria-label="Vòng sau">›</button>
            </div>
            {roundFixtures(save, round).map((f) => {
              const r = resultOf(save, f.id);
              return <MatchRow key={f.id} f={f} r={r} me={save.clubId} onOpen={r ? () => setOpen(r) : undefined} />;
            })}
          </>
        )}
        {(tab === 'ghiban' || tab === 'kientao') && <Leaders list={leaders(save, tab === 'ghiban' ? 'goals' : 'assists', 20)} k={tab === 'ghiban' ? 'goals' : 'assists'} me={save.clubId} />}
      </div>
      {open && (
        <Sheet title={`${clubById(open.home).short} ${open.score[0]} - ${open.score[1]} ${clubById(open.away).short}`} onClose={() => setOpen(null)}>
          <Scorers r={open} players={save.players} />
          <p className="my-3 text-center">Hay nhất trận: <b>{save.players[open.motm]!.name}</b> ({open.ratings[open.motm]!.toFixed(1).replace('.', ',')})</p>
          <StatsView stats={open.stats} kits={kitsFor(clubById(open.home).colors, clubById(open.away).colors)} names={[clubById(open.home).short, clubById(open.away).short]} />
        </Sheet>
      )}
    </Wrap>
  );
}

function Leaders({ list, k, me }: { list: PlayerSeason[]; k: 'goals' | 'assists'; me: string }) {
  if (!list.length) return <p className="py-4 text-mute">Chưa có ai {k === 'goals' ? 'ghi bàn' : 'kiến tạo'}. Danh sách sẽ đầy lên sau vòng 1.</p>;
  return (
    <table>
      <thead><tr><th scope="col" className="w-9" aria-label="Hạng" /><th scope="col" className="l">Cầu thủ</th><th scope="col">Trận</th><th scope="col">{k === 'goals' ? 'Bàn' : 'Kiến tạo'}</th></tr></thead>
      <tbody>
        {list.map((x) => (
          <tr key={x.player.id} className={x.player.clubId === me ? 'me' : ''}>
            <td className="num text-lg">{1 + list.findIndex((y) => y[k] === x[k])}</td>
            <td className="l"><span className="flex items-center gap-2.5"><Crest club={clubById(x.player.clubId)} size={30} /><span className="leading-tight"><b className="block">{x.player.name}</b><span className="text-sm">{clubById(x.player.clubId).short}</span></span></span></td>
            <td className="num text-lg">{x.apps}</td>
            <td className="num text-2xl leading-none">{x[k]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
