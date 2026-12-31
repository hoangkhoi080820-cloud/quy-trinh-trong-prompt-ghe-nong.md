import type { Club } from '../engine/types';

/** 10 CLB hư cấu. Tên, màu, huy hiệu, sân và HLV đều tự đặt. */
export const CLUBS: Club[] = [
  {
    id: 'bns', name: 'Bến Nghé Sài Gòn', short: 'Bến Nghé', code: 'BNS', province: 'TP. Hồ Chí Minh',
    stadium: 'Sân Cầu Mống', capacity: 24000, coach: 'Lương Triệu Vĩ', colors: ['#D3222A', '#FFFFFF'],
    crest: { shape: 'khien', icon: 'thuyen' }, rating: 72, difficulty: 'Dễ',
    intro: 'Đội giàu nhất giải. Vô địch là chuyện bình thường, về nhì là có họp.',
    style: {
      label: 'Tấn công phủ đầu', desc: 'Dâng cao, chuyền nhanh, thích kết liễu trận đấu trong hiệp một.',
      tactics: { formation: '4-3-3', mentality: 2, pressing: 1, tempo: 1 },
      formations: ['4-3-3', '4-2-3-1'], bias: { risk: 0.12, shoot: 0.1 }, boldness: 0.7,
    },
  },
  {
    id: 'pch', name: 'Phố Cổ Hà Nội', short: 'Phố Cổ', code: 'PCH', province: 'Hà Nội',
    stadium: 'Sân Ô Đông Mác', capacity: 21000, coach: 'Vũ Đình Khoát', colors: ['#F2B21B', '#3B1F14'],
    crest: { shape: 'tron', icon: 'mai' }, rating: 71, difficulty: 'Dễ',
    intro: 'Chơi bóng như bày mâm cỗ: đủ món, đúng lớp, không vội.',
    style: {
      label: 'Kiểm soát bóng', desc: 'Giữ bóng kiên nhẫn, chờ khe hở rồi mới tăng tốc.',
      tactics: { formation: '4-2-3-1', mentality: 1, pressing: 1, tempo: 0 },
      formations: ['4-2-3-1', '4-3-3'], bias: { risk: -0.1, long: -0.2 }, boldness: 0.4,
    },
  },
  {
    id: 'hhl', name: 'Hải Âu Hạ Long', short: 'Hải Âu', code: 'HHL', province: 'Quảng Ninh',
    stadium: 'Sân Bãi Cháy', capacity: 16000, coach: 'Đoàn Hải Triều', colors: ['#1467B3', '#FFFFFF'],
    crest: { shape: 'lucgiac', icon: 'haiau' }, rating: 69, difficulty: 'Dễ',
    intro: 'Hai cánh sải rộng, bóng bổng như gió biển.',
    style: {
      label: 'Đánh biên và tạt', desc: 'Kéo giãn đối thủ sang hai cánh rồi treo bóng vào vòng cấm.',
      tactics: { formation: '4-4-2', mentality: 1, pressing: 1, tempo: 1 },
      formations: ['4-4-2', '4-3-3'], bias: { cross: 0.35, width: 0.05 }, boldness: 0.5,
    },
  },
  {
    id: 'cdh', name: 'Cố Đô Huế', short: 'Cố Đô', code: 'CDH', province: 'Huế',
    stadium: 'Sân Vọng Cảnh', capacity: 15000, coach: 'Tôn Thất Miên', colors: ['#5B2A86', '#F4C542'],
    crest: { shape: 'khien', icon: 'vuongmien' }, rating: 67, difficulty: 'Vừa',
    intro: 'Đá điềm đạm, thua cũng thua cho đẹp. Khán giả thì muốn thắng hơn.',
    style: {
      label: 'Ba trung vệ, giữ nhịp', desc: 'Hàng thủ ba người chắc chắn, đông quân ở giữa sân.',
      tactics: { formation: '3-5-2', mentality: 1, pressing: 0, tempo: 1 },
      formations: ['3-5-2', '5-3-2'], bias: { dribble: 0.1 }, boldness: 0.35,
    },
  },
  {
    id: 'tdt', name: 'Trung Du Thái Nguyên', short: 'Trung Du', code: 'TDT', province: 'Thái Nguyên',
    stadium: 'Sân Đồi Chè', capacity: 14000, coach: 'Hoàng Sỹ Lực', colors: ['#1E7A46', '#F6F1D3'],
    crest: { shape: 'thoi', icon: 'che' }, rating: 66, difficulty: 'Vừa',
    intro: 'Chạy không biết mệt, ít nhất là tới phút 70.',
    style: {
      label: 'Pressing tầm cao', desc: 'Áp sát ngay khi mất bóng, đánh đổi bằng thể lực cuối trận.',
      tactics: { formation: '4-3-3', mentality: 1, pressing: 2, tempo: 1 },
      formations: ['4-3-3', '4-4-2'], bias: { aggression: 0.12 }, boldness: 0.75,
    },
  },
  {
    id: 'ddl', name: 'Đại Ngàn Đắk Lắk', short: 'Đại Ngàn', code: 'DDL', province: 'Đắk Lắk',
    stadium: 'Sân Buôn Trấp', capacity: 13000, coach: 'Y Bhăn Êban', colors: ['#6B3A1E', '#F08A24'],
    crest: { shape: 'tron', icon: 'voi' }, rating: 65, difficulty: 'Vừa',
    intro: 'To, khỏe và phản công như voi xuống dốc.',
    style: {
      label: 'Phản công trực diện', desc: 'Nhường bóng, đoạt bóng rồi phóng thẳng lên phía trước.',
      tactics: { formation: '4-4-2', mentality: 0, pressing: 1, tempo: 2 },
      formations: ['4-4-2', '5-3-2'], bias: { long: 0.25 }, boldness: 0.5,
    },
  },
  {
    id: 'cnc', name: 'Chợ Nổi Cần Thơ', short: 'Chợ Nổi', code: 'CNC', province: 'Cần Thơ',
    stadium: 'Sân Cái Răng', capacity: 15000, coach: 'Huỳnh Tấn Phước', colors: ['#EE6A1F', '#0F3D4C'],
    crest: { shape: 'lucgiac', icon: 'cheo' }, rating: 64, difficulty: 'Vừa',
    intro: 'Đá phóng khoáng kiểu miền Tây: ghi ba bàn, thủng lưới ba bàn, vui là được.',
    style: {
      label: 'Phóng khoáng, rê dắt', desc: 'Nhiều pha đi bóng cá nhân, trận nào cũng có bàn thắng.',
      tactics: { formation: '4-2-3-1', mentality: 2, pressing: 0, tempo: 1 },
      formations: ['4-2-3-1', '4-4-2'], bias: { dribble: 0.3 }, boldness: 0.85,
    },
  },
  {
    id: 'dqd', name: 'Dã Quỳ Đà Lạt', short: 'Dã Quỳ', code: 'DQD', province: 'Lâm Đồng',
    stadium: 'Sân Đồi Cù Mới', capacity: 11000, coach: 'Phan Bảo Lâm', colors: ['#F7D117', '#1C4B35'],
    crest: { shape: 'co', icon: 'hoa' }, rating: 62, difficulty: 'Khó',
    intro: 'Lò đào tạo trẻ mộng mơ. Đá hay mười lăm phút đầu mỗi hiệp.',
    style: {
      label: 'Trẻ và nhanh', desc: 'Nhịp độ cao, nhiều pha chạy chỗ sau lưng hàng thủ.',
      tactics: { formation: '4-3-3', mentality: 1, pressing: 1, tempo: 2 },
      formations: ['4-3-3', '4-2-3-1'], bias: { risk: 0.15 }, boldness: 0.6,
    },
  },
  {
    id: 'msp', name: 'Mây Trắng Sa Pa', short: 'Mây Trắng', code: 'MSP', province: 'Lào Cai',
    stadium: 'Sân Ô Quy Hồ', capacity: 9000, coach: 'Giàng A Chính', colors: ['#24306E', '#EF5DA8'],
    crest: { shape: 'thoi', icon: 'nui' }, rating: 61, difficulty: 'Khó',
    intro: 'Sân nhà ở lưng chừng mây. Khách leo dốc xong đã hết hơi.',
    style: {
      label: 'Bóng dài, tì đè', desc: 'Phất bóng cho hai tiền đạo khỏe, tranh chấp quyết liệt.',
      tactics: { formation: '3-5-2', mentality: 1, pressing: 1, tempo: 1 },
      formations: ['3-5-2', '4-4-2'], bias: { long: 0.35, aggression: 0.1 }, boldness: 0.45,
    },
  },
  {
    id: 'dmc', name: 'Đất Mũi Cà Mau', short: 'Đất Mũi', code: 'DMC', province: 'Cà Mau',
    stadium: 'Sân Rạch Tàu', capacity: 10000, coach: 'Dương Út Mười', colors: ['#0B6E6E', '#FFFFFF'],
    crest: { shape: 'khien', icon: 'duoc' }, rating: 60, difficulty: 'Khó',
    intro: 'Bám đất như rễ đước. Trụ hạng ở đây được tính như vô địch.',
    style: {
      label: 'Phòng ngự khu vực', desc: 'Năm hậu vệ, lùi sâu, chờ một cơ hội duy nhất.',
      tactics: { formation: '5-3-2', mentality: 0, pressing: 0, tempo: 1 },
      formations: ['5-3-2', '4-4-2'], bias: { marking: 0.08 }, boldness: 0.3,
    },
  },
];

export const CLUB_IDS = CLUBS.map((c) => c.id);
const BY_ID = new Map(CLUBS.map((c) => [c.id, c]));

export function clubById(id: string): Club {
  const c = BY_ID.get(id);
  if (!c) throw new Error(`Không có CLB ${id}`);
  return c;
}
