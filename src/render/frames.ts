import type { MatchState } from '../engine/types';

/** Ảnh chụp vị trí của một bước. Phần vẽ chỉ đọc ảnh chụp nên không thể làm thay đổi trận đấu. */
export interface Frame {
  tick: number;
  ids: string[];
  sides: number[];
  xy: Float32Array; // x0, y0, x1, y1, …
  bx: number;
  by: number;
  bz: number;
  owner: string | null;
}

export function capture(s: MatchState): Frame {
  const all = [...s.teams[0].on, ...s.teams[1].on];
  const xy = new Float32Array(all.length * 2);
  all.forEach((p, i) => {
    xy[i * 2] = p.x;
    xy[i * 2 + 1] = p.y;
  });
  return {
    tick: s.tick, ids: all.map((p) => p.id), sides: all.map((p) => p.side), xy,
    bx: s.ball.x, by: s.ball.y, bz: s.ball.z, owner: s.ball.owner,
  };
}

/** Giữ vài giây gần nhất để chiếu lại bàn thắng. */
export class Recorder {
  private buf: Frame[] = [];
  constructor(private size = 52) {}
  push(f: Frame): void {
    this.buf.push(f);
    if (this.buf.length > this.size) this.buf.shift();
  }
  clip(): Frame[] {
    return [...this.buf];
  }
  clear(): void {
    this.buf = [];
  }
}
