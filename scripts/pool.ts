/** Chia việc cho nhiều tiến trình con để `npm run sim` chạy nhanh. */
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

export function runPool<T, R>(jobs: T[], args: string[]): Promise<R[]> {
  const n = Math.min(jobs.length, Math.max(1, availableParallelism()));
  const out: R[] = new Array(jobs.length);
  let next = 0;
  let done = 0;
  return new Promise((resolve, reject) => {
    const kids = Array.from({ length: n }, () =>
      fork(fileURLToPath(new URL('./sim-worker.ts', import.meta.url)), args, { execArgv: ['--import', 'tsx'] }));
    const stop = () => kids.forEach((k) => k.kill());
    const feed = (k: (typeof kids)[number]) => {
      if (next < jobs.length) k.send({ i: next, job: jobs[next++] });
    };
    for (const k of kids) {
      k.on('message', (m: { i: number; r: R }) => {
        out[m.i] = m.r;
        if (++done === jobs.length) {
          stop();
          resolve(out);
        } else feed(k);
      });
      k.on('error', reject);
      k.on('exit', (code) => {
        if (code && done < jobs.length) {
          stop();
          reject(new Error(`Tiến trình mô phỏng thoát với mã ${code}`));
        }
      });
      feed(k);
    }
  });
}
