/** Bàn thắng, cú sút và kiến tạo chia theo vị trí đá: tsx scripts/scorers.ts [số_trận] [khoá=giá_trị] */
import { setupFixture, matchSeed } from '../src/ai/fixture';
import { LiveMatch } from '../src/ai/live';
import { CLUB_IDS } from '../src/data/clubs';
import { generateLeague } from '../src/data/squads';
import { everyone } from '../src/engine/result';
import { buildSchedule } from '../src/engine/schedule';
import { applyOverrides } from './override';

const args = process.argv.slice(2);
applyOverrides(args);
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 180);
const by: Record<string, { g: number; s: number; a: number; n: number; hd: number }> = {};
let top = 0, seasons = 0, games = 0;
for (let sn = 0; games < N; sn++) {
  const players = generateLeague(sn);
  const goals: Record<string, number> = {}, team: Record<string, number> = {};
  for (const f of buildSchedule(CLUB_IDS, sn)) {
    const s = new LiveMatch(setupFixture(players, f, matchSeed(sn, f)).setup).finish();
    games++;
    for (const p of everyone(s)) {
      const r = (by[p.role] ??= { g: 0, s: 0, a: 0, n: 0, hd: 0 });
      r.g += p.stats.goals; r.s += p.stats.shots; r.a += p.stats.assists; r.n += p.stats.minutes / 90;
      goals[p.id] = (goals[p.id] ?? 0) + p.stats.goals;
      team[players[p.id]!.clubId] = (team[players[p.id]!.clubId] ?? 0) + p.stats.goals;
    }
  }
  const share = CLUB_IDS.map((c) => Math.max(...Object.entries(goals).filter(([id]) => players[id]!.clubId === c).map(([, g]) => g)) / (team[c] || 1));
  top += share.reduce((x, y) => x + y, 0) / 10; seasons++;
  console.log(`mùa ${sn}: vua phá lưới ${Math.max(...Object.values(goals))} bàn, người ghi nhiều nhất đội chiếm ${share.map((x) => Math.round(x * 100)).join(' ')}%`);
}
const G = Object.values(by).reduce((t, r) => t + r.g, 0);
for (const [k, r] of Object.entries(by)) console.log(k.padEnd(4), `bàn ${(r.g / G * 100).toFixed(0).padStart(3)}%`, `mỗi trận: sút ${(r.s / r.n).toFixed(2)} bàn ${(r.g / r.n).toFixed(2)} kiến tạo ${(r.a / r.n).toFixed(2)}`);
console.log(`trung bình ${(top / seasons * 100).toFixed(0)}%`);
