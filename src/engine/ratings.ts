import type { AttrKey, Attrs, Player, Pos } from './types';

/** Trọng số chỉ số theo vị trí, tổng mỗi hàng bằng 1. */
export const POS_WEIGHTS: Record<Pos, Partial<Record<AttrKey, number>>> = {
  TM: { keeping: 0.75, pass: 0.1, physical: 0.15 },
  TRV: { defend: 0.5, physical: 0.25, pace: 0.13, pass: 0.12 },
  HVT: { defend: 0.34, pace: 0.24, pass: 0.16, physical: 0.14, dribble: 0.12 },
  HVP: { defend: 0.34, pace: 0.24, pass: 0.16, physical: 0.14, dribble: 0.12 },
  TVP: { defend: 0.36, pass: 0.27, physical: 0.2, dribble: 0.1, pace: 0.07 },
  TVG: { pass: 0.36, dribble: 0.2, defend: 0.16, physical: 0.14, shoot: 0.08, pace: 0.06 },
  TVC: { pass: 0.32, dribble: 0.28, shoot: 0.22, pace: 0.12, physical: 0.06 },
  CT: { dribble: 0.28, pace: 0.28, pass: 0.2, shoot: 0.18, physical: 0.06 },
  CP: { dribble: 0.28, pace: 0.28, pass: 0.2, shoot: 0.18, physical: 0.06 },
  TD: { shoot: 0.44, pace: 0.18, dribble: 0.15, physical: 0.15, pass: 0.08 },
};

export function ratingAt(attrs: Attrs, pos: Pos): number {
  let sum = 0;
  const w = POS_WEIGHTS[pos];
  for (const k in w) sum += attrs[k as AttrKey] * w[k as AttrKey]!;
  return sum;
}

/** Điểm tổng ở vị trí sở trường, làm tròn. */
export const overall = (p: Player): number => Math.round(ratingAt(p.attrs, p.pos));

const GROUP: Record<Pos, number> = { TM: 0, TRV: 1, HVT: 1, HVP: 1, TVP: 2, TVG: 2, TVC: 2, CT: 3, CP: 3, TD: 3 };

/** Hệ số khi đá ở một vị trí: sở trường 1, vị trí phụ 0,96, cùng tuyến 0,88, trái hẳn 0,76. */
export function positionFit(p: Player, pos: Pos): number {
  if (p.pos === pos) return 1;
  if (p.pos === 'TM' || pos === 'TM') return 0.35;
  if (p.alt.includes(pos)) return 0.96;
  return GROUP[p.pos] === GROUP[pos] ? 0.88 : 0.76;
}

/** Điểm thực tế khi xếp vào vị trí này. */
export const ratingIn = (p: Player, pos: Pos): number => ratingAt(p.attrs, pos) * positionFit(p, pos);
