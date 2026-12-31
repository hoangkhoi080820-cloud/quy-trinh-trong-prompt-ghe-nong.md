import { describe, expect, it } from 'vitest';
import { buildTable } from '../src/engine/table';

const g = (round: number, home: string, away: string, a: number, b: number) => ({ round, home, away, score: [a, b] as [number, number] });
const order = (ids: string[], rs: ReturnType<typeof g>[]) => buildTable(ids, rs).map((r) => r.clubId);

describe('bảng xếp hạng', () => {
  it('thắng 3 điểm, hòa 1 điểm', () => {
    const t = buildTable(['a', 'b', 'c'], [g(1, 'a', 'b', 2, 0), g(2, 'b', 'c', 1, 1)]);
    expect(t.map((r) => [r.clubId, r.points])).toEqual([['a', 3], ['c', 1], ['b', 1]]);
    expect(t[0]).toMatchObject({ played: 1, won: 1, gf: 2, ga: 0, gd: 2, form: ['T'] });
  });
  it('bằng điểm thì xét hiệu số, rồi bàn thắng', () => {
    expect(order(['a', 'b', 'x', 'y'], [g(1, 'a', 'x', 1, 0), g(1, 'b', 'y', 3, 0)])).toEqual(['b', 'a', 'x', 'y']);
    expect(order(['a', 'b', 'x', 'y'], [g(1, 'a', 'x', 1, 0), g(1, 'b', 'y', 4, 3)])).toEqual(['b', 'a', 'y', 'x']);
  });
  it('bằng cả ba thì xét đối đầu', () => {
    // a và b cùng 3 điểm, hiệu số 0, 2 bàn; b thắng trực tiếp a.
    const rs = [g(1, 'b', 'a', 1, 0), g(2, 'a', 'x', 2, 1), g(3, 'x', 'b', 2, 1)];
    const t = buildTable(['a', 'b', 'x'], rs);
    const a = t.find((r) => r.clubId === 'a')!;
    const b = t.find((r) => r.clubId === 'b')!;
    expect([a.points, a.gd, a.gf]).toEqual([b.points, b.gd, b.gf]);
    expect(t.findIndex((r) => r.clubId === 'b')).toBeLessThan(t.findIndex((r) => r.clubId === 'a'));
  });
});
