import { describe, expect, it } from 'vitest';
import { CLUB_IDS } from '../src/data/clubs';
import { buildSchedule } from '../src/engine/schedule';

describe('lịch đấu', () => {
  it.each([1, 7, 2026])('seed %i: 18 vòng, 90 trận, mỗi cặp 1 sân nhà 1 sân khách', (seed) => {
    const fx = buildSchedule(CLUB_IDS, seed);
    expect(fx).toHaveLength(90);
    const pairs = new Map<string, number>();
    for (const f of fx) pairs.set(`${f.home}>${f.away}`, (pairs.get(`${f.home}>${f.away}`) ?? 0) + 1);
    for (const a of CLUB_IDS) for (const b of CLUB_IDS) if (a !== b) expect(pairs.get(`${a}>${b}`)).toBe(1);
    for (let r = 1; r <= 18; r++) {
      const ids = fx.filter((f) => f.round === r).flatMap((f) => [f.home, f.away]);
      expect(new Set(ids).size).toBe(10);
    }
  });

  it('không đội nào đá quá 3 trận liền cùng một kiểu sân', () => {
    const fx = buildSchedule(CLUB_IDS, 5);
    for (const id of CLUB_IDS) {
      const seq = fx.filter((f) => f.home === id || f.away === id).map((f) => (f.home === id ? 'N' : 'K')).join('');
      expect(seq).not.toMatch(/N{4}|K{4}/);
    }
  });
});
