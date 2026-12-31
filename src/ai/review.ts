import { B } from '../engine/balance';
import { bestSub } from '../engine/decisions';
import { overall, ratingIn } from '../engine/ratings';
import type { Club, Command, FormationId, Level, MatchPlayer, MatchState, Pos, Side, Tactics } from '../engine/types';

const lv = (n: number): Level => (n <= 0 ? 0 : n >= 2 ? 2 : 1);
const BACK: Pos[] = ['TRV', 'HVT', 'HVP'];

interface Idea {
  score: number;
  tactics: Partial<Tactics>;
  why: string;
}

/**
 * HLV AI đánh giá lại trận đấu mỗi 10 phút. Chỉ nhìn những gì người chơi cũng nhìn được:
 * tỉ số, xG, thẻ, chiến thuật đang hiển thị của đối thủ, và thể lực đội mình.
 */
export function reviewMatch(s: MatchState, side: Side, club: Club): Command[] {
  const me = s.teams[side];
  const foe = s.teams[side === 0 ? 1 : 0];
  const min = s.clock / 60;
  const diff = me.stats.goals - foe.stats.goals;
  const xgDiff = me.stats.xg - foe.stats.xg;
  const field = me.on.filter((p) => p.role !== 'TM');
  const fresh = field.reduce((a, p) => a + p.stamina, 0) / field.length;
  const bold = club.style.boldness;
  const t = me.tactics;
  const out: Command[] = [];

  const ideas: Idea[] = [];
  const add = (score: number, tactics: Partial<Tactics>, why: string) => {
    const changed = (Object.keys(tactics) as (keyof Tactics)[]).some((k) => tactics[k] !== t[k]);
    if (changed) ideas.push({ score, tactics, why });
  };
  const late = Math.max(0, (min - 55) / 35);

  if (me.on.length < 11 && me.on.length >= 7 && diff >= -1) {
    add(3.2 - bold, { mentality: 0, pressing: 0 }, `Thiếu người nên ${club.short} lùi về giữ thế trận.`);
  }
  if (foe.on.length < me.on.length && diff <= 0) {
    add(2.4 + bold, { mentality: lv(t.mentality + 1), pressing: lv(t.pressing + 1) }, `Hơn người, ${club.short} dồn lên tìm bàn thắng.`);
  }
  if (diff < 0) {
    add(1 + late * 3 + bold * 0.8 - (diff < -2 ? 0.8 : 0), { mentality: lv(t.mentality + 1) },
      min > 65 ? `Thời gian không còn nhiều. ${club.short} tăng người lên tấn công.` : `Bị dẫn bàn, ${club.short} đá cao hơn.`);
    if (min >= 60) add(0.6 + late * 2.6 + bold, { formation: attackShape(t.formation), mentality: 2 }, `${club.coach} chuyển sang ${attackShape(t.formation)} để có thêm người trên hàng công.`);
    if (min >= 70) add(late * 2 + bold, { tempo: 2 }, `Cần bàn gỡ, ${club.short} đẩy nhanh nhịp trận.`);
  }
  if (diff > 0) {
    add(0.4 + late * 3 - bold, { mentality: lv(t.mentality - 1) }, `Đang dẫn bàn, ${club.short} chọn an toàn.`);
    if (min >= 75) add(late * 2.8 - bold, { formation: '5-3-2', mentality: 0 }, `${club.coach} đưa năm hậu vệ về bảo vệ tỉ số.`);
    if (min >= 70) add(late * 1.8 - bold * 0.5, { tempo: 0 }, `${club.short} làm chậm trận đấu để giữ lợi thế.`);
  }
  if (xgDiff < -0.6 && min >= 20) {
    add(1.3 + Math.min(1.5, -xgDiff), { mentality: lv(t.mentality - (diff >= 0 ? 1 : 0)), pressing: lv(t.pressing + (fresh > 68 ? 1 : -1)) },
      fresh > 68 ? `Bị ép quá nhiều. ${club.short} áp sát sớm hơn để giành lại bóng.` : `Bị ép quá nhiều. ${club.short} co lại, bịt khoảng trống.`);
    if (foe.tactics.formation !== t.formation && min >= 30) {
      add(0.9 + Math.min(1.4, -xgDiff) + (1 - bold) * 0.4, { formation: denser(t.formation) }, `Tuyến giữa bị áp đảo nên ${club.coach} chuyển sang ${denser(t.formation)}.`);
    }
  }
  if (fresh < 66 && t.pressing === 2) add(1.6 + (66 - fresh) * 0.08, { pressing: 1 }, `Cầu thủ đã thấm mệt. ${club.short} giảm pressing.`);
  if (fresh < 60 && t.tempo === 2) add(1.4 + (60 - fresh) * 0.08, { tempo: 1 }, `Hết sức để chạy nhanh, ${club.short} giảm nhịp độ.`);
  if (foe.tactics.pressing === 2 && t.tempo === 0 && min >= 20) add(1.3, { tempo: 1 }, `Bị áp sát liên tục, ${club.short} chuyền nhanh hơn để thoát.`);

  ideas.sort((a, b) => b.score - a.score);
  const top = ideas[0];
  if (top && top.score > 1.75) out.push({ t: 'tactics', side, tactics: { ...t, ...top.tactics }, why: top.why });

  out.push(...subsFor(s, side, club, diff, min, 2));
  return out;
}

/** Những lần thay người nên làm ngay lúc này. Dùng chung cho HLV AI và trợ lý của người chơi. */
export function subsFor(s: MatchState, side: Side, club: { short: string }, diff: number, min: number, max: number): Command[] {
  const me = s.teams[side];
  const out: Command[] = [];
  const left = B.subs.max - me.subsUsed;
  if (left <= 0) return out;
  const pl = (p: MatchPlayer) => s.setup.players[p.id]!;
  const used = new Set<string>();

  const push = (off: MatchPlayer, prefer: Pos[] | undefined, why: (inn: MatchPlayer) => string, need: number) => {
    if (out.length >= Math.min(max, left)) return;
    const pool = { ...me, bench: me.bench.filter((b) => !used.has(b.id)) };
    const inn = bestSub({ ...s, teams: side === 0 ? [pool, s.teams[1]] : [s.teams[0], pool] }, side, off, prefer);
    if (!inn) return;
    const now = ratingIn(pl(off), off.role) * (1 - B.stamina.effect * (1 - off.stamina / 100));
    if (ratingIn(pl(inn), off.role) < now - need) return;
    used.add(inn.id);
    out.push({ t: 'sub', side, off: off.id, on: inn.id, why: why(inn) });
  };

  // Hậu vệ có thẻ vàng, còn nhiều thời gian: rủi ro thẻ đỏ.
  const carded = me.on.find((p) => p.yellow === 1 && BACK.includes(p.role) && p.stats.fouls >= 2);
  if (carded && min >= 40 && min < 80 && left >= 3) push(carded, BACK, () => `${pl(carded).short} đã có thẻ vàng nên được rút ra.`, 3);

  if (min >= 54) {
    const tired = me.on.filter((p) => p.role !== 'TM').sort((a, b) => a.stamina - b.stamina);
    const limit = min >= 75 ? 72 : 64;
    for (const p of tired.slice(0, 4)) {
      if (p.stamina > limit || (p.stats.goals > 0 && p.stamina > 52)) continue;
      push(p, diff < 0 && min > 70 ? ['TD', 'CT', 'CP', 'TVC'] : undefined, (inn) =>
        diff < 0 ? `${club.short} cần đôi chân khỏe để tìm bàn gỡ. ${pl(inn).short} vào sân.` : `${pl(p).short} đã kiệt sức, ${pl(inn).short} vào thay.`, 2);
    }
  }
  return out;
}

const attackShape = (f: FormationId): FormationId => (f === '5-3-2' ? '4-4-2' : f === '4-4-2' ? '4-3-3' : f === '4-3-3' ? '3-5-2' : '4-3-3');
const denser = (f: FormationId): FormationId => (f === '4-4-2' ? '4-2-3-1' : f === '4-3-3' ? '4-2-3-1' : f === '4-2-3-1' ? '3-5-2' : f === '3-5-2' ? '5-3-2' : '3-5-2');

/** Đánh giá nhanh sức mạnh đội hình đang đá, dùng cho giao diện. */
export const lineupPower = (s: MatchState, side: Side): number =>
  Math.round(s.teams[side].on.reduce((a, p) => a + overall(s.setup.players[p.id]!) * p.fit, 0) / Math.max(1, s.teams[side].on.length));
