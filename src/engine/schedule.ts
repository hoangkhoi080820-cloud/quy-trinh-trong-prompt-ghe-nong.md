import { chance, makeRng, shuffle } from './rng';
import type { Fixture } from './types';

/** Vòng tròn hai lượt theo phương pháp xoay vòng (Berger). Lượt về đổi sân lượt đi. */
export function buildSchedule(clubIds: readonly string[], seed: number): Fixture[] {
  const n = clubIds.length;
  if (n < 2 || n % 2) throw new Error('Số đội phải chẵn và ít nhất là 2');
  const rng = makeRng(seed);
  const ring = shuffle(rng, clubIds);
  const firstLeg: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const games: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = ring[i]!;
      const b = ring[n - 1 - i]!;
      // Đội cố định đổi sân theo vòng chẵn lẻ, các cặp khác đổi theo chỉ số để cân bằng nhà/khách.
      const flip = i === 0 ? r % 2 === 1 : i % 2 === 1;
      games.push(flip ? [b, a] : [a, b]);
    }
    firstLeg.push(games);
    ring.splice(1, 0, ring.pop()!);
  }
  const flipAll = chance(rng, 0.5);
  const out: Fixture[] = [];
  const add = (games: [string, string][], round: number, flip: boolean) => {
    for (const [a, b] of games) {
      const [home, away] = flip ? [b, a] : [a, b];
      out.push({ id: `v${round}-${home}-${away}`, round, home, away });
    }
  };
  firstLeg.forEach((g, i) => add(g, i + 1, flipAll));
  firstLeg.forEach((g, i) => add(g, i + n, !flipAll));
  return out;
}
