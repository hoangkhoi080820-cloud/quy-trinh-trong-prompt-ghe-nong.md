import { FORMATION_IDS } from '../engine/formations';
import { hashSeed, makeRng, rand } from '../engine/rng';
import type { Club, Level, Player, Tactics, TeamSheet } from '../engine/types';
import { bestLineup, type Lineup } from './lineup';

export interface Plan {
  sheet: TeamSheet;
  /** Lời giải thích cho người chơi, tối đa 2 câu ngắn. */
  why: string;
}

const lv = (n: number): Level => (n <= 0 ? 0 : n >= 2 ? 2 : 1);

/**
 * HLV AI chọn đội hình và chiến thuật trước trận. Chỉ dùng thông tin công khai: danh sách hai đội,
 * lối chơi của mình và sân đấu. Không biết đội hình người chơi sẽ chọn.
 */
export function prepareTeam(club: Club, squad: readonly Player[], foe: Club, foeSquad: readonly Player[], home: boolean, seed: number): Plan {
  const rng = makeRng(hashSeed(seed, club.id, 'hlv'));
  const st = club.style;
  let best: { l: Lineup; f: (typeof FORMATION_IDS)[number]; v: number } | null = null;
  for (const f of FORMATION_IDS) {
    const l = bestLineup(squad, f);
    const pref = f === st.formations[0] ? 2.4 : f === st.formations[1] ? 1.3 : 0;
    const v = l.strength + pref + rand(rng) * 0.9;
    if (!best || v > best.v) best = { l, f, v };
  }
  const mine = best!.l.strength;
  const theirs = bestLineup(foeSquad, foe.style.formations[0]!).strength;
  const gap = mine - theirs + (home ? 1.2 : -1.2);

  const t: Tactics = { ...st.tactics, formation: best!.f };
  let why = `${st.label} là bài quen của ${club.coach}.`;
  if (gap < -4 && t.mentality > 0) {
    t.mentality = lv(t.mentality - 1);
    why = `Đối thủ mạnh hơn nên ${club.short} chọn cách chơi thận trọng.`;
  } else if (gap > 4 && t.mentality < 2 && st.boldness > 0.3) {
    t.mentality = lv(t.mentality + 1);
    why = `${club.short} tin mình mạnh hơn. Họ sẽ chủ động tấn công.`;
  }
  // Đối thủ ưa cầm bóng chậm thì pressing dễ có tác dụng, đối thủ đá nhanh và dài thì không.
  if (foe.style.tactics.tempo === 0 && t.pressing < 2 && rand(rng) < 0.3 + st.boldness * 0.5) {
    t.pressing = lv(t.pressing + 1);
    why = `${foe.short} hay chuyền chậm, ${club.short} sẽ áp sát sớm hơn mọi khi.`;
  } else if ((foe.style.bias.long ?? 0) > 0.2 && t.pressing > 0) {
    t.pressing = lv(t.pressing - 1);
    why = `${foe.short} hay phất dài. ${club.short} giữ người ở nhà thay vì pressing.`;
  }
  return { sheet: { clubId: club.id, tactics: t, starters: best!.l.starters, bench: best!.l.bench }, why };
}

/** "Tự xếp" cho người chơi: đội hình tốt nhất trong sơ đồ đang chọn. */
export function autoSheet(clubId: string, squad: readonly Player[], tactics: Tactics): TeamSheet {
  const l = bestLineup(squad, tactics.formation);
  return { clubId, tactics, starters: l.starters, bench: l.bench };
}

/** Gợi ý sơ đồ hợp nhất với lực lượng, có ưu tiên lối chơi truyền thống của CLB. */
export function suggestTactics(club: Club, squad: readonly Player[]): Tactics {
  const score = (f: Tactics['formation']) => bestLineup(squad, f).strength + (club.style.formations.indexOf(f) === 0 ? 1.5 : 0);
  const formation = FORMATION_IDS.reduce((a, b) => (score(b) > score(a) ? b : a));
  return { ...club.style.tactics, formation };
}

/** Đổi chỗ hai người bất kỳ trong danh sách: trên sân với nhau, hoặc trên sân với dự bị. */
export function swapPlayers(s: TeamSheet, a: string, b: string): TeamSheet {
  const f = (id: string) => (id === a ? b : id === b ? a : id);
  return { ...s, starters: s.starters.map(f), bench: s.bench.map(f) };
}

/** Đổi sơ đồ: giữ nguyên 11 người, xếp lại vào các ô hợp nhất. */
export function changeTactics(s: TeamSheet, t: Tactics, players: Record<string, Player>): TeamSheet {
  if (t.formation === s.tactics.formation) return { ...s, tactics: t };
  return { ...s, tactics: t, starters: bestLineup(s.starters.map((id) => players[id]!), t.formation).starters };
}
