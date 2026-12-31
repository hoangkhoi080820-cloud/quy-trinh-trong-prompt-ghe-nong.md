import { B } from './balance';
import { L, MID } from './state';

/** xG theo hình học: khoảng cách và góc sút, trong hệ của đội tấn công. */
export function shotXg(u: number, v: number): number {
  const dx = Math.max(0.5, L - u);
  const dy = v - MID;
  const d2 = dx * dx + dy * dy;
  const d = Math.sqrt(d2);
  const cos = dx / d;
  const a = d2 / (B.shot.d1 * B.shot.d1);
  const b = d2 / (B.shot.d2 * B.shot.d2);
  return (B.shot.peak * (0.18 + 0.82 * cos * cos)) / (1 + a + b * b);
}

/** Giá trị của việc có bóng tại một điểm, cùng đơn vị với xG. */
export function pitchValue(u: number, v: number): number {
  const p = u / L;
  const wide = Math.abs(v - MID) / MID;
  const V = B.value;
  return V.base + V.slope * p * p * (1 - 0.25 * wide) + V.goal * shotXg(u, v);
}
