import type { AttrKey, Pos } from '../engine/types';

export const POS_NAME: Record<Pos, string> = {
  TM: 'Thủ môn',
  TRV: 'Trung vệ',
  HVT: 'Hậu vệ trái',
  HVP: 'Hậu vệ phải',
  TVP: 'Tiền vệ phòng ngự',
  TVG: 'Tiền vệ trung tâm',
  TVC: 'Tiền vệ công',
  CT: 'Chạy cánh trái',
  CP: 'Chạy cánh phải',
  TD: 'Tiền đạo',
};

/** Mã viết trên danh sách và sân xếp đội hình. */
export const POS_CODE: Record<Pos, string> = {
  TM: 'TM', TRV: 'TrV', HVT: 'HVT', HVP: 'HVP', TVP: 'TVP', TVG: 'TVG', TVC: 'TVC', CT: 'CT', CP: 'CP', TD: 'TĐ',
};

export const ATTR_NAME: Record<AttrKey, string> = {
  pace: 'Tốc độ',
  shoot: 'Dứt điểm',
  pass: 'Chuyền',
  dribble: 'Rê bóng',
  defend: 'Phòng ngự',
  physical: 'Thể chất',
  keeping: 'Bắt bóng',
};
export const OUTFIELD_ATTRS: AttrKey[] = ['pace', 'shoot', 'pass', 'dribble', 'defend', 'physical'];
