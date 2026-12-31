import { CLUBS, CLUB_IDS } from '../src/data/clubs';
import { generateLeague, squadOf } from '../src/data/squads';
import { bestLineup } from '../src/ai/lineup';
import { hashSeed } from '../src/engine/rng';
import { buildSchedule } from '../src/engine/schedule';
import type { MatchState, TeamSheet } from '../src/engine/types';
import { labSetup, runToEnd, type LabSide } from './lab';
import { applyOverrides } from './override';

applyOverrides(process.argv.slice(2));

export type Job =
  | { kind: 'league'; from: number; to: number }
  | { kind: 'lab'; seed: number; n: number; a: LabSide; b: LabSide };

export interface Tally {
  n: number; home: number; draw: number; away: number; goals: number; shots: number; xg: number; yellows: number; reds: number;
  aWin: number; bWin: number; aGoals: number; bGoals: number; onTarget: number; corners: number; fouls: number; offsides: number; pens: number; passes: number; passesOk: number; crosses: number; tackles: number; subs: number; decisions: number;
}
const zero = (): Tally => ({ n: 0, home: 0, draw: 0, away: 0, goals: 0, shots: 0, xg: 0, yellows: 0, reds: 0, aWin: 0, bWin: 0, aGoals: 0, bGoals: 0, onTarget: 0, corners: 0, fouls: 0, offsides: 0, pens: 0, passes: 0, passesOk: 0, crosses: 0, tackles: 0, subs: 0, decisions: 0 });

function add(t: Tally, s: MatchState, aSide: 0 | 1): void {
  const [h, a] = s.teams;
  const d = h.stats.goals - a.stats.goals;
  t.n++;
  if (d > 0) t.home++;
  else if (d < 0) t.away++;
  else t.draw++;
  if (d) (d > 0 ? 0 : 1) === aSide ? t.aWin++ : t.bWin++;
  t.aGoals += s.teams[aSide].stats.goals;
  t.bGoals += s.teams[aSide ? 0 : 1].stats.goals;
  for (const m of s.teams) {
    for (const k of ['goals', 'shots', 'xg', 'yellows', 'reds', 'onTarget', 'corners', 'fouls', 'offsides', 'passes', 'passesOk', 'crosses', 'tackles'] as const) t[k] += m.stats[k];
    t.subs += m.subsUsed;
  }
  t.pens += s.events.filter((e) => e.type === 'penalty').length;
  t.decisions += s.decisions.length;
}

function run(job: Job): Tally {
  const t = zero();
  if (job.kind === 'lab') {
    for (let i = 0; i < job.n; i++) {
      // Đổi sân luân phiên để loại lợi thế sân nhà.
      const flip = i % 2 === 1;
      const seed = hashSeed(job.seed, i >> 1);
      add(t, runToEnd(flip ? labSetup(seed, job.b, job.a) : labSetup(seed, job.a, job.b)), flip ? 1 : 0);
    }
    return t;
  }
  for (let i = job.from; i < job.to; i++) {
    const season = Math.floor(i / 90);
    const players = generateLeague(hashSeed('sim', season));
    const f = buildSchedule(CLUB_IDS, season)[i % 90]!;
    const sheet = (id: string): TeamSheet => {
      const c = CLUBS.find((x) => x.id === id)!;
      const l = bestLineup(squadOf(players, id), c.style.tactics.formation);
      return { clubId: id, tactics: c.style.tactics, starters: l.starters, bench: l.bench };
    };
    const st = (id: string) => CLUBS.find((x) => x.id === id)!.style.bias;
    add(t, runToEnd({ seed: hashSeed('sim', i), sheets: [sheet(f.home), sheet(f.away)], styles: [st(f.home), st(f.away)], players, names: [f.home, f.away], human: null }), 0);
  }
  return t;
}

process.on('message', (m: { i: number; job: Job }) => {
  process.send!({ i: m.i, r: run(m.job) });
});
