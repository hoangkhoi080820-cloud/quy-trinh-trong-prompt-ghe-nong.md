/** Logic mùa giải thuần: tạo ván, đá vòng, thống kê. Không phụ thuộc React hay trình duyệt. */
import { autoSheet, suggestTactics } from '../ai/coach';
import { simulateFixture } from '../ai/fixture';
import { CLUB_IDS, clubById } from '../data/clubs';
import { generateLeague, squadOf } from '../data/squads';
import { hashSeed } from '../engine/rng';
import { buildSchedule } from '../engine/schedule';
import { buildTable } from '../engine/table';
import type { DecisionRecord, Fixture, MatchResult, Player, TableRow } from '../engine/types';
import { SAVE_VERSION, type Save } from './storage';

export const ROUNDS = 18;

export function newGame(clubId: string, seed: number): Save {
  const players = generateLeague(seed);
  const club = clubById(clubId);
  const squad = squadOf(players, clubId);
  return {
    v: SAVE_VERSION, seed, season: 1, clubId, players,
    fixtures: buildSchedule(CLUB_IDS, hashSeed(seed, 'lich', 1)), results: [], round: 1,
    sheet: autoSheet(clubId, squad, suggestTactics(club, squad)), recentSituations: [], live: null, last: null, history: [],
  };
}

/** Mùa mới: giữ CLB, cầu thủ và chiến thuật, bốc lại lịch. */
export function nextSeason(s: Save): Save {
  const table = tableOf(s);
  const position = table.findIndex((r) => r.clubId === s.clubId) + 1;
  const season = s.season + 1;
  return {
    ...s, season, results: [], round: 1, live: null, last: null,
    fixtures: buildSchedule(CLUB_IDS, hashSeed(s.seed, 'lich', season)),
    history: [...s.history, { season: s.season, clubId: s.clubId, position, points: table[position - 1]!.points, champion: table[0]!.clubId }],
  };
}

export const seasonSeed = (s: Save): number => hashSeed(s.seed, 'mua', s.season);
export const tableOf = (s: Save): TableRow[] => buildTable(CLUB_IDS, s.results);
export const roundFixtures = (s: Save, round: number): Fixture[] => s.fixtures.filter((f) => f.round === round);
export const myFixture = (s: Save, round = s.round): Fixture | undefined =>
  s.fixtures.find((f) => f.round === round && (f.home === s.clubId || f.away === s.clubId));
export const resultOf = (s: Save, fixtureId: string): MatchResult | undefined => s.results.find((r) => r.fixtureId === fixtureId);

/** Các trận của vòng hiện tại chưa có kết quả, trừ trận của người chơi. */
export const pendingOthers = (s: Save): Fixture[] => {
  const mine = myFixture(s);
  return roundFixtures(s, s.round).filter((f) => f.id !== mine?.id && !resultOf(s, f.id));
};

/** Ghi kết quả trận của người chơi. Vòng đấu chỉ khép lại khi mọi trận đã có kết quả. */
export function recordMine(s: Save, result: MatchResult, decisions: DecisionRecord[]): Save {
  if (resultOf(s, result.fixtureId)) return s;
  const seen = decisions.map((d) => d.situationId);
  return {
    ...s, results: [...s.results, result], live: null, last: { fixtureId: result.fixtureId, decisions },
    recentSituations: [...seen, ...s.recentSituations.filter((x) => !seen.includes(x))].slice(0, 9),
  };
}

export function simulateOne(s: Save, f: Fixture): Save {
  if (resultOf(s, f.id)) return s;
  return { ...s, results: [...s.results, simulateFixture(s.players, f, seasonSeed(s))] };
}

/** Sang vòng mới nếu vòng này đã đá xong. */
export function closeRound(s: Save): Save {
  const done = roundFixtures(s, s.round).every((f) => resultOf(s, f.id));
  return done && s.round <= ROUNDS ? { ...s, round: s.round + 1 } : s;
}

export const isOver = (s: Save): boolean => s.round > ROUNDS;

export interface PlayerSeason {
  player: Player;
  apps: number;
  goals: number;
  assists: number;
  yellows: number;
  reds: number;
  motm: number;
  rating: number; // điểm trung bình, 0 nếu chưa đá
}

export function playerStats(s: Save): Map<string, PlayerSeason> {
  const out = new Map<string, PlayerSeason>();
  const get = (id: string): PlayerSeason => {
    let r = out.get(id);
    if (!r) {
      r = { player: s.players[id]!, apps: 0, goals: 0, assists: 0, yellows: 0, reds: 0, motm: 0, rating: 0 };
      out.set(id, r);
    }
    return r;
  };
  for (const id in s.players) get(id);
  for (const r of s.results) {
    for (const id of r.played) {
      const p = get(id);
      p.rating = (p.rating * p.apps + (r.ratings[id] ?? 6)) / (p.apps + 1);
      p.apps++;
    }
    for (const g of r.goals) {
      get(g.scorer).goals++;
      if (g.assist) get(g.assist).assists++;
    }
    r.yellows.forEach((id) => get(id).yellows++);
    r.reds.forEach((id) => get(id).reds++);
    get(r.motm).motm++;
  }
  return out;
}

export function leaders(s: Save, key: 'goals' | 'assists', n: number): PlayerSeason[] {
  return [...playerStats(s).values()].filter((p) => p[key] > 0)
    .sort((a, b) => b[key] - a[key] || a.apps - b.apps || b.rating - a.rating || a.player.id.localeCompare(b.player.id)).slice(0, n);
}
