import type { FormationId, Level, Params, Pos, SetPieceMode } from './types';

/** Khoảng [nhỏ nhất, lớn nhất], tính cả hai đầu. */
export type Khoang = [number, number];

/** Cách tìm cầu thủ liên quan. Không tìm được thì tình huống không xuất hiện. */
export type LuatCauThu =
  | 'hauVeTheVang' // hậu vệ của ta đang có thẻ vàng, đối đầu cầu thủ chạy nhanh
  | 'tienDaoIm' // chân sút của ta đã sút nhiều mà chưa ghi bàn
  | 'nguoiGhiBan' // người của ta đã ghi bàn, vẫn trên sân
  | 'metNhat' // cầu thủ ngoài thủ môn xuống sức nhất
  | 'ngoiSaoMet' // một trong 3 người giỏi nhất, đã xuống sức
  | 'ngoiSaoDoiThu' // cầu thủ tấn công nguy hiểm nhất bên kia
  | 'chayCanh' // cầu thủ chạy cánh nhanh nhất của ta
  | 'tienVeTru'; // tiền vệ phòng ngự hoặc trung tâm của ta

export type SuKien = 'phatDen' | 'daPhatGan' | 'phatGoc' | 'theDoMinh' | 'theDoDoiThu' | 'doiThuDoiSoDo';

/** Mọi trường đều không bắt buộc; ghi trường nào thì phải thoả trường đó. */
export interface DieuKien {
  phut?: Khoang;
  hieuSo?: Khoang; // bàn của ta trừ bàn đối thủ
  suKien?: SuKien;
  vuaThungLuoi?: number; // đã thủng lưới trong ngần này phút
  vuaGhiBan?: number;
  san?: 'nha' | 'khach';
  chenhXg?: Khoang; // xG của ta trừ xG đối thủ
  kiemSoat?: Khoang; // % thời gian có bóng của ta
  theVang?: Khoang; // số thẻ vàng của ta
  theLucTB?: Khoang; // thể lực trung bình đội ta
  conQuyenThay?: number;
  cuuThuaDoiThu?: number; // thủ môn đối phương đã cứu ít nhất
  tatDoiThu?: number; // đối thủ đã tạt ít nhất
  doiThu?: { mentality?: Level[]; pressing?: Level[]; formation?: FormationId[] };
  minh?: { mentality?: Level[]; pressing?: Level[]; formation?: FormationId[] };
  chuThe?: LuatCauThu;
}

export type TacDong =
  | { loai: 'thongSo'; giaTri: Partial<Params> } // cộng vào thông số đội trong thời hạn
  | { loai: 'chienThuat'; mentality?: Level; pressing?: Level; tempo?: Level } // đổi hẳn, không tự hết
  | { loai: 'soDo'; ve: FormationId | 'doiThu' }
  | { loai: 'thayNguoi'; uuTien?: Pos[] } // thay chủ thể; ưu tiên người dự bị ở các vị trí này
  | { loai: 'nguoiDaPhat'; thu: number }
  | { loai: 'caNhan'; tinhThan?: number; quyetLiet?: number } // chỉ đạo riêng cho chủ thể
  | { loai: 'doiVe'; } // ưu tiên chuyền cho chủ thể
  | { loai: 'kemNguoi' } // cắt người theo kèm đối phương
  | { loai: 'coDinh'; kieu: SetPieceMode }; // cách đá quả phạt sắp tới

export interface PhanHoi {
  banThang: string;
  thungLuoi: string;
  tot: string; // tạo được cơ hội hơn đối thủ
  xau: string;
  thuong: string; // không khác biệt rõ
}

export interface LuaChon {
  nhan: string;
  duoc: string;
  mat: string;
  /** -1 thận trọng, 0 trung tính, 1 mạo hiểm: trợ lý dựa vào đây để chọn thay. */
  huong: -1 | 0 | 1;
  tacDong: TacDong[];
  thoiHan: number; // phút trong trận
  phanHoi: PhanHoi;
}

export interface TinhHuong {
  id: string;
  tieuDe: string;
  moTa: string; // dùng được {minh} {doiThu} {cauThu} {doiPhuong} {phut} {tiSo} {soDo}
  dieuKien: DieuKien;
  /** Độ ưu tiên khi nhiều tình huống cùng phù hợp. */
  trongSo: number;
  /** 'nguoiSutPhatDen': lựa chọn được sinh từ 2–3 cầu thủ sút tốt nhất. */
  luaChon: LuaChon[] | 'nguoiSutPhatDen';
}
