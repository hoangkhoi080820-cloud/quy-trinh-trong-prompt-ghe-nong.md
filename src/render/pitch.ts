import type { Side } from '../engine/types';
import type { Kit } from './color';
import type { Frame } from './frames';

const LEN = 105;
const WID = 68;
const PAD = 3.4; // mét cỏ ngoài đường biên

export type View = 'doc' | 'ngang';

export interface PitchLook {
  kits: [Kit, Kit];
  numbers: Record<string, number>;
  names: Record<string, string>;
  keepers: Set<string>;
  /** Đội luôn tấn công lên trên (dọc) hoặc sang phải (ngang). */
  up: Side;
}

const GRASS = ['#3f8a45', '#478f4b'];
const KEEPER: [Kit, Kit] = [
  { main: '#2b2b2b', trim: '#f4e04d', text: '#f4e04d' },
  { main: '#c9f25c', trim: '#2b2b2b', text: '#15110c' },
];

/** Vẽ sân bằng Canvas 2D. Chỉ nhận ảnh chụp, không biết gì về engine. */
export class PitchView {
  private ctx: CanvasRenderingContext2D;
  private grass: HTMLCanvasElement | null = null;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private scale = 1;
  private cam = LEN / 2; // tâm máy quay theo trục dọc sân, đơn vị mét trên màn hình
  private trail: number[] = [];
  view: View = 'doc';

  constructor(private canvas: HTMLCanvasElement, private look: PitchLook) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
  }

  setLook(look: PitchLook): void {
    this.look = look;
  }

  resize(w: number, h: number, dpr: number, view: View): void {
    this.view = view;
    this.w = w;
    this.h = h;
    this.dpr = Math.min(3, dpr);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.scale = view === 'doc' ? w / (WID + PAD * 2) : Math.min(w / (LEN + PAD * 2), h / (WID + PAD * 2));
    this.grass = this.paintGrass();
  }

  /** Toạ độ sân (mét) → toạ độ trên tấm cỏ (mét, gốc trên trái). */
  private place(x: number, y: number): [number, number] {
    const fx = this.look.up === 0 ? x : LEN - x;
    const fy = this.look.up === 0 ? y : WID - y;
    return this.view === 'doc' ? [fy + PAD, LEN - fx + PAD] : [fx + PAD, fy + PAD];
  }

  private paintGrass(): HTMLCanvasElement {
    const doc = this.view === 'doc';
    const c = document.createElement('canvas');
    const k = this.scale * this.dpr;
    const mw = (doc ? WID : LEN) + PAD * 2;
    const mh = (doc ? LEN : WID) + PAD * 2;
    c.width = Math.ceil(mw * k);
    c.height = Math.ceil(mh * k);
    const g = c.getContext('2d')!;
    g.scale(k, k);
    g.fillStyle = '#35783c';
    g.fillRect(0, 0, mw, mh);
    // Sọc cắt cỏ
    const band = LEN / 14;
    for (let i = 0; i < 14; i++) {
      g.fillStyle = GRASS[i % 2]!;
      if (doc) g.fillRect(PAD, PAD + i * band, WID, band + 0.05);
      else g.fillRect(PAD + i * band, PAD, band + 0.05, WID);
    }
    // Vệt sáng dọc theo hướng còn lại cho mặt cỏ bớt phẳng
    g.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 9; i += 2) {
      const b = WID / 9;
      if (doc) g.fillRect(PAD + i * b, PAD, b, LEN);
      else g.fillRect(PAD, PAD + i * b, LEN, b);
    }
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.lineWidth = Math.max(0.16, 1.2 / this.scale);
    g.lineJoin = 'miter';
    const L = (pts: [number, number][], close = false) => {
      g.beginPath();
      pts.forEach(([a, b], i) => {
        const [px, py] = doc ? [b + PAD, a + PAD] : [a + PAD, b + PAD];
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      });
      if (close) g.closePath();
      g.stroke();
    };
    const arc = (a: number, b: number, r: number, from: number, to: number) => {
      const [px, py] = doc ? [b + PAD, a + PAD] : [a + PAD, b + PAD];
      g.beginPath();
      if (doc) g.arc(px, py, r, Math.PI / 2 - to, Math.PI / 2 - from);
      else g.arc(px, py, r, from, to);
      g.stroke();
    };
    const dot = (a: number, b: number) => {
      const [px, py] = doc ? [b + PAD, a + PAD] : [a + PAD, b + PAD];
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(px, py, 0.35, 0, 7);
      g.fill();
    };
    L([[0, 0], [LEN, 0], [LEN, WID], [0, WID]], true);
    L([[LEN / 2, 0], [LEN / 2, WID]]);
    arc(LEN / 2, WID / 2, 9.15, 0, Math.PI * 2);
    dot(LEN / 2, WID / 2);
    for (const e of [0, 1]) {
      const at = (d: number) => (e ? LEN - d : d);
      L([[at(0), 13.84], [at(16.5), 13.84], [at(16.5), 54.16], [at(0), 54.16]]);
      L([[at(0), 24.84], [at(5.5), 24.84], [at(5.5), 43.16], [at(0), 43.16]]);
      dot(at(11), WID / 2);
      const a = Math.acos(5.5 / 9.15);
      if (e) arc(LEN - 11, WID / 2, 9.15, Math.PI - a, Math.PI + a);
      else arc(11, WID / 2, 9.15, -a, a);
      // Khung thành và lưới
      g.save();
      g.lineWidth = 0.09;
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i <= 6; i++) L([[at(0), 30.34 + i * 1.22], [at(-2.2), 30.34 + i * 1.22]]);
      for (let i = 1; i <= 3; i++) L([[at(-i * 0.73), 30.34], [at(-i * 0.73), 37.66]]);
      g.restore();
      g.save();
      g.lineWidth = Math.max(0.34, 2 / this.scale);
      g.strokeStyle = '#fff';
      L([[at(0), 30.34], [at(0), 37.66]]);
      g.restore();
    }
    arc(0, 0, 1, 0, Math.PI / 2);
    arc(0, WID, 1, -Math.PI / 2, 0);
    arc(LEN, 0, 1, Math.PI / 2, Math.PI);
    arc(LEN, WID, 1, Math.PI, Math.PI * 1.5);
    return c;
  }

  /** Máy quay nhảy thẳng tới bóng, dùng khi mới mở hoặc bắt đầu chiếu lại. */
  snapCamera(f: Frame): void {
    this.cam = this.place(f.bx, f.by)[1];
    this.trail = [];
  }

  /**
   * @param a  trạng thái trước
   * @param b  trạng thái sau
   * @param k  0..1 vị trí giữa hai trạng thái
   * @param dt giây thực từ khung hình trước, để máy quay đuổi theo mượt
   */
  draw(a: Frame, b: Frame, k: number, dt: number, opt: { shake?: number; replay?: boolean } = {}): void {
    const g = this.ctx;
    const S = this.scale;
    const lerp = (p: number, q: number) => p + (q - p) * k;
    const [bx, by] = this.place(lerp(a.bx, b.bx), lerp(a.by, b.by));
    const bz = lerp(a.bz, b.bz);

    let ox = 0;
    let oy = 0;
    if (this.view === 'doc') {
      const viewM = this.h / S;
      const totalM = LEN + PAD * 2;
      const lead = by - viewM * 0.04;
      this.cam += (lead - this.cam) * Math.min(1, dt * 3.2);
      const c = Math.max(viewM / 2, Math.min(totalM - viewM / 2, this.cam));
      oy = viewM >= totalM ? (viewM - totalM) / 2 : viewM / 2 - c;
    } else {
      ox = (this.w / S - (LEN + PAD * 2)) / 2;
      oy = (this.h / S - (WID + PAD * 2)) / 2;
    }
    if (opt.shake) {
      ox += (Math.random() - 0.5) * opt.shake;
      oy += (Math.random() - 0.5) * opt.shake;
    }

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#2f6d36';
    g.fillRect(0, 0, this.w, this.h);
    if (this.grass) g.drawImage(this.grass, ox * S, oy * S, this.grass.width / this.dpr, this.grass.height / this.dpr);

    const R = Math.max(this.view === 'doc' ? 9 : 7.2, Math.min(13, S * 1.55));
    const X = (m: number) => (m + ox) * S;
    const Y = (m: number) => (m + oy) * S;

    // Bóng đổ
    g.fillStyle = 'rgba(0,0,0,0.26)';
    const pos: [number, number, number][] = [];
    for (let i = 0; i < b.ids.length; i++) {
      const id = b.ids[i]!;
      const j = a.ids[i] === id ? i : a.ids.indexOf(id);
      const px = j < 0 ? b.xy[i * 2]! : lerp(a.xy[j * 2]!, b.xy[i * 2]!);
      const py = j < 0 ? b.xy[i * 2 + 1]! : lerp(a.xy[j * 2 + 1]!, b.xy[i * 2 + 1]!);
      const [mx, my] = this.place(px, py);
      pos.push([X(mx), Y(my), i]);
      g.beginPath();
      g.ellipse(X(mx) + R * 0.18, Y(my) + R * 0.62, R * 0.95, R * 0.55, 0, 0, 7);
      g.fill();
    }

    // Vệt bóng
    this.trail.push(X(bx), Y(by) - bz * S * 0.55);
    if (this.trail.length > 18) this.trail.splice(0, this.trail.length - 18);

    pos.sort((p, q) => p[1] - q[1]);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${Math.round(R * 1.18)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    let name: [string, number, number] | null = null;
    for (const [px, py, i] of pos) {
      if (px < -R * 2 || px > this.w + R * 2 || py < -R * 2 || py > this.h + R * 2) continue;
      const id = b.ids[i]!;
      const side = b.sides[i] as Side;
      const kit = this.look.keepers.has(id) ? KEEPER[side] : this.look.kits[side];
      if (b.owner === id) {
        g.fillStyle = 'rgba(255,255,255,0.95)';
        g.beginPath();
        g.arc(px, py, R + 3.2, 0, 7);
        g.fill();
        name = [this.look.names[id] ?? '', px, py];
      }
      g.fillStyle = kit.trim;
      g.beginPath();
      g.arc(px, py, R, 0, 7);
      g.fill();
      g.fillStyle = kit.main;
      g.beginPath();
      g.arc(px, py, R * 0.8, 0, 7);
      g.fill();
      g.fillStyle = kit.text;
      g.fillText(String(this.look.numbers[id] ?? ''), px, py + 0.5);
    }

    // Bóng
    const zx = X(bx);
    const zy = Y(by) - bz * S * 0.55;
    if (this.trail.length > 6) {
      g.strokeStyle = 'rgba(255,255,255,0.4)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(this.trail[0]!, this.trail[1]!);
      for (let i = 2; i < this.trail.length; i += 2) g.lineTo(this.trail[i]!, this.trail[i + 1]!);
      g.stroke();
    }
    const br = Math.max(3.6, S * 0.72) * (1 + bz * 0.05);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(X(bx) + 1, Y(by) + br * 0.7, br, br * 0.6, 0, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.strokeStyle = '#15110c';
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(zx, zy, br, 0, 7);
    g.fill();
    g.stroke();

    // Tên người giữ bóng
    if (name) {
      g.font = '600 13px "Be Vietnam Pro", system-ui, sans-serif';
      const tw = g.measureText(name[0]).width + 12;
      const tx = Math.max(tw / 2 + 4, Math.min(this.w - tw / 2 - 4, name[1]));
      const above = name[2] - R - 17 > 12;
      const ty = above ? name[2] - R - 17 : name[2] + R + 17;
      g.fillStyle = '#15110c';
      g.fillRect(tx - tw / 2, ty - 10, tw, 20);
      g.fillStyle = '#fff';
      g.fillText(name[0], tx, ty + 0.5);
    }
  }
}
