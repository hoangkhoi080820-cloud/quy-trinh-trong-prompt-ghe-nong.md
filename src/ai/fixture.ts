import { clubById } from '../data/clubs';
import { squadOf } from '../data/squads';
import { hashSeed } from '../engine/rng';
import { toResult } from '../engine/result';
import type { Fixture, MatchResult, MatchSetup, Player, Side, TeamSheet } from '../engine/types';
import { prepareTeam, type Plan } from './coach';
import { LiveMatch } from './live';

export const matchSeed = (seasonSeed: number, f: Fixture): number => hashSeed(seasonSeed, f.id, 'tran');

/** Kế hoạch của HLV AI cho một đội trong trận này. */
export function planFor(players: Record<string, Player>, f: Fixture, side: Side, seed: number): Plan {
  const [me, foe] = side === 0 ? [f.home, f.away] : [f.away, f.home];
  return prepareTeam(clubById(me), squadOf(players, me), clubById(foe), squadOf(players, foe), side === 0, seed);
}

/** Dựng trận đấu. Có `mine` thì đội đó do người chơi dẫn dắt. */
export function setupFixture(
  players: Record<string, Player>, f: Fixture, seed: number, mine?: { sheet: TeamSheet; recent: string[] },
): { setup: MatchSetup; why: [string, string] } {
  const human: Side | null = mine ? (mine.sheet.clubId === f.home ? 0 : 1) : null;
  const plans = ([0, 1] as Side[]).map((sd) => (sd === human ? null : planFor(players, f, sd, seed)));
  const sheet = (sd: Side) => plans[sd]?.sheet ?? mine!.sheet;
  const style = (sd: Side) => clubById(sd === 0 ? f.home : f.away).style.bias;
  const need: Record<string, Player> = {};
  for (const p of [...squadOf(players, f.home), ...squadOf(players, f.away)]) need[p.id] = p;
  return {
    setup: {
      seed, sheets: [sheet(0), sheet(1)], styles: [style(0), style(1)], players: need,
      names: [clubById(f.home).short, clubById(f.away).short], human, recentSituations: mine?.recent ?? [],
    },
    why: [plans[0]?.why ?? '', plans[1]?.why ?? ''],
  };
}

/** Mô phỏng nhanh một trận giữa hai HLV AI. */
export function simulateFixture(players: Record<string, Player>, f: Fixture, seasonSeed: number): MatchResult {
  const { setup } = setupFixture(players, f, matchSeed(seasonSeed, f));
  return toResult(new LiveMatch(setup).finish(), f);
}
