import { gainBall, looseBall, shoot } from './actions';
import { B } from './balance';
import { award } from './restarts';
import { chance, gauss, rand, range } from './rng';
import {
  L, MID, W, clamp, dist, emit, fu, fv, minuteLabel, other, refreshParams,
} from './state';
import type { MatchPlayer, MatchState, Side } from './types';

const inBox = (u: number, v: number): boolean => u > L - 16.5 && Math.abs(v - MID) < 20.2;

/* ------------------------------ Tranh chấp ------------------------------ */

/** Hậu vệ đủ gần thì có thể vào bóng. Trả về true nếu tình thế đã đổi. */
export function tackles(s: MatchState, o: MatchPlayer): boolean {
  const T = B.tackle;
  const side = other(o.side);
  const team = s.teams[side];
  for (const d of team.on) {
    if (d.stun > 0 || d.cool > 0) continue;
    if (d.role === 'TM' && fu(side, d.x) > 17) continue;
    const gap = dist(d.x, d.y, o.x, o.y);
    if (gap > T.radius) continue;
    const agg = clamp(team.params.aggression + (d.tightUntil > s.time ? d.tight : 0) - (d.yellow ? 0.15 : 0), -1, 1);
    if (!chance(s.rng, T.rate + T.rateAggression * agg)) continue;
    d.cool = T.cool;
    const box = inBox(fu(o.side, o.x), fv(o.side, o.y));
    let pFoul = T.foul + T.foulAggression * agg + (o.eff.dribble - d.eff.defend) * T.foulSkill;
    if (box) pFoul *= T.foulInBox;
    if (chance(s.rng, clamp(pFoul, 0.02, 0.5))) {
      foul(s, d, o, agg, box);
      return true;
    }
    const pWin = clamp(T.win + (d.eff.defend * 0.75 + d.eff.physical * 0.25 - o.eff.dribble * 0.75 - o.eff.physical * 0.25) * T.skill + agg * 0.04, 0.08, 0.9);
    if (chance(s.rng, pWin)) {
      d.stats.tackles++;
      team.stats.tackles++;
      if (chance(s.rng, T.keep)) {
        gainBall(s, d);
        afterWin(s, d, 'tackle');
      } else {
        s.lastTouch = d.id;
        looseBall(s, gauss(s.rng) * 7, gauss(s.rng) * 7);
      }
      o.stun = 5;
      return true;
    }
    d.stun = T.beatStun;
    o.stats.dribbles++;
    if (fu(o.side, o.x) > 62) emit(s, 'dribble', o.side, { player: o.id, other: d.id });
  }
  return false;
}

/** Ghi nhận đoạt bóng: thống kê và câu chuyện cho phần bình luận. */
function afterWin(s: MatchState, p: MatchPlayer, how: 'tackle' | 'interception'): void {
  const u = fu(p.side, p.x);
  if (u > 58) {
    s.teams[p.side].stats.highWins++;
    emit(s, 'highwin', p.side, { player: p.id });
  } else emit(s, how, p.side, { player: p.id });
}

function foul(s: MatchState, d: MatchPlayer, o: MatchPlayer, agg: number, box: boolean): void {
  const C = B.card;
  const side = o.side;
  const team = s.teams[d.side];
  const x = o.x;
  const y = o.y;
  d.stats.fouls++;
  team.stats.fouls++;
  emit(s, 'foul', d.side, { player: d.id, other: o.id });
  const breaking = fu(side, x) > 55 && s.tick - s.possSince < 60 ? C.counterFoul : 0;
  let pY = C.yellow + C.yellowAggression * agg + breaking;
  if (d.yellow) pY *= C.secondYellow;
  if (chance(s.rng, C.red)) dismiss(s, d, 'red');
  else if (chance(s.rng, clamp(pY, 0.02, 0.6))) {
    d.yellow++;
    team.stats.yellows++;
    if (d.yellow >= 2) dismiss(s, d, 'secondyellow');
    else emit(s, 'yellow', d.side, { player: d.id });
  }
  if (box) {
    award(s, 'penalty', side, fu(side, L - 11), MID);
    emit(s, 'penalty', side, { player: o.id, other: d.id });
    s.director.hint = 'penalty';
  } else {
    award(s, 'freekick', side, x, y);
    const u = fu(side, x);
    const v = fv(side, y);
    if (dist(u, v, L, MID) < B.freekick.directDist && Math.abs(v - MID) < 18) {
      emit(s, 'freekick', side, { player: o.id });
      s.director.hint = 'freekick';
    }
  }
}

function dismiss(s: MatchState, p: MatchPlayer, kind: 'red' | 'secondyellow'): void {
  const team = s.teams[p.side];
  p.red = true;
  team.stats.reds++;
  team.on = team.on.filter((q) => q !== p);
  team.gone.push(p);
  refreshParams(s, p.side);
  emit(s, kind, p.side, { player: p.id });
  s.director.hint = 'red';
  s.director.hintPlayer = p.id;
}

/* ------------------------------ Bóng đang bay ------------------------------ */

export function flyBall(s: MatchState): void {
  const b = s.ball;
  const f = b.flight!;
  f.t++;
  const k = Math.min(1, f.t / f.dur);
  const px = b.x;
  const py = b.y;
  b.x = f.fx + (f.tx - f.fx) * k;
  b.y = f.fy + (f.ty - f.fy) * k;
  b.z = 4 * f.loft * k * (1 - k);
  if (f.kind === 'shot') {
    if (k >= 1) finishShot(s);
    return;
  }
  const from = s.byId.get(f.from)!;
  if (b.z < 2) {
    for (const o of s.teams[other(from.side)].on) {
      if (o.stun > 0 || f.tried.includes(o.id)) continue;
      const d = segDist(o.x, o.y, px, py, b.x, b.y);
      const r = o.role === 'TM' ? 2 : B.pass.interceptRadius;
      if (d > r) continue;
      f.tried.push(o.id);
      const skill = (o.eff.defend * 0.7 + o.eff.pace * 0.3 - from.eff.pass) * B.pass.interceptSkill;
      if (chance(s.rng, clamp((B.pass.intercept + skill) * (1.25 - (d / r) * 0.5), 0.05, 0.92))) {
        o.stats.interceptions++;
        gainBall(s, o);
        afterWin(s, o, 'interception');
        return;
      }
    }
  }
  if (b.x < 0 || b.x > L || b.y < 0 || b.y > W) {
    ballOut(s);
    return;
  }
  if (k >= 1) arrive(s);
}

function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return dist(px, py, ax + dx * t, ay + dy * t);
}

function arrive(s: MatchState): void {
  const b = s.ball;
  const f = b.flight!;
  const from = s.byId.get(f.from)!;
  const vx = (f.tx - f.fx) / (f.dur * B.dt);
  const vy = (f.ty - f.fy) / (f.dur * B.dt);
  if (f.kind === 'cross' || f.loft > 2) {
    aerial(s, from.side);
    return;
  }
  const r = f.to ? s.byId.get(f.to)! : null;
  if (r && s.teams[r.side].on.includes(r) && dist(r.x, r.y, b.x, b.y) < B.pass.controlRadius) {
    receive(s, r, vx, vy);
    return;
  }
  looseBall(s, vx * 0.45, vy * 0.45);
}

function flagOffside(s: MatchState, p: MatchPlayer): void {
  s.teams[p.side].stats.offsides++;
  emit(s, 'offside', p.side, { player: p.id });
  award(s, 'freekick', other(p.side), p.x, p.y);
}

function receive(s: MatchState, p: MatchPlayer, vx: number, vy: number): void {
  const f = s.ball.flight!;
  if (f.offside) {
    flagOffside(s, p);
    return;
  }
  const P = B.pass;
  const tight = s.teams[other(p.side)].on.some((o) => o.stun === 0 && dist(o.x, o.y, p.x, p.y) < 1.6);
  const ok = P.control + (p.eff.dribble - B.pivot) * P.controlSkill - (tight ? 0.13 : 0);
  const passer = s.byId.get(f.from)!;
  passer.stats.passesOk++;
  s.teams[p.side].stats.passesOk++;
  if (chance(s.rng, clamp(ok, 0.5, 0.99))) {
    const keep = s.lastPass;
    gainBall(s, p);
    s.lastPass = keep;
  } else {
    s.lastTouch = p.id;
    looseBall(s, vx * 0.3 + gauss(s.rng) * 3, vy * 0.3 + gauss(s.rng) * 3);
  }
}

/** Tranh bóng bổng tại điểm rơi. */
function aerial(s: MatchState, attSide: Side): void {
  const A = B.aerial;
  const b = s.ball;
  const f = s.ball.flight!;
  const u = fu(attSide, b.x);
  const v = fv(attSide, b.y);
  const near: { p: MatchPlayer; w: number }[] = [];
  let sum = 0;
  for (const t of s.teams) {
    for (const p of t.on) {
      if (p.stun > 0) continue;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d > A.radius) continue;
      const gk = p.role === 'TM';
      if (gk && p.side === attSide) continue;
      let w = Math.max(0.15, 1 + ((gk ? p.eff.keeping + 25 : p.eff.physical) - B.pivot) * A.skill) * (1.25 - d / A.radius * 0.7);
      if (p.side !== attSide) w *= A.defenderEdge;
      near.push({ p, w });
      sum += w;
    }
  }
  if (!near.length) {
    const vx = (f.tx - f.fx) / (f.dur * B.dt);
    const vy = (f.ty - f.fy) / (f.dur * B.dt);
    looseBall(s, vx * 0.32, vy * 0.32);
    return;
  }
  let r = rand(s.rng) * sum;
  let win = near[0]!.p;
  for (const n of near) {
    r -= n.w;
    if (r <= 0) {
      win = n.p;
      break;
    }
  }
  const lone = near.length === 1;
  if (win.side === attSide) {
    if (f.offside && win.id === f.to) {
      flagOffside(s, win);
      return;
    }
    const passer = s.byId.get(f.from)!;
    passer.stats.passesOk++;
    if (f.kind === 'pass') s.teams[attSide].stats.passesOk++;
    if (dist(u, v, L, MID) < 15 && chance(s.rng, A.headShot)) {
      s.ball.flight = null;
      shoot(s, win, { header: !lone || chance(s.rng, 0.55) });
      return;
    }
    if (lone || chance(s.rng, 0.62)) {
      const keep = s.lastPass;
      gainBall(s, win);
      s.lastPass = keep;
    } else {
      s.lastTouch = win.id;
      looseBall(s, (attSide === 0 ? 1 : -1) * range(s.rng, 0, 7), gauss(s.rng) * 5);
    }
    return;
  }
  if (win.role === 'TM') {
    gainBall(s, win);
    if (f.kind === 'cross') emit(s, 'claim', win.side, { player: win.id });
    return;
  }
  if (lone && u < 82) {
    gainBall(s, win);
    return;
  }
  s.lastTouch = win.id;
  if (u > 88 && chance(s.rng, 0.22)) {
    // Phá bóng chịu phạt góc
    award(s, 'corner', attSide, fu(attSide, L), v > MID ? fv(attSide, W) : fv(attSide, 0));
    return;
  }
  looseBall(s, (attSide === 0 ? -1 : 1) * range(s.rng, 7, 17), gauss(s.rng) * 8);
}

/* ------------------------------ Kết quả cú sút ------------------------------ */

function finishShot(s: MatchState): void {
  const b = s.ball;
  const f = b.flight!;
  const sh = f.shot!;
  const p = s.byId.get(f.from)!;
  const side = p.side;
  const foe = other(side);
  const flags = { header: sh.header, penalty: sh.penalty, freekick: sh.freekick };
  const base = { player: p.id, xg: sh.xg, flags };
  const gk = s.teams[foe].on.find((q) => q.role === 'TM');
  const cornerY = (): number => (b.y > MID ? W : 0);
  const missed = (): void => {
    if (sh.penalty) emit(s, 'penmiss', side, base);
  };
  switch (sh.outcome) {
    case 'goal': {
      p.stats.goals++;
      const team = s.teams[side];
      team.stats.goals++;
      if (sh.assist) s.byId.get(sh.assist)!.stats.assists++;
      s.goals.push({ minute: minuteLabel(s), side, scorer: p.id, assist: sh.assist, penalty: sh.penalty });
      emit(s, 'goal', side, {
        ...base, ...(sh.assist ? { other: sh.assist } : {}), score: [s.teams[0].stats.goals, s.teams[1].stats.goals],
      });
      const gx = b.x;
      const gy = b.y;
      award(s, 'kickoff', foe, L / 2, MID, B.restartWait.afterGoal);
      b.x = gx; // bóng nằm lại trong lưới cho tới lúc giao bóng
      b.y = gy;
      return;
    }
    case 'save':
      if (gk) {
        gk.stats.saves++;
        s.teams[foe].stats.saves++;
        gainBall(s, gk);
        emit(s, 'save', side, { ...base, other: gk.id });
        missed();
      } else looseBall(s, 0, 0);
      return;
    case 'parry':
      if (gk) {
        gk.stats.saves++;
        s.teams[foe].stats.saves++;
        s.lastTouch = gk.id;
        emit(s, 'save', side, { ...base, other: gk.id });
        missed();
      }
      if (chance(s.rng, B.shot.parryCorner)) award(s, 'corner', side, fu(side, L), cornerY());
      else looseBall(s, (side === 0 ? -1 : 1) * range(s.rng, 6, 14), gauss(s.rng) * 9);
      return;
    case 'block': {
      const d = sh.blocker ? s.byId.get(sh.blocker)! : null;
      if (d) {
        s.lastTouch = d.id;
        emit(s, 'block', side, { ...base, other: d.id });
      }
      if (chance(s.rng, B.shot.blockCorner)) award(s, 'corner', side, fu(side, L), cornerY());
      else looseBall(s, (side === 0 ? -1 : 1) * range(s.rng, -3, 10), gauss(s.rng) * 7);
      return;
    }
    case 'post':
      emit(s, 'post', side, base);
      missed();
      looseBall(s, (side === 0 ? -1 : 1) * range(s.rng, 6, 14), gauss(s.rng) * 7);
      return;
    case 'wide':
      emit(s, sh.xg > B.shot.bigChance ? 'bigmiss' : 'wide', side, base);
      missed();
      award(s, 'goalkick', foe, fu(foe, 5.5), MID + (b.y > MID ? 5 : -5));
  }
}

/* ------------------------------ Bóng lăn tự do ------------------------------ */

export function rollBall(s: MatchState): void {
  const b = s.ball;
  b.x += b.vx * B.dt;
  b.y += b.vy * B.dt;
  b.vx *= 0.93;
  b.vy *= 0.93;
  if (b.x < 0 || b.x > L || b.y < 0 || b.y > W) {
    ballOut(s);
    return;
  }
  let best: MatchPlayer | null = null;
  let bd = Infinity;
  for (const t of s.teams) {
    for (const p of t.on) {
      if (p.stun > 0) continue;
      const d = dist(p.x, p.y, b.x, b.y) - (p.role === 'TM' && fu(p.side, p.x) < 16 ? 0.6 : 0) - rand(s.rng) * 0.3;
      if (d < 1.25 && d < bd) {
        bd = d;
        best = p;
      }
    }
  }
  if (best) gainBall(s, best);
}

function ballOut(s: MatchState): void {
  const b = s.ball;
  const last = s.lastTouch ? s.byId.get(s.lastTouch)!.side : 0;
  const to = other(last);
  if (b.y < 0 || b.y > W) {
    award(s, 'throw', to, clamp(b.x, 1, L - 1), b.y < 0 ? 0 : W);
    return;
  }
  const defending: Side = b.x < 0 ? 0 : 1; // đội bảo vệ khung thành phía này
  if (last === defending) award(s, 'corner', other(defending), b.x < 0 ? 0 : L, b.y > MID ? W : 0);
  else award(s, 'goalkick', defending, fu(defending, 5.5), MID + (b.y > MID ? 5 : -5));
}

