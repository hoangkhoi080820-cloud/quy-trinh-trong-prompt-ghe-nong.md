import { applyOverrides } from './override'; applyOverrides(process.argv.slice(2));
import { labSetup, NEUTRAL, runToEnd } from './lab';
const n = +(process.argv[2] ?? 200);
const t0 = performance.now();
const a: Record<string, number> = {};
const add = (k: string, v: number) => (a[k] = (a[k] ?? 0) + v);
let hw = 0, d = 0; const ev: Record<string, number> = {};
for (let i = 0; i < n; i++) {
  const s = runToEnd(labSetup(i * 7 + 1, { r: 66, t: NEUTRAL }, { r: 66, t: NEUTRAL }));
  const [h, w] = s.teams;
  add('ticks', s.tick / 2);
  for (const t of s.teams) { for (const k in t.stats) add(k, (t.stats as any)[k]); add('stamina', t.on.filter(p => p.role !== 'TM').reduce((x, p) => x + p.stamina, 0) / t.on.length); }
  if (h.stats.goals > w.stats.goals) hw++; else if (h.stats.goals === w.stats.goals) d++;
  for (const e of s.events) ev[e.type] = (ev[e.type] ?? 0) + 1;
}
console.log(`${((performance.now() - t0) / n).toFixed(1)} ms/trận`, 'home', hw / n, 'draw', d / n);
console.log(Object.fromEntries(Object.entries(a).map(([k, v]) => [k, +(v / n / 2).toFixed(2)])));
console.log('sk/trận', Object.fromEntries(Object.entries(ev).map(([k, v]) => [k, +(v / n).toFixed(2)])));
