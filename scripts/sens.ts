/** Độ nhạy: thay đổi từng thông số của một đội, giữ nguyên đội kia. tsx scripts/sens.ts 400 [khoá=giá_trị] */
import type { Params } from '../src/engine/types';
import { NEUTRAL } from './lab';
import { runPool } from './pool';
import type { Job, Tally } from './sim-worker';
const args = process.argv.slice(2);
const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 400);
const pickT = args.find((a) => a.startsWith('chi:'))?.slice(4).split(',');
let tests: [string, Partial<Params>][] = [
  ['line+5', { line: 5 }], ['line-5', { line: -5 }], ['push+.4', { push: 0.4 }], ['push-.4', { push: -0.4 }],
  ['risk+.15', { risk: 0.15 }], ['risk-.15', { risk: -0.15 }], ['press+.4', { press: 0.4 }], ['press-.35', { press: -0.35 }],
  ['tempo+.4', { tempo: 0.4 }], ['tempo-.35', { tempo: -0.35 }], ['marking+.2', { marking: 0.2 }], ['marking-.2', { marking: -0.2 }],
  ['shoot+.3', { shoot: 0.3 }], ['cross+.4', { cross: 0.4 }], ['long+.3', { long: 0.3 }], ['dribble+.3', { dribble: 0.3 }], ['aggr+.3', { aggression: 0.3 }], ['aggr-.3', { aggression: -0.3 }], ['width+.08', { width: 0.08 }], ['waste+.6', { waste: 0.6 }],
];
if (pickT) tests = tests.filter(([k]) => pickT.some((q) => k.startsWith(q)));
const CH = 50;
const jobs: Job[] = tests.flatMap(([, s], k) => Array.from({ length: Math.ceil(n / CH) }, (_, i) => ({ kind: 'lab' as const, seed: 9000 + k * 100 + i, n: CH, a: { r: 66, t: NEUTRAL, s }, b: { r: 66, t: NEUTRAL } })));
const r = await runPool<Job, Tally>(jobs, args.filter((a) => a.includes('=')));
const per = jobs.length / tests.length;
tests.forEach(([name], k) => {
  const g = r.slice(k * per, (k + 1) * per);
  const f = (key: keyof Tally) => g.reduce((t, x) => t + x[key], 0);
  console.log(name.padEnd(12), `thắng ${(f('aWin') / (f('aWin') + f('bWin')) * 100).toFixed(1)}%`, `bàn ${(f('aGoals') / f('n')).toFixed(2)}-${(f('bGoals') / f('n')).toFixed(2)}`);
});
