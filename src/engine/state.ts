import { B } from './balance';
import { FORMATIONS } from './formations';
import { positionFit } from './ratings';
import { int, makeRng } from './rng';
import type {
  Attrs, EventType, MatchEvent, MatchPlayer, MatchSetup, MatchState, MatchTeam, Params, Player, Side, TeamStats,
} from './types';

export const L = 105; // chiều dài sân
export const W = 68; // chiều rộng sân
export const MID = W / 2;

/** Đổi toạ độ sân sang hệ của một đội: u = khoảng cách tới khung thành mình, v = biên trái → phải. Tự nghịch đảo. */
export const fu = (side: Side, x: number): number => (side === 0 ? x : L - x);
export const fv = (side: Side, y: number): number => (side === 0 ? y : W - y);
export const other = (side: Side): Side => (side === 0 ? 1 : 0);
export const clamp = (n: number, a: number, b: number): number => (n < a ? a : n > b ? b : n);
export const dist = (ax: number, ay: number, bx: number, by: number): number => {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
};

const BASE_PARAMS: Params = {
  line: 0, width: 1, press: 0, tempo: 0, risk: 0, cross: 0, long: 0, shoot: 0, dribble: 0,
  aggression: 0, marking: 0.5, push: 0, waste: 0, flank: 0, trap: 0.3, morale: 0,
};

const LIMIT: Record<keyof Params, [number, number]> = {
  line: [-16, 16], width: [0.75, 1.25], press: [0, 1.4], tempo: [0, 1.3], risk: [-0.8, 0.8], cross: [-1, 1.2],
  long: [-1, 1], shoot: [-1, 1], dribble: [-1, 1], aggression: [-0.8, 0.8], marking: [-0.5, 1.5], push: [-1.2, 1.2],
  waste: [0, 1], flank: [-1, 1], trap: [0, 1], morale: [-0.06, 0.06],
};

/** Gộp chiến thuật, lối chơi riêng, trạng thái thiếu người và các thay đổi có thời hạn thành một bộ thông số. */
export function refreshParams(s: MatchState, side: Side): void {
  const team = s.teams[side];
  team.mods = team.mods.filter((m) => m.until > s.time);
  const p: Params = { ...BASE_PARAMS };
  const add = (q: Partial<Params>, k = 1) => {
    for (const key in q) p[key as keyof Params] += q[key as keyof Params]! * k;
  };
  const t = team.tactics;
  add(B.tactics.mentality[t.mentality]!);
  add(B.tactics.pressing[t.pressing]!);
  add(B.tactics.tempo[t.tempo]!);
  add(B.formation[t.formation]);
  add(team.style);
  if (team.on.length < 11) add(B.shorthanded, 11 - team.on.length);
  for (const m of team.mods) add(m.params);
  for (const key in LIMIT) {
    const k = key as keyof Params;
    p[k] = clamp(p[k], LIMIT[k][0], LIMIT[k][1]);
  }
  team.params = p;
}

export function refreshEff(s: MatchState, p: MatchPlayer): void {
  const base = s.setup.players[p.id]!.attrs;
  const tired = 1 - B.stamina.effect * (1 - p.stamina / 100);
  const morale = s.teams[p.side].params.morale + (p.moraleUntil > s.time ? p.morale : 0);
  const k = p.fit * tired * (p.side === 0 ? B.home.attrs : B.home.away) * (1 + morale);
  for (const a in base) p.eff[a as keyof Attrs] = base[a as keyof Attrs] * k;
}

export function newMatchPlayer(pl: Player, side: Side): MatchPlayer {
  return {
    id: pl.id, side, slot: -1, role: pl.pos, fit: 1, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, urge: 0.5,
    stamina: 100, eff: { ...pl.attrs }, yellow: 0, red: false, stun: 0, cool: 0, run: 0,
    moraleUntil: 0, morale: 0, tight: 0, tightUntil: 0,
    stats: {
      goals: 0, assists: 0, shots: 0, onTarget: 0, passes: 0, passesOk: 0, keyPasses: 0, tackles: 0,
      interceptions: 0, saves: 0, fouls: 0, dribbles: 0, minutes: 0,
    },
  };
}

/** Gắn cầu thủ vào ô của sơ đồ hiện tại và tính lại độ hợp vị trí. */
export function assignSlot(s: MatchState, p: MatchPlayer, slot: number): void {
  p.slot = slot;
  p.role = FORMATIONS[s.teams[p.side].tactics.formation][slot]!.pos;
  p.fit = positionFit(s.setup.players[p.id]!, p.role);
}

const newTeamStats = (): TeamStats => ({
  goals: 0, shots: 0, onTarget: 0, xg: 0, corners: 0, fouls: 0, yellows: 0, reds: 0, offsides: 0,
  passes: 0, passesOk: 0, tackles: 0, saves: 0, crosses: 0, possTicks: 0, highWins: 0,
});

export function createState(setup: MatchSetup): MatchState {
  const rng = makeRng(setup.seed);
  const mk = (side: Side): MatchTeam => {
    const sh = setup.sheets[side];
    if (sh.starters.length !== 11) throw new Error('Đội hình phải đủ 11 người');
    if (new Set([...sh.starters, ...sh.bench]).size !== sh.starters.length + sh.bench.length) {
      throw new Error('Đội hình có cầu thủ trùng');
    }
    return {
      clubId: sh.clubId, tactics: { ...sh.tactics }, style: setup.styles[side],
      on: sh.starters.map((id) => newMatchPlayer(setup.players[id]!, side)),
      bench: sh.bench.map((id) => newMatchPlayer(setup.players[id]!, side)),
      gone: [], subsUsed: 0, mods: [], params: { ...BASE_PARAMS }, stats: newTeamStats(), orderReadyAt: 0,
      penTaker: null, setPiece: null, focus: null, focusUntil: 0, mark: null, markUntil: 0, shapeChangedAt: -9999,
    };
  };
  const s: MatchState = {
    setup, byId: new Map(), rng, tick: 0, half: 1, clock: 0, added: 0, addedTotal: 0, time: 0,
    phase: 'dead', restart: null,
    ball: { x: L / 2, y: MID, z: 0, vx: 0, vy: 0, owner: null, flight: null },
    possSide: 0, possSince: 0, possFrom: 50, lastTouch: null, lastPass: null, think: 0,
    teams: [mk(0), mk(1)], events: [], goals: [], pending: null, decisions: [],
    director: {
      target: int(rng, B.decision.min, B.decision.max),
      nextOpen: int(rng, B.decision.firstFrom, B.decision.firstTo),
      last: -9999, lastCheck: 0, used: [], hint: null, hintPlayer: null,
    },
  };
  for (const side of [0, 1] as Side[]) {
    const team = s.teams[side];
    team.on.forEach((p, i) => {
      assignSlot(s, p, i);
      s.byId.set(p.id, p);
    });
    team.bench.forEach((p) => s.byId.set(p.id, p));
    refreshParams(s, side);
    team.on.forEach((p) => refreshEff(s, p));
  }
  return s;
}

/** Phút hiển thị, ví dụ 45+2. */
export function minuteLabel(s: MatchState): string {
  const end = s.half * 45;
  if (s.added > 0) return `${end}+${Math.floor(s.added / 60) + 1}`;
  return String(Math.min(end, Math.floor(s.clock / 60) + 1));
}

export function emit(
  s: MatchState, type: EventType, side: Side, extra: Partial<Omit<MatchEvent, 'n' | 'type' | 'tick' | 'minute' | 'side'>> = {},
): MatchEvent {
  const e: MatchEvent = { n: s.events.length, type, tick: s.tick, minute: minuteLabel(s), side, ...extra };
  s.events.push(e);
  return e;
}

export const owner = (s: MatchState): MatchPlayer | null => (s.ball.owner ? s.byId.get(s.ball.owner)! : null);
export const keeperOf = (s: MatchState, side: Side): MatchPlayer | undefined => s.teams[side].on.find((p) => p.role === 'TM');

/** Khoảng cách tới đối thủ gần nhất. */
export function pressureOn(s: MatchState, p: MatchPlayer): number {
  let best = 99;
  for (const o of s.teams[other(p.side)].on) {
    if (o.stun > 0) continue;
    const d = dist(p.x, p.y, o.x, o.y);
    if (d < best) best = d;
  }
  return best;
}

export function nearest(list: readonly MatchPlayer[], x: number, y: number, skip?: (p: MatchPlayer) => boolean): MatchPlayer | null {
  let best: MatchPlayer | null = null;
  let bd = Infinity;
  for (const p of list) {
    if (skip?.(p)) continue;
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}

/** Vị trí dọc sân của hậu vệ áp chót đối phương, trong hệ của `side`: giới hạn việt vị. */
export function offsideLine(s: MatchState, side: Side): number {
  let a = -1;
  let b = -1;
  for (const o of s.teams[other(side)].on) {
    const u = fu(side, o.x);
    if (u > a) {
      b = a;
      a = u;
    } else if (u > b) b = u;
  }
  return Math.max(b, fu(side, s.ball.x), L / 2);
}
