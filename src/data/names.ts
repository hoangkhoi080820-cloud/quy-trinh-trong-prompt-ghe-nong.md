import { pick, rand, type Rng } from '../engine/rng';

const HO = [
  'Nguyễn', 'Nguyễn', 'Nguyễn', 'Trần', 'Trần', 'Lê', 'Lê', 'Phạm', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ',
  'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Đinh', 'Lâm', 'Trịnh', 'Mai', 'Tạ', 'Cao', 'Châu', 'Tô', 'Quách',
  'Kiều', 'Thái', 'Lưu', 'La', 'Từ', 'Khổng', 'Nghiêm', 'Phùng', 'Đoàn', 'Tăng',
];
const DEM = [
  'Văn', 'Hữu', 'Đức', 'Minh', 'Quốc', 'Gia', 'Công', 'Thành', 'Xuân', 'Ngọc', 'Bá', 'Đình', 'Trọng', 'Anh', 'Thanh',
  'Hoài', 'Nhật', 'Duy', 'Khắc', 'Viết', 'Phúc', 'Trung', 'Thế', 'Tấn', 'Chí', 'Mạnh', 'Hải', 'Sỹ', 'Việt', 'Kim',
];
const TEN = [
  'An', 'Bách', 'Bảo', 'Bằng', 'Bình', 'Cảnh', 'Chiến', 'Chương', 'Cường', 'Danh', 'Dũng', 'Duy', 'Đại', 'Đạt',
  'Điền', 'Đông', 'Giang', 'Hà', 'Hào', 'Hiển', 'Hiệp', 'Hoàn', 'Huân', 'Hưng', 'Kha', 'Khải', 'Khang', 'Khánh',
  'Khoa', 'Khôi', 'Kiên', 'Kiệt', 'Lâm', 'Lân', 'Liêm', 'Lộc', 'Luân', 'Lực', 'Mẫn', 'Nam', 'Nghĩa', 'Nguyên',
  'Nhân', 'Nhật', 'Ninh', 'Phát', 'Phong', 'Phú', 'Phước', 'Quân', 'Quý', 'Quyền', 'Sang', 'Sáng', 'Sơn', 'Tài',
  'Tân', 'Thái', 'Thắng', 'Thiện', 'Thịnh', 'Thông', 'Thuận', 'Tiến', 'Tín', 'Toàn', 'Trí', 'Triết', 'Trung',
  'Tuấn', 'Tùng', 'Uy', 'Việt', 'Vinh', 'Vũ', 'Vượng', 'Vỹ', 'Ý',
];

/** Tên trùng cầu thủ, HLV nổi tiếng ngoài đời: không dùng. */
const REAL = new Set([
  'Nguyễn Quang Hải', 'Nguyễn Công Phượng', 'Nguyễn Văn Toàn', 'Nguyễn Tuấn Anh', 'Nguyễn Hoàng Đức',
  'Nguyễn Tiến Linh', 'Nguyễn Văn Quyết', 'Phạm Đức Huy', 'Đỗ Hùng Dũng', 'Đỗ Duy Mạnh', 'Trần Đình Trọng',
  'Quế Ngọc Hải', 'Bùi Tiến Dũng', 'Đặng Văn Lâm', 'Vũ Văn Thanh', 'Phan Văn Đức', 'Hà Đức Chinh', 'Phạm Tuấn Hải',
  'Nguyễn Thành Chung', 'Bùi Hoàng Việt Anh', 'Nguyễn Phong Hồng Duy', 'Lương Xuân Trường', 'Lê Công Vinh',
  'Phạm Thành Lương', 'Nguyễn Minh Phương', 'Lê Huỳnh Đức', 'Nguyễn Hồng Sơn', 'Trần Minh Vương', 'Nguyễn Trọng Hoàng',
  'Hồ Tấn Tài', 'Nguyễn Văn Trường', 'Nguyễn Đình Bắc', 'Khuất Văn Khang', 'Nguyễn Thái Sơn', 'Phan Tuấn Tài',
  'Trần Nguyên Mạnh', 'Nguyễn Anh Đức', 'Nguyễn Trọng Hùng', 'Lê Văn Đô', 'Nguyễn Thanh Bình', 'Nguyễn Thanh Nhàn',
  'Vũ Minh Tuấn', 'Lê Tấn Tài', 'Nguyễn Vũ Phong', 'Phan Thanh Bình', 'Phạm Văn Quyến', 'Lê Quốc Vượng',
  'Đinh Thanh Trung', 'Nguyễn Hải Huy', 'Lê Phạm Thành Long', 'Nguyễn Đức Chiến', 'Trương Tiến Anh', 'Lê Văn Xuân',
  'Nguyễn Văn Việt', 'Nguyễn Văn Tùng', 'Lê Minh Bình', 'Vũ Tiến Long', 'Nguyễn Hai Long', 'Nguyễn Xuân Son',
  'Châu Ngọc Quang', 'Triệu Việt Hưng', 'Võ Minh Trọng', 'Phạm Xuân Mạnh', 'Nguyễn Filip', 'Trần Bảo Toàn',
  'Nguyễn Trung Kiên', 'Lê Trung Kiên', 'Nguyễn Quốc Việt', 'Nguyễn Minh Vương', 'Trần Quang Thịnh', 'Lê Văn Sơn',
]);

export function makeName(rng: Rng, taken: Set<string>): { name: string; short: string } {
  for (;;) {
    const ho = pick(rng, HO);
    const dem = pick(rng, DEM);
    const ten = pick(rng, TEN);
    if (dem === ten) continue;
    const dem2 = rand(rng) < 0.12 ? pick(rng, DEM) : '';
    if (dem2 && (dem2 === dem || dem2 === ten)) continue;
    const name = [ho, dem2, dem, ten].filter(Boolean).join(' ');
    const short = `${dem} ${ten}`;
    if (REAL.has(name) || taken.has(name) || taken.has(short)) continue;
    taken.add(name);
    taken.add(short);
    return { name, short };
  }
}
