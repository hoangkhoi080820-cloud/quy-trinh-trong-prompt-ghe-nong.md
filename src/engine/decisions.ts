import { PENALTY_FEEDBACK, SITUATIONS, situationById } from '../data/situations';
import { B } from './balance';
import { addModifier, setTactics, substitute } from './commands';
import { overall, ratingIn } from './ratings';
import { refreshTaker } from './restarts';
import { chance, rand } from './rng';
import type { DieuKien, Khoang, LuaChon, LuatCauThu, SuKien, TacDong, TinhHuong } from './situation-types';
import { emit, minuteLabel, other, refreshEff } from './state';
import type { DecisionRecord, MatchPlayer, MatchState, PendingDecision, Pos, Side } from './types';

const D = B.decision;
const EVENT_CHANCE: Record<SuKien, number> = { phatDen: 1, theDoMinh: 1, theDoDoiThu: 1, doiThuDoiSoDo: 0.8, daPhatGan: 0.55, phatGoc: 0.35 };

/* ------------------------------ Đạo diễn: khi nào hỏi người chơi ------------------------------ */

/** Gọi cuối mỗi bước. Đặt `s.pending` khi tới lúc cần một quyết định. */
export function direct(s: MatchState): void {
  const side = s.setup.human;
  const d = s.director;
  const hint = d.hint;
  d.hint = null;
  if (side === null || s.pending) return;
  if (s.decisions.length >= D.max || s.clock - d.last < D.gap) return;

  const ev = eventFor(s, side, hint);
  if (ev && s.clock < 5395) {
    const fits = SITUATIONS.filter((t) => t.dieuKien.suKien === ev && !d.used.includes(t.id) && open(s, side, t));
    if (fits.length && chance(s.rng, EVENT_CHANCE[ev])) {
      ask(s, side, fits[0]!);
      return;
    }
  }
  if (s.clock > D.lastAt || s.clock < d.nextOpen || s.decisions.length >= d.target) return;
  if (s.time - d.lastCheck < 60) return;
  d.lastCheck = s.time;
  if (s.restart?.kind === 'penalty' || s.ball.flight?.kind === 'shot') return;
  const waited = s.clock - d.nextOpen;
  if (waited < D.forceAfter && !chance(s.rng, D.chancePerMinute)) return;

  const list = SITUATIONS.filter((t) => !t.dieuKien.suKien && !d.used.includes(t.id) && open(s, side, t));
  const recent = s.setup.recentSituations ?? [];
  const w = list.map((t) => t.trongSo * (recent.includes(t.id) ? 0.3 : 1));
  let r = rand(s.rng) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= w[i]!;
    if (r <= 0) {
      ask(s, side, list[i]!);
      return;
    }
  }
}

function eventFor(s: MatchState, side: Side, hint: string | null): SuKien | null {
  if (hint === 'penalty' && s.restart?.kind === 'penalty') return s.restart.side === side ? 'phatDen' : null;
  if (hint === 'red') return s.byId.get(s.director.hintPlayer!)!.side === side ? 'theDoMinh' : 'theDoDoiThu';
  if (hint === 'freekick' && s.restart?.side === side) return 'daPhatGan';
  if (hint === 'corner' && s.restart?.side === side) return 'phatGoc';
  const foe = s.teams[other(side)];
  if (s.time - foe.shapeChangedAt > 60 && s.time - foe.shapeChangedAt < 63) return 'doiThuDoiSoDo';
  return null;
}

function ask(s: MatchState, side: Side, t: TinhHuong): void {
  openSituation(s, side, t);
  s.director.used.push(t.id);
  s.director.last = s.clock;
}

/** Dựng thẻ tình huống. Tách riêng để kiểm thử gọi thẳng được. */
export function openSituation(s: MatchState, side: Side, t: TinhHuong): PendingDecision {
  const who = t.dieuKien.chuThe ? findPlayers(s, side, t.dieuKien.chuThe) : null;
  const subject = who?.subject ?? null;
  const rival = who?.rival ?? null;
  const f = (x: string) => fill(s, side, x, subject, rival);
  s.pending = {
    situationId: t.id, title: f(t.tieuDe), text: f(t.moTa), subject, rival,
    options: t.luaChon === 'nguoiSutPhatDen'
      ? penaltyOptions(s, side)
      : t.luaChon.map((c) => ({ label: f(c.nhan), gain: f(c.duoc), cost: f(c.mat) })),
  };
  return s.pending;
}

/* ------------------------------ Điều kiện ------------------------------ */

const within = (v: number, k?: Khoang): boolean => !k || (v >= k[0] && v <= k[1]);

/** Tình huống có hợp với hoàn cảnh hiện tại không (không xét `suKien`). */
export function open(s: MatchState, side: Side, t: TinhHuong): boolean {
  const k: DieuKien = t.dieuKien;
  const me = s.teams[side];
  const foe = s.teams[other(side)];
  const min = s.clock / 60;
  if (!within(min, k.phut)) return false;
  if (!within(me.stats.goals - foe.stats.goals, k.hieuSo)) return false;
  if (k.san && (k.san === 'nha') !== (side === 0)) return false;
  if (!within(me.stats.xg - foe.stats.xg, k.chenhXg)) return false;
  if (k.kiemSoat) {
    const all = me.stats.possTicks + foe.stats.possTicks;
    if (!within((me.stats.possTicks / Math.max(1, all)) * 100, k.kiemSoat)) return false;
  }
  if (!within(me.stats.yellows, k.theVang)) return false;
  if (k.theLucTB && !within(me.on.reduce((a, p) => a + p.stamina, 0) / me.on.length, k.theLucTB)) return false;
  if (k.cuuThuaDoiThu !== undefined && foe.stats.saves < k.cuuThuaDoiThu) return false;
  if (k.tatDoiThu !== undefined && foe.stats.crosses < k.tatDoiThu) return false;
  const recently = (sd: Side, mins: number) => s.events.some((e) => e.type === 'goal' && e.side === sd && s.tick - e.tick < (mins * 60) / B.clockPerTick);
  if (k.vuaThungLuoi !== undefined && !recently(other(side), k.vuaThungLuoi)) return false;
  if (k.vuaGhiBan !== undefined && !recently(side, k.vuaGhiBan)) return false;
  for (const [team, want] of [[foe, k.doiThu], [me, k.minh]] as const) {
    if (!want) continue;
    if (want.mentality && !want.mentality.includes(team.tactics.mentality)) return false;
    if (want.pressing && !want.pressing.includes(team.tactics.pressing)) return false;
    if (want.formation && !want.formation.includes(team.tactics.formation)) return false;
  }
  const effects = t.luaChon === 'nguoiSutPhatDen' ? [] : t.luaChon.flatMap((c) => c.tacDong);
  const needSub = k.conQuyenThay ?? (effects.some((e) => e.loai === 'thayNguoi') ? 1 : 0);
  if (needSub && (B.subs.max - me.subsUsed < needSub || !me.bench.some((p) => p.role !== 'TM'))) return false;
  // Không mời đổi sang sơ đồ đang dùng.
  if (effects.some((e) => e.loai === 'soDo' && (e.ve === 'doiThu' ? foe.tactics.formation : e.ve) === me.tactics.formation)) return false;
  if (k.chuThe && !findPlayers(s, side, k.chuThe)) return false;
  return true;
}

const DEF: Pos[] = ['TRV', 'HVT', 'HVP'];
const ATT: Pos[] = ['TD', 'CT', 'CP', 'TVC'];

function findPlayers(s: MatchState, side: Side, rule: LuatCauThu): { subject: string | null; rival: string | null } | null {
  const me = s.teams[side].on.filter((p) => p.role !== 'TM');
  const foe = s.teams[other(side)].on.filter((p) => p.role !== 'TM');
  const base = (p: MatchPlayer) => s.setup.players[p.id]!;
  const top = (list: MatchPlayer[], score: (p: MatchPlayer) => number): MatchPlayer | undefined =>
    list.length ? list.reduce((a, b) => (score(b) > score(a) ? b : a)) : undefined;
  const one = (p: MatchPlayer | undefined) => (p ? { subject: p.id, rival: null } : null);
  switch (rule) {
    case 'hauVeTheVang': {
      const d = me.find((p) => p.yellow === 1 && DEF.includes(p.role));
      const r = top(foe.filter((p) => ATT.includes(p.role)), (p) => base(p).attrs.pace);
      return d && r ? { subject: d.id, rival: r.id } : null;
    }
    case 'tienDaoIm':
      return one(top(me.filter((p) => p.stats.shots >= 3 && p.stats.goals === 0 && ATT.includes(p.role)), (p) => p.stats.shots));
    case 'nguoiGhiBan':
      return one(top(me.filter((p) => p.stats.goals > 0 && p.stamina > 45), (p) => p.stats.goals * 100 + p.eff.shoot));
    case 'metNhat':
      return one(top(me, (p) => -p.stamina));
    case 'ngoiSaoMet': {
      const stars = [...me].sort((a, b) => overall(base(b)) - overall(base(a))).slice(0, 4);
      return one(top(stars.filter((p) => p.stamina < 70), (p) => -p.stamina));
    }
    case 'ngoiSaoDoiThu': {
      const r = top(foe.filter((p) => ATT.includes(p.role)), (p) => overall(base(p)) + p.stats.goals * 12 + p.stats.shots * 2);
      return r ? { subject: null, rival: r.id } : null;
    }
    case 'chayCanh': {
      const wing = top(me.filter((p) => ['CT', 'CP', 'HVT', 'HVP'].includes(p.role)), (p) => base(p).attrs.pace + base(p).attrs.dribble);
      return wing && wing.stamina > 55 ? one(wing) : null;
    }
    case 'tienVeTru':
      return one(top(me.filter((p) => ['TVP', 'TVG'].includes(p.role)), (p) => base(p).attrs.pass));
  }
}

/* ------------------------------ Phạt đền ------------------------------ */

/** 2–3 người sút: chân sút tốt nhất, người đang vào phom, và một phương án nữa. */
function penaltyCandidates(s: MatchState, side: Side): MatchPlayer[] {
  const list = s.teams[side].on.filter((p) => p.role !== 'TM').sort((a, b) => b.eff.shoot - a.eff.shoot);
  const out = [list[0]!];
  const hot = list.find((p) => p.stats.goals > 0 && !out.includes(p));
  if (hot) out.push(hot);
  for (const p of list) if (out.length < 3 && !out.includes(p)) out.push(p);
  return out;
}

/** Tâm lý người sút: đã ghi bàn thì tự tin, sút hỏng nhiều thì nôn nóng. */
const nerve = (p: MatchPlayer): number => (p.stats.goals > 0 ? 0.06 : p.stats.shots >= 3 ? -0.05 : 0);

function penaltyOptions(s: MatchState, side: Side): PendingDecision['options'] {
  return penaltyCandidates(s, side).map((p, i) => {
    const pl = s.setup.players[p.id]!;
    const n = nerve(p);
    const gain = n > 0 ? 'Đã ghi bàn trận này, đang rất tự tin' : i === 0 ? `Dứt điểm ${pl.attrs.shoot}, chân sút tốt nhất lúc này` : `Dứt điểm ${pl.attrs.shoot}`;
    const cost = n < 0 ? 'Sút nhiều chưa vào, đang nôn nóng'
      : p.stamina < 62 ? 'Đôi chân đã nặng'
        : n > 0 && i > 0 ? `Dứt điểm ${pl.attrs.shoot}, kém người tốt nhất`
          : i === 0 ? 'Chưa ghi bàn, tâm lý bình thường' : 'Không phải người sút số một';
    return { label: `${pl.number}. ${pl.short}`, gain, cost, player: p.id };
  });
}

/* ------------------------------ Áp dụng lựa chọn ------------------------------ */

export function resolveDecision(s: MatchState, side: Side, choice: number, auto: boolean): boolean {
  const q = s.pending;
  if (!q || s.setup.human !== side) return false;
  const opt = q.options[choice];
  if (!opt) return false;
  const t = situationById(q.situationId);
  const c: LuaChon | null = t.luaChon === 'nguoiSutPhatDen' ? null : t.luaChon[choice]!;
  const mins = c?.thoiHan ?? 3;
  const me = s.teams[side];
  const foe = s.teams[other(side)];
  s.pending = null;
  const rec: DecisionRecord = {
    situationId: q.situationId, title: q.title, choice, label: opt.label, minute: minuteLabel(s), auto,
    start: s.tick, until: s.time + mins * 60, player: opt.player ?? null, subject: q.subject, rival: q.rival,
    base: { xgFor: me.stats.xg, xgAgainst: foe.stats.xg, goalsFor: me.stats.goals, goalsAgainst: foe.stats.goals },
    outcome: null, tone: 'flat', closedAt: null,
  };
  s.decisions.push(rec);
  const effects: TacDong[] = c ? c.tacDong : [{ loai: 'nguoiDaPhat', thu: choice }];
  emit(s, 'decision', side, { text: `${q.title.replace(/[!?.]$/, "")}: ${opt.label}`, ...(q.subject ? { player: q.subject } : {}) });
  for (const e of effects) applyEffect(s, side, e, q, mins * 60, `qd-${s.decisions.length}`);
  // Hẹn lần hỏi kế tiếp sao cho đủ số lần dự kiến trước phút 88.
  const d = s.director;
  const left = Math.max(1, Math.max(d.target, D.min) - s.decisions.length);
  const span = Math.max(0, D.lastAt - D.forceAfter - s.clock) / left;
  d.nextOpen = s.clock + Math.max(D.gap, span * (0.6 + rand(s.rng) * 0.3));
  // Để dành lần cuối cho đoạn quyết định của trận đấu.
  if (left === 1) d.nextOpen = Math.max(d.nextOpen, D.lateFrom + rand(s.rng) * D.lateSpan);
  return true;
}

function applyEffect(s: MatchState, side: Side, e: TacDong, q: PendingDecision, secs: number, id: string): void {
  const me = s.teams[side];
  const subj = q.subject ? me.on.find((p) => p.id === q.subject) : undefined;
  switch (e.loai) {
    case 'thongSo':
      addModifier(s, side, id, 'decision', secs, e.giaTri);
      return;
    case 'chienThuat': {
      const { loai: _loai, ...levels } = e;
      setTactics(s, side, { ...me.tactics, ...levels });
      return;
    }
    case 'soDo':
      setTactics(s, side, { ...me.tactics, formation: e.ve === 'doiThu' ? s.teams[other(side)].tactics.formation : e.ve });
      return;
    case 'thayNguoi': {
      if (!subj) return;
      const best = bestSub(s, side, subj, e.uuTien);
      if (best) substitute(s, side, subj.id, best.id);
      return;
    }
    case 'nguoiDaPhat': {
      const p = penaltyCandidates(s, side)[e.thu];
      if (!p) return;
      me.penTaker = p.id;
      p.morale = nerve(p);
      p.moraleUntil = s.time + 240;
      refreshEff(s, p);
      refreshTaker(s);
      return;
    }
    case 'caNhan':
      if (!subj) return;
      if (e.tinhThan) {
        subj.morale = e.tinhThan;
        subj.moraleUntil = s.time + secs;
      }
      if (e.quyetLiet) {
        subj.tight = e.quyetLiet;
        subj.tightUntil = s.time + secs;
      }
      refreshEff(s, subj);
      return;
    case 'doiVe':
      if (!subj) return;
      me.focus = subj.id;
      me.focusUntil = s.time + secs;
      return;
    case 'kemNguoi':
      if (!q.rival) return;
      me.mark = q.rival;
      me.markUntil = s.time + secs;
      return;
    case 'coDinh':
      me.setPiece = e.kieu;
      return;
  }
}

/** Người dự bị hợp nhất để vào thay một vị trí. */
export function bestSub(s: MatchState, side: Side, off: MatchPlayer, prefer?: Pos[]): MatchPlayer | null {
  let best: MatchPlayer | null = null;
  let bs = -Infinity;
  for (const p of s.teams[side].bench) {
    const pl = s.setup.players[p.id]!;
    if ((pl.pos === 'TM') !== (off.role === 'TM')) continue;
    const v = ratingIn(pl, off.role) + (prefer?.includes(pl.pos) ? 6 : 0);
    if (v > bs) {
      bs = v;
      best = p;
    }
  }
  return best;
}

/* ------------------------------ Hậu quả ------------------------------ */

/** Khép lại các quyết định đã hết hạn hoặc đã rõ kết quả và viết câu phản hồi. */
export function closeDecisions(s: MatchState, all = false): void {
  const side = s.setup.human;
  if (side === null) return;
  for (const r of s.decisions) {
    if (r.outcome !== null) continue;
    const me = s.teams[side].stats;
    const foe = s.teams[other(side)].stats;
    const t = situationById(r.situationId);
    if (t.luaChon === 'nguoiSutPhatDen') {
      const e = s.events.findLast((x) => x.tick > r.start && x.side === side && (x.type === 'penmiss' || (x.type === 'goal' && x.flags?.penalty)));
      if (e) finish(s, side, r, e.type === 'goal' ? PENALTY_FEEDBACK.scored : PENALTY_FEEDBACK.missed, e.type === 'goal' ? 'good' : 'bad');
      else if (all) finish(s, side, r, PENALTY_FEEDBACK.missed, 'bad');
      continue;
    }
    const ph = t.luaChon[r.choice]!.phanHoi;
    if (me.goals > r.base.goalsFor) finish(s, side, r, ph.banThang, 'good');
    else if (foe.goals > r.base.goalsAgainst) finish(s, side, r, ph.thungLuoi, 'bad');
    else if (all || s.time >= r.until) {
      const net = me.xg - r.base.xgFor - (foe.xg - r.base.xgAgainst);
      if (net > D.judge) finish(s, side, r, ph.tot, 'good');
      else if (net < -D.judge) finish(s, side, r, ph.xau, 'bad');
      else finish(s, side, r, ph.thuong, 'flat');
    }
  }
}

function finish(s: MatchState, side: Side, r: DecisionRecord, text: string, tone: 'good' | 'bad' | 'flat'): void {
  r.outcome = fill(s, side, text, r.player ?? r.subject, r.rival);
  r.tone = tone;
  r.closedAt = minuteLabel(s);
  emit(s, 'feedback', side, { text: r.outcome, tone });
}

export function fill(s: MatchState, side: Side, text: string, subject: string | null, rival: string | null): string {
  const n = (id: string | null) => (id ? s.setup.players[id]!.short : '');
  return text
    .replaceAll('{minh}', s.setup.names[side])
    .replaceAll('{doiThu}', s.setup.names[other(side)])
    .replaceAll('{cauThu}', n(subject))
    .replaceAll('{doiPhuong}', n(rival))
    .replaceAll('{phut}', minuteLabel(s))
    .replaceAll('{tiSo}', `${s.teams[side].stats.goals}-${s.teams[other(side)].stats.goals}`)
    .replaceAll('{bangDiem}', `${s.teams[0].stats.goals}-${s.teams[1].stats.goals}`)
    .replaceAll('{soDo}', s.teams[other(side)].tactics.formation);
}
