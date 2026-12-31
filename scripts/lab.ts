/** Phòng thí nghiệm: tạo hai đội nhân tạo có điểm tổng định trước để đo cân bằng. */
import { makeAttrs } from '../src/data/squads';
import { FORMATIONS } from '../src/engine/formations';
import { applyCommand, createMatch, step } from '../src/engine/match';
import { hashSeed, makeRng } from '../src/engine/rng';
import type { MatchSetup, MatchState, Params, Player, Pos, Tactics, TeamSheet } from '../src/engine/types';

export const NEUTRAL: Tactics = { formation: '4-4-2', mentality: 1, pressing: 1, tempo: 1 };

export function labTeam(key: string, rating: number, tactics: Tactics, seed: number, players: Record<string, Player>): TeamSheet {
  const rng = makeRng(hashSeed(seed, key));
  const mk = (pos: Pos, i: number, r: number): string => {
    const id = `${key}-${i}`;
    players[id] = { id, clubId: key, name: id, short: id, age: 25, number: i + 1, pos, alt: [], attrs: makeAttrs(rng, pos, r, 4) };
    return id;
  };
  const starters = FORMATIONS[tactics.formation].map((s, i) => mk(s.pos, i, rating));
  const bench = (['TM', 'TRV', 'HVT', 'TVG', 'TVP', 'CP', 'TD'] as Pos[]).map((p, i) => mk(p, 11 + i, rating - 4));
  return { clubId: key, tactics, starters, bench };
}

export interface LabSide {
  r: number;
  t: Tactics;
  s?: Partial<Params>;
}

export function labSetup(seed: number, a: LabSide, b: LabSide): MatchSetup {
  const players: Record<string, Player> = {};
  const sheets: [TeamSheet, TeamSheet] = [labTeam('A', a.r, a.t, seed, players), labTeam('B', b.r, b.t, seed + 1, players)];
  return { seed: hashSeed(seed, 'tran'), sheets, styles: [a.s ?? {}, b.s ?? {}], players, names: ['A', 'B'], human: null };
}

export function runToEnd(setup: MatchSetup): MatchState {
  const s = createMatch(setup);
  for (let guard = 0; s.phase !== 'full'; guard++) {
    if (guard > 6000) throw new Error('Trận đấu không kết thúc');
    if (s.pending) applyCommand(s, { t: 'decide', side: setup.human!, choice: 0, auto: true });
    step(s);
  }
  return s;
}
