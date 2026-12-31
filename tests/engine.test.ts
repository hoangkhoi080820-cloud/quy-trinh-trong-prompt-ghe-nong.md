import { describe, expect, it } from 'vitest';
import { labSetup, NEUTRAL, runToEnd } from '../scripts/lab';
import { B } from '../src/engine/balance';
import { applyCommand, createMatch, step } from '../src/engine/match';
import type { Command, MatchState } from '../src/engine/types';

const same = { r: 66, t: NEUTRAL };
const digest = (s: MatchState) => JSON.stringify({ ev: s.events, st: s.teams.map((t) => t.stats), rng: s.rng, ball: s.ball });

describe('engine trận đấu', () => {
  it('cùng seed và cùng chuỗi lệnh thì cùng kết quả', () => {
    const cmds: [number, Command][] = [
      [300, { t: 'order', side: 0, order: 'press' }],
      [900, { t: 'tactics', side: 0, tactics: { ...NEUTRAL, formation: '3-5-2', mentality: 2 } }],
      [1500, { t: 'sub', side: 0, off: 'A-10', on: 'A-17' }],
    ];
    const play = (seed: number, list: typeof cmds) => {
      const s = createMatch(labSetup(seed, same, same));
      while (s.phase !== 'full') {
        for (const [t, c] of list) if (t === s.tick) expect(applyCommand(s, c)).toBe(true);
        step(s);
      }
      return digest(s);
    };
    expect(play(11, cmds)).toBe(play(11, cmds));
    expect(play(11, cmds)).not.toBe(play(11, []));
    expect(play(11, [])).not.toBe(play(12, []));
  });

  it('trận dài khoảng 4 phút ở 1x và có tỉ số khớp danh sách bàn thắng', () => {
    for (let i = 0; i < 12; i++) {
      const s = runToEnd(labSetup(i, same, same));
      expect(s.tick * B.dt).toBeGreaterThan(235);
      expect(s.tick * B.dt).toBeLessThan(265);
      for (const side of [0, 1] as const) expect(s.goals.filter((g) => g.side === side)).toHaveLength(s.teams[side].stats.goals);
    }
  });

  it('không thay quá 5 người và người đã ra không trở lại', () => {
    const s = createMatch(labSetup(3, same, same));
    for (let i = 0; i < 5; i++) expect(applyCommand(s, { t: 'sub', side: 0, off: `A-${i + 1}`, on: `A-${i + 12}` })).toBe(true);
    expect(applyCommand(s, { t: 'sub', side: 0, off: 'A-7', on: 'A-17' })).toBe(false);
    expect(applyCommand(s, { t: 'sub', side: 1, off: 'B-7', on: 'B-6' })).toBe(false);
    expect(s.teams[0].subsUsed).toBe(5);
    expect(s.teams[0].on).toHaveLength(11);
    expect(applyCommand(s, { t: 'sub', side: 0, off: 'A-12', on: 'A-1' })).toBe(false);
  });

  it('cầu thủ bị thẻ đỏ không còn trên sân', () => {
    let seen = 0;
    for (let i = 0; i < 60 && seen < 4; i++) {
      const s = createMatch(labSetup(i, same, same));
      while (s.phase !== 'full') {
        step(s);
        for (const t of s.teams) {
          expect(t.on.some((p) => p.red || p.yellow > 1)).toBe(false);
          expect(t.on.length).toBe(11 - t.stats.reds);
        }
      }
      seen += s.teams[0].stats.reds + s.teams[1].stats.reds;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('chỉ đạo nhanh có thời gian hồi và tự hết hiệu lực', () => {
    const s = createMatch(labSetup(3, same, same));
    const before = s.teams[0].params.line;
    expect(applyCommand(s, { t: 'order', side: 0, order: 'up' })).toBe(true);
    expect(s.teams[0].params.line).toBeGreaterThan(before);
    expect(applyCommand(s, { t: 'order', side: 0, order: 'back' })).toBe(false);
    while (s.time < B.order.duration + 30) step(s);
    expect(s.teams[0].params.line).toBeCloseTo(before);
  });

  it('đội hình giữ cự ly, không dồn cục quanh bóng', () => {
    const s = createMatch(labSetup(8, same, same));
    let crowded = 0;
    let n = 0;
    while (s.phase !== 'full') {
      step(s);
      if (s.phase !== 'play' || s.tick % 10) continue;
      n++;
      const near = s.teams.flatMap((t) => t.on).filter((p) => Math.hypot(p.x - s.ball.x, p.y - s.ball.y) < 6).length;
      if (near >= 7) crowded++;
    }
    expect(crowded / n).toBeLessThan(0.05);
  });
});
