/** Đo tác dụng của từng chỉ đạo nhanh nếu giữ suốt trận: tsx scripts/orders.ts [số_trận] */
import { applyOverrides } from './override';
import { B } from '../src/engine/balance';
import type { OrderId } from '../src/engine/types';
import { NEUTRAL } from './lab';
import { runPool } from './pool';
import type { Job, Tally } from './sim-worker';
applyOverrides(process.argv.slice(3));
const n = Number(process.argv[2] ?? 800);
for (const id of ['up', 'back', 'press'] as OrderId[]) {
  const s = B.order.effects[id];
  const jobs: Job[] = Array.from({ length: n / 50 }, (_, i) => ({ kind: 'lab' as const, seed: 7000 + i, n: 50, a: { r: 66, t: NEUTRAL, s }, b: { r: 66, t: NEUTRAL } }));
  const r = await runPool<Job, Tally>(jobs, process.argv.slice(3));
  const f = (k: keyof Tally) => r.reduce((t, x) => t + x[k], 0);
  console.log(id.padEnd(6), `thắng ${(f('aWin') / (f('aWin') + f('bWin')) * 100).toFixed(1)}% · bàn thắng ${(f('aGoals') / f('n')).toFixed(2)} · bàn thua ${(f('bGoals') / f('n')).toFixed(2)}`);
}
