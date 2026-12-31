import { clubById } from '../../data/clubs';
import type { MatchResult } from '../../engine/types';
import { isOver, leaders, playerStats, tableOf, type PlayerSeason } from '../../store/season';
import { useGame } from '../../store/game';
import { Head } from '../bits';
import { Crest } from '../Crest';
import { LeagueTable, MatchRow } from '../league';
import { Wrap } from '../Shell';

const VERDICT = (pos: number, n: number): [string, string] =>
  pos === 1 ? ['Vô địch', 'Cúp đã về. Chiếc ghế mát hẳn đi, ít nhất là tới mùa sau.']
    : pos <= 3 ? ['Trong tốp ba', 'Có huy chương mang về. Chủ tịch bắt tay hơi lâu và hỏi bao giờ thì có cúp.']
      : pos <= 6 ? ['Giữa bảng', 'Không ai bị sa thải vì đứng giữa bảng, nhưng cũng không ai được dựng tượng.']
        : pos < n ? ['Nửa dưới bảng', 'Hội cổ động viên xin một cuộc gặp. Ghế ấm lên thấy rõ.']
          : ['Đội sổ', 'Ghế nóng tới mức phải lót khăn. Mùa sau là cơ hội sửa sai.'];

export function SeasonEnd() {
  const save = useGame((g) => g.save)!;
  const next = useGame((g) => g.newSeason);
  if (!isOver(save)) return null;
  const table = tableOf(save);
  const pos = table.findIndex((r) => r.clubId === save.clubId) + 1;
  const me = table[pos - 1]!;
  const [title, text] = VERDICT(pos, table.length);
  const champ = clubById(table[0]!.clubId);
  const all = [...playerStats(save).values()];
  const best = all.filter((p) => p.apps >= 9).sort((a, b) => b.rating - a.rating)[0];
  const mine = all.filter((p) => p.player.clubId === save.clubId);
  const top = (k: 'goals' | 'assists' | 'motm') => [...mine].sort((a, b) => b[k] - a[k] || a.apps - b.apps)[0]!;
  const margin = (r: MatchResult) => (r.home === save.clubId ? 1 : -1) * (r.score[0] - r.score[1]);
  const games = save.results.filter((r) => r.home === save.clubId || r.away === save.clubId).sort((a, b) => margin(b) - margin(a) || b.score[0] + b.score[1] - a.score[0] - a.score[1]);
  const awards: [string, PlayerSeason | undefined, string][] = [
    ['Vua phá lưới', leaders(save, 'goals', 1)[0], 'bàn'], ['Vua kiến tạo', leaders(save, 'assists', 1)[0], 'kiến tạo'], ['Cầu thủ hay nhất', best, 'điểm trung bình'],
  ];
  const val = (i: number, p: PlayerSeason) => (i === 0 ? p.goals : i === 1 ? p.assists : p.rating.toFixed(2).replace('.', ','));
  return (
    <>
      <section className="rays">
        <Wrap className="grid justify-items-center gap-2 py-8 text-center md:py-14">
          <p className="text-lg font-extrabold">Tổng kết mùa {save.season}</p>
          <Crest club={clubById(save.clubId)} size={120} />
          <h1 className="poster text-[60px] md:text-[110px]">{title}</h1>
          <p className="max-w-lg text-lg leading-snug">{clubById(save.clubId).name} đứng thứ {pos} với {me.points} điểm. {text}</p>
          <div className="mt-4 w-full max-w-sm"><button type="button" className="btn-main" onClick={next}>Đá mùa {save.season + 1}</button></div>
        </Wrap>
      </section>
      <Wrap className="grid gap-8 py-6 md:grid-cols-2 md:gap-12 md:py-10">
        <section>
          <Head>Danh hiệu</Head>
          <div className="flex items-center gap-3 border-b border-rule py-3"><Crest club={champ} size={48} /><p className="leading-tight"><span className="text-sm text-mute">Nhà vô địch</span><b className="block text-xl">{champ.name}</b></p></div>
          {awards.map(([name, p, unit], i) => p && (
            <div key={name} className="flex items-center gap-3 border-b border-rule py-3">
              <Crest club={clubById(p.player.clubId)} size={48} />
              <p className="min-w-0 flex-1 leading-tight"><span className="text-sm text-mute">{name}</span><b className="block truncate text-xl">{p.player.name}</b></p>
              <p className="text-right leading-tight"><b className="num block text-3xl leading-none">{val(i, p)}</b><span className="text-sm text-mute">{unit}</span></p>
            </div>
          ))}
        </section>
        <section>
          <Head>Mùa của bạn</Head>
          <dl className="grid grid-cols-5 border-b-2 border-ink text-center">
            {[['Thắng', me.won], ['Hòa', me.drawn], ['Bại', me.lost], ['Bàn thắng', me.gf], ['Bàn thua', me.ga]].map(([k, v]) => <div key={k} className="py-3"><dd className="num text-4xl leading-none">{v}</dd><dt className="mt-1 text-[13px] text-mute">{k}</dt></div>)}
          </dl>
          <p className="py-3 leading-relaxed">
            Ghi nhiều bàn nhất: <b>{top('goals').player.short}</b> ({top('goals').goals}).{' '}
            Kiến tạo nhiều nhất: <b>{top('assists').player.short}</b> ({top('assists').assists}).{' '}
            Hay nhất trận nhiều lần nhất: <b>{top('motm').player.short}</b> ({top('motm').motm}).
          </p>
          <h3 className="font-semibold">Trận đậm nhất và trận buồn nhất</h3>
          {[games[0]!, games[games.length - 1]!].map((r) => <MatchRow key={r.fixtureId} f={{ id: r.fixtureId, round: r.round, home: r.home, away: r.away }} r={r} />)}
          {save.history.length > 0 && (
            <>
              <h3 className="mt-5 font-semibold">Các mùa trước</h3>
              {save.history.map((h) => <p key={h.season} className="flex justify-between gap-3 border-b border-rule py-2"><span>Mùa {h.season}: hạng {h.position}, {h.points} điểm</span><span className="text-mute">Vô địch: {clubById(h.champion).short}</span></p>)}
            </>
          )}
        </section>
        <section className="md:col-span-2"><Head>Bảng chung cuộc</Head><LeagueTable table={table} me={save.clubId} full /></section>
      </Wrap>
    </>
  );
}
