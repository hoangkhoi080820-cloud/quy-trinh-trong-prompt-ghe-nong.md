import { B } from './balance';
import { FORMATIONS } from './formations';
import { rand } from './rng';
import { L, MID, W, clamp, dist, fu, fv, nearest, offsideLine, other } from './state';
import type { MatchPlayer, MatchState, MatchTeam, Side } from './types';

const set = (p: MatchPlayer, side: Side, u: number, v: number, urge: number) => {
  p.tx = fu(side, clamp(u, 0.5, L - 0.5));
  p.ty = fv(side, clamp(v, 0.8, W - 0.8));
  p.urge = urge;
};

/** Tính đích chạy cho cả hai đội. Hình khối chung cập nhật cách bước, nhiệm vụ quanh bóng cập nhật mỗi bước. */
export function updateTargets(s: MatchState): void {
  const kind = s.phase === 'dead' ? s.restart?.kind : undefined;
  for (const side of [0, 1] as Side[]) {
    const team = s.teams[side];
    if (kind === 'kickoff') kickoffShape(s, team, side);
    else if (kind === 'corner') cornerShape(s, team, side);
    else if (kind === 'penalty') penaltyShape(s, team, side);
    else {
      if (s.phase === 'dead' || s.tick % 2 === 0) openShape(s, team, side);
      if (s.phase === 'play') roles(s, team, side);
    }
  }
  const r = s.restart;
  if (r?.taker) {
    const t = s.byId.get(r.taker)!;
    t.tx = r.x;
    t.ty = r.y;
    t.urge = 1;
  }
}

/** Hình khối cơ bản: toàn đội trượt theo bóng, giữ cự ly giữa các tuyến. */
function openShape(s: MatchState, team: MatchTeam, side: Side): void {
  const S = B.shape;
  const P = team.params;
  const slots = FORMATIONS[team.tactics.formation];
  const bu = fu(side, s.ball.x);
  const bv = fv(side, s.ball.y);
  const att = s.possSide === side;
  const limit = offsideLine(s, side);
  const line = att
    ? clamp(S.attLine + S.attSlope * bu + P.line * S.lineAtt, 8, S.attMax)
    : clamp(S.defLine + S.defSlope * bu + P.line, 5.5, S.defMax);
  // Lùi sâu thì cả khối co lại theo chiều dọc lẫn chiều ngang, dâng cao thì khối giãn ra.
  const len = att ? S.attLength : S.defLength + clamp(P.line, -9, 9) * S.compactLen;
  const width = att ? S.attWidth * P.width : S.defWidth + clamp(P.line, -9, 9) * S.compactWide;
  const shift = att ? S.shiftAtt : S.shiftDef;
  const wideBall = att && bu > 76 && Math.abs(bv - MID) > 12;
  let boxSpot = 0;

  for (const p of team.on) {
    const slot = slots[p.slot]!;
    if (p.role === 'TM') {
      keeperSpot(s, p, side, bu, bv);
      continue;
    }
    let u = line + slot.d * len;
    let v = MID + (slot.v - 0.5) * W * width + (bv - MID) * shift;
    let urge = 0.7;
    if (att) {
      const wideBack = slot.d < 0.45 && Math.abs(slot.v - 0.5) > 0.35;
      const sameFlank = (slot.v - 0.5) * (bv - MID) > 0;
      u += P.push * 9 * slot.d + (wideBack ? (sameFlank ? 9 : 2) + P.push * 9 : 0);
      if (P.flank && Math.sign(slot.v - 0.5) === Math.sign(P.flank)) u += Math.abs(P.flank) * 5;
      if (slot.d < 0.8) {
        const d = dist(p.x, p.y, s.ball.x, s.ball.y);
        if (d < 30) {
          u += (bu - 4 - u) * S.support;
          v += (bv - v) * S.support;
        }
      }
      // Vào một phần ba cuối sân: cánh bó vào trong, tiền vệ băng lên tuyến hai.
      const fin = clamp((bu - S.finalFrom) / S.finalSpan, 0, 1);
      const wideSlot = Math.abs(slot.v - 0.5) > 0.3;
      if (fin > 0 && slot.d >= 0.4 && slot.d < 0.92) {
        if (wideSlot) {
          v += (MID - v) * S.inside * fin * (sameFlank ? 0.6 : 1);
          u += S.insideUp * fin;
        } else u += S.arrive * fin;
      }
      if (wideBall && slot.d >= 0.46) {
        // Bóng ở biên sâu: tiền đạo và cánh đối diện cắt vào vòng cấm.
        const farWing = slot.d < 0.92 && Math.abs(slot.v - 0.5) > 0.3 && !sameFlank;
        if (slot.d >= 0.92 || farWing) {
          u = 95 + (boxSpot % 2) * 3.5;
          v = MID + (boxSpot % 2 ? 5 : -4) * (bv > MID ? 1 : -1) + (farWing ? (bv > MID ? -5 : 5) : 0);
          boxSpot++;
          urge = 0.9;
        } else if (Math.abs(slot.v - 0.5) < 0.3) {
          u = Math.max(u, S.lateBox);
        }
      }
      if (p.run > 0) {
        p.run -= 2;
        u = Math.min(L - 5, fu(side, p.x) + 14);
        v = fv(side, p.y) + (MID - fv(side, p.y)) * 0.25;
        urge = 1;
      } else {
        u = Math.min(u, limit - 0.6);
        // Chạy chỗ sau lưng hàng thủ khi đồng đội có bóng.
        const canRun = s.ball.owner && s.ball.owner !== p.id && slot.d > 0.44 && fu(side, p.x) > limit - 9 && limit < L - 12;
        if (canRun && p.stamina > 30 && rand(s.rng) < S.runRate * (slot.d >= 0.92 ? S.runStriker : wideSlot ? S.runWide : S.runMid) * (S.runBase + Math.max(0, L - limit - S.runFrom) * S.runSpace) * (1 + 0.6 * P.risk + 0.4 * P.push)) p.run = 14;
      }
    } else {
      p.run = 0;
      if (bu < 24 && slot.d < 0.6) urge = 0.9;
    }
    set(p, side, u, v, urge);
    if (dist(p.x, p.y, p.tx, p.ty) > 9) p.urge = Math.max(p.urge, 0.92);
  }

  if (!att) markUp(s, team, side, bu);
  separate(team);
}

function keeperSpot(s: MatchState, p: MatchPlayer, side: Side, bu: number, bv: number): void {
  const sh = s.ball.flight?.shot;
  if (sh && s.possSide !== side) {
    // Lao theo hướng sút: với tới nếu là pha cứu thua, chậm một nhịp nếu là bàn thắng.
    const v = fv(side, s.ball.flight!.ty);
    const reach = sh.outcome === 'save' || sh.outcome === 'parry' ? 1 : 0.55;
    set(p, side, 1.6, MID + clamp((v - MID) * reach, -4, 4), 1);
    return;
  }
  const r = bu > 55 ? clamp(6 + (bu - 55) * 0.22, 6, 15) : clamp(2 + bu * 0.09, 2.4, 6);
  const d = Math.max(1, Math.sqrt(bu * bu + (bv - MID) ** 2));
  set(p, side, (bu / d) * r, MID + ((bv - MID) / d) * r, bu < 35 ? 1 : 0.5);
}

/** Kèm người ở phần sân nhà: đứng giữa đối thủ và khung thành. */
function markUp(s: MatchState, team: MatchTeam, side: Side, bu: number): void {
  if (bu > 72) return;
  const P = team.params;
  const taken = new Set<string>();
  const special = team.mark && team.markUntil > s.time ? s.byId.get(team.mark) : undefined;
  const opp = s.teams[other(side)].on;
  if (special && opp.includes(special)) {
    const m = nearest(team.on, special.x, special.y, (p) => p.role === 'TM' || p.role === 'TD');
    if (m) {
      taken.add(special.id);
      const u = fu(side, special.x);
      set(m, side, u - 1.2, fv(side, special.y) + (MID - fv(side, special.y)) * 0.04, 0.95);
      m.run = -1; // đánh dấu đã có nhiệm vụ trong bước này
    }
  }
  const strength = B.shape.mark * (0.5 + P.marking);
  for (const p of team.on) {
    if (p.role === 'TM') continue;
    if (p.run === -1) {
      p.run = 0;
      continue;
    }
    const tu = fu(side, p.tx);
    if (tu > 60) continue;
    let best: MatchPlayer | null = null;
    let bd: number = B.shape.markRadius;
    for (const o of opp) {
      if (taken.has(o.id) || o.role === 'TM' || o.id === s.ball.owner) continue;
      const d = dist(p.tx, p.ty, o.x, o.y);
      if (d < bd) {
        bd = d;
        best = o;
      }
    }
    if (!best) continue;
    taken.add(best.id);
    const ou = fu(side, best.x);
    const ov = fv(side, best.y);
    const close = ou < 32 ? Math.min(1, strength * 1.35) : strength;
    const gu = Math.max(3, ou - B.shape.markGap);
    const gv = ov + (MID - ov) * 0.07;
    p.tx = fu(side, clamp(tu + (gu - tu) * close, 1, L - 1));
    p.ty = fv(side, clamp(fv(side, p.ty) + (gv - fv(side, p.ty)) * close, 1, W - 1));
    if (ou < 30) p.urge = Math.max(p.urge, 0.95);
  }
}

/** Đẩy các đích quá gần nhau ra xa: tránh dồn cục. */
function separate(team: MatchTeam): void {
  const on = team.on;
  const min = B.shape.separate;
  for (let i = 1; i < on.length; i++) {
    for (let j = i + 1; j < on.length; j++) {
      const a = on[i]!;
      const b = on[j]!;
      const dx = b.tx - a.tx;
      const dy = b.ty - a.ty;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 0.01;
      const k = ((min - d) / d) * 0.35;
      a.tx = clamp(a.tx - dx * k, 0.5, L - 0.5);
      a.ty = clamp(a.ty - (dy || 0.3) * k, 0.8, W - 0.8);
      b.tx = clamp(b.tx + dx * k, 0.5, L - 0.5);
      b.ty = clamp(b.ty + (dy || 0.3) * k, 0.8, W - 0.8);
    }
  }
}

/** Nhiệm vụ riêng: áp sát, đuổi bóng bật ra, đón đường chuyền. */
function roles(s: MatchState, team: MatchTeam, side: Side): void {
  const b = s.ball;
  const P = team.params;
  if (b.flight) {
    const f = b.flight;
    if (f.kind === 'shot') return;
    if (f.to && s.byId.get(f.to)?.side === side) {
      const r = s.byId.get(f.to)!;
      if (team.on.includes(r)) {
        r.tx = f.tx;
        r.ty = f.ty;
        r.urge = 1;
      }
    } else if (f.t > B.press.reactTicks) {
      const m = nearest(team.on, f.tx, f.ty, (p) => p.role === 'TM' || p.stun > 0);
      if (m && dist(m.x, m.y, f.tx, f.ty) < B.press.chaseRange) {
        m.tx = f.tx;
        m.ty = f.ty;
        m.urge = 1;
      }
    }
    return;
  }
  if (!b.owner) {
    const lx = b.x + b.vx * 0.5;
    const ly = b.y + b.vy * 0.5;
    const m = nearest(team.on, lx, ly, (p) => p.stun > 0 || (p.role === 'TM' && fu(side, lx) > 17));
    if (m) {
      m.tx = clamp(lx, 0.5, L - 0.5);
      m.ty = clamp(ly, 0.5, W - 0.5);
      m.urge = 1;
    }
    return;
  }
  const o = s.byId.get(b.owner)!;
  if (o.side === side) return;
  // Áp sát người có bóng.
  const bu = fu(side, b.x);
  const level = team.params.press;
  const zone = level < 0.4 ? B.press.zone[0]! : level < 0.8 ? B.press.zone[1]! : B.press.zone[2]!;
  const sorted = team.on
    .filter((p) => p.role !== 'TM' && p.stun === 0)
    .map((p) => ({ p, d: dist(p.x, p.y, o.x + o.vx * 0.3, o.y + o.vy * 0.3) }))
    .sort((a, c) => a.d - c.d);
  const first = sorted[0];
  if (!first) return;
  const goalside = (p: MatchPlayer, gap: number, urge: number) => {
    const ox = o.x + o.vx * 0.35;
    const oy = o.y + o.vy * 0.35;
    const gx = fu(side, 0);
    const d = Math.max(1, dist(ox, oy, gx, MID));
    p.tx = ox + ((gx - ox) / d) * gap;
    p.ty = oy + ((MID - oy) / d) * gap;
    p.urge = urge;
  };
  const careful = first.p.tightUntil > s.time && first.p.tight < 0;
  if (bu < zone) goalside(first.p, careful ? 2.4 : 0.4, 1);
  else goalside(first.p, B.press.contain + (bu - zone) * 0.25, 0.75);
  const pr = P.press;
  if (bu < zone && pr > B.press.secondFrom && sorted[1] && sorted[1].d < B.press.secondRange * (0.6 + pr * 0.5)) {
    goalside(sorted[1].p, 1.6, 0.95);
  }
  if (bu < zone && pr > B.press.thirdFrom && sorted[2] && sorted[2].d < B.press.thirdRange * (0.6 + pr * 0.4)) {
    goalside(sorted[2].p, 3, 0.9);
  }
}

function kickoffShape(s: MatchState, team: MatchTeam, side: Side): void {
  const slots = FORMATIONS[team.tactics.formation];
  const mine = s.restart!.side === side;
  for (const p of team.on) {
    const slot = slots[p.slot]!;
    if (p.role === 'TM') set(p, side, 4, MID, 0.8);
    else set(p, side, 15 + slot.d * (mine ? 34 : 28), MID + (slot.v - 0.5) * W * 0.88, 0.95);
  }
}

const BOX_ATT = [[98.5, 31], [98, 37.5], [95, 34], [94.5, 28], [94, 41], [87, 34], [86, 26]] as const;
const BOX_DEF = [[3.5, 31], [3.5, 37], [6, 34], [8, 29], [8, 39], [10.5, 34], [14, 28], [14, 40]] as const;

function cornerShape(s: MatchState, team: MatchTeam, side: Side): void {
  const r = s.restart!;
  const mine = r.side === side;
  const flip = fv(side, r.y) > MID;
  const spots = mine ? BOX_ATT : BOX_DEF;
  const big = team.setPiece === 'bigmen';
  const safe = team.setPiece === 'safe';
  const slots = FORMATIONS[team.tactics.formation];
  const order = team.on
    .filter((p) => p.role !== 'TM' && p.id !== r.taker)
    .sort((a, b) => cornerRank(b, mine) - cornerRank(a, mine) || a.slot - b.slot);
  const count = mine ? (big ? 7 : safe ? 4 : 6) : 8;
  order.forEach((p, i) => {
    const sp = spots[i];
    if (sp && i < count) set(p, side, sp[0], flip ? W - sp[1] : sp[1], 1);
    else if (mine) set(p, side, big ? 62 : 54, 20 + (i - count) * 14, 0.9);
    else set(p, side, 40 + slots[p.slot]!.d * 12, 24 + (i - count) * 20, 0.8);
  });
  const g = team.on.find((p) => p.role === 'TM');
  if (g) set(g, side, mine ? 16 : 1.5, MID, 0.9);
}

const cornerRank = (p: MatchPlayer, attack: boolean): number =>
  p.eff.physical + (attack ? p.eff.shoot * 0.2 + (p.role === 'TRV' ? 22 : 0) + (p.role === 'TD' ? 14 : 0)
    - (p.role === 'HVT' || p.role === 'HVP' ? 20 : 0) : p.eff.defend * 0.8);

function penaltyShape(s: MatchState, team: MatchTeam, side: Side): void {
  const mine = s.restart!.side === side;
  let i = 0;
  for (const p of team.on) {
    if (p.role === 'TM') set(p, side, mine ? 18 : 0.7, MID, 1);
    else if (p.id !== s.restart!.taker) {
      const back = mine && i >= 7;
      const v = 14 + ((i * 11 + (mine ? 0 : 5)) % 42);
      set(p, side, mine ? (back ? 55 : 86 - (i % 2) * 2) : 19 + (i % 2) * 2.5, v, 0.95);
      i++;
    }
  }
}

/** Đã thoát xuống: giữa người có bóng và khung thành chỉ còn thủ môn. */
export function through(s: MatchState, p: MatchPlayer): boolean {
  const u = fu(p.side, p.x);
  if (u < L / 2) return false;
  return !s.teams[other(p.side)].on.some((o) => o.role !== 'TM' && o.stun === 0 && fu(p.side, o.x) > u + 0.8 && Math.abs(o.y - p.y) < 14);
}

/** Di chuyển mọi cầu thủ một bước và trừ thể lực. */
export function movePlayers(s: MatchState): void {
  const M = B.move;
  const St = B.stamina;
  const dead = s.phase === 'dead';
  for (const side of [0, 1] as Side[]) {
    const team = s.teams[side];
    const drainK = 1 + St.press * (team.params.press - 0.55) + St.tempo * (team.params.tempo - 0.5);
    for (const p of team.on) {
      if (p.stun > 0) p.stun--;
      if (p.cool > 0) p.cool--;
      const vmax = M.base + M.perPace * p.eff.pace;
      let cap = vmax * (p.urge >= 1 ? 1 : M.jog + (1 - M.jog) * Math.max(0, p.urge - 0.55) * 2);
      if (s.ball.owner === p.id) cap *= through(s, p) ? M.breakaway : M.carry;
      if (p.stun > 0) cap *= 0.25;
      if (dead) cap *= M.deadBoost;
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const want = Math.min(cap, d * 2.8);
      const wx = d > 0.05 ? (dx / d) * want : 0;
      const wy = d > 0.05 ? (dy / d) * want : 0;
      let ax = wx - p.vx;
      let ay = wy - p.vy;
      const a = Math.sqrt(ax * ax + ay * ay);
      const amax = M.accel * B.dt;
      if (a > amax) {
        ax *= amax / a;
        ay *= amax / a;
      }
      p.vx += ax;
      p.vy += ay;
      p.x = clamp(p.x + p.vx * B.dt, -1.5, L + 1.5);
      p.y = clamp(p.y + p.vy * B.dt, -1.5, W + 1.5);
      const rel = Math.min(1, Math.sqrt(p.vx * p.vx + p.vy * p.vy) / vmax);
      const phys = St.physPivot - s.setup.players[p.id]!.attrs.physical / St.physDiv;
      const role = p.role === 'TM' ? 0.35 : 1;
      p.stamina = Math.max(St.floor, p.stamina - (St.base + St.run * rel * rel) * phys * drainK * role);
      p.stats.minutes += B.clockPerTick / 60;
    }
  }
}

/** Đặt cầu thủ ngay vào đích, dùng lúc giao bóng đầu hiệp. */
export function snapToTargets(s: MatchState): void {
  for (const t of s.teams) {
    for (const p of t.on) {
      p.x = p.tx;
      p.y = p.ty;
      p.vx = p.vy = 0;
    }
  }
}
