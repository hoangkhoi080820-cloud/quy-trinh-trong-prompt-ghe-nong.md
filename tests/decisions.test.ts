import { describe, expect, it } from 'vitest';
import { labSetup, NEUTRAL } from '../scripts/lab';
import { assistantChoice } from '../src/ai/assistant';
import { LiveMatch } from '../src/ai/live';
import { planFor, setupFixture } from '../src/ai/fixture';
import { CLUB_IDS } from '../src/data/clubs';
import { SITUATIONS } from '../src/data/situations';
import { generateLeague } from '../src/data/squads';
import { B } from '../src/engine/balance';
import { openSituation } from '../src/engine/decisions';
import { applyCommand, createMatch, step } from '../src/engine/match';
import { buildSchedule } from '../src/engine/schedule';
import { award } from '../src/engine/restarts';
import type { MatchState } from '../src/engine/types';

/** Trận mẫu ở khoảng phút 60, đủ dữ kiện để tình huống nào cũng tìm được cầu thủ liên quan. */
function sample(id: string): MatchState {
  const setup = labSetup(21, { r: 66, t: NEUTRAL }, { r: 66, t: { ...NEUTRAL, formation: '4-2-3-1' } });
  const s = createMatch({ ...setup, human: null });
  while (s.clock < 3600) step(s);
  s.setup = { ...s.setup, human: 0 };
  const on = s.teams[0].on;
  on.find((p) => p.role === 'TRV')!.yellow = 1;
  const st = on.filter((p) => p.role === 'TD');
  st[0]!.stats.goals = 1;
  st[1]!.stats.shots = 4;
  st[1]!.stats.goals = 0;
  for (const p of on) p.stamina = Math.min(p.stamina, 60);
  if (id === 'phat-den') award(s, 'penalty', 0, 94, 34);
  if (id === 'da-phat-gan') award(s, 'freekick', 0, 84, 36);
  if (id === 'phat-goc-cuoi') award(s, 'corner', 0, 105, 0);
  return s;
}

const core = (s: MatchState) => JSON.stringify(s.teams.map((t) => ({
  tactics: t.tactics, params: t.params, on: t.on.map((p) => [p.id, p.slot, p.morale, p.tight]), focus: t.focus, mark: t.mark, pen: t.penTaker, sp: t.setPiece,
})));
const run = (s: MatchState, ticks: number) => {
  for (let i = 0; i < ticks && s.phase !== 'full'; i++) step(s);
  return JSON.stringify([s.ball, s.teams.map((t) => t.on.map((p) => [p.id, p.x, p.y]))]);
};

describe('tình huống quyết định', () => {
  it('có ít nhất 20 tình huống, dữ liệu đầy đủ và id không trùng', () => {
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(SITUATIONS.map((t) => t.id)).size).toBe(SITUATIONS.length);
    for (const t of SITUATIONS) {
      if (t.luaChon === 'nguoiSutPhatDen') continue;
      expect(t.luaChon.length).toBeGreaterThanOrEqual(2);
      expect(t.luaChon.length).toBeLessThanOrEqual(3);
      for (const c of t.luaChon) {
        expect(c.tacDong.length).toBeGreaterThan(0);
        expect(c.thoiHan).toBeGreaterThan(0);
        for (const x of [c.nhan, c.duoc, c.mat, ...Object.values(c.phanHoi)]) {
          expect(x.length).toBeGreaterThan(3);
          expect(x).not.toMatch(/%/);
        }
      }
    }
  });

  for (const t of SITUATIONS) {
    it(`${t.id}: mọi lựa chọn đều đổi trạng thái engine và diễn biến sau đó`, () => {
      const base = sample(t.id);
      const before = core(base);
      const q = openSituation(base, 0, t);
      base.director.last = base.clock;
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.text + q.title + q.options.map((o) => o.label + o.gain + o.cost).join('')).not.toMatch(/[{}]|undefined/);
      const states = new Set<string>();
      const futures = new Set<string>();
      q.options.forEach((_, i) => {
        const s = structuredClone(base);
        expect(applyCommand(s, { t: 'decide', side: 0, choice: i })).toBe(true);
        expect(s.pending).toBeNull();
        const after = core(s);
        expect(after).not.toBe(before);
        states.add(after);
        futures.add(run(s, 160));
        while (s.phase !== 'full') {
          if (s.pending) applyCommand(s, { t: 'decide', side: 0, choice: 0 });
          step(s);
        }
        expect(s.decisions[0]!.outcome).toBeTruthy();
        expect(s.decisions[0]!.outcome).not.toMatch(/[{}]|undefined/);
      });
      expect(states.size).toBe(q.options.length);
      expect(futures.size).toBe(q.options.length);
    });
  }

  it('mỗi trận có 3–5 lần, cách nhau ít nhất 10 phút', () => {
    const players = generateLeague(9);
    const fx = buildSchedule(CLUB_IDS, 9);
    for (let i = 0; i < 40; i++) {
      const f = fx[i]!;
      const side = (i % 2) as 0 | 1;
      const m = new LiveMatch(setupFixture(players, f, 100 + i, { sheet: planFor(players, f, side, i).sheet, recent: [] }).setup);
      const at: number[] = [];
      while (!m.done) {
        if (m.state.pending) at.push(m.state.clock);
        m.assist();
        m.advance();
      }
      expect(at.length).toBeGreaterThanOrEqual(3);
      expect(at.length).toBeLessThanOrEqual(5);
      for (let k = 1; k < at.length; k++) expect(at[k]! - at[k - 1]!).toBeGreaterThanOrEqual(B.decision.gap);
      expect(m.state.decisions.every((d) => d.outcome)).toBe(true);
    }
  });

  it('game dừng hẳn khi có thẻ tình huống', () => {
    const s = sample('x');
    openSituation(s, 0, SITUATIONS[1]!);
    const tick = s.tick;
    step(s);
    expect(s.tick).toBe(tick);
    expect(applyCommand(s, { t: 'decide', side: 1, choice: 0 })).toBe(false);
    expect(applyCommand(s, { t: 'decide', side: 0, choice: 9 })).toBe(false);
    expect(applyCommand(s, { t: 'decide', side: 0, choice: assistantChoice(s, 0) })).toBe(true);
  });
});

describe('phiên trận đấu', () => {
  const players = generateLeague(4);
  const f = buildSchedule(CLUB_IDS, 4)[0]!;
  const make = () => setupFixture(players, f, 77, { sheet: planFor(players, f, 0, 1).sheet, recent: [] }).setup;

  it('dựng lại từ seed và nhật ký ra đúng trạng thái đang dở', () => {
    const m = new LiveMatch(make());
    while (m.state.tick < 1700) {
      if (m.state.pending) m.command({ t: 'decide', side: 0, choice: 1 });
      if (m.state.tick === 500) m.command({ t: 'order', side: 0, order: 'up' });
      m.advance();
    }
    const r = LiveMatch.restore(make(), m.log, m.state.tick);
    expect(JSON.stringify(r.state.teams)).toBe(JSON.stringify(m.state.teams));
    expect(r.state.events).toEqual(m.state.events);
    expect(JSON.stringify(r.finish().goals)).toBe(JSON.stringify(m.finish().goals));
  });

  it('HLV AI giải thích mỗi thay đổi bằng tối đa 2 câu ngắn', () => {
    let seen = 0;
    for (const fx of buildSchedule(CLUB_IDS, 4).slice(0, 20)) {
      const { setup, why } = setupFixture(players, fx, 5);
      const notes = new LiveMatch(setup).finish().events.filter((e) => e.type === 'aichange' || (e.type === 'sub' && e.text)).map((e) => e.text!);
      seen += notes.length;
      for (const w of [...why, ...notes]) {
        expect(w.length).toBeGreaterThan(10);
        expect(w.length).toBeLessThan(130);
        expect(w.split(/[.!?]+(?:\s|$)/).filter(Boolean).length).toBeLessThanOrEqual(2);
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
});
