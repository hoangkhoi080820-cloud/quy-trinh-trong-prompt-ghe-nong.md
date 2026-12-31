import { useState } from 'react';
import { CLUBS, clubById } from '../../data/clubs';
import { POS_CODE, POS_NAME } from '../../data/positions';
import { squadOf } from '../../data/squads';
import { overall } from '../../engine/ratings';
import type { Pos } from '../../engine/types';
import { playerStats, type PlayerSeason } from '../../store/season';
import { useGame } from '../../store/game';
import { AttrBars, Head, Sheet } from '../bits';
import { Crest } from '../Crest';
import { Wrap } from '../Shell';

const LINES: [string, Pos[]][] = [['Thủ môn', ['TM']], ['Hậu vệ', ['TRV', 'HVT', 'HVP']], ['Tiền vệ', ['TVP', 'TVG', 'TVC']], ['Tiền đạo', ['CT', 'CP', 'TD']]];

export function Squad() {
  const save = useGame((g) => g.save)!;
  const [clubId, setClub] = useState(save.clubId);
  const [open, setOpen] = useState<PlayerSeason | null>(null);
  const c = clubById(clubId);
  const stats = playerStats(save);
  const squad = squadOf(save.players, clubId);
  return (
    <>
      <Wrap className="py-5 md:py-10">
        <div className="flex items-center gap-4">
          <Crest club={c} size={76} />
          <div className="min-w-0">
            <h1 className="poster text-[32px] md:text-6xl">{c.name}</h1>
            <p className="text-[15px] leading-snug">{c.stadium}, {c.province}. {c.style.label}.</p>
          </div>
        </div>
        <label className="mt-4 flex items-center gap-3 text-[15px] font-semibold">Xem đội
          <select value={clubId} onChange={(e) => setClub(e.target.value)} className="h-11 min-w-0 flex-1 border-2 border-ink bg-white px-2 md:max-w-xs">
            {CLUBS.map((x) => <option key={x.id} value={x.id}>{x.name}{x.id === save.clubId ? ' (đội bạn)' : ''}</option>)}
          </select>
        </label>
        <div className="mt-6 gap-x-12 md:columns-2">
          {LINES.map(([name, pos]) => (
            <section key={name} className="mb-6 break-inside-avoid">
              <Head>{name}</Head>
              {squad.filter((p) => pos.includes(p.pos)).map((p) => {
                const x = stats.get(p.id)!;
                const starts = clubId === save.clubId && save.sheet.starters.includes(p.id);
                return (
                  <button key={p.id} type="button" onClick={() => setOpen(x)} className="grid min-h-14 w-full grid-cols-[32px_minmax(0,1fr)_auto_38px] items-center gap-2 border-b border-rule text-left hover:bg-wash">
                    <span className="num text-xl">{p.number}</span>
                    <span className="min-w-0 leading-tight"><b className="block truncate">{p.name}</b><span className="text-sm text-mute">{POS_CODE[p.pos]}, {p.age} tuổi{starts ? ', đá chính' : ''}</span></span>
                    <span className="text-right text-sm leading-tight text-mute">{x.apps} trận{x.goals ? <><br />{x.goals} bàn</> : null}</span>
                    <span className="num text-right text-[26px] leading-none">{overall(p)}</span>
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      </Wrap>
      {open && <Profile x={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Profile({ x, onClose }: { x: PlayerSeason; onClose: () => void }) {
  const p = x.player;
  const nums: [string, string | number][] = [['Trận', x.apps], ['Bàn', x.goals], ['Kiến tạo', x.assists], ['Thẻ vàng', x.yellows], ['Thẻ đỏ', x.reds], ['Điểm TB', x.apps ? x.rating.toFixed(1).replace('.', ',') : '-']];
  return (
    <Sheet title={p.name} onClose={onClose}>
      <div className="mb-4 flex items-center gap-4">
        <span className="poster grid h-22 w-20 place-items-center bg-club text-5xl text-on-club">{p.number}</span>
        <p className="flex-1 leading-snug"><b>{POS_NAME[p.pos]}</b><br />{p.age} tuổi, {clubById(p.clubId).short}{p.alt.length > 0 && <><br />Đá thêm: {p.alt.map((a) => POS_NAME[a].toLowerCase()).join(', ')}</>}</p>
        <span className="text-center"><b className="poster block text-5xl">{overall(p)}</b><span className="text-sm text-mute">Sức mạnh</span></span>
      </div>
      <AttrBars p={p} />
      <h3 className="mt-5 mb-1 font-semibold">Mùa này{x.motm ? `, ${x.motm} lần hay nhất trận` : ''}</h3>
      <dl className="grid grid-cols-6 border-y-2 border-ink text-center">
        {nums.map(([k, v]) => <div key={k} className="py-2"><dd className="num text-2xl leading-none">{v}</dd><dt className="mt-1 text-xs text-mute">{k}</dt></div>)}
      </dl>
    </Sheet>
  );
}
