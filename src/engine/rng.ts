/** Bộ sinh số ngẫu nhiên có seed (mulberry32). Trạng thái là một số nguyên nên lưu được. */
export interface Rng {
  s: number;
}

export const makeRng = (seed: number): Rng => ({ s: seed | 0 });

export function rand(r: Rng): number {
  r.s = (r.s + 0x6d2b79f5) | 0;
  let t = Math.imul(r.s ^ (r.s >>> 15), 1 | r.s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const chance = (r: Rng, p: number): boolean => rand(r) < p;
export const range = (r: Rng, a: number, b: number): number => a + (b - a) * rand(r);
export const int = (r: Rng, a: number, b: number): number => a + Math.floor(rand(r) * (b - a + 1));
export const pick = <T,>(r: Rng, list: readonly T[]): T => list[Math.floor(rand(r) * list.length)]!;

/** Xấp xỉ phân phối chuẩn, tránh Math.log/cos để kết quả giống nhau trên mọi trình duyệt. */
export const gauss = (r: Rng): number => (rand(r) + rand(r) + rand(r) - 1.5) * 2;

export function shuffle<T>(r: Rng, list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(r) * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Băm FNV-1a: ghép nhiều phần thành một seed. */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const ch of parts.join('|')) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h | 0;
}
