import { describe, expect, it } from 'vitest';
import { labSetup, NEUTRAL, runToEnd } from '../scripts/lab';
import { Commentator, LINE_COUNT, LINES } from '../src/data/commentary';

describe('bình luận', () => {
  it('có ít nhất 80 câu mẫu, không câu nào trùng', () => {
    expect(LINE_COUNT).toBeGreaterThanOrEqual(80);
    const all = Object.values(LINES).flat();
    expect(new Set(all).size).toBe(all.length);
  });
  it('không lặp câu vừa dùng và không sót chỗ trống', () => {
    for (let i = 0; i < 10; i++) {
      const setup = labSetup(i, { r: 66, t: NEUTRAL }, { r: 66, t: NEUTRAL });
      const s = runToEnd(setup);
      const c = new Commentator(setup.seed, setup.players, setup.names);
      const lines = s.events.map((e) => c.tell(e, [0, 0])).filter((l) => l !== null).map((l) => l.text);
      expect(lines.length).toBeGreaterThan(25);
      lines.forEach((t, k) => {
        expect(t).not.toMatch(/[{}]|undefined/);
        if (k) expect(t).not.toBe(lines[k - 1]);
      });
    }
  });
});
