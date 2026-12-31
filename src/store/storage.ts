import { CLUB_IDS } from '../data/clubs';
import { FORMATION_IDS } from '../engine/formations';
import type { DecisionRecord, Fixture, LoggedCommand, MatchResult, Player, Tactics, TeamSheet } from '../engine/types';

/** Tăng số này khi đổi cấu trúc bản lưu, rồi thêm bước chuyển đổi vào MIGRATIONS. */
export const SAVE_VERSION = 1;
/** Tăng khi sửa engine khiến phát lại nhật ký cho kết quả khác: trận đang dở sẽ đá lại từ đầu. */
export const ENGINE_VERSION = 1;

export const SAVE_KEY = 'ghe-nong:save';
export const BACKUP_KEY = 'ghe-nong:save-hong';
export const SETTINGS_KEY = 'ghe-nong:caidat';

/** Trận đang đá dở: seed + nhật ký lệnh đủ để dựng lại. */
export interface LiveSave {
  engine: number;
  fixtureId: string;
  seed: number;
  sheet: TeamSheet;
  recent: string[];
  log: LoggedCommand[];
  tick: number;
}

export interface SeasonMemory {
  season: number;
  clubId: string;
  position: number;
  points: number;
  champion: string;
}

export interface Save {
  v: number;
  seed: number;
  season: number;
  clubId: string;
  players: Record<string, Player>;
  fixtures: Fixture[];
  results: MatchResult[];
  round: number; // vòng sắp đá, 1..19 (19 = hết mùa)
  sheet: TeamSheet;
  recentSituations: string[];
  live: LiveSave | null;
  last: { fixtureId: string; decisions: DecisionRecord[] } | null;
  history: SeasonMemory[];
}

export interface Settings {
  sound: boolean;
  countdown: boolean;
  speed: 1 | 2 | 4;
  view: 'doc' | 'ngang';
}
export const DEFAULT_SETTINGS: Settings = { sound: true, countdown: false, speed: 1, view: 'doc' };

export interface Box {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

/** localStorage có thể bị chặn (chế độ riêng tư, nhúng trong trang khác): khi đó trả về null. */
export function browserBox(): Box | null {
  try {
    const b = window.localStorage;
    b.setItem('ghe-nong:thu', '1');
    b.removeItem('ghe-nong:thu');
    return b;
  } catch {
    return null;
  }
}

const MIGRATIONS: Record<number, (s: Record<string, unknown>) => Record<string, unknown>> = {
  // 1: (s) => ({ ...s, v: 2, truongMoi: … }),
};

export type LoadResult =
  | { status: 'ok'; save: Save }
  | { status: 'empty' }
  | { status: 'corrupt' } // đã cất bản gốc vào BACKUP_KEY
  | { status: 'newer' } // bản lưu của phiên bản game mới hơn: không đụng vào
  | { status: 'blocked' };

export function loadSave(box: Box | null): LoadResult {
  if (!box) return { status: 'blocked' };
  let raw: string | null;
  try {
    raw = box.getItem(SAVE_KEY);
  } catch {
    return { status: 'blocked' };
  }
  if (!raw) return { status: 'empty' };
  try {
    let data = JSON.parse(raw) as Record<string, unknown>;
    if (typeof data.v !== 'number') throw new Error('thiếu phiên bản');
    if (data.v > SAVE_VERSION) return { status: 'newer' };
    while ((data.v as number) < SAVE_VERSION) {
      const up = MIGRATIONS[data.v as number];
      if (!up) throw new Error('không có bước chuyển đổi');
      data = up(data);
    }
    if (!isSave(data)) throw new Error('sai cấu trúc');
    return { status: 'ok', save: data };
  } catch {
    try {
      box.setItem(BACKUP_KEY, raw);
      box.removeItem(SAVE_KEY);
    } catch {
      // Không cất được bản gốc thì vẫn để nguyên chỗ cũ.
    }
    return { status: 'corrupt' };
  }
}

export function writeSave(box: Box | null, save: Save | null): boolean {
  if (!box) return false;
  try {
    if (save) box.setItem(SAVE_KEY, JSON.stringify(save));
    else box.removeItem(SAVE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(box: Box | null): Settings {
  try {
    const x = JSON.parse(box?.getItem(SETTINGS_KEY) ?? '{}') as Partial<Settings>;
    return {
      sound: typeof x.sound === 'boolean' ? x.sound : DEFAULT_SETTINGS.sound,
      countdown: typeof x.countdown === 'boolean' ? x.countdown : DEFAULT_SETTINGS.countdown,
      speed: x.speed === 2 || x.speed === 4 ? x.speed : 1,
      view: x.view === 'ngang' ? 'ngang' : 'doc',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function writeSettings(box: Box | null, s: Settings): void {
  try {
    box?.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    // Cài đặt không quan trọng bằng ván chơi, bỏ qua.
  }
}

/* ------------------------------ Kiểm tra cấu trúc ------------------------------ */

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isLevel = (x: unknown): boolean => x === 0 || x === 1 || x === 2;

function isTactics(x: unknown): x is Tactics {
  return isObj(x) && FORMATION_IDS.includes(x.formation as never) && isLevel(x.mentality) && isLevel(x.pressing) && isLevel(x.tempo);
}

function isSheet(x: unknown, players: Record<string, unknown>): x is TeamSheet {
  if (!isObj(x) || !isTactics(x.tactics) || !Array.isArray(x.starters) || !Array.isArray(x.bench)) return false;
  const ids = [...x.starters, ...x.bench] as unknown[];
  return x.starters.length === 11 && new Set(ids).size === ids.length && ids.every((i) => typeof i === 'string' && i in players);
}

export function isSave(x: unknown): x is Save {
  if (!isObj(x) || !isNum(x.seed) || !isNum(x.season) || !isNum(x.round) || x.round < 1 || x.round > 19) return false;
  if (!CLUB_IDS.includes(x.clubId as string) || !isObj(x.players)) return false;
  const players = x.players;
  const list = Object.values(players);
  if (list.length < CLUB_IDS.length * 11) return false;
  if (!list.every((p) => isObj(p) && typeof p.name === 'string' && isObj(p.attrs) && Object.values(p.attrs).every(isNum))) return false;
  if (!Array.isArray(x.fixtures) || x.fixtures.length !== 90 || !x.fixtures.every((f) => isObj(f) && isNum(f.round) && CLUB_IDS.includes(f.home as string) && CLUB_IDS.includes(f.away as string))) return false;
  if (!Array.isArray(x.results) || !x.results.every((r) => isObj(r) && Array.isArray(r.score) && r.score.length === 2 && r.score.every(isNum) && Array.isArray(r.goals) && Array.isArray(r.played) && Array.isArray(r.stats))) return false;
  if (!isSheet(x.sheet, players) || !Array.isArray(x.recentSituations) || !Array.isArray(x.history)) return false;
  if (x.last !== null && !(isObj(x.last) && Array.isArray(x.last.decisions))) return false;
  if (x.live !== null && !(isObj(x.live) && isNum(x.live.tick) && Array.isArray(x.live.log) && isSheet(x.live.sheet, players))) return false;
  return true;
}
