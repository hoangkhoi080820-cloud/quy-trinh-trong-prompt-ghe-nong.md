import { chance, gauss, hashSeed, int, makeRng, pick, type Rng } from '../engine/rng';
import { ratingAt } from '../engine/ratings';
import type { AttrKey, Attrs, Club, Player, Pos } from '../engine/types';
import { CLUBS } from './clubs';
import { makeName } from './names';
import { OUTFIELD_ATTRS } from './positions';

/** Dáng chỉ số theo vị trí, là độ lệch so với điểm tổng. */
const PROFILE: Record<Pos, Record<Exclude<AttrKey, 'keeping'>, number>> = {
  TM: { pace: -22, shoot: -48, pass: -8, dribble: -35, defend: -40, physical: 2 },
  TRV: { pace: -5, shoot: -28, pass: -8, dribble: -18, defend: 6, physical: 6 },
  HVT: { pace: 7, shoot: -20, pass: -2, dribble: -4, defend: 1, physical: 0 },
  HVP: { pace: 7, shoot: -20, pass: -2, dribble: -4, defend: 1, physical: 0 },
  TVP: { pace: -6, shoot: -12, pass: 2, dribble: -4, defend: 4, physical: 5 },
  TVG: { pace: -2, shoot: -5, pass: 6, dribble: 2, defend: -8, physical: 0 },
  TVC: { pace: 1, shoot: 0, pass: 5, dribble: 5, defend: -26, physical: -9 },
  CT: { pace: 9, shoot: -3, pass: -2, dribble: 6, defend: -22, physical: -8 },
  CP: { pace: 9, shoot: -3, pass: -2, dribble: 6, defend: -22, physical: -8 },
  TD: { pace: 3, shoot: 7, pass: -11, dribble: -1, defend: -34, physical: 2 },
};

export const clampAttr = (n: number): number => Math.max(1, Math.min(99, Math.round(n)));

/** Sinh bộ chỉ số có điểm tổng đúng bằng `rating` (sai số làm tròn). */
export function makeAttrs(rng: Rng, pos: Pos, rating: number, spread = 5): Attrs {
  const attrs = { keeping: pos === 'TM' ? rating + 2 : 8 } as Attrs;
  for (const k of OUTFIELD_ATTRS) {
    attrs[k] = rating + PROFILE[pos][k as Exclude<AttrKey, 'keeping'>] + gauss(rng) * spread;
  }
  const shift = rating - ratingAt(attrs, pos);
  for (const k of OUTFIELD_ATTRS) attrs[k] = clampAttr(attrs[k] + shift);
  attrs.keeping = pos === 'TM' ? clampAttr(attrs.keeping + shift) : int(rng, 4, 14);
  return attrs;
}

interface Spec {
  pos: Pos;
  alt: Pos[];
  gap: number; // chênh so với mặt bằng đội
  numbers: number[];
}

const spec = (pos: Pos, alt: Pos[], gap: number, ...numbers: number[]): Spec => ({ pos, alt, gap, numbers });

/** Khung 18 người: đủ để xếp cả 5 sơ đồ mà không ai phải đá trái tuyến. */
const SQUAD: Spec[] = [
  spec('TM', [], 0, 1), spec('TM', [], -6, 25, 30),
  spec('TRV', ['TVP'], 1, 4, 5), spec('TRV', [], 1, 5, 3), spec('TRV', ['HVP'], -2, 15, 21), spec('TRV', ['HVT'], -4, 26, 24),
  spec('HVT', ['CT'], 0, 3, 12), spec('HVP', ['CP'], 0, 2, 22), spec('HVT', ['HVP', 'TRV'], -4, 13, 23),
  spec('TVP', ['TVG'], 1, 6, 16), spec('TVG', ['TVP', 'TVC'], 1, 8, 14), spec('TVG', ['TVC'], 0, 14, 18), spec('TVP', ['TVG', 'TRV'], -4, 16, 28),
  spec('TVC', ['TVG', 'CT', 'CP'], 1, 10, 20),
  spec('CT', ['CP', 'TD'], 1, 11, 17), spec('CP', ['CT', 'TVC'], 1, 7, 19),
  spec('TD', ['CP'], 2, 9, 29), spec('TD', ['CT', 'TVC'], -2, 19, 27),
];

export function generateSquad(club: Club, seed: number, taken: Set<string>): Player[] {
  const rng = makeRng(hashSeed(seed, club.id, 'doihinh'));
  const used = new Set<number>();
  return SQUAD.map((sp, i) => {
    const { name, short } = makeName(rng, taken);
    const young = club.id === 'dqd';
    const age = young ? int(rng, 17, 26) : int(rng, 18, 35);
    const rating = Math.max(35, Math.min(92, club.rating + sp.gap + gauss(rng) * 2));
    const attrs = makeAttrs(rng, sp.pos, rating);
    if (young) attrs.pace = clampAttr(attrs.pace + 4);
    let number = sp.numbers.find((n) => !used.has(n)) ?? 0;
    while (!number || used.has(number)) number = int(rng, 2, 39);
    used.add(number);
    // Đa số giữ đủ vị trí phụ, một số chỉ còn một.
    const alt = sp.alt.length > 1 && chance(rng, 0.3) ? [pick(rng, sp.alt)] : [...sp.alt];
    return { id: `${club.id}-${i + 1}`, clubId: club.id, name, short, age, number, pos: sp.pos, alt, attrs };
  });
}

export function generateLeague(seed: number): Record<string, Player> {
  const taken = new Set<string>();
  const out: Record<string, Player> = {};
  for (const c of CLUBS) for (const p of generateSquad(c, seed, taken)) out[p.id] = p;
  return out;
}

export const squadOf = (players: Record<string, Player>, clubId: string): Player[] =>
  Object.values(players).filter((p) => p.clubId === clubId);
