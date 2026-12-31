import { describe, expect, it } from 'vitest';
import { CLUBS } from '../src/data/clubs';
import { generateLeague, squadOf } from '../src/data/squads';
import { overall, ratingIn } from '../src/engine/ratings';

describe('đội hình', () => {
  const league = generateLeague(2026);
  it('mỗi đội 18 người, số áo và tên không trùng', () => {
    for (const c of CLUBS) {
      const sq = squadOf(league, c.id);
      expect(sq).toHaveLength(18);
      expect(new Set(sq.map((p) => p.number)).size).toBe(18);
      expect(sq.filter((p) => p.pos === 'TM')).toHaveLength(2);
    }
    expect(new Set(Object.values(league).map((p) => p.name)).size).toBe(180);
  });
  it('chỉ số trong 1..99, sinh lại từ seed cho kết quả y hệt', () => {
    for (const p of Object.values(league)) for (const v of Object.values(p.attrs)) expect(v >= 1 && v <= 99).toBe(true);
    expect(generateLeague(2026)).toEqual(league);
    expect(generateLeague(2027)).not.toEqual(league);
  });
  it('đá trái vị trí bị giảm điểm', () => {
    const st = squadOf(league, 'bns').find((p) => p.pos === 'TD')!;
    expect(ratingIn(st, 'TRV')).toBeLessThan(overall(st) * 0.75);
    expect(ratingIn(st, 'TM')).toBeLessThan(20);
  });
});
