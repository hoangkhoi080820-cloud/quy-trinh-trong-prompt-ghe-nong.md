import { planFor, setupFixture } from '../src/ai/fixture';
import { LiveMatch } from '../src/ai/live';
import { CLUB_IDS } from '../src/data/clubs';
import { generateLeague } from '../src/data/squads';
import { applyCommand, step } from '../src/engine/match';
import { hashSeed } from '../src/engine/rng';
import { buildSchedule } from '../src/engine/schedule';
import type { MatchState } from '../src/engine/types';
import { labSetup, runToEnd, type LabSide } from './lab';
import { applyOverrides } from './override';

applyOverrides(process.argv.slice(2));

export type Job =
  | { kind: 'league'; from: number; to: number; human?: boolean }
  | { kind: 'decide'; from: number; to: number; forks: number }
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

function run(job: Exclude<Job, { kind: 'decide' }>): Tally {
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
    const seed = hashSeed('sim', i);
    const mine = job.human ? { sheet: planFor(players, f, (i % 2) as 0 | 1, seed).sheet, recent: [] } : undefined;
    add(t, new LiveMatch(setupFixture(players, f, seed, mine).setup).finish(), 0);
  }
  return t;
}

export type Branch = Record<string, { n: number; pts: number; gd: number }>;

/** Tại mỗi thẻ tình huống, rẽ nhánh theo từng lựa chọn với nhiều seed rồi so điểm số cuối trận. */
function branch(job: Extract<Job, { kind: 'decide' }>): Branch {
  const out: Branch = {};
  for (let i = job.from; i < job.to; i++) {
    const players = generateLeague(hashSeed('sim', i >> 3));
    const f = buildSchedule(CLUB_IDS, i)[i % 90]!;
    const side = (i % 2) as 0 | 1;
    const m = new LiveMatch(setupFixture(players, f, hashSeed('re', i), { sheet: planFor(players, f, side, i).sheet, recent: [] }).setup);
    while (!m.done) {
      const q = m.state.pending;
      if (q) {
        q.options.forEach((_, c) => {
          const cell = (out[`${q.situationId}#${c}`] ??= { n: 0, pts: 0, gd: 0 });
          for (let k = 0; k < job.forks; k++) {
            const s = structuredClone(m.state);
            applyCommand(s, { t: 'decide', side, choice: c });
            s.rng.s = hashSeed(i, s.tick, k); // cùng seed cho mọi lựa chọn
            s.setup = { ...s.setup, human: null };
            while (s.phase !== 'full') step(s);
            const d = s.teams[side].stats.goals - s.teams[side === 0 ? 1 : 0].stats.goals;
            cell.n++;
            cell.gd += d;
            cell.pts += d > 0 ? 3 : d === 0 ? 1 : 0;
          }
        });
      }
      m.assist();
      m.advance();
    }
  }
  return out;
}

process.on('message', (m: { i: number; job: Job }) => {
  process.send!({ i: m.i, r: m.job.kind === 'decide' ? branch(m.job) : run(m.job) });
});
