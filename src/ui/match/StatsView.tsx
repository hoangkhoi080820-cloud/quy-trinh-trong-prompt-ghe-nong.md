import type { TeamStats } from '../../engine/types';
import type { Kit } from '../../render/color';

export function StatsView({ stats, kits, names }: { stats: [TeamStats, TeamStats]; kits: [Kit, Kit]; names: [string, string] }) {
  const [h, a] = stats;
  const poss = h.possTicks + a.possTicks || 1;
  const pct = (s: TeamStats) => (s.passes ? Math.round((s.passesOk / s.passes) * 100) : 0);
  const rows: [string, number, number, ((n: number) => string)?][] = [
    ['Kiểm soát bóng', (h.possTicks / poss) * 100, (a.possTicks / poss) * 100, (n) => `${Math.round(n)}%`],
    ['Cú sút', h.shots, a.shots],
    ['Trúng đích', h.onTarget, a.onTarget],
    ['Bàn thắng kỳ vọng (xG)', h.xg, a.xg, (n) => n.toFixed(2).replace('.', ',')],
    ['Phạt góc', h.corners, a.corners],
    ['Đường chuyền', h.passes, a.passes],
    ['Chuyền chính xác', pct(h), pct(a), (n) => `${n}%`],
    ['Đoạt bóng', h.tackles, a.tackles],
    ['Phạm lỗi', h.fouls, a.fouls],
    ['Việt vị', h.offsides, a.offsides],
    ['Thẻ vàng', h.yellows, a.yellows],
    ['Thẻ đỏ', h.reds, a.reds],
  ];
  return (
    <div className="grid gap-3 px-3 py-3">
      <div className="flex justify-between gap-4 font-semibold">
        {names.map((n, i) => (
          <span key={n} className="flex items-center gap-2"><i className="block size-3.5 border border-ink" style={{ background: kits[i]!.main }} />{n}</span>
        ))}
      </div>
      {rows.map(([label, x, y, f = String]) => (
        <div key={label}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="num w-14 text-xl leading-tight">{f(x)}</span>
            <span className="text-center text-sm text-mute">{label}</span>
            <span className="num w-14 text-right text-xl leading-tight">{f(y)}</span>
          </div>
          <div className="flex h-2 gap-1">
            <div className="flex flex-1 justify-end bg-wash"><div className="border-ink/50 [border-width:0.500px]" style={{ width: `${(x / (x + y || 1)) * 100}%`, background: kits[0].main }} /></div>
            <div className="flex-1 bg-wash"><div className="h-full border-ink/50 [border-width:0.500px]" style={{ width: `${(y / (x + y || 1)) * 100}%`, background: kits[1].main }} /></div>
          </div>
        </div>
      ))}
    </div>
  );
}
