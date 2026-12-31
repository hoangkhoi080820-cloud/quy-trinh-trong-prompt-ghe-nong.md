import { beforeEach, describe, expect, it } from 'vitest';
import { closeRound, isOver, leaders, myFixture, newGame, nextSeason, pendingOthers, recordMine, simulateOne, tableOf } from '../src/store/season';
import { BACKUP_KEY, loadSave, SAVE_KEY, SAVE_VERSION, writeSave, type Box, type Save } from '../src/store/storage';
import { simulateFixture } from '../src/ai/fixture';

class Mem implements Box {
  m = new Map<string, string>();
  full = false;
  getItem = (k: string) => this.m.get(k) ?? null;
  setItem = (k: string, v: string) => {
    if (this.full) throw new Error('QuotaExceededError');
    this.m.set(k, v);
  };
  removeItem = (k: string) => void this.m.delete(k);
}
let box: Mem;
beforeEach(() => {
  box = new Mem();
});

describe('lưu và tải', () => {
  const g = newGame('tdt', 5);
  it('lưu rồi tải lại y nguyên', () => {
    expect(writeSave(box, g)).toBe(true);
    const r = loadSave(box);
    expect(r).toEqual({ status: 'ok', save: g });
  });
  it('chưa có gì, bị chặn, hết chỗ', () => {
    expect(loadSave(box).status).toBe('empty');
    expect(loadSave(null).status).toBe('blocked');
    box.full = true;
    expect(writeSave(box, g)).toBe(false);
    expect(writeSave(null, g)).toBe(false);
  });
  const broken: [string, (s: Save) => unknown][] = [
    ['JSON cụt', () => null],
    ['thiếu cầu thủ', (s) => ({ ...s, players: {} })],
    ['đội hình trùng người', (s) => ({ ...s, sheet: { ...s.sheet, starters: s.sheet.starters.map(() => s.sheet.starters[0]) } })],
    ['CLB lạ', (s) => ({ ...s, clubId: 'xyz' })],
    ['vòng đấu vô lý', (s) => ({ ...s, round: 99 })],
    ['thiếu lịch', (s) => ({ ...s, fixtures: s.fixtures.slice(3) })],
    ['kết quả hỏng', (s) => ({ ...s, results: [{ score: ['a', 1] }] })],
    ['không có phiên bản', (s) => ({ ...s, v: undefined })],
  ];
  it.each(broken)('dữ liệu hỏng (%s): không sập, cất bản gốc', (_n, f) => {
    const bad = f(g);
    const raw = bad ? JSON.stringify(bad) : JSON.stringify(g).slice(0, 900);
    box.m.set(SAVE_KEY, raw);
    expect(loadSave(box).status).toBe('corrupt');
    expect(box.m.get(BACKUP_KEY)).toBe(raw);
    expect(loadSave(box).status).toBe('empty');
  });
  it('bản lưu của phiên bản mới hơn thì để yên', () => {
    const raw = JSON.stringify({ ...g, v: SAVE_VERSION + 1 });
    box.m.set(SAVE_KEY, raw);
    expect(loadSave(box).status).toBe('newer');
    expect(box.m.get(SAVE_KEY)).toBe(raw);
  });
});

describe('mùa giải', () => {
  it('đá trọn 18 vòng, lưu và tải giữa chừng, rồi sang mùa mới', () => {
    let s = newGame('cnc', 12);
    for (let r = 1; r <= 18; r++) {
      const f = myFixture(s)!;
      s = recordMine(s, simulateFixture(s.players, f, 1), []);
      expect(closeRound(s).round).toBe(r); // chưa đủ kết quả thì chưa sang vòng
      while (pendingOthers(s).length) s = simulateOne(s, pendingOthers(s)[0]!);
      s = closeRound(s);
      if (r === 9) {
        writeSave(box, s);
        const l = loadSave(box);
        if (l.status !== 'ok') throw new Error(l.status);
        s = l.save;
      }
    }
    expect(isOver(s)).toBe(true);
    expect(s.results).toHaveLength(90);
    const t = tableOf(s);
    expect(t.every((x) => x.played === 18)).toBe(true);
    expect(t.reduce((a, x) => a + x.gd, 0)).toBe(0);
    expect(leaders(s, 'goals', 10).length).toBe(10);
    writeSave(box, s);
    expect(loadSave(box).status).toBe('ok');
    const n = nextSeason(s);
    expect([n.season, n.round, n.results.length, n.history.length]).toEqual([2, 1, 0, 1]);
    expect(n.fixtures).not.toEqual(s.fixtures);
  });
});
