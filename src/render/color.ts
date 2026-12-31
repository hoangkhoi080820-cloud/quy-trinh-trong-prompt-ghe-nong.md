/** Màu sắc và tương phản theo WCAG. */
export type Rgb = [number, number, number];

export function hex(c: string): Rgb {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const toHex = (c: Rgb): string => `#${c.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')}`;

export function mix(a: string, b: string, k: number): string {
  const x = hex(a);
  const y = hex(b);
  return toHex([x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]);
}

export function luminance(c: string): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = hex(c);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Chữ đen hay trắng trên nền này: chọn màu tương phản cao hơn. */
export const onColor = (bg: string): string => (contrast(bg, '#ffffff') >= contrast(bg, INK) ? '#ffffff' : INK);

export const INK = '#15110c';
export const PAPER = '#fcfbf7';

/** Đẩy màu về phía đen hoặc trắng cho tới khi đạt tương phản tối thiểu với nền. */
export function readable(color: string, bg: string, min = 4.5): string {
  const toward = luminance(bg) > 0.4 ? '#000000' : '#ffffff';
  for (let k = 0; k <= 1; k += 0.04) {
    const c = mix(color, toward, k);
    if (contrast(c, bg) >= min) return c;
  }
  return toward;
}

/** Khoảng cách cảm nhận gần đúng (redmean), 0..~765. */
export function distance(a: string, b: string): number {
  const x = hex(a);
  const y = hex(b);
  const rm = (x[0] + y[0]) / 2;
  const dr = x[0] - y[0];
  const dg = x[1] - y[1];
  const db = x[2] - y[2];
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}

export interface Kit {
  main: string;
  trim: string;
  text: string;
}

const kit = (main: string, trim: string): Kit => ({ main, trim, text: onColor(main) });
const CLASH = 230;
export const GRASS = ['#3f8a45', '#478f4b'] as const;
/** Áo phải tách khỏi mặt cỏ, nếu không cầu thủ sẽ chìm vào sân. */
const seen = (k: Kit): boolean => distance(k.main, GRASS[0]) >= 140;

/** Áo đấu hai đội. Màu gần màu cỏ thì mặc áo phụ. Trùng màu thì đội khách đổi sang áo phụ, rồi tới áo trắng hoặc đen. */
export function kitsFor(home: [string, string], away: [string, string]): [Kit, Kit] {
  const own = kit(home[0], home[1]);
  const h = seen(own) ? own : kit(home[1], home[0]);
  const options = [kit(away[0], away[1]), kit(away[1], away[0]), kit('#ffffff', away[0]), kit(INK, away[0])];
  const ok = options.find((k) => seen(k) && distance(k.main, h.main) >= CLASH);
  return [h, ok ?? options.reduce((a, b) => (distance(b.main, h.main) > distance(a.main, h.main) ? b : a))];
}

export interface Theme {
  club: string;
  clubDeep: string;
  on: string;
  second: string;
  onSecond: string;
  clubInk: string; // màu CLB dùng làm chữ trên nền giấy
}

/** Bộ màu giao diện theo CLB. Mọi cặp chữ/nền đều được kiểm tra đạt 4,5:1. */
export function themeFor(colors: [string, string]): Theme {
  let club = colors[0];
  const on = onColor(club);
  club = readable2(club, on);
  // Sọc nền áp phích: đẩy ra xa màu chữ để chữ không kém rõ đi.
  const clubDeep = mix(club, on === '#ffffff' ? '#000000' : '#ffffff', 0.14);
  const second = distance(colors[1], club) < 90 ? on : colors[1];
  return { club, clubDeep, on, second, onSecond: onColor(second), clubInk: readable(colors[0], PAPER) };
}

function readable2(bg: string, text: string): string {
  const toward = text === '#ffffff' ? '#000000' : '#ffffff';
  for (let k = 0; k <= 1; k += 0.03) {
    const c = mix(bg, toward, k);
    if (contrast(c, text) >= 4.6) return c;
  }
  return bg;
}
