import { B } from '../src/engine/balance';
/** Ghi đè tạm hằng số từ dòng lệnh để thử nghiệm: tsx scripts/probe.ts 200 pass.intercept=0.3 */
export function applyOverrides(args: string[]): void {
  for (const a of args) {
    const m = /^([\w.\-]+)=(-?[\d.]+)$/.exec(a);
    if (!m) continue;
    const path = m[1]!.split('.');
    let o: any = B;
    for (const k of path.slice(0, -1)) o = o[k] ??= {};
    if (!(path.at(-1)! in o)) console.warn('hằng số mới:', a);
    o[path.at(-1)!] = +m[2]!;
  }
}
