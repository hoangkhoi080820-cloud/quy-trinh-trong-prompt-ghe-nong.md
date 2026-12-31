/**
 * Báo cáo cân bằng: npm run sim [-- số_trận] [-- khoá=giá_trị ...]
 * Thoát với mã 1 nếu có mục tiêu không đạt.
 */
import { FORMATION_IDS } from '../src/engine/formations';
import type { Level, Tactics } from '../src/engine/types';
import { NEUTRAL } from './lab';
import { runPool } from './pool';
import type { Job, Tally } from './sim-worker';

const args = process.argv.slice(2);
const N = Number(args.find((a) => /^\d+$/.test(a)) ?? 1000);
const PAIR = Math.max(200, Math.round(N * 1.2)); // số trận cho mỗi cặp so sánh
const overrides = args.filter((a) => a.includes('='));
const CHUNK = 50;
const only = args.find((a) => a.startsWith('nhom:'))?.slice(5).split(','); // ví dụ nhom:1,2 chỉ chạy Tâm thế và Pressing
const t0 = Date.now();

type Group = { key: string; jobs: Job[] };
const groups: Group[] = [];
const lab = (key: string, n: number, a: { r: number; t: Tactics }, b: { r: number; t: Tactics }, seed: number) => {
  const jobs: Job[] = [];
  for (let i = 0; i < n; i += CHUNK) jobs.push({ kind: 'lab', seed: seed * 1000 + i, n: Math.min(CHUNK, n - i), a, b });
  groups.push({ key, jobs });
};

const league: Job[] = [];
for (let i = 0; i < N; i += CHUNK) league.push({ kind: 'league', from: i, to: Math.min(N, i + CHUNK) });
groups.push({ key: 'league', jobs: league });
groups.push({ key: 'human', jobs: league.slice(0, Math.max(1, Math.ceil(league.length / 5))).map((j) => ({ ...j, human: true })) });
lab('gap', N, { r: 70, t: NEUTRAL }, { r: 62, t: NEUTRAL }, 1);

type Cmp = { title: string; names: string[]; make: (i: number) => Tactics };
const LV: Level[] = [0, 1, 2];
const cmps: Cmp[] = [
  { title: 'Sơ đồ', names: [...FORMATION_IDS], make: (i) => ({ ...NEUTRAL, formation: FORMATION_IDS[i]! }) },
  { title: 'Tâm thế', names: ['Phòng ngự', 'Cân bằng', 'Tấn công'], make: (i) => ({ ...NEUTRAL, mentality: LV[i]! }) },
  { title: 'Pressing', names: ['Thấp', 'Vừa', 'Cao'], make: (i) => ({ ...NEUTRAL, pressing: LV[i]! }) },
  { title: 'Nhịp độ', names: ['Chậm', 'Vừa', 'Nhanh'], make: (i) => ({ ...NEUTRAL, tempo: LV[i]! }) },
];
cmps.forEach((c, k) => {
  if (only && !only.includes(String(k))) return;
  for (let i = 0; i < c.names.length; i++) for (let j = i + 1; j < c.names.length; j++) {
    lab(`${k}:${i}:${j}`, PAIR, { r: 66, t: c.make(i) }, { r: 66, t: c.make(j) }, 100 + k * 50 + i * 7 + j);
  }
});

const all = groups.flatMap((g) => g.jobs.map((job) => ({ key: g.key, job })));
const res = await runPool<Job, Tally>(all.map((x) => x.job), overrides);
const sum = new Map<string, Tally>();
all.forEach((x, i) => {
  const r = res[i]!;
  const cur = sum.get(x.key);
  if (!cur) sum.set(x.key, { ...r });
  else for (const k in r) cur[k as keyof Tally] += r[k as keyof Tally];
});

let fails = 0;
const pc = (x: number) => `${(x * 100).toFixed(1)}%`;
const line = (name: string, v: number, lo: number, hi: number, f: (n: number) => string, goal: string) => {
  const ok = v >= lo && v <= hi;
  if (!ok) fails++;
  console.log(`  ${ok ? 'ĐẠT ' : 'LỆCH'}  ${name.padEnd(36)} ${f(v).padStart(7)}   mục tiêu ${goal}`);
};
const L = sum.get('league')!;
const G = sum.get('gap')!;
console.log(`\nBÁO CÁO CÂN BẰNG · ${L.n} trận giải đấu, ${G.n} trận chênh 8 điểm, ${PAIR} trận mỗi cặp so sánh\n`);
line('Bàn thắng mỗi trận', L.goals / L.n, 2.3, 3.1, (n) => n.toFixed(2), '2,3–3,1');
line('Tỉ lệ hòa', L.draw / L.n, 0.2, 0.3, pc, '20–30%');
line('Đội nhà thắng', L.home / L.n, 0.4, 0.48, pc, '40–48%');
line('Số cú sút mỗi đội', L.shots / L.n / 2, 9, 15, (n) => n.toFixed(1), '9–15');
line('Thẻ vàng mỗi trận', L.yellows / L.n, 2.5, 4.5, (n) => n.toFixed(2), '2,5–4,5');
line('Đội hơn 8 điểm tổng thắng', G.aWin / G.n, 0.5, 0.65, pc, '50–65%');
const per = (k: keyof Tally) => (L[k] / L.n / 2).toFixed(1);
console.log(`\n  Tham khảo mỗi đội: xG ${(L.xg / L.n / 2).toFixed(2)} · trúng đích ${per('onTarget')} · góc ${per('corners')} · phạm lỗi ${per('fouls')} · việt vị ${per('offsides')} · tạt ${per('crosses')} · chuyền ${per('passes')} (${pc(L.passesOk / L.passes)}) · thay người ${per('subs')}`);
console.log(`  Mỗi trận: thẻ đỏ ${(L.reds / L.n).toFixed(2)} · phạt đền ${(L.pens / L.n).toFixed(2)} · khách thắng ${pc(L.away / L.n)}`);

const H = sum.get('human')!;
console.log(`  Trận có người chơi (trợ lý chọn thay, ${H.n} trận): ${(H.decisions / H.n).toFixed(2)} quyết định mỗi trận · ${(H.goals / H.n).toFixed(2)} bàn`);

cmps.forEach((c, k) => {
  if (only && !only.includes(String(k))) return;
  console.log(`\n${c.title} (hàng thắng cột, tính trên các trận có phân định thắng thua; mọi ô phải ≤ 55%)`);
  console.log(' '.repeat(12) + c.names.map((n) => n.padStart(11)).join('') + '   Chung');
  c.names.forEach((n, i) => {
    let w = 0;
    let t = 0;
    const cells = c.names.map((_, j) => {
      if (i === j) return '–'.padStart(11);
      const r = sum.get(`${k}:${Math.min(i, j)}:${Math.max(i, j)}`)!;
      const win = i < j ? r.aWin : r.bWin;
      const all = r.aWin + r.bWin;
      w += win;
      t += all;
      const bad = win / all > 0.55;
      if (bad) fails++;
      return (pc(win / all) + (bad ? ' !' : '')).padStart(11);
    });
    console.log(n.padEnd(12) + cells.join('') + pc(w / t).padStart(8));
  });
});
console.log(`\n${fails ? `CÒN ${fails} MỤC LỆCH` : 'TẤT CẢ ĐẠT'} · ${((Date.now() - t0) / 1000).toFixed(0)} giây\n`);
process.exit(fails ? 1 : 0);
