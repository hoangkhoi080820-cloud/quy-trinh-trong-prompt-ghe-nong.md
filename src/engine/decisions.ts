import type { MatchState, Side } from './types';
export function direct(_s: MatchState): void {}
export function closeDecisions(_s: MatchState, _all = false): void {}
export function resolveDecision(_s: MatchState, _side: Side, _choice: number, _auto: boolean): boolean {
  return false;
}
