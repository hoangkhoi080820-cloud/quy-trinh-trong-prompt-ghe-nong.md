import { situationById } from '../data/situations';
import type { MatchState, Side } from '../engine/types';

/**
 * Trợ lý chọn thay khi hết giờ hoặc khi người chơi bấm "Đá nhanh". Nghiêng về mạo hiểm khi đang thua muộn,
 * về an toàn khi đang dẫn. Không dùng số ngẫu nhiên nên phát lại được.
 */
export function assistantChoice(s: MatchState, side: Side): number {
  const q = s.pending;
  if (!q) return 0;
  const t = situationById(q.situationId);
  if (t.luaChon === 'nguoiSutPhatDen') return 0; // người sút tốt nhất lúc này
  const me = s.teams[side];
  const diff = me.stats.goals - s.teams[side === 0 ? 1 : 0].stats.goals;
  const late = s.clock / 5400;
  const want = diff < 0 ? 0.2 + late * 0.8 : diff > 0 ? -0.2 - late * 0.8 : 0;
  const shortSubs = me.subsUsed >= 4;
  let best = 0;
  let bs = -Infinity;
  t.luaChon.forEach((c, i) => {
    const sub = c.tacDong.some((e) => e.loai === 'thayNguoi');
    const v = -Math.abs(c.huong - want) + (sub ? (shortSubs ? -0.6 : 0.25) : 0) - i * 0.01;
    if (v > bs) {
      bs = v;
      best = i;
    }
  });
  return best;
}
