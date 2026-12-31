import { create } from 'zustand';
import type { DecisionRecord, Fixture, LoggedCommand, MatchResult, TeamSheet } from '../engine/types';
import { closeRound, isOver, myFixture, newGame, nextSeason, pendingOthers, recordMine, seasonSeed, simulateOne } from './season';
import {
  browserBox, ENGINE_VERSION, loadSave, loadSettings, writeSave, writeSettings, type LoadResult, type Save, type Settings,
} from './storage';
import { matchSeed } from '../ai/fixture';

export type Screen = 'batdau' | 'chonclb' | 'xemai' | 'trangchu' | 'truoctran' | 'trandau' | 'sautran' | 'giaidau' | 'doibong' | 'hetmua';

/** Trận giao hữu "Chỉ xem AI đấu": không lưu. */
export interface Friendly {
  fixture: Fixture;
  seed: number;
  result: MatchResult | null;
}

interface GameStore {
  screen: Screen;
  save: Save | null;
  loadStatus: LoadResult['status'];
  canSave: boolean;
  settings: Settings;
  friendly: Friendly | null;
  simulating: boolean;

  go(screen: Screen): void;
  start(clubId: string, seed: number): void;
  resume(): void;
  setSheet(sheet: TeamSheet): void;
  setSettings(s: Partial<Settings>): void;
  beginMatch(): void;
  saveLive(log: readonly LoggedCommand[], tick: number): void;
  finishMatch(result: MatchResult, decisions: DecisionRecord[]): void;
  playOthers(): Promise<void>;
  newSeason(): void;
  watch(home: string, away: string, seed: number): void;
  finishFriendly(result: MatchResult): void;
  dismissNotice(): void;
}

const box = browserBox();
const first = loadSave(box);

export const useGame = create<GameStore>((set, get) => {
  /** Mọi thay đổi ván chơi đi qua đây để luôn được ghi xuống đĩa. */
  const commit = (save: Save) => {
    // Bản lưu của phiên bản mới hơn thì không được ghi đè cho tới khi người chơi tự bắt đầu ván mới.
    const ok = writeSave(box, save);
    set({ save, canSave: ok });
  };
  return {
    screen: 'batdau',
    save: first.status === 'ok' ? first.save : null,
    loadStatus: first.status,
    canSave: box !== null,
    settings: loadSettings(box),
    friendly: null,
    simulating: false,

    go(screen) {
      if (get().screen === screen) return;
      try {
        window.history.pushState({ screen }, '');
      } catch {
        // Trang nhúng có thể chặn lịch sử duyệt, không ảnh hưởng tới game.
      }
      set({ screen });
      window.scrollTo(0, 0);
    },
    start(clubId, seed) {
      commit(newGame(clubId, seed));
      set({ loadStatus: 'ok', friendly: null });
      get().go('trangchu');
    },
    resume() {
      const s = get().save;
      if (!s) return;
      set({ friendly: null });
      if (s.live) get().go('trandau');
      else if (pendingOthers(s).length && s.last && !isOver(s) && s.results.some((r) => r.fixtureId === myFixture(s)?.id)) get().go('sautran');
      else get().go(isOver(s) ? 'hetmua' : 'trangchu');
    },
    setSheet(sheet) {
      const s = get().save;
      if (s) commit({ ...s, sheet });
    },
    setSettings(p) {
      const settings = { ...get().settings, ...p };
      writeSettings(box, settings);
      set({ settings });
    },
    beginMatch() {
      const s = get().save;
      const f = s && myFixture(s);
      if (!s || !f) return;
      if (!s.live) {
        commit({
          ...s,
          live: { engine: ENGINE_VERSION, fixtureId: f.id, seed: matchSeed(seasonSeed(s), f), sheet: s.sheet, recent: s.recentSituations, log: [], tick: 0 },
        });
      }
      get().go('trandau');
    },
    saveLive(log, tick) {
      const s = get().save;
      if (!s?.live) return;
      const next = { ...s, live: { ...s.live, log: [...log], tick } };
      const ok = writeSave(box, next);
      set({ save: next, canSave: ok });
    },
    finishMatch(result, decisions) {
      const s = get().save;
      if (!s) return;
      commit(recordMine(s, result, decisions));
      get().go('sautran');
    },
    async playOthers() {
      if (get().simulating) return;
      set({ simulating: true });
      try {
        for (;;) {
          const s = get().save;
          const f = s && pendingOthers(s)[0];
          if (!s || !f) break;
          // Nhường khung hình giữa hai trận để giao diện không đứng.
          await new Promise((r) => setTimeout(r, 16));
          const now = get().save;
          if (now) commit(simulateOne(now, f));
        }
        const s = get().save;
        if (s) commit(closeRound(s));
      } finally {
        set({ simulating: false });
      }
    },
    newSeason() {
      const s = get().save;
      if (!s) return;
      commit(nextSeason(s));
      get().go('trangchu');
    },
    watch(home, away, seed) {
      set({ friendly: { fixture: { id: `giaohuu-${home}-${away}`, round: 0, home, away }, seed, result: null } });
      get().go('trandau');
    },
    finishFriendly(result) {
      const f = get().friendly;
      if (f) set({ friendly: { ...f, result } });
      get().go('sautran');
    },
    dismissNotice() {
      set({ loadStatus: get().save ? 'ok' : 'empty' });
    },
  };
});

if (typeof window !== 'undefined') {
  try {
    window.history.replaceState({ screen: 'batdau' }, '');
  } catch {
    // như trên
  }
  window.addEventListener('popstate', (e) => {
    const to = (e.state as { screen?: Screen } | null)?.screen ?? 'batdau';
    const { save, friendly } = useGame.getState();
    // Chỉ quay lại những màn còn hợp lệ.
    const needSave: Screen[] = ['trangchu', 'truoctran', 'giaidau', 'doibong', 'hetmua'];
    const ok = to === 'trandau' ? !!save?.live && !friendly : to === 'sautran' ? !!(friendly?.result ?? save?.last) : needSave.includes(to) ? !!save : true;
    useGame.setState({ screen: ok ? to : save ? 'trangchu' : 'batdau' });
  });
}
