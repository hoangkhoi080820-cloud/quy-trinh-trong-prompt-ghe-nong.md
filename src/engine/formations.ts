import type { FormationId, Pos } from './types';

export interface Slot {
  pos: Pos;
  d: number; // 0 = hàng thủ, 1 = mũi nhọn
  v: number; // 0 = biên trái, 1 = biên phải
}

export const FORMATION_IDS: FormationId[] = ['4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2'];

const s = (pos: Pos, d: number, v: number): Slot => ({ pos, d, v });
const gk = s('TM', 0, 0.5);

export const FORMATIONS: Record<FormationId, Slot[]> = {
  '4-4-2': [
    gk, s('HVT', 0.08, 0.12), s('TRV', 0, 0.37), s('TRV', 0, 0.63), s('HVP', 0.08, 0.88),
    s('CT', 0.55, 0.12), s('TVG', 0.4, 0.38), s('TVG', 0.4, 0.62), s('CP', 0.55, 0.88),
    s('TD', 0.95, 0.4), s('TD', 0.95, 0.6),
  ],
  '4-3-3': [
    gk, s('HVT', 0.08, 0.12), s('TRV', 0, 0.37), s('TRV', 0, 0.63), s('HVP', 0.08, 0.88),
    s('TVP', 0.28, 0.5), s('TVG', 0.48, 0.3), s('TVG', 0.48, 0.7),
    s('CT', 0.86, 0.15), s('TD', 1, 0.5), s('CP', 0.86, 0.85),
  ],
  '4-2-3-1': [
    gk, s('HVT', 0.08, 0.12), s('TRV', 0, 0.37), s('TRV', 0, 0.63), s('HVP', 0.08, 0.88),
    s('TVP', 0.32, 0.38), s('TVG', 0.36, 0.62),
    s('CT', 0.7, 0.14), s('TVC', 0.68, 0.5), s('CP', 0.7, 0.86), s('TD', 1, 0.5),
  ],
  '3-5-2': [
    gk, s('TRV', 0, 0.26), s('TRV', 0, 0.5), s('TRV', 0, 0.74),
    s('HVT', 0.4, 0.08), s('TVG', 0.44, 0.33), s('TVP', 0.3, 0.5), s('TVG', 0.44, 0.67), s('HVP', 0.4, 0.92),
    s('TD', 0.95, 0.4), s('TD', 0.95, 0.6),
  ],
  '5-3-2': [
    gk, s('HVT', 0.12, 0.08), s('TRV', 0, 0.29), s('TRV', 0, 0.5), s('TRV', 0, 0.71), s('HVP', 0.12, 0.92),
    s('TVG', 0.46, 0.3), s('TVP', 0.36, 0.5), s('TVG', 0.46, 0.7),
    s('TD', 0.95, 0.4), s('TD', 0.95, 0.6),
  ],
};
