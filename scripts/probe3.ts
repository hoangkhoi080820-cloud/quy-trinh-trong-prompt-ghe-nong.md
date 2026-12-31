import { applyOverrides } from './override'; applyOverrides(process.argv.slice(2));
import { labSetup, NEUTRAL } from './lab';
import { createMatch, step } from '../src/engine/match';
import { fu } from '../src/engine/state';
const act: Record<string, Record<string, number>> = {}; const ok: Record<string, [number, number]> = {};
const bump = (z: string, k: string) => { (act[z] ??= {})[k] = (act[z]![k] ?? 0) + 1; };
for (let i = 0; i < 40; i++) {
  const s = createMatch(labSetup(i * 7 + 1, { r: 66, t: NEUTRAL }, { r: 66, t: NEUTRAL }));
  let cur: { side: number; key: string } | null = null;
  while (s.phase !== 'full') {
    const pre = s.ball.owner; const th = s.think;
    step(s);
    const p = pre ? s.byId.get(pre)! : null;
    if (p && th <= 1 && !s.ball.flight && s.ball.owner === pre) bump('z' + Math.floor(fu(p.side, p.x) / 15), 'carry');
    if (p && s.ball.flight && s.ball.flight.t === 0) {
      const f = s.ball.flight; const z = 'z' + Math.floor(fu(p.side, p.x) / 15);
      const fw = fu(p.side, f.tx) - fu(p.side, f.fx); const k = f.kind === 'pass' ? (f.loft > 2 ? 'long' : fw > 12 ? 'fwd++' : fw > 3 ? 'fwd' : fw > -3 ? 'sq' : 'back') : f.kind;
      bump(z, k); cur = { side: p.side, key: z + k };
    } else if (cur && (s.ball.owner || s.phase === 'dead')) { const c = (ok[cur.key] ??= [0, 0]); c[1]++; if (s.possSide === cur.side) c[0]++; cur = null; }
  }
}
for (const z of Object.keys(act).sort()) { const t = Object.values(act[z]!).reduce((a, b) => a + b, 0); console.log(z, t, Object.entries(act[z]!).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / t * 100).toFixed(0)}%${ok[z + k] ? '(' + (ok[z + k]![0] / ok[z + k]![1] * 100).toFixed(0) + ')' : ''}`).join('  ')); }
