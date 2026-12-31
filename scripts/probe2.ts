import { applyOverrides } from './override'; applyOverrides(process.argv.slice(2));
import { labSetup, NEUTRAL } from './lab';
import { createMatch, step } from '../src/engine/match';
import { fu, pressureOn } from '../src/engine/state';
const h = new Array(11).fill(0); const lossU = new Array(11).fill(0); let dead = 0, tot = 0, loose = 0, flight = 0, own = 0, press = 0, chains = 0, lens: number[] = [];
const spd: number[] = [];
for (let i = 0; i < 40; i++) {
  const s = createMatch(labSetup(i * 7 + 1, { r: 66, t: NEUTRAL }, { r: 66, t: NEUTRAL }));
  let ps = s.possSide, st = s.tick, last = 0;
  while (s.phase !== 'full') { step(s); tot++; if (s.phase === 'dead') dead++; else if (s.ball.flight) flight++; else if (s.ball.owner) { own++; const o = s.byId.get(s.ball.owner)!; press += pressureOn(s, o); spd.push(Math.hypot(o.vx, o.vy)); } else loose++;
    const u = fu(s.possSide, s.ball.x); h[Math.max(0, Math.floor(u / 10.5))]++;
    if (s.possSide !== ps) { chains++; lossU[Math.max(0, Math.min(10, Math.floor(last / 10.5)))]++; lens.push(s.tick - st); st = s.tick; ps = s.possSide; }
    last = u; }
}
const p = (a: number[]) => { const t = a.reduce((x, y) => x + y, 0); return a.map(x => +(x / t * 100).toFixed(1)).join(' '); };
console.log('vị trí bóng', p(h)); console.log('mất bóng  ', p(lossU));
console.log({ dead: dead / tot, loose: loose / tot, flight: flight / tot, own: own / tot, press: press / own, chains: chains / 40, len: lens.reduce((a, b) => a + b, 0) / lens.length, spd: spd.reduce((a, b) => a + b, 0) / spd.length });
