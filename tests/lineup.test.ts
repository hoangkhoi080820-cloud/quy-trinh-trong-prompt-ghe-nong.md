import { describe, expect, it } from 'vitest';
import { autoSheet, changeTactics, suggestTactics, swapPlayers } from '../src/ai/coach';
import { simulateFixture } from '../src/ai/fixture';
import { CLUB_IDS, clubById } from '../src/data/clubs';
import { generateLeague, squadOf } from '../src/data/squads';
import { FORMATION_IDS, FORMATIONS } from '../src/engine/formations';
import { buildSchedule } from '../src/engine/schedule';

const players = generateLeague(7);
const squad = squadOf(players, 'cdh');
const sheet = autoSheet('cdh', squad, suggestTactics(clubById('cdh'), squad));

describe('Xếp đội hình', () => {
  it('đổi chỗ hai người trên sân và đổi với dự bị, không mất hay trùng ai', () => {
    const all = [...sheet.starters, ...sheet.bench].sort();
    const [a, b, c] = [sheet.starters[3]!, sheet.starters[8]!, sheet.bench[2]!];
    const on = swapPlayers(sheet, a, b);
    expect(on.starters[3]).toBe(b);
    expect(on.starters[8]).toBe(a);
    const off = swapPlayers(sheet, a, c);
    expect(off.starters[3]).toBe(c);
    expect(off.bench[2]).toBe(a);
    for (const s of [on, off]) expect([...s.starters, ...s.bench].sort()).toEqual(all);
  });

  it('đổi sơ đồ giữ nguyên 11 người và có đúng một thủ môn trong khung gỗ', () => {
    for (const formation of FORMATION_IDS) {
      const s = changeTactics(sheet, { ...sheet.tactics, formation }, players);
      expect([...s.starters].sort()).toEqual([...sheet.starters].sort());
      expect(FORMATIONS[formation][0]!.pos).toBe('TM');
      expect(players[s.starters[0]!]!.pos).toBe('TM');
    }
  });
});

describe('Bàn thắng', () => {
  it('chia cho nhiều vị trí, không dồn hết vào tiền đạo cắm', () => {
    const by = new Map<string, number>();
    let total = 0;
    for (const f of buildSchedule(CLUB_IDS, 7)) {
      for (const g of simulateFixture(players, f, 7).goals) {
        const pos = players[g.scorer]!.pos;
        by.set(pos, (by.get(pos) ?? 0) + 1);
        total++;
      }
    }
    expect((by.get('TD') ?? 0) / total).toBeLessThan(0.75);
    expect(by.size).toBeGreaterThanOrEqual(5);
  });
});
