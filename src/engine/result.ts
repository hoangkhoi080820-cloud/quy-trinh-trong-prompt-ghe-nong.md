import type { Fixture, MatchPlayer, MatchResult, MatchState } from './types';

/** Điểm chấm sau trận, thang 10, mốc 6,3. */
export function playerRating(s: MatchState, p: MatchPlayer): number {
  const st = p.stats;
  const foe = s.teams[p.side === 0 ? 1 : 0].stats.goals;
  const me = s.teams[p.side].stats.goals;
  const back = p.role === 'TM' || p.role === 'TRV' || p.role === 'HVT' || p.role === 'HVP';
  let r = 6.3 + st.goals * 1.1 + st.assists * 0.7 + st.keyPasses * 0.12 + st.onTarget * 0.12 + st.tackles * 0.14 + st.interceptions * 0.1
    + st.dribbles * 0.05 + st.saves * 0.22 - st.fouls * 0.08 - p.yellow * 0.3 - (p.red ? 1.4 : 0);
  if (st.passes >= 4) r += (st.passesOk / st.passes - 0.8) * 1.2;
  if (back) r += foe === 0 ? 0.6 : -0.22 * foe;
  r += me > foe ? 0.25 : me < foe ? -0.25 : 0;
  if (st.minutes < 20) r = 6.2 + (r - 6.2) * 0.6;
  return Math.round(Math.max(3, Math.min(10, r)) * 10) / 10;
}

export const everyone = (s: MatchState): MatchPlayer[] =>
  s.teams.flatMap((t) => [...t.on, ...t.gone]).filter((p) => p.stats.minutes > 0);

export function toResult(s: MatchState, f: Fixture): MatchResult {
  const all = everyone(s);
  const ratings: Record<string, number> = {};
  let motm = all[0]!;
  for (const p of all) {
    ratings[p.id] = playerRating(s, p);
    if (ratings[p.id]! > ratings[motm.id]!) motm = p;
  }
  return {
    fixtureId: f.id, round: f.round, home: f.home, away: f.away,
    score: [s.teams[0].stats.goals, s.teams[1].stats.goals],
    goals: s.goals.map((g) => ({ ...g })),
    yellows: all.filter((p) => p.yellow > 0).map((p) => p.id),
    reds: all.filter((p) => p.red).map((p) => p.id),
    played: all.map((p) => p.id),
    motm: motm.id, ratings,
    stats: [round(s.teams[0].stats), round(s.teams[1].stats)],
  };
}

const round = <T extends { xg: number }>(t: T): T => ({ ...t, xg: Math.round(t.xg * 100) / 100 });
