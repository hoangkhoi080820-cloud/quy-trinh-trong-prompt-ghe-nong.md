import { B } from './balance';
import { chance, gauss, rand, range } from './rng';
import {
  L, MID, W, clamp, dist, emit, fu, fv, keeperOf, nearest, offsideLine, other, pressureOn,
} from './state';
import type { Flight, MatchPlayer, MatchState, ShotOutcome } from './types';
import { pitchValue, shotXg } from './xg';

/* ------------------------------ Kiểm soát bóng ------------------------------ */

export function gainBall(s: MatchState, p: MatchPlayer): void {
  const b = s.ball;
  const changed = s.possSide !== p.side;
  b.owner = p.id;
  b.flight = null;
  b.vx = b.vy = 0;
  b.z = 0;
  p.run = 0;
  if (changed) {
    s.possSide = p.side;
    s.possSince = s.tick;
    s.possFrom = fu(p.side, b.x);
    s.lastPass = null;
    for (const m of s.teams[other(p.side)].on) m.run = 0;
  }
  s.lastTouch = p.id;
  const T = B.think;
  const tempo = s.teams[p.side].params.tempo;
  s.think = p.role === 'TM' ? T.keeper : Math.max(2, T.base - T.tempo * tempo * 1.6 + rand(s.rng) * T.jitter);
}

export function looseBall(s: MatchState, vx: number, vy: number): void {
  s.ball.owner = null;
  s.ball.flight = null;
  s.ball.vx = vx;
  s.ball.vy = vy;
  s.ball.z = 0;
}

function launch(s: MatchState, f: Omit<Flight, 'fx' | 'fy' | 't' | 'dur' | 'tried'>, speed: number): void {
  const b = s.ball;
  const d = dist(b.x, b.y, f.tx, f.ty);
  b.owner = null;
  b.flight = { ...f, fx: b.x, fy: b.y, t: 0, dur: Math.max(2, Math.round(d / (speed * B.dt))), tried: [] };
  s.lastTouch = f.from;
}

/* ------------------------------ Lựa chọn của người có bóng ------------------------------ */

interface PassOption {
  mate: MatchPlayer;
  tx: number;
  ty: number;
  d: number;
  p: number;
  score: number;
  loft: boolean;
  through: boolean;
}

/** Xác suất ước lượng một đường chuyền tới đích, dựa trên cự ly và đối thủ trên đường bóng. */
function laneSafety(s: MatchState, p: MatchPlayer, tx: number, ty: number, loft: boolean): number {
  const P = B.pass;
  const fx = s.ball.x;
  const fy = s.ball.y;
  const dx = tx - fx;
  const dy = ty - fy;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  let risk = 0;
  for (const o of s.teams[other(p.side)].on) {
    if (o.stun > 0) continue;
    const ox = o.x - fx;
    const oy = o.y - fy;
    const along = (ox * dx + oy * dy) / d;
    if (along < 1 || along > d + 3) continue;
    if (loft && along < d * 0.72) continue;
    const off = Math.abs(ox * dy - oy * dx) / d;
    const reach = P.laneWidth + along * P.lanePerM + (along > d ? 0.6 : 0);
    if (off < reach) risk += (1 - off / reach) * (o.role === 'TM' ? 0.9 : 0.62);
  }
  const skill = (p.eff.pass - 60) * 0.004;
  return clamp(0.97 + skill - d * (loft ? 0.0085 : 0.005) - risk, 0.03, 0.98);
}

function passOptions(s: MatchState, p: MatchPlayer, press: number): PassOption[] {
  const side = p.side;
  const team = s.teams[side];
  const P = team.params;
  const u0 = fu(side, p.x);
  const v0 = fv(side, p.y);
  const limit = offsideLine(s, side);
  const here = pitchValue(u0, v0);
  const out: PassOption[] = [];
  for (const m of team.on) {
    if (m === p) continue;
    if (m.role === 'TM' && (u0 > 45 || press > 5)) continue;
    let tx = m.x + m.vx * 0.45;
    let ty = m.y + m.vy * 0.45;
    const mu = fu(side, m.x);
    // Tránh chuyền việt vị, nhưng cầu thủ chuyền kém đôi khi nhìn nhầm.
    if (mu > limit + 0.3 && rand(s.rng) > B.pass.offsideBlind + (100 - p.eff.pass) * 0.0012) continue;
    const through = m.run > 0 && mu > 45;
    if (through) {
      // Chọc khe đúng nhịp: bóng và người chạy chỗ gặp nhau ở khoảng trống sau lưng hàng thủ.
      const space = L - 8 - mu;
      const v = B.move.base + B.move.perPace * m.eff.pace;
      const t = dist(p.x, p.y, m.x, m.y) / (B.pass.speed + 6);
      const du = Math.max(2, Math.min(v * t * B.pass.throughTime + B.pass.throughLead, space));
      tx = m.x + (side === 0 ? du : -du);
      ty = m.y + (MID - m.y) * 0.18;
    }
    tx = clamp(tx, 1, L - 1);
    ty = clamp(ty, 1, W - 1);
    const d = dist(p.x, p.y, tx, ty);
    if (d < 4.5 || d > 52) continue;
    const loft = d > B.pass.loftFrom;
    const safe = laneSafety(s, p, tx, ty, loft);
    const u = fu(side, tx);
    const v = fv(side, ty);
    const near = pressureOn(s, m);
    const open = B.pass.openFloor + (1 - B.pass.openFloor) * Math.min(1, near / 6);
    const val = pitchValue(u, v) * open * (through ? 1.15 + Math.max(0, L - limit - B.shape.runFrom) * B.pass.throughSpace : 1);
    const lossU = L - u;
    const loss = pitchValue(lossU, W - v) * 0.9;
    let score = safe * val - (1 - safe) * loss;
    // Tiền đạo cắm quay lưng về khung thành, luôn có trung vệ sau lưng: chỉ đáng chuyền khi thật sự có lợi.
    if (m.role === 'TD' && !through) score *= B.pass.toStriker;
    // Thói quen chơi bóng của đội.
    const fwd = u - u0;
    score *= 1 + clamp(fwd / 40, -0.8, 0.8) * (B.pass.forward + P.risk);
    if (loft) score *= 0.74 + 0.5 * P.long + (press < 2.5 ? 0.1 : 0);
    if (P.flank) score *= 1 + 0.35 * P.flank * ((v - MID) / MID);
    if (P.width > 1 && Math.abs(v - MID) > 18) score *= 1 + (P.width - 1) * 1.6;
    if (P.cross > 0 && u < 88 && Math.abs(v - MID) > 17 && fwd > 4) score *= 1 + 0.35 * P.cross;
    if (team.focus === m.id && team.focusUntil > s.time) score *= 1.45;
    if (s.lastPass?.from === m.id && fwd < 0) score *= 0.75;
    if (score > 0 || here < 0.02) out.push({ mate: m, tx, ty, d, p: safe, score, loft, through });
  }
  return out;
}

export function decide(s: MatchState, p: MatchPlayer): void {
  const side = p.side;
  const team = s.teams[side];
  const P = team.params;
  const u = fu(side, p.x);
  const v = fv(side, p.y);
  const press = pressureOn(s, p);
  const T = B.think;
  const jitter = () => 0.72 + rand(s.rng) * 0.56;

  let best = -Infinity;
  let act: () => void = () => holdBall(s, p);
  const offer = (score: number, fn: () => void) => {
    const x = score > 0 ? score * jitter() : score;
    if (x > best) {
      best = x;
      act = fn;
    }
  };

  if (p.role !== 'TM') {
    // Sút
    const dGoal = dist(u, v, L, MID);
    if (dGoal < B.shot.maxDist) {
      const est = chanceQuality(s, p, false);
      const far = dGoal > 18;
      const want = B.shot.want * (far ? B.shot.longWant : 1) * (1 + (far ? 0.9 : 0.25) * P.shoot);
      offer(est * want * (0.8 + (p.eff.shoot - 50) * 0.006), () => shoot(s, p, {}));
    }
    // Tạt
    if (u > B.cross.minDepth && Math.abs(v - MID) > B.cross.minWide) {
      const inBox = team.on.filter((m) => m !== p && fu(side, m.x) > 86 && Math.abs(fv(side, m.y) - MID) < 17).length;
      if (inBox) {
        const val = B.cross.value * (0.55 + 0.28 * inBox) * (1 + P.cross) * (1 + (p.eff.pass - 65) * 0.006) * (u > 90 ? 1.2 : 0.85);
        offer(val, () => cross(s, p, false));
      }
    }
    // Rê
    const ahead = fu(side, p.x) + 8;
    const blocker = nearest(s.teams[other(side)].on, p.x + (side === 0 ? 4 : -4), p.y, (o) => o.stun > 0);
    const gap = blocker ? dist(blocker.x, blocker.y, p.x, p.y) : 20;
    const win = gap > 7 ? 0.95 : clamp(B.dribble.beat + (p.eff.dribble - (blocker?.eff.defend ?? 60)) * B.dribble.skill + gap * 0.03, 0.15, 0.92);
    const dv = pitchValue(Math.min(ahead, L - 6), v + (MID - v) * 0.12);
    const lossV = pitchValue(L - u, W - v);
    offer((win * dv - (1 - win) * lossV) * B.dribble.value * (1 + 0.6 * P.dribble) * (1 - 0.5 * P.waste), () => carry(s, p));
  }

  const opts = passOptions(s, p, press);
  for (const o of opts) {
    // Câu giờ: ưu tiên chuyền ngang và về, chấp nhận mất đà tấn công.
    const safeBias = 1 - P.waste * clamp((fu(side, o.tx) - u) / 25, -0.5, 1) * 0.9;
    offer(o.score * safeBias, () => pass(s, p, o));
  }

  // Phá bóng khi bị ép gần khung thành
  if (u < B.clearUnder && press < 3.2) offer(0.006 + (3.2 - press) * 0.004 + P.long * 0.003, () => clearBall(s, p));
  else if (best === -Infinity && p.role === 'TM') act = () => clearBall(s, p);

  s.think = Math.max(2, (T.base - T.tempo * P.tempo) * (press < 3 ? T.pressured : 1) + rand(s.rng) * T.jitter + P.waste * 2);
  act();
}

const holdBall = (s: MatchState, p: MatchPlayer): void => {
  p.tx = p.x;
  p.ty = p.y;
  p.urge = 0.5;
  s.think = 4;
};

/** Dẫn bóng: hướng tới khung thành, lách khỏi đối thủ gần nhất. */
function carry(s: MatchState, p: MatchPlayer): void {
  steer(s, p);
  if (pressureOn(s, p) < 3.4 && fu(p.side, p.x) > 50 && chance(s.rng, 0.08)) emit(s, 'dribble', p.side, { player: p.id });
}

export function steer(s: MatchState, p: MatchPlayer): void {
  const side = p.side;
  const u = fu(side, p.x);
  const v = fv(side, p.y);
  let du = 1;
  let dv = 0;
  const wide = Math.abs(v - MID) > 16;
  // Cánh có bóng ở phần sân đối phương thì ngoặt vào trong tìm góc sút.
  if (u > B.dribble.cutFrom) dv = ((MID - v) / Math.max(6, L - u)) * (wide && u < 94 ? B.dribble.cutIn : 1);
  else dv = (MID - v) * 0.004;
  for (const o of s.teams[other(side)].on) {
    if (o.stun > 0) continue;
    const ou = fu(side, o.x) - u;
    const ov = fv(side, o.y) - v;
    const d2 = ou * ou + ov * ov;
    if (ou < -1 || d2 > 60) continue;
    const k = 5 / (d2 + 3);
    dv -= (ov === 0 ? (v > MID ? -1 : 1) : Math.sign(ov)) * k * 2.2;
    du -= k * 0.6;
  }
  du = Math.max(0.15, du);
  const n = Math.sqrt(du * du + dv * dv);
  p.tx = fu(side, clamp(u + (du / n) * 9, 1, L - 2.5));
  p.ty = fv(side, clamp(v + (dv / n) * 9, 1.5, W - 1.5));
  p.urge = 1;
}

/* ------------------------------ Chuyền ------------------------------ */

function pass(s: MatchState, p: MatchPlayer, o: PassOption): void {
  const P = B.pass;
  const team = s.teams[p.side];
  const press = pressureOn(s, p);
  const sd = o.d * Math.max(0.02, P.noise - p.eff.pass * P.noiseSkill + (press < 2.5 ? P.noisePressure : 0)
    + (team.params.tempo - 0.5) * P.noiseTempo);
  const tx = o.tx + gauss(s.rng) * sd * 0.62;
  const ty = o.ty + gauss(s.rng) * sd * 0.62;
  p.stats.passes++;
  team.stats.passes++;
  // Người nhận đứng sát vạch có thể bứt tốc sớm nửa nhịp.
  const edge = fu(p.side, o.mate.x) - offsideLine(s, p.side);
  const trap = 0.6 + 1.3 * s.teams[other(p.side)].params.trap;
  const early = edge > -2 && fu(p.side, tx) > fu(p.side, p.x) + 4 ? (o.through ? P.earlyRun : P.earlyRun * 0.4) * trap : 0;
  const offside = edge > 0.2 || (early > 0 && chance(s.rng, early));
  s.lastPass = { from: p.id, to: o.mate.id, side: p.side, tick: s.tick };
  const speed = Math.min(P.maxSpeed, P.speed + o.d * P.speedPerM);
  launch(s, { kind: 'pass', tx, ty, loft: o.loft ? 3 + o.d * 0.08 : o.d > 18 ? 0.8 : 0.2, from: p.id, to: o.mate.id, offside }, speed);
  // Hậu vệ phải xoay người đuổi theo. Hàng thủ càng dâng cao thì quãng đua sau lưng càng dài, càng dễ hở.
  if (o.through) {
    for (const d of s.teams[other(p.side)].on) {
      if (d.role !== 'TM' && dist(d.x, d.y, o.mate.x, o.mate.y) < P.turnRadius) d.stun = Math.max(d.stun, P.turn);
    }
  }
  if (o.through && fu(p.side, tx) > 70) emit(s, 'through', p.side, { player: p.id, other: o.mate.id });
  else if (o.loft && fu(p.side, tx) - fu(p.side, p.x) > 24) emit(s, 'longball', p.side, { player: p.id, other: o.mate.id });
}

/** Chuyền ngắn an toàn, dùng cho giao bóng và ném biên. */
export function shortPass(s: MatchState, p: MatchPlayer, maxDist: number, back: boolean): void {
  const team = s.teams[p.side];
  let best: MatchPlayer | null = null;
  let bs = -Infinity;
  for (const m of team.on) {
    if (m === p || m.role === 'TM') continue;
    const d = dist(p.x, p.y, m.x, m.y);
    const fwd = fu(p.side, m.x) - fu(p.side, p.x);
    if (back && fwd > -1) continue;
    const score = Math.min(8, pressureOn(s, m)) + laneSafety(s, p, m.x, m.y, false) * 8 - Math.max(0, d - maxDist) * 1.2 - (d < 4 ? 6 : 0)
      + (back ? 0 : fwd * 0.05) + rand(s.rng) * 3;
    if (score > bs) {
      bs = score;
      best = m;
    }
  }
  if (!best) {
    clearBall(s, p);
    return;
  }
  const d = dist(p.x, p.y, best.x, best.y);
  p.stats.passes++;
  team.stats.passes++;
  s.lastPass = { from: p.id, to: best.id, side: p.side, tick: s.tick };
  launch(s, { kind: 'pass', tx: best.x + best.vx * 0.3, ty: best.y + best.vy * 0.3, loft: 0.8, from: p.id, to: best.id, offside: false },
    Math.min(B.pass.maxSpeed, B.pass.speed + d * B.pass.speedPerM));
}

export function clearBall(s: MatchState, p: MatchPlayer): void {
  const side = p.side;
  const u = fu(side, p.x);
  const v = fv(side, p.y);
  const tu = u + range(s.rng, 30, 48);
  const tv = clamp(v + (v > MID ? 1 : -1) * range(s.rng, -14, 16), -4, W + 4);
  s.lastPass = null;
  launch(s, { kind: 'clear', tx: fu(side, Math.min(tu, L - 8)), ty: fv(side, tv), loft: 7, from: p.id, to: null, offside: false }, 23);
  if (u < 22 && p.role !== 'TM') emit(s, 'clear', side, { player: p.id });
}

export function cross(s: MatchState, p: MatchPlayer, setPiece: boolean): void {
  const side = p.side;
  const team = s.teams[side];
  let target: MatchPlayer | null = null;
  let bs = -Infinity;
  for (const m of team.on) {
    if (m === p || m.role === 'TM') continue;
    const u = fu(side, m.x);
    const v = fv(side, m.y);
    if (u < 84 || Math.abs(v - MID) > 18) continue;
    const big = setPiece && team.setPiece === 'bigmen' && m.role === 'TRV' ? 6 : 0;
    const score = Math.min(5, pressureOn(s, m)) * 0.8 + m.eff.physical * 0.09 + shotXg(u, v) * 14 + big + rand(s.rng) * 4;
    if (score > bs) {
      bs = score;
      target = m;
    }
  }
  if (!target) {
    shortPass(s, p, 18, false);
    return;
  }
  const n = B.cross.noise * (1 - (p.eff.pass - 65) * 0.012);
  const tx = clamp(target.x + target.vx * 0.35 + gauss(s.rng) * n, 1.5, L - 1.5);
  const ty = clamp(target.y + target.vy * 0.35 + gauss(s.rng) * n, 8, W - 8);
  team.stats.crosses++;
  s.lastPass = { from: p.id, to: target.id, side, tick: s.tick };
  const offside = !setPiece && fu(side, target.x) > offsideLine(s, side) + 0.2;
  launch(s, { kind: 'cross', tx, ty, loft: 5, from: p.id, to: target.id, offside }, 21);
  if (!setPiece) emit(s, 'cross', side, { player: p.id, other: target.id });
}

/* ------------------------------ Sút ------------------------------ */

function lane(s: MatchState, p: MatchPlayer): { near: number; crowd: number; block: MatchPlayer[] } {
  const side = p.side;
  const u = fu(side, p.x);
  const v = fv(side, p.y);
  const dx = L - u;
  const dy = MID - v;
  const d = Math.sqrt(dx * dx + dy * dy) || 1;
  let near = 0;
  let crowd = 0; // số hậu vệ đã kịp về giữa bóng và khung thành
  const block: MatchPlayer[] = [];
  for (const o of s.teams[other(side)].on) {
    if (o.role === 'TM') continue;
    const ou = fu(side, o.x) - u;
    const ov = fv(side, o.y) - v;
    const r = Math.sqrt(ou * ou + ov * ov);
    if (r < 2.2) near++;
    if (ou > -1 && Math.abs(fv(side, o.y) - MID) < 20) crowd++;
    const along = (ou * dx + ov * dy) / d;
    if (along < 0.4 || along > Math.min(d, 14)) continue;
    if (Math.abs(ou * dy - ov * dx) / d < 0.9 + along * 0.07) block.push(o);
  }
  return { near, crowd, block };
}

/** xG có tính áp lực và người chắn. */
export function chanceQuality(s: MatchState, p: MatchPlayer, header: boolean): number {
  const ln = lane(s, p);
  const g = shotXg(fu(p.side, p.x), fv(p.side, p.y));
  const S = B.shot;
  const f = (1 - S.pressure * Math.min(2, ln.near)) * (1 - S.lane * Math.min(3, ln.block.length)) * (1 - S.crowd * Math.min(7, ln.crowd));
  return g * f * (header ? S.header : 1);
}

export interface ShotOpts {
  header?: boolean;
  penalty?: boolean;
  freekick?: boolean;
}

export function shoot(s: MatchState, p: MatchPlayer, opt: ShotOpts): void {
  const S = B.shot;
  const side = p.side;
  const team = s.teams[side];
  const foe = s.teams[other(side)];
  const gk = keeperOf(s, other(side));
  const gkSkill = gk ? gk.eff.keeping : 20;
  const ln = opt.penalty ? { near: 0, block: [] } : lane(s, p);
  let xg: number;
  let pGoal: number;
  if (opt.penalty) {
    xg = B.penalty.xg;
    pGoal = clamp(B.penalty.base + (p.eff.shoot - B.pivot) * B.penalty.skill - (gkSkill - B.pivot) * B.penalty.keeper, 0.5, 0.93);
  } else {
    xg = opt.freekick ? B.freekick.xg * (0.5 + 11 / Math.max(11, dist(fu(side, p.x), fv(side, p.y), L, MID))) : chanceQuality(s, p, !!opt.header);
    const skill = opt.header ? p.eff.shoot * 0.4 + p.eff.physical * 0.6 : p.eff.shoot;
    pGoal = clamp(xg * Math.max(0.35, 1 + (skill - B.pivot) * S.skill) * Math.max(0.35, 1 - (gkSkill - B.pivot) * S.keeper), 0.002, 0.9);
  }
  p.stats.shots++;
  team.stats.shots++;
  team.stats.xg += xg;

  const passer = s.lastPass && s.lastPass.side === side && s.tick - s.lastPass.tick < 90 && s.lastPass.from !== p.id ? s.lastPass.from : null;
  if (passer) s.byId.get(passer)!.stats.keyPasses++;

  let outcome: ShotOutcome;
  let blocker: MatchPlayer | null = null;
  if (chance(s.rng, pGoal)) outcome = 'goal';
  else {
    const pBlock = opt.header ? 0.06 : 1 - (1 - S.block) ** ln.block.length;
    if (ln.block.length && chance(s.rng, pBlock)) {
      outcome = 'block';
      blocker = ln.block[Math.floor(rand(s.rng) * ln.block.length)]!;
    } else if (chance(s.rng, S.post)) outcome = 'post';
    else if (gk && chance(s.rng, opt.penalty ? 0.7 : S.onTarget + (p.eff.shoot - B.pivot) * S.onTargetSkill)) {
      outcome = chance(s.rng, S.parry) ? 'parry' : 'save';
    } else outcome = 'wide';
  }
  if (outcome === 'goal' || outcome === 'save' || outcome === 'parry') {
    p.stats.onTarget++;
    team.stats.onTarget++;
  }

  const sign = chance(s.rng, 0.5) ? 1 : -1;
  let tv = MID;
  if (outcome === 'goal') tv = MID + sign * range(s.rng, 1.4, 3.3);
  else if (outcome === 'save' || outcome === 'parry') tv = MID + sign * range(s.rng, 0.2, 2.8);
  else if (outcome === 'post') tv = MID + sign * 3.66;
  else tv = MID + sign * range(s.rng, 4.4, 9);
  let tu = outcome === 'goal' ? L + 1.4 : outcome === 'wide' ? L + 2.5 : outcome === 'post' ? L : L - 1.6;
  if (blocker) {
    tu = fu(side, blocker.x);
    tv = fv(side, blocker.y);
  }
  launch(s, {
    kind: 'shot', tx: fu(side, tu), ty: fv(side, tv), loft: opt.header ? 1.2 : range(s.rng, 0.3, 2), from: p.id, to: null, offside: false,
    shot: {
      outcome, xg, header: !!opt.header, penalty: !!opt.penalty, freekick: !!opt.freekick,
      blocker: blocker?.id ?? null, assist: opt.penalty ? null : passer,
    },
  }, opt.header ? 19 : S.speed);
  foe.on.forEach((o) => (o.run = 0));
}
