import { FORMATIONS } from '../engine/formations';
import { ratingIn } from '../engine/ratings';
import type { FormationId, Player } from '../engine/types';

export interface Lineup {
  starters: string[];
  bench: string[];
  strength: number; // điểm trung bình thực tế của 11 người đá chính
}

/** Chọn 11 người tốt nhất cho một sơ đồ: tham lam rồi cải thiện bằng đổi chỗ, tính cả người dự bị. */
export function bestLineup(squad: readonly Player[], formation: FormationId): Lineup {
  const slots = FORMATIONS[formation];
  const val = (p: Player, i: number) => ratingIn(p, slots[i]!.pos);
  const pairs = squad.flatMap((p) => slots.map((_, i) => ({ p, i, r: val(p, i) })));
  pairs.sort((a, b) => b.r - a.r || a.i - b.i || a.p.id.localeCompare(b.p.id));
  const at: (Player | undefined)[] = slots.map(() => undefined);
  const used = new Set<string>();
  for (const q of pairs) {
    if (at[q.i] || used.has(q.p.id)) continue;
    at[q.i] = q.p;
    used.add(q.p.id);
  }
  const list = at as Player[];
  let rest = squad.filter((p) => !used.has(p.id));
  for (let again = true, guard = 0; again && guard < 8; guard++) {
    again = false;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (val(list[i]!, j) + val(list[j]!, i) > val(list[i]!, i) + val(list[j]!, j) + 0.01) {
          [list[i], list[j]] = [list[j]!, list[i]!];
          again = true;
        }
      }
      const up = rest.find((p) => val(p, i) > val(list[i]!, i) + 0.01);
      if (up) {
        rest = [...rest.filter((p) => p !== up), list[i]!];
        list[i] = up;
        again = true;
      }
    }
  }
  const strength = list.reduce((t, p, i) => t + val(p, i), 0) / list.length;
  rest.sort((a, b) => a.id.localeCompare(b.id, 'vi', { numeric: true }));
  return { starters: list.map((p) => p.id), bench: rest.map((p) => p.id), strength };
}
