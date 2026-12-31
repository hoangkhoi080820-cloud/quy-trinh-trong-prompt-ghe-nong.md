import { LiveMatch } from '../../ai/live';
import { assistantChoice } from '../../ai/assistant';
import { clubById } from '../../data/clubs';
import { Commentator, type Line } from '../../data/commentary';
import { B } from '../../engine/balance';
import type { Command, LoggedCommand, MatchSetup, Side } from '../../engine/types';
import { kitsFor, type Kit } from '../../render/color';
import { capture, Recorder, type Frame } from '../../render/frames';
import { PitchView, type View } from '../../render/pitch';
import { crowdSwell, goalSound, startCrowd, stopCrowd, thud, whistle } from '../audio';

export type Mode = 'paused' | 'playing' | 'decision' | 'halftime' | 'goal' | 'replay' | 'done';

const REPLAY_TICKS = 40; // 4 giây
const COUNTDOWN = 10;

/**
 * Vòng lặp trận đấu phía giao diện: gọi engine theo bước cố định, nội suy khi vẽ,
 * và báo cho React khi có gì cần hiển thị lại. React không chạy theo từng khung hình.
 */
export class MatchController {
  readonly live: LiveMatch;
  readonly kits: [Kit, Kit];
  readonly human: Side | null;
  mode: Mode = 'paused';
  speed: 1 | 2 | 4 = 1;
  lines: Line[] = [];
  goal: { side: Side; scorer: string; minute: string; score: [number, number] } | null = null;
  countdown: number | null = null; // giây còn lại
  useCountdown = false;
  version = 0;
  onSave: ((log: readonly LoggedCommand[], tick: number) => void) | null = null;

  private view: PitchView | null = null;
  private prev: Frame;
  private cur: Frame;
  private rec = new Recorder();
  private clip: Frame[] = [];
  private acc = 0;
  private timer = 0;
  private raf = 0;
  private last = 0;
  private seen = 0;
  private sinceNotify = 0;
  private sinceSave = 0;
  private listeners = new Set<() => void>();
  private talk: Commentator;
  private calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  private deferred: Mode | null = null; // chế độ chờ sau màn ăn mừng

  constructor(setup: MatchSetup, resume?: { log: readonly LoggedCommand[]; tick: number }) {
    this.live = resume ? LiveMatch.restore(setup, resume.log, resume.tick) : new LiveMatch(setup);
    this.human = setup.human;
    const [h, a] = setup.sheets.map((x) => clubById(x.clubId));
    this.kits = kitsFor(h!.colors, a!.colors);
    this.talk = new Commentator(setup.seed, setup.players, setup.names);
    this.cur = this.prev = capture(this.live.state);
    this.readEvents(false);
    if (this.live.done) this.mode = 'done';
    else if (this.live.state.pending) this.mode = 'decision';
  }

  subscribe = (f: () => void): (() => void) => {
    this.listeners.add(f);
    return () => this.listeners.delete(f);
  };
  getVersion = (): number => this.version;
  private notify(): void {
    this.version++;
    this.sinceNotify = 0;
    this.listeners.forEach((f) => f());
  }

  /* ---------------- Vòng đời ---------------- */

  attach(canvas: HTMLCanvasElement): void {
    const s = this.live.state;
    const players = s.setup.players;
    this.view = new PitchView(canvas, {
      kits: this.kits, up: this.human ?? 0,
      numbers: Object.fromEntries(Object.values(players).map((p) => [p.id, p.number])),
      names: Object.fromEntries(Object.values(players).map((p) => [p.id, p.short])),
      keepers: new Set(Object.values(players).filter((p) => p.pos === 'TM').map((p) => p.id)),
    });
    this.last = performance.now();
    const loop = (t: number) => {
      this.raf = requestAnimationFrame(loop);
      this.frame(t);
    };
    this.raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', this.onHide);
    window.addEventListener('pagehide', this.saveNow);
  }

  detach(): void {
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onHide);
    window.removeEventListener('pagehide', this.saveNow);
    this.saveNow();
    stopCrowd();
    this.view = null;
  }

  resize(w: number, h: number, view: View): void {
    if (!this.view || w < 10 || h < 10) return;
    this.view.resize(w, h, window.devicePixelRatio || 1, view);
    this.view.snapCamera(this.cur);
    this.view.draw(this.prev, this.cur, 1, 1);
  }

  private onHide = (): void => {
    if (!document.hidden) return;
    if (this.mode === 'playing') this.pause();
    this.saveNow();
  };

  saveNow = (): void => {
    this.sinceSave = 0;
    this.onSave?.(this.live.log, this.live.state.tick);
  };

  /* ---------------- Điều khiển ---------------- */

  play(): void {
    if (this.mode !== 'paused' && this.mode !== 'halftime') return;
    this.mode = 'playing';
    startCrowd();
    if (this.live.state.tick === 0 || this.live.state.events.at(-1)?.type === 'secondhalf') whistle(1);
    this.notify();
  }

  pause(): void {
    if (this.mode !== 'playing') return;
    this.mode = 'paused';
    this.notify();
  }

  toggle(): void {
    if (this.mode === 'playing') this.pause();
    else if (this.mode === 'replay' || this.mode === 'goal') this.skip();
    else this.play();
  }

  setSpeed(v: 1 | 2 | 4): void {
    this.speed = v;
    this.notify();
  }

  /** Bỏ qua màn ăn mừng hoặc chiếu lại. */
  skip(): void {
    if (this.mode !== 'goal' && this.mode !== 'replay') return;
    this.goal = null;
    this.mode = this.deferred ?? 'playing';
    this.deferred = null;
    this.rec.clear();
    this.view?.snapCamera(this.cur);
    this.notify();
  }

  command(cmd: Command): boolean {
    const ok = this.live.command(cmd);
    if (ok) {
      if (cmd.t === 'order') thud();
      this.cur = capture(this.live.state);
      this.readEvents(true);
      this.saveNow();
      this.notify();
    }
    return ok;
  }

  choose(i: number, auto = false): void {
    if (this.mode !== 'decision' || this.human === null) return;
    if (!this.command({ t: 'decide', side: this.human, choice: i, auto })) return;
    thud();
    this.countdown = null;
    this.mode = 'playing';
    startCrowd();
    this.notify();
  }

  /** Đá nhanh đến hết trận: cùng engine, chỉ là không vẽ. */
  finishNow(): void {
    if (this.live.done) return;
    this.goal = null;
    this.deferred = null;
    this.countdown = null;
    this.live.finish();
    this.cur = this.prev = capture(this.live.state);
    this.readEvents(false);
    this.mode = 'done';
    this.saveNow();
    whistle(3);
    this.notify();
  }

  /* ---------------- Mỗi khung hình ---------------- */

  private frame(t: number): void {
    const dt = Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    this.sinceNotify += dt;
    this.sinceSave += dt;
    let shake = 0;

    if (this.mode === 'playing') {
      this.acc += dt * this.speed;
      while (this.acc >= B.dt && this.mode === 'playing') {
        this.acc -= B.dt;
        this.tick();
      }
      if (this.mode !== 'playing') this.acc = 0;
      if (this.sinceNotify > 0.25) this.notify();
      if (this.sinceSave > 5) this.saveNow();
    } else if (this.mode === 'goal') {
      this.timer -= dt;
      if (!this.calm.matches) shake = Math.max(0, this.timer - 1.1) * 1.4;
      if (this.timer <= 0) this.startReplay();
    } else if (this.mode === 'replay') {
      this.timer += dt / B.dt;
      const i = Math.floor(this.timer);
      if (i >= this.clip.length - 1) this.skip();
      else {
        this.view?.draw(this.clip[i]!, this.clip[i + 1]!, this.timer - i, dt);
        return;
      }
    } else if (this.mode === 'decision' && this.countdown !== null) {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      if (this.countdown <= 0) this.choose(assistantChoice(this.live.state, this.human!), true);
      else if (Math.ceil(this.countdown) !== before) this.notify();
    }
    const k = this.mode === 'playing' ? this.acc / B.dt : 1;
    this.view?.draw(this.prev, this.cur, k, dt * (this.mode === 'playing' ? Math.sqrt(this.speed) : 1), shake ? { shake } : {});
  }

  private tick(): void {
    this.live.advance();
    this.prev = this.cur;
    this.cur = capture(this.live.state);
    this.rec.push(this.cur);
    this.readEvents(true);
    const s = this.live.state;
    let next: Mode | null = null;
    if (this.live.done) {
      next = 'done';
      whistle(3);
      this.saveNow();
    } else if (s.pending) {
      next = 'decision';
      this.countdown = this.useCountdown ? COUNTDOWN : null;
      thud();
      this.saveNow();
    }
    if (next) {
      if (this.mode === 'goal') this.deferred = next;
      else {
        this.mode = next;
        this.prev = this.cur;
      }
      this.notify();
    }
  }

  private startReplay(): void {
    this.clip = this.rec.clip().slice(-REPLAY_TICKS - 1);
    if (this.calm.matches || this.speed === 4 || this.clip.length < 12) {
      this.skip();
      return;
    }
    this.mode = 'replay';
    this.timer = 0;
    this.view?.snapCamera(this.clip[0]!);
    this.notify();
  }

  /** Đọc các sự kiện mới: bình luận, âm thanh, ăn mừng. `loud` = false khi dựng lại hoặc đá nhanh. */
  private readEvents(loud: boolean): void {
    const s = this.live.state;
    const score: [number, number] = [s.teams[0].stats.goals, s.teams[1].stats.goals];
    let any = false;
    for (; this.seen < s.events.length; this.seen++) {
      const e = s.events[this.seen]!;
      const line = this.talk.tell(e, score);
      if (line) {
        this.lines.unshift(line);
        any = true;
      }
      if (!loud) continue;
      switch (e.type) {
        case 'goal':
          this.goal = { side: e.side, scorer: e.player!, minute: e.minute, score: e.score! };
          this.mode = 'goal';
          this.timer = 1.5;
          goalSound(this.human === null || e.side === this.human);
          break;
        case 'save': case 'post': case 'bigmiss': case 'block':
          crowdSwell(0.28, 1.6);
          break;
        case 'penalty': case 'red': case 'secondyellow':
          whistle(2);
          break;
        case 'halftime':
          whistle(2);
          this.mode = 'halftime';
          break;
        case 'foul': case 'offside':
          whistle(1);
          break;
        default:
      }
    }
    if (any) this.notify();
  }
}
