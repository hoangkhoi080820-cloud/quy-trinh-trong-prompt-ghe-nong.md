import { B } from './balance';
import { cross, decide, gainBall, shoot, shortPass } from './actions';
import { chance } from './rng';
import { L, MID, W, clamp, dist, emit, fu, fv, keeperOf, nearest } from './state';
import type { MatchPlayer, MatchState, RestartKind, Side } from './types';

const bestBy = (list: MatchPlayer[], score: (p: MatchPlayer) => number): MatchPlayer =>
  list.reduce((a, b) => (score(b) > score(a) ? b : a));

function chooseTaker(s: MatchState, kind: RestartKind, side: Side, x: number, y: number): MatchPlayer {
  const team = s.teams[side];
  const field = team.on.filter((p) => p.role !== 'TM');
  switch (kind) {
    case 'goalkick':
      return keeperOf(s, side) ?? field[0]!;
    case 'penalty': {
      const chosen = team.penTaker ? team.on.find((p) => p.id === team.penTaker) : undefined;
      return chosen ?? bestBy(field, (p) => p.eff.shoot);
    }
    case 'corner':
      return bestBy(field, (p) => p.eff.pass - (p.role === 'TRV' || p.role === 'TD' ? 25 : 0));
    case 'freekick': {
      const d = dist(fu(side, x), fv(side, y), L, MID);
      if (d < B.freekick.crossDist) return bestBy(field, (p) => p.eff.shoot * 0.5 + p.eff.pass * 0.5);
      return nearest(field, x, y)!;
    }
    case 'kickoff':
      return bestBy(field, (p) => p.slot);
    case 'throw':
      return nearest(field, x, y)!;
  }
}

/** Dừng bóng và chuẩn bị một tình huống cố định. */
export function award(s: MatchState, kind: RestartKind, side: Side, x: number, y: number, wait?: number): void {
  const b = s.ball;
  const team = s.teams[side];
  b.owner = null;
  b.flight = null;
  b.x = clamp(x, 0, L);
  b.y = clamp(y, 0, W);
  b.z = b.vx = b.vy = 0;
  if (s.possSide !== side) {
    s.possSide = side;
    s.possSince = s.tick;
    s.possFrom = fu(side, x);
  }
  s.lastPass = null;
  s.phase = 'dead';
  const base = wait ?? B.restartWait[kind];
  const slow = kind === 'kickoff' || kind === 'penalty' ? 0 : team.params.waste * 18;
  s.restart = { kind, side, x: b.x, y: b.y, wait: Math.round(base + slow), taker: null };
  s.restart.taker = chooseTaker(s, kind, side, b.x, b.y).id;
  for (const t of s.teams) for (const p of t.on) p.run = 0;
  if (kind === 'corner') {
    team.stats.corners++;
    emit(s, 'corner', side, { player: s.restart.taker });
    s.director.hint = 'corner';
  }
}

/** Chọn lại người đá khi người cũ rời sân hoặc HLV chỉ định người khác. */
export function refreshTaker(s: MatchState): void {
  const r = s.restart;
  if (!r) return;
  const ok = r.taker && s.teams[r.side].on.some((p) => p.id === r.taker);
  if (!ok || r.kind === 'penalty') r.taker = chooseTaker(s, r.kind, r.side, r.x, r.y).id;
}

/** Hết thời gian chờ: đưa bóng vào cuộc. Trả về false nếu người đá chưa tới nơi. */
export function takeRestart(s: MatchState): boolean {
  const r = s.restart!;
  const p = s.byId.get(r.taker!)!;
  if (dist(p.x, p.y, r.x, r.y) > 3 && r.wait > -18) return false;
  p.x = r.x;
  p.y = r.y;
  p.vx = p.vy = 0;
  s.phase = 'play';
  s.restart = null;
  const team = s.teams[r.side];
  gainBall(s, p);
  const mode = team.setPiece;
  switch (r.kind) {
    case 'kickoff':
      shortPass(s, p, 16, true);
      break;
    case 'throw':
      shortPass(s, p, 17, false);
      break;
    case 'goalkick':
      s.think = 1;
      break;
    case 'corner':
      if (mode === 'short') shortPass(s, p, 14, false);
      else cross(s, p, true);
      team.setPiece = null;
      break;
    case 'penalty':
      shoot(s, p, { penalty: true });
      team.penTaker = null;
      break;
    case 'freekick': {
      const u = fu(r.side, r.x);
      const v = fv(r.side, r.y);
      const d = dist(u, v, L, MID);
      if (d < B.freekick.crossDist && u > 62) {
        const direct = mode ? mode === 'direct' : d < B.freekick.directDist && Math.abs(v - MID) < 17 && chance(s.rng, 0.7);
        if (direct) shoot(s, p, { freekick: true });
        else if (mode === 'routine' || mode === 'short') {
          shortPass(s, p, 12, false);
        } else cross(s, p, true);
      } else decide(s, p);
      team.setPiece = null;
      break;
    }
  }
  return true;
}

