import { applyOverrides } from './override'; applyOverrides(process.argv.slice(2));
import { writeFileSync } from 'node:fs';
import { labSetup, NEUTRAL } from './lab';
import { createMatch, step } from '../src/engine/match';
import { fu } from '../src/engine/state';
const s = createMatch(labSetup(+(process.env.SEED ?? 5), { r: 66, t: NEUTRAL }, { r: 66, t: NEUTRAL }));
const out: string[] = []; let hold = 0;
while (s.phase !== 'full' && out.length < 24) {
  step(s);
  const u = fu(s.possSide, s.ball.x);
  if (hold > 0) hold--;
  if (hold === 0 && s.phase === 'play' && u > 60) {
    hold = 7;
    const b = s.ball;
    out.push(`<div><svg viewBox="-2 -2 109 72" width="400"><rect x="0" y="0" width="105" height="68" fill="#2e7d4f"/><path d="M52.5 0v68M0 13.8h16.5v40.4H0M105 13.8H88.5v40.4H105M88 13.8" stroke="#fff" fill="none" stroke-width=".3"/>${s.teams.flatMap((t, i) => t.on.map(p => `<circle cx="${p.x}" cy="${p.y}" r="1.6" fill="${i ? '#fff' : '#d22'}" stroke="${p.run > 0 ? 'yellow' : p.stun > 0 ? '#000' : 'none'}" stroke-width=".6"/><path d="M${p.x} ${p.y}L${p.tx} ${p.ty}" stroke="${i ? '#fff' : '#f88'}" stroke-width=".25"/>`)).join('')}${b.flight ? `<path d="M${b.flight.fx} ${b.flight.fy}L${b.flight.tx} ${b.flight.ty}" stroke="gold" stroke-width=".5"/>` : ''}<circle cx="${b.x}" cy="${b.y}" r="1" fill="gold" stroke="#000" stroke-width=".3"/></svg><br>t${s.tick} ${s.possSide ? 'trắng←' : 'đỏ→'} ${b.flight?.kind ?? ''}</div>`);
  }
}
writeFileSync(process.env.OUT!, `<body style="margin:4px;font:12px sans-serif;display:grid;grid-template-columns:repeat(4,400px);gap:4px">${out.join('')}`);
