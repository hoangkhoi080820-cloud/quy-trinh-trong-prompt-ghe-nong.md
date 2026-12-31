import { decide, steer } from './actions';
import { B } from './balance';
import { applyCommand as applyRaw } from './commands';
import { flyBall, rollBall, tackles } from './contest';
import { closeDecisions, direct, resolveDecision } from './decisions';
import { movePlayers, snapToTargets, updateTargets } from './movement';
import { award, takeRestart } from './restarts';
import { L, MID, createState, emit, fu, other, owner, refreshEff, refreshParams } from './state';
import type { Command, MatchSetup, MatchState, Side } from './types';

export function createMatch(setup: MatchSetup): MatchState {
  const s = createState(setup);
  startHalf(s, 0);
  emit(s, 'kickoff', 0);
  return s;
}

function startHalf(s: MatchState, side: Side): void {
  award(s, 'kickoff', side, L / 2, MID);
  updateTargets(s);
  snapToTargets(s);
}

export const applyCommand = (s: MatchState, c: Command): boolean => applyRaw(s, c, resolveDecision);

/** Chạy một bước 0,1 giây. Không làm gì khi trận đã hết hoặc đang chờ người chơi quyết định. */
export function step(s: MatchState): void {
  if (s.phase === 'full' || s.pending) return;
  s.tick++;
  advanceClock(s);
  if (s.tick % 10 === 0) {
    for (const side of [0, 1] as Side[]) {
      refreshParams(s, side);
      for (const p of s.teams[side].on) refreshEff(s, p);
    }
  }
  if (s.phase === 'dead') {
    s.restart!.wait--;
    if (s.tick % 2 === 0) updateTargets(s);
    movePlayers(s);
    if (s.restart!.kind === 'kickoff' && s.restart!.wait === 10) {
      s.ball.x = L / 2;
      s.ball.y = MID;
    }
    if (s.restart!.wait <= 0) takeRestart(s);
  } else {
    playTick(s);
    updateTargets(s);
    const o = owner(s);
    if (o && o.role !== 'TM' && s.phase === 'play') steer(s, o);
    movePlayers(s);
    if (o) {
      const v = Math.sqrt(o.vx * o.vx + o.vy * o.vy);
      const k = v > 0.5 ? 0.7 / v : 0;
      s.ball.x = Math.max(0, Math.min(L, o.x + o.vx * k));
      s.ball.y = o.y + o.vy * k;
    }
  }
  s.teams[s.possSide].stats.possTicks++;
  if (checkHalfEnd(s)) return;
  closeDecisions(s);
  direct(s);
}

function playTick(s: MatchState): void {
  const b = s.ball;
  if (b.flight) {
    flyBall(s);
    return;
  }
  const o = owner(s);
  if (!o) {
    rollBall(s);
    return;
  }
  if (tackles(s, o)) return;
  if (--s.think <= 0) {
    decide(s, o);
    narrate(s);
  }
}

/** Sự kiện kể chuyện: phản công và những pha lên bóng dài hơi. */
function narrate(s: MatchState): void {
  const age = s.tick - s.possSince;
  const u = fu(s.possSide, s.ball.x);
  if (age > 8 && age < 70 && s.possFrom < 45 && u > 66 && u - s.possFrom > 32) {
    emit(s, 'counter', s.possSide, { ...(s.ball.owner ? { player: s.ball.owner } : {}) });
    s.possFrom = u;
  } else if (age > 110 && u > 45 && u < 85) {
    emit(s, 'buildup', s.possSide, { ...(s.ball.owner ? { player: s.ball.owner } : {}) });
    s.possSince = s.tick;
  }
}

function advanceClock(s: MatchState): void {
  const end = s.half * B.halfSeconds;
  s.time += B.clockPerTick;
  if (s.clock < end) {
    s.clock = Math.min(end, s.clock + B.clockPerTick);
    if (s.clock === end) {
      const from = (s.half - 1) * 45;
      const stops = s.events.filter((e) => parseInt(e.minute) > from && ['goal', 'sub', 'yellow', 'red', 'secondyellow', 'penalty'].includes(e.type)).length;
      s.addedTotal = Math.min(B.added.max, (s.half === 1 ? B.added.base1 : B.added.base2) + stops * B.added.perStop);
    }
  } else s.added += B.clockPerTick;
}

function checkHalfEnd(s: MatchState): boolean {
  if (s.clock < s.half * B.halfSeconds || s.added < s.addedTotal) return false;
  // Chờ cú sút, quả phạt đền hoặc pha tấn công dở dang kết thúc.
  if (s.ball.flight?.kind === 'shot' || s.restart?.kind === 'penalty') return false;
  if (s.phase === 'play' && fu(s.possSide, s.ball.x) > 75 && s.added < s.addedTotal + 40) return false;
  if (s.half === 1) {
    emit(s, 'halftime', 0);
    s.half = 2;
    s.added = 0;
    s.addedTotal = 0;
    for (const t of s.teams) for (const p of t.on) {
      p.stamina = Math.min(100, p.stamina + B.stamina.halftime);
      p.stun = p.cool = 0;
    }
    startHalf(s, other(0));
    emit(s, 'secondhalf', 1);
    return false;
  }
  closeDecisions(s, true);
  s.phase = 'full';
  s.restart = null;
  emit(s, 'fulltime', 0);
  return true;
}
