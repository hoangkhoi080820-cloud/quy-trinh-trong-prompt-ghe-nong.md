/** Mảnh giao diện về giải đấu, dùng ở nhiều màn. */
import { clubById } from '../data/clubs';
import type { Fixture, MatchResult, Player, TableRow } from '../engine/types';
import { Crest } from './Crest';

const FORM = { T: ['bg-good text-white', 'Thắng'], H: ['bg-rule text-ink', 'Hòa'], B: ['bg-bad text-white', 'Bại'] } as const;

export function Form({ form, n = 5 }: { form: readonly ('T' | 'H' | 'B')[]; n?: number }) {
  if (!form.length) return <span className="text-sm text-mute">Chưa đá</span>;
  return (
    <span className="inline-flex gap-0.5" aria-label={`Phong độ: ${form.slice(-n).map((f) => FORM[f][1]).join(', ')}`}>
      {form.slice(-n).map((f, i) => <b key={i} aria-hidden="true" className={`num grid size-5.5 place-items-center text-[15px] leading-none ${FORM[f][0]}`}>{f}</b>)}
    </span>
  );
}

export function LeagueTable({ table, me, near, full }: { table: TableRow[]; me: string; near?: number; full?: boolean }) {
  const at = table.findIndex((r) => r.clubId === me);
  // Hai đội trên, hai đội dưới; ở đầu hoặc cuối bảng thì dồn về phía còn lại để luôn đủ hàng.
  const from = near === undefined ? 0 : Math.max(0, Math.min(at - near, table.length - near * 2 - 1));
  const rows = near === undefined ? table : table.slice(from, from + near * 2 + 1);
  return (
    <table>
      <thead>
        <tr>
          <th scope="col" aria-label="Hạng" className="w-8" /><th scope="col" className="l">Đội</th><th scope="col">Trận</th>
          {full && <><th scope="col">T</th><th scope="col">H</th><th scope="col">B</th><th scope="col" className="hidden sm:table-cell">Bàn</th></>}
          <th scope="col">HS</th><th scope="col">Điểm</th>
          {full && <th scope="col" className="hidden md:table-cell">Phong độ</th>}
        </tr>
      </thead>
      <tbody className="num text-lg leading-none">
        {rows.map((r, i) => {
          const c = clubById(r.clubId);
          return (
            <tr key={r.clubId} className={r.clubId === me ? 'me' : ''}>
              <td>{from + i + 1}</td>
              <td className="l">
                <span className="flex items-center gap-2 font-body text-[15px] font-semibold"><Crest club={c} size={26} /><span className={full ? 'max-[400px]:hidden' : ''}>{c.short}</span>{full && <span className="hidden max-[400px]:inline">{c.code}</span>}</span>
              </td>
              <td>{r.played}</td>
              {full && <><td>{r.won}</td><td>{r.drawn}</td><td>{r.lost}</td><td className="hidden sm:table-cell">{r.gf}-{r.ga}</td></>}
              <td>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
              <td className="text-[22px]">{r.points}</td>
              {full && <td className="hidden md:table-cell"><Form form={r.form} /></td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Một dòng trận đấu: có kết quả thì hiện tỉ số, chưa đá thì gạch ngang. */
export function MatchRow({ f, r, me, onOpen }: { f: Fixture; r?: MatchResult; me?: string; onOpen?: () => void }) {
  const [h, a] = [clubById(f.home), clubById(f.away)];
  const mine = f.home === me || f.away === me;
  const Tag = r && onOpen ? 'button' : 'div';
  return (
    <Tag
      {...(r && onOpen ? { type: 'button' as const, onClick: onOpen } : {})}
      className={`grid min-h-13 w-full grid-cols-[minmax(0,1fr)_28px_64px_28px_minmax(0,1fr)] items-center gap-2 border-b border-rule text-[15px] ${mine ? 'bg-wash font-extrabold' : 'font-semibold'} ${r && onOpen ? 'hover:bg-wash' : ''}`}
    >
      <span className="truncate pl-1 text-right">{h.short}</span>
      <Crest club={h} size={28} />
      <span className="num text-center text-2xl leading-none whitespace-nowrap">{r ? `${r.score[0]} - ${r.score[1]}` : <span className="text-base text-mute">chưa đá</span>}</span>
      <Crest club={a} size={28} />
      <span className="truncate pr-1 text-left">{a.short}</span>
    </Tag>
  );
}

/** Người ghi bàn hai bên, gộp các bàn của cùng một người. */
export function Scorers({ r, players, light }: { r: MatchResult; players: Record<string, Player>; light?: boolean }) {
  if (!r.goals.length) return null;
  const col = (side: 0 | 1) => {
    const m = new Map<string, string[]>();
    for (const g of r.goals) if (g.side === side) m.set(g.scorer, [...(m.get(g.scorer) ?? []), `${g.minute}'${g.penalty ? ' (pen)' : ''}`]);
    return [...m];
  };
  return (
    <div className={`grid grid-cols-2 gap-6 text-[15px] leading-snug ${light ? '' : 'text-ink'}`}>
      {([0, 1] as const).map((sd) => (
        <ul key={sd} className={sd ? 'text-left' : 'text-right'}>
          {col(sd).map(([id, mins]) => <li key={id}><b>{players[id]!.short}</b> {mins.join(', ')}</li>)}
        </ul>
      ))}
    </div>
  );
}
