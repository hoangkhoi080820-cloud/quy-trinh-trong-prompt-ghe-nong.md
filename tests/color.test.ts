import { describe, expect, it } from 'vitest';
import { CLUBS } from '../src/data/clubs';
import { contrast, distance, GRASS, kitsFor, PAPER, themeFor } from '../src/render/color';

describe('màu sắc', () => {
  it.each(CLUBS.map((c) => [c.name, c.colors] as const))('%s: chữ luôn đạt tương phản 4,5:1', (_n, colors) => {
    const t = themeFor(colors);
    expect(contrast(t.on, t.club)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.on, t.clubDeep)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.onSecond, t.second)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.clubInk, PAPER)).toBeGreaterThanOrEqual(4.5);
  });
  it('hai đội bất kỳ luôn mặc áo khác màu rõ rệt, số áo đọc được', () => {
    for (const a of CLUBS) for (const b of CLUBS) {
      if (a === b) continue;
      const [h, k] = kitsFor(a.colors, b.colors);
      expect(distance(h.main, k.main)).toBeGreaterThanOrEqual(230);
      for (const x of [h, k]) expect(distance(x.main, GRASS[0])).toBeGreaterThanOrEqual(140);
      expect(contrast(h.main, h.text)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(k.main, k.text)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
