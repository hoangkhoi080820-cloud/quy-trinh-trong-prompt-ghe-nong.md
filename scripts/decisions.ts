/** Báo cáo tình huống quyết định: tần suất và điểm trung bình của từng lựa chọn. npm run sim:quyetdinh [-- số_trận] */
import { SITUATIONS } from '../src/data/situations';
import { runPool } from './pool';
import type { Branch, Job } from './sim-worker';
const args = process.argv.slice(2);
const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 240);
const forks = Number(args.find((a) => a.startsWith("nhanh:"))?.slice(6) ?? 6);
const jobs: Job[] = [];
for (let i = 0; i < n; i += 5) jobs.push({ kind: 'decide', from: i, to: Math.min(n, i + 5), forks });
const res = await runPool<Job, Branch>(jobs, args.filter((a) => a.includes('=')));
const all: Branch = {};
for (const r of res) for (const k in r) {
  const c = (all[k] ??= { n: 0, pts: 0, gd: 0 });
  for (const f of ['n', 'pts', 'gd'] as const) c[f] += r[k]![f];
}
console.log(`${n} trận. Mỗi ô: điểm trung bình cuối trận (hiệu số). Chênh dưới 0,15 điểm coi như ngang nhau.\n`);
for (const t of SITUATIONS) {
  const cells = [0, 1, 2].map((i) => all[`${t.id}#${i}`]).filter((c) => !!c);
  if (!cells.length) {
    console.log(t.id.padEnd(24), 'chưa gặp');
    continue;
  }
  const names = t.luaChon === 'nguoiSutPhatDen' ? ['Người 1', 'Người 2', 'Người 3'] : t.luaChon.map((c) => c.nhan);
  const pts = cells.map((c) => c.pts / c.n);
  const spread = Math.max(...pts) - Math.min(...pts);
  console.log(`${spread > 0.3 ? '!' : ' '} ${t.id.padEnd(24)} x${String(cells[0]!.n / forks).padEnd(4)}`, cells.map((c, i) => `${names[i]} ${pts[i]!.toFixed(2)} (${(c.gd / c.n).toFixed(2)})`).join(' | '));
}
