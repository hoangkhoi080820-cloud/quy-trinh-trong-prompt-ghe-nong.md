import { clubById } from '../data/clubs';
import { applyCommand, createMatch, step } from '../engine/match';
import type { Command, LoggedCommand, MatchSetup, MatchState, Side } from '../engine/types';
import { assistantChoice } from './assistant';
import { reviewMatch, subsFor } from './review';

const REVIEW_EVERY = 600; // giây trận: 10 phút

/**
 * Một trận đấu trọn vẹn = engine + HLV AI + nhật ký lệnh của người chơi.
 * Xem trực tiếp và mô phỏng nhanh đều gọi `advance()`; khác nhau duy nhất ở chỗ có vẽ hay không.
 * Seed + nhật ký đủ để dựng lại đúng trận đang dở.
 */
export class LiveMatch {
  readonly state: MatchState;
  readonly log: LoggedCommand[] = [];
  private nextReview = REVIEW_EVERY;

  constructor(readonly setup: MatchSetup) {
    this.state = createMatch(setup);
  }

  static restore(setup: MatchSetup, log: readonly LoggedCommand[], tick: number): LiveMatch {
    const m = new LiveMatch(setup);
    let i = 0;
    const feed = () => {
      while (i < log.length && log[i]!.tick <= m.state.tick) m.command(log[i++]!.cmd);
    };
    for (;;) {
      feed();
      if (m.state.tick >= tick || m.done || m.state.pending) break;
      m.advance();
    }
    return m;
  }

  get done(): boolean {
    return this.state.phase === 'full';
  }

  /** Lệnh của người chơi (hoặc của trợ lý thay mặt người chơi). */
  command(cmd: Command): boolean {
    const tick = this.state.tick;
    const ok = applyCommand(this.state, cmd);
    if (ok) this.log.push({ tick, cmd });
    return ok;
  }

  /** Chạy một bước rồi cho HLV AI đánh giá khi tới mốc 10 phút. */
  advance(): void {
    const s = this.state;
    if (this.done || s.pending) return;
    step(s);
    if (s.clock >= this.nextReview && s.phase !== 'full') {
      this.nextReview += REVIEW_EVERY;
      for (const side of [0, 1] as Side[]) {
        if (s.setup.human === side) continue;
        for (const c of reviewMatch(s, side, clubById(s.teams[side].clubId))) applyCommand(s, c);
      }
    }
  }

  /** Trợ lý thay người chơi: quyết các thẻ tình huống và thay người kiệt sức, giữ nguyên chiến thuật. */
  assist(): void {
    const s = this.state;
    const side = s.setup.human;
    if (side === null) return;
    if (s.pending) this.command({ t: 'decide', side, choice: assistantChoice(s, side), auto: true });
    else if (s.tick % 80 === 0 && s.clock > 3240) {
      const diff = s.teams[side].stats.goals - s.teams[side === 0 ? 1 : 0].stats.goals;
      for (const c of subsFor(s, side, { short: s.setup.names[side] }, diff, s.clock / 60, 1)) this.command(c);
    }
  }

  /** Đá nhanh đến hết trận. */
  finish(): MatchState {
    for (let guard = 0; !this.done; guard++) {
      if (guard > 8000) throw new Error('Trận đấu không kết thúc');
      this.assist();
      this.advance();
    }
    return this.state;
  }
}
