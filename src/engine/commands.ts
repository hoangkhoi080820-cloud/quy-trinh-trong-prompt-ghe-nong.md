import { B } from './balance';
import { FORMATIONS } from './formations';
import { ratingIn } from './ratings';
import { refreshTaker } from './restarts';
import { MID, W, assignSlot, clamp, emit, refreshEff, refreshParams } from './state';
import type { Command, MatchPlayer, MatchState, OrderId, Params, Side, Tactics } from './types';

/** Xếp lại 11 (hoặc ít hơn) người đang đá vào các ô của sơ đồ hiện tại sao cho hợp vị trí nhất. */
export function reshape(s: MatchState, side: Side): void {
  const team = s.teams[side];
  const slots = FORMATIONS[team.tactics.formation];
  const left = [...team.on];
  const players = s.setup.players;
  // Thiếu người thì bỏ trống các ô ít quan trọng nhất: một tiền đạo, rồi một tiền vệ công/cánh.
  const open = slots.map((_, i) => i);
  while (open.length > left.length) open.splice(dropIndex(open, slots.map((x) => x.d)), 1);
  const pairs: { p: MatchPlayer; slot: number; r: number }[] = [];
  for (const p of left) for (const slot of open) pairs.push({ p, slot, r: ratingIn(players[p.id]!, slots[slot]!.pos) - (p.slot === slot ? 0 : 0.4) });
  pairs.sort((a, b) => b.r - a.r || a.slot - b.slot || a.p.id.localeCompare(b.p.id));
  const pick = new Map<MatchPlayer, number>();
  const used = new Set<number>();
  for (const q of pairs) {
    if (pick.has(q.p) || used.has(q.slot)) continue;
    pick.set(q.p, q.slot);
    used.add(q.slot);
  }
  // Cải thiện bằng đổi chỗ từng cặp.
  const val = (p: MatchPlayer, slot: number) => ratingIn(players[p.id]!, slots[slot]!.pos);
  for (let again = true, guard = 0; again && guard < 6; guard++) {
    again = false;
    for (let i = 0; i < left.length; i++) {
      for (let j = i + 1; j < left.length; j++) {
        const a = left[i]!;
        const b = left[j]!;
        const sa = pick.get(a)!;
        const sb = pick.get(b)!;
        if (val(a, sb) + val(b, sa) > val(a, sa) + val(b, sb) + 0.01) {
          pick.set(a, sb);
          pick.set(b, sa);
          again = true;
        }
      }
    }
  }
  for (const [p, slot] of pick) {
    assignSlot(s, p, slot);
    refreshEff(s, p);
  }
}

function dropIndex(open: number[], depth: number[]): number {
  // Giữ ít nhất một mũi nhọn: bỏ ô cao nhất trừ ô cuối cùng, rồi tới ô cao kế tiếp.
  const byDepth = [...open].filter((i) => i !== 0).sort((a, b) => depth[b]! - depth[a]!);
  return open.indexOf(byDepth[1]!);
}

const sameTactics = (a: Tactics, b: Tactics): boolean =>
  a.formation === b.formation && a.mentality === b.mentality && a.pressing === b.pressing && a.tempo === b.tempo;

export function setTactics(s: MatchState, side: Side, t: Tactics): boolean {
  const team = s.teams[side];
  if (sameTactics(team.tactics, t)) return false;
  const shape = team.tactics.formation !== t.formation;
  team.tactics = { ...t };
  if (shape) {
    reshape(s, side);
    team.shapeChangedAt = s.time;
  }
  refreshParams(s, side);
  refreshTaker(s);
  return true;
}

export function substitute(s: MatchState, side: Side, offId: string, onId: string, why?: string): boolean {
  const team = s.teams[side];
  if (team.subsUsed >= B.subs.max) return false;
  const off = team.on.find((p) => p.id === offId);
  const inn = team.bench.find((p) => p.id === onId);
  if (!off || !inn) return false;
  team.on[team.on.indexOf(off)] = inn;
  team.bench.splice(team.bench.indexOf(inn), 1);
  team.gone.push(off);
  team.subsUsed++;
  assignSlot(s, inn, off.slot);
  if (s.ball.owner === off.id) {
    // Người mới nhận luôn bóng để không làm đứt trận đấu.
    s.ball.owner = inn.id;
    inn.x = off.x;
    inn.y = off.y;
  } else {
    inn.x = clamp(off.x, 25, 80);
    inn.y = off.y > MID ? W : 0;
  }
  if (s.ball.flight) {
    if (s.ball.flight.to === off.id) s.ball.flight.to = null;
  }
  refreshEff(s, inn);
  refreshTaker(s);
  emit(s, 'sub', side, { player: inn.id, other: off.id, ...(why ? { text: why } : {}) });
  return true;
}

export function addModifier(s: MatchState, side: Side, id: string, source: 'order' | 'decision', seconds: number, params: Partial<Params>): void {
  const team = s.teams[side];
  team.mods = team.mods.filter((m) => m.id !== id);
  team.mods.push({ id, source, until: s.time + seconds, params });
  refreshParams(s, side);
}

export function giveOrder(s: MatchState, side: Side, order: OrderId): boolean {
  const team = s.teams[side];
  if (s.time < team.orderReadyAt) return false;
  team.mods = team.mods.filter((m) => m.source !== 'order');
  addModifier(s, side, `order-${order}`, 'order', B.order.duration, B.order.effects[order]);
  team.orderReadyAt = s.time + B.order.cooldown;
  emit(s, 'order', side, { text: order });
  return true;
}

/** Áp dụng một lệnh. Trả về false nếu lệnh không hợp lệ (và khi đó trạng thái không đổi). */
export function applyCommand(s: MatchState, c: Command, decideFn: (s: MatchState, side: Side, choice: number, auto: boolean) => boolean): boolean {
  if (s.phase === 'full') return false;
  switch (c.t) {
    case 'tactics': {
      const from = s.teams[c.side].tactics.formation;
      if (!setTactics(s, c.side, c.tactics)) return false;
      emit(s, c.why ? 'aichange' : 'tactics', c.side, { text: c.why ?? (from === c.tactics.formation ? '' : c.tactics.formation) });
      return true;
    }
    case 'sub':
      return substitute(s, c.side, c.off, c.on, c.why);
    case 'swap': {
      const on = s.teams[c.side].on;
      const a = on.find((p) => p.id === c.a);
      const b = on.find((p) => p.id === c.b);
      if (!a || !b || a === b) return false;
      const slot = a.slot;
      assignSlot(s, a, b.slot);
      assignSlot(s, b, slot);
      refreshEff(s, a);
      refreshEff(s, b);
      return true;
    }
    case 'order':
      return giveOrder(s, c.side, c.order);
    case 'decide':
      return decideFn(s, c.side, c.choice, !!c.auto);
  }
}
