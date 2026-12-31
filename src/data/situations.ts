import type { PhanHoi, TinhHuong } from '../engine/situation-types';

const ph = (banThang: string, thungLuoi: string, tot: string, xau: string, thuong: string): PhanHoi => ({ banThang, thungLuoi, tot, xau, thuong });

/**
 * Tình huống quyết định. Thêm tình huống mới chỉ cần thêm một mục ở đây, xem README.md.
 * Chỗ thay tên: {minh} {doiThu} {cauThu} {doiPhuong} {phut} {tiSo} (đội mình trước) {bangDiem} (chủ nhà trước, như bảng tỉ số) {soDo}.
 */
export const SITUATIONS: TinhHuong[] = [
  /* ---------------- Theo sự kiện, ưu tiên cao ---------------- */
  {
    id: 'phat-den', tieuDe: 'Phạt đền!', trongSo: 100,
    moTa: 'Trọng tài chỉ tay vào chấm 11 mét. Cả sân nín thở nhìn về băng ghế: ai sút?',
    dieuKien: { suKien: 'phatDen' },
    luaChon: 'nguoiSutPhatDen',
  },
  {
    id: 'da-phat-gan', tieuDe: 'Đá phạt trước vòng cấm', trongSo: 60,
    moTa: 'Cự ly vừa tầm. {minh} được hưởng quả đá phạt ngay trước vòng cấm {doiThu}.',
    dieuKien: { suKien: 'daPhatGan' },
    luaChon: [
      {
        nhan: 'Sút thẳng', duoc: 'Có thể thành bàn ngay', mat: 'Trượt là mất bóng', huong: 1,
        tacDong: [{ loai: 'coDinh', kieu: 'direct' }], thoiHan: 2,
        phanHoi: ph('Sút thẳng và lưới rung! Bạn đã tin đúng chân sút.', 'Sút thẳng không thành, đối thủ lật lên ghi bàn luôn.', 'Cú sút thẳng buộc thủ môn đối phương phải làm việc.', 'Cú sút thẳng không gây khó, đối thủ có bóng.', 'Cú sút thẳng trôi qua, thế trận chưa đổi.'),
      },
      {
        nhan: 'Treo bóng cho người cao', duoc: 'Đông người đánh đầu trong vòng cấm', mat: 'Trống phía sau nếu bị phá ra', huong: 0,
        tacDong: [{ loai: 'coDinh', kieu: 'crossed' }, { loai: 'thongSo', giaTri: { push: 0.3 } }], thoiHan: 2,
        phanHoi: ph('Bóng treo vào đúng chỗ, bàn thắng từ quả đá phạt bạn chọn!', 'Bóng bị phá ra và khoảng trống phía sau đã phải trả giá.', 'Quả treo bóng tạo được cơ hội dứt điểm.', 'Bóng treo bị phá, đội nhà phải chạy về vất vả.', 'Quả treo bóng bị hàng thủ hóa giải.'),
      },
      {
        nhan: 'Phối hợp ngắn', duoc: 'Giữ được bóng, kéo giãn hàng rào', mat: 'Bỏ lỡ một cú sút trực diện', huong: -1,
        tacDong: [{ loai: 'coDinh', kieu: 'routine' }, { loai: 'thongSo', giaTri: { risk: -0.1, width: 0.06 } }], thoiHan: 3,
        phanHoi: ph('Bài phối hợp ngắn mở toang hàng thủ, bàn thắng rất đẹp!', 'Phối hợp ngắn bị bắt bài, đối thủ phản công thành bàn.', 'Pha phối hợp ngắn mở ra góc sút tốt.', 'Phối hợp rườm rà, bóng về chân đối thủ.', 'Phối hợp ngắn giữ được bóng nhưng chưa có gì hơn.'),
      },
    ],
  },
  {
    id: 'phat-goc-cuoi', tieuDe: 'Phạt góc cuối trận', trongSo: 45,
    moTa: 'Phút {phut}, tỉ số {bangDiem}. {minh} có phạt góc, các trung vệ nhìn về phía bạn chờ hiệu lệnh.',
    dieuKien: { suKien: 'phatGoc', phut: [65, 90], hieuSo: [-2, 0] },
    luaChon: [
      {
        nhan: 'Đưa hết trung vệ lên', duoc: 'Thêm người không chiến', mat: 'Sân nhà gần như bỏ trống', huong: 1,
        tacDong: [{ loai: 'coDinh', kieu: 'bigmen' }, { loai: 'thongSo', giaTri: { push: 0.5, risk: 0.1 } }], thoiHan: 3,
        phanHoi: ph('Dồn người đánh phạt góc và thành bàn. Ghế huấn luyện vỡ òa!', 'Dồn hết lên rồi bị phản công, sân nhà không còn ai.', 'Đông người trong vòng cấm khiến đối thủ luống cuống.', 'Phạt góc bị phá, đội nhà hở sườn ngay sau đó.', 'Phạt góc đông người nhưng bóng không tới đích.'),
      },
      {
        nhan: 'Đá phạt góc ngắn', duoc: 'Giữ bóng, kéo hậu vệ ra', mat: 'Ít người đánh đầu hơn', huong: 0,
        tacDong: [{ loai: 'coDinh', kieu: 'short' }, { loai: 'thongSo', giaTri: { cross: 0.3 } }], thoiHan: 3,
        phanHoi: ph('Phạt góc ngắn, một đường chuyền, và bàn thắng!', 'Phạt góc ngắn mất bóng, đối thủ trừng phạt ngay.', 'Phạt góc ngắn kéo giãn được hàng thủ.', 'Phạt góc ngắn hỏng, bóng về chân đối thủ.', 'Phạt góc ngắn giữ được bóng, chưa có cơ hội rõ.'),
      },
      {
        nhan: 'Đá bình thường, giữ người ở nhà', duoc: 'Không sợ bị phản công', mat: 'Vòng cấm đối phương ít áp lực', huong: -1,
        tacDong: [{ loai: 'coDinh', kieu: 'safe' }, { loai: 'thongSo', giaTri: { line: -3, marking: 0.1 } }], thoiHan: 3,
        phanHoi: ph('Vẫn giữ người ở nhà mà vẫn có bàn từ phạt góc. Quá đẹp!', 'Giữ người ở nhà vẫn không ngăn được bàn thua.', 'Phạt góc an toàn mà vẫn tạo được cơ hội.', 'Ít người trong vòng cấm, phạt góc bị phá dễ dàng.', 'Phạt góc trôi qua, hàng thủ vẫn vững.'),
      },
    ],
  },
  {
    id: 'the-do-minh', tieuDe: 'Mất người!', trongSo: 80,
    moTa: '{minh} chỉ còn mười người trên sân. Phút {phut}, tỉ số {bangDiem}. Phải sắp xếp lại ngay.',
    dieuKien: { suKien: 'theDoMinh', phut: [1, 86] },
    luaChon: [
      {
        nhan: 'Lùi thành hai lớp', duoc: 'Lấp kín khoảng trống', mat: 'Gần như bỏ tấn công', huong: -1,
        tacDong: [{ loai: 'chienThuat', mentality: 0 }, { loai: 'thongSo', giaTri: { line: -4, marking: 0.2, push: -0.3, waste: 0.3 } }], thoiHan: 20,
        phanHoi: ph('Mười người lùi sâu vẫn chớp được một bàn!', 'Lùi sâu với mười người, cuối cùng vẫn thủng lưới.', 'Mười người giữ thế trận tốt hơn mong đợi.', 'Mười người bị dồn ép nghẹt thở.', 'Hai lớp phòng ngự đứng vững với mười người.'),
      },
      {
        nhan: 'Giữ thế trận, giảm nhịp', duoc: 'Còn sức cho cuối trận', mat: 'Đối thủ có thời gian lên bóng', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: -0.3, risk: -0.15, press: -0.2 } }], thoiHan: 20,
        phanHoi: ph('Bình tĩnh với mười người và ghi bàn. Bản lĩnh!', 'Giảm nhịp để đối thủ thong thả tìm ra bàn thắng.', 'Đội nhà cầm nhịp tốt dù thiếu người.', 'Thiếu người lại chơi chậm, đội nhà bị lấn lướt.', 'Trận đấu chậm lại, tạm thời chưa có thiệt hại.'),
      },
      {
        nhan: 'Đá sòng phẳng', duoc: 'Đối thủ chưa kịp quen, có thể bất ngờ', mat: 'Rất tốn sức và hở sau lưng', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { push: 0.35, press: 0.3, line: 4 } }], thoiHan: 12,
        phanHoi: ph('Mười người vẫn lao lên và ghi bàn. Khán đài phát cuồng!', 'Đá sòng phẳng khi thiếu người, cái giá là bàn thua.', 'Mười người chơi như mười hai.', 'Dâng lên khi thiếu người, đối thủ có quá nhiều khoảng trống.', 'Mười người đá đôi công, chưa bên nào vỡ trận.'),
      },
    ],
  },
  {
    id: 'the-do-doi-thu', tieuDe: 'Đối thủ mất người', trongSo: 75,
    moTa: '{doiThu} vừa nhận thẻ đỏ. Cơ hội trước mắt, tỉ số đang là {bangDiem}.',
    dieuKien: { suKien: 'theDoDoiThu', phut: [1, 86] },
    luaChon: [
      {
        nhan: 'Kéo rộng hai biên', duoc: 'Khoét chỗ thiếu người', mat: 'Trung lộ mỏng hơn', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { width: 0.12, cross: 0.45, push: 0.2 } }], thoiHan: 15,
        phanHoi: ph('Kéo rộng sân, đối thủ không đủ người che. Bàn thắng!', 'Kéo rộng quá, trung lộ hở và thủng lưới.', 'Hai biên tràn lên liên tục, đối thủ không kịp bọc.', 'Tạt nhiều mà vô hại, đối thủ còn phản công được.', 'Bóng luân chuyển rộng, đối thủ vẫn trụ được.'),
      },
      {
        nhan: 'Dồn ép ngay lập tức', duoc: 'Đánh khi đối thủ còn rối', mat: 'Tốn sức, dễ dính phản công', huong: 1,
        tacDong: [{ loai: 'chienThuat', mentality: 2 }, { loai: 'thongSo', giaTri: { press: 0.4, tempo: 0.25, push: 0.2 } }], thoiHan: 10,
        phanHoi: ph('Dồn ép đúng lúc đối thủ rối loạn, bàn thắng đến ngay!', 'Hăng quá hóa hở: mười người của họ vẫn ghi bàn.', 'Đối thủ không ra nổi khỏi phần sân nhà.', 'Dồn ép vội vàng, mười người của họ lại nguy hiểm hơn.', 'Áp lực lớn nhưng chưa vỡ được hàng thủ.'),
      },
      {
        nhan: 'Kiên nhẫn chuyền bóng', duoc: 'Bắt đối thủ chạy theo đến mệt', mat: 'Phải chờ lâu mới có cơ hội', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: -0.2, risk: -0.2, line: 4 } }], thoiHan: 18,
        phanHoi: ph('Chuyền qua chuyền lại rồi một nhịp tăng tốc. Bàn thắng!', 'Chuyền mãi rồi mất bóng, bị phạt ngay.', 'Đối thủ chạy theo bóng đến kiệt sức.', 'Chuyền nhiều nhưng cơ hội lại thuộc về đối thủ.', 'Bóng luôn trong chân, khung thành thì vẫn xa.'),
      },
    ],
  },
  {
    id: 'doi-thu-doi-so-do', tieuDe: 'Đối thủ đổi sơ đồ', trongSo: 55,
    moTa: 'Trợ lý chạy tới: "{doiThu} vừa chuyển sang {soDo}!" Bạn phản ứng thế nào?',
    dieuKien: { suKien: 'doiThuDoiSoDo', phut: [15, 86] },
    luaChon: [
      {
        nhan: 'Đổi theo sơ đồ của họ', duoc: 'Mỗi người có một đối thủ để theo', mat: 'Có người phải đá trái sở trường', huong: 0,
        tacDong: [{ loai: 'soDo', ve: 'doiThu' }, { loai: 'thongSo', giaTri: { marking: 0.15 } }], thoiHan: 15,
        phanHoi: ph('Soi gương đúng bài, và chính bạn là người có bàn!', 'Đổi sơ đồ vội, đội hình lệch nhịp và thủng lưới.', 'Đổi sơ đồ kịp thời, ý đồ của đối thủ bị khóa.', 'Cầu thủ chưa quen vai mới, đối thủ hưởng lợi.', 'Hai bên soi gương nhau, thế trận cân bằng.'),
      },
      {
        nhan: 'Giữ nguyên, tin vào bài của mình', duoc: 'Đội hình quen chân, tâm lý vững', mat: 'Có thể bị khai thác điểm mới', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { morale: 0.02, marking: 0.06 } }], thoiHan: 15,
        phanHoi: ph('Bạn không đổi gì cả, và bàn thắng vẫn đến.', 'Giữ nguyên khi đối thủ đã đổi, bàn thua là lời nhắc.', 'Bài cũ vẫn chạy tốt trước sơ đồ mới của họ.', 'Đối thủ tìm ra chỗ hở mà bạn chưa vá.', 'Không ai lay chuyển được ai sau thay đổi này.'),
      },
      {
        nhan: 'Pressing ngay khi họ chưa kịp quen', duoc: 'Có thể đoạt bóng ở gần khung thành họ', mat: 'Tốn sức, hở phía sau', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { press: 0.5, line: 3, aggression: 0.15 } }], thoiHan: 8,
        phanHoi: ph('Pressing lúc họ còn đang xếp chỗ. Đoạt bóng, bàn thắng!', 'Lao lên pressing bị vượt qua, bàn thua lãng xẹt.', 'Pressing khiến sơ đồ mới của họ chưa kịp vào guồng.', 'Pressing hụt hơi, đối thủ thoát ra dễ dàng.', 'Pressing ồn ào một lúc rồi đâu lại vào đấy.'),
      },
    ],
  },

  /* ---------------- Theo tỉ số và thời gian ---------------- */
  {
    id: 'thua-1-phut-70', tieuDe: 'Còn hai mươi phút để gỡ', trongSo: 95,
    moTa: 'Phút {phut}, {minh} đang thua {tiSo}. Khán đài bắt đầu nhìn đồng hồ nhiều hơn nhìn bóng.',
    dieuKien: { phut: [64, 82], hieuSo: [-1, -1] },
    luaChon: [
      {
        nhan: 'Dồn lên', duoc: 'Thêm người trước khung thành', mat: 'Phía sau hở, dễ thua thêm', huong: 1,
        tacDong: [{ loai: 'chienThuat', mentality: 2 }, { loai: 'thongSo', giaTri: { push: 0.45, line: 5, risk: 0.15 } }], thoiHan: 15,
        phanHoi: ph('Dồn lên và gỡ được bàn! Canh bạc của bạn đã thắng.', 'Dồn lên để lại mênh mông phía sau. Thua thêm bàn nữa.', 'Dồn lên tạo ra sức ép thật sự.', 'Dồn lên chỉ làm đối thủ phản công sướng chân.', 'Dồn lên, bóng loanh quanh trước vòng cấm.'),
      },
      {
        nhan: 'Giữ thế trận', duoc: 'Không vỡ đội hình', mat: 'Thời gian đứng về phía đối thủ', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { risk: -0.1, marking: 0.12, morale: 0.015 } }], thoiHan: 15,
        phanHoi: ph('Không nóng vội, và bàn gỡ đến đúng lúc.', 'Giữ thế trận mà vẫn thủng lưới thêm.', 'Bình tĩnh giúp đội nhà có cơ hội rõ hơn.', 'Giữ thế trận trong khi đối thủ lại là bên nguy hiểm hơn.', 'Thế trận vẫn vậy, đồng hồ thì vẫn chạy.'),
      },
      {
        nhan: 'Đánh biên và tạt', duoc: 'Nhiều bóng vào vòng cấm', mat: 'Phụ thuộc vào không chiến', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { cross: 0.65, width: 0.12, push: 0.15 } }], thoiHan: 15,
        phanHoi: ph('Đánh biên, và bàn gỡ đã đến!', 'Mải đánh biên, bị khoét ngược ở giữa và thua thêm.', 'Hai biên hoạt động hết công suất, đối thủ chao đảo.', 'Tạt mãi không trúng ai, đối thủ phản đòn.', 'Bóng tạt vào khá nhiều, chưa quả nào thành bàn.'),
      },
    ],
  },
  {
    id: 'dan-1-phut-80', tieuDe: 'Giữ lấy một bàn', trongSo: 95,
    moTa: 'Phút {phut}, đang dẫn {tiSo}. {doiThu} bắt đầu dâng cả đội hình lên.',
    dieuKien: { phut: [78, 88], hieuSo: [1, 1] },
    luaChon: [
      {
        nhan: 'Câu giờ', duoc: 'Trận đấu vụn ra, đối thủ sốt ruột', mat: 'Mất bóng là lại phải chống đỡ', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { waste: 0.8, line: -3, push: -0.3 } }], thoiHan: 12,
        phanHoi: ph('Đang câu giờ mà lại có bàn. Đối thủ gục hẳn!', 'Câu giờ rồi vẫn thủng lưới. Đau đấy.', 'Câu giờ mà bóng vẫn ở phần sân đối thủ. Khéo!', 'Câu giờ khiến đội nhà bị vây hãm.', 'Từng giây trôi qua đúng ý bạn.'),
      },
      {
        nhan: 'Rình phản công', duoc: 'Sau lưng họ đang trống', mat: 'Nhường bóng, chịu sức ép', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { line: -4, long: 0.4, risk: 0.2, tempo: 0.25 } }], thoiHan: 12,
        phanHoi: ph('Phản công sắc như dao, kết liễu trận đấu!', 'Lùi về rình rập, nhưng họ gỡ trước.', 'Phản công liên tiếp khiến đối thủ phải dè chừng.', 'Lùi hơi sâu, cơ hội phản công thì không thấy.', 'Đối thủ có bóng, đội nhà có vị trí.'),
      },
      {
        nhan: 'Tiếp tục tấn công', duoc: 'Thêm bàn là xong trận', mat: 'Một đường phản công có thể mất điểm', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { push: 0.3, line: 4, press: 0.2 } }], thoiHan: 12,
        phanHoi: ph('Không lùi bước và có thêm bàn. Quá ngạo nghễ!', 'Tham bàn nữa và bị gỡ. Ai cũng sẽ hỏi bạn về lựa chọn này.', 'Tấn công là cách phòng ngự hay nhất lúc này.', 'Tấn công dở dang, đối thủ có khoảng trống.', 'Hai bên ăn miếng trả miếng, tỉ số vẫn giữ.'),
      },
    ],
  },
  {
    id: 'hoa-cuoi-tran', tieuDe: 'Một điểm hay ba điểm', trongSo: 80,
    moTa: 'Phút {phut}, tỉ số {bangDiem}. Một điểm đang trong tay, ba điểm nằm trong tầm với.',
    dieuKien: { phut: [74, 87], hieuSo: [0, 0] },
    luaChon: [
      {
        nhan: 'Đánh cược ba điểm', duoc: 'Nhiều người lên săn bàn', mat: 'Có thể mất luôn một điểm', huong: 1,
        tacDong: [{ loai: 'chienThuat', mentality: 2 }, { loai: 'thongSo', giaTri: { push: 0.3, shoot: 0.25, tempo: 0.2 } }], thoiHan: 14,
        phanHoi: ph('Đánh cược và thắng cược! Bàn thắng quý như vàng.', 'Đánh cược và trắng tay. Một điểm cũng tuột mất.', 'Đội nhà ép sân, bàn thắng như chực chờ.', 'Lao lên nhưng đối thủ mới là bên suýt ghi bàn.', 'Lao lên hết sức, tỉ số chưa nhúc nhích.'),
      },
      {
        nhan: 'Giữ một điểm', duoc: 'Hàng thủ dày, ít rủi ro', mat: 'Khó có bàn thắng', huong: -1,
        tacDong: [{ loai: 'chienThuat', mentality: 0 }, { loai: 'thongSo', giaTri: { marking: 0.15, waste: 0.4, line: -3 } }], thoiHan: 14,
        phanHoi: ph('Định giữ một điểm mà được cả ba. Bóng đá là thế!', 'Co về giữ một điểm, cuối cùng chẳng còn điểm nào.', 'Phòng ngự chắc mà vẫn có cơ hội phản đòn.', 'Co về quá sâu, đội nhà bị dội bom.', 'Hàng thủ kín kẽ, một điểm vẫn ở đó.'),
      },
      {
        nhan: 'Giữ nhịp, chờ sai lầm', duoc: 'Cân bằng công và thủ', mat: 'Phụ thuộc vào đối thủ', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { press: 0.2, risk: -0.08, marking: 0.06 } }], thoiHan: 14,
        phanHoi: ph('Chờ sai lầm, và sai lầm đã đến. Bàn thắng!', 'Chờ sai lầm của họ, ai ngờ sai lầm là của mình.', 'Đối thủ bắt đầu lúng túng vì bị rình.', 'Chờ đợi khiến đối thủ tự tin lên.', 'Hai bên canh chừng nhau từng bước.'),
      },
    ],
  },
  {
    id: 'thung-luoi-som', tieuDe: 'Gáo nước lạnh', trongSo: 44,
    moTa: 'Mới phút {phut} đã bị dẫn {tiSo}. Vài cầu thủ cúi đầu, đội trưởng nhìn về phía bạn.',
    dieuKien: { phut: [6, 34], hieuSo: [-2, -1], vuaThungLuoi: 10 },
    luaChon: [
      {
        nhan: 'Phản đòn ngay', duoc: 'Đánh lúc họ còn đang mừng', mat: 'Dễ thủng thêm khi tâm lý chưa ổn', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { press: 0.4, push: 0.3, tempo: 0.25 } }], thoiHan: 10,
        phanHoi: ph('Đáp trả tức thì! Đúng tinh thần bạn muốn.', 'Nóng vội phản đòn và thủng lưới lần nữa.', 'Đối thủ choáng trước cơn giận của đội nhà.', 'Phản đòn thiếu tính toán, đối thủ càng dễ đá.', 'Đội nhà phản ứng mạnh nhưng chưa có bàn.'),
      },
      {
        nhan: 'Trấn an, làm lại từ đầu', duoc: 'Tâm lý ổn định, lỗi ít đi', mat: 'Nhường thế trận một lúc', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { morale: 0.03, tempo: -0.15, risk: -0.12 } }], thoiHan: 15,
        phanHoi: ph('Bình tĩnh lại và gỡ được bàn. Lời bạn nói có trọng lượng.', 'Đã cố trấn an nhưng hàng thủ vẫn run.', 'Đội nhà bình tĩnh lại và chơi tốt hơn hẳn.', 'Chậm lại, và đối thủ tiếp tục lấn tới.', 'Đội nhà gượng dậy, thế trận dần cân bằng.'),
      },
      {
        nhan: 'Vá hàng thủ trước', duoc: 'Kèm sát hơn, bớt khoảng trống', mat: 'Ít người lên gỡ', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { marking: 0.25, line: -3, push: -0.2 } }], thoiHan: 15,
        phanHoi: ph('Vá xong hàng thủ rồi mới gỡ. Bài bản!', 'Vá chỗ này lại hở chỗ kia. Thua thêm.', 'Hàng thủ kín lại, từ đó đội nhà có cơ hội.', 'Kèm sát nhưng vẫn bị kéo giãn.', 'Hàng thủ đã đứng đúng chỗ hơn.'),
      },
    ],
  },
  {
    id: 'dan-som', tieuDe: 'Khởi đầu như mơ', trongSo: 40,
    moTa: 'Phút {phut}, {minh} đã dẫn {tiSo}. Đối thủ còn đang ngơ ngác.',
    dieuKien: { phut: [6, 36], hieuSo: [1, 2], vuaGhiBan: 10 },
    luaChon: [
      {
        nhan: 'Đánh tiếp khi họ còn choáng', duoc: 'Có thể kết liễu sớm', mat: 'Tốn sức từ đầu trận', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { press: 0.4, tempo: 0.2, push: 0.2 } }], thoiHan: 12,
        phanHoi: ph('Không cho họ thở. Lại thêm một bàn!', 'Mải mê tấn công, để họ gỡ lại quá dễ.', 'Đối thủ quay cuồng trong áp lực.', 'Hăng quá mất khôn, đối thủ có cơ hội liên tiếp.', 'Vẫn lấn lướt, chỉ thiếu bàn nữa.'),
      },
      {
        nhan: 'Lùi lại, giữ bóng', duoc: 'Tiết kiệm sức, làm nguội trận đấu', mat: 'Đối thủ có thời gian gượng dậy', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: -0.3, risk: -0.2, waste: 0.2 } }], thoiHan: 15,
        phanHoi: ph('Giữ bóng nhàn nhã rồi bất ngờ ghi bàn.', 'Làm nguội trận đấu, ai ngờ nguội luôn đội mình.', 'Giữ bóng khôn ngoan, đối thủ chạy theo mệt nghỉ.', 'Lùi lại, và thế trận trôi khỏi tay.', 'Trận đấu nguội xuống đúng như bạn muốn.'),
      },
      {
        nhan: 'Chờ họ dâng lên rồi phản công', duoc: 'Họ buộc phải mở cửa', mat: 'Phải chịu sức ép', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { line: -4, long: 0.35, marking: 0.1 } }], thoiHan: 15,
        phanHoi: ph('Họ dâng lên, bạn phản công, thêm bàn. Đúng kịch bản!', 'Chờ phản công mà bị gỡ trước.', 'Các pha phản công rất có nét.', 'Lùi sâu khiến họ tràn lên thoải mái.', 'Họ cầm bóng, bạn cầm thế trận.'),
      },
    ],
  },
  {
    id: 'dan-2-ban', tieuDe: 'Dẫn hai bàn', trongSo: 55,
    moTa: 'Đang dẫn {tiSo} ở phút {phut}. Mọi thứ trong tầm tay, trừ khi bạn làm hỏng nó.',
    dieuKien: { phut: [50, 80], hieuSo: [2, 5], conQuyenThay: 1, chuThe: 'metNhat' },
    luaChon: [
      {
        nhan: 'Hạ nhịp, dưỡng sức', duoc: 'Cả đội đỡ mệt', mat: 'Đối thủ được chơi bóng', huong: -1,
        tacDong: [{ loai: 'chienThuat', tempo: 0 }, { loai: 'thongSo', giaTri: { press: -0.25, waste: 0.3 } }], thoiHan: 20,
        phanHoi: ph('Đá như đi dạo mà vẫn có thêm bàn.', 'Hạ nhịp hơi sớm, đối thủ rút ngắn tỉ số.', 'Nhẹ nhàng mà vẫn hiệu quả.', 'Chùng xuống quá, đối thủ bắt đầu tin.', 'Trận đấu trôi êm, đội nhà giữ được sức.'),
      },
      {
        nhan: 'Tìm bàn kết liễu', duoc: 'Hiệu số đẹp hơn, hết hy vọng cho họ', mat: 'Tốn sức không cần thiết', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { push: 0.3, shoot: 0.2, tempo: 0.2 } }], thoiHan: 12,
        phanHoi: ph('Bàn kết liễu! Đối thủ chỉ còn chờ hết giờ.', 'Ham bàn, và họ có bàn danh dự kèm hy vọng.', 'Đối thủ chỉ biết chống đỡ.', 'Dâng lên săn bàn, suýt nữa thì rước họa.', 'Săn bàn miệt mài, chưa có thêm.'),
      },
      {
        nhan: 'Cho {cauThu} nghỉ', duoc: 'Đôi chân tươi vào sân', mat: 'Tốn một quyền thay người', huong: 0,
        tacDong: [{ loai: 'thayNguoi' }, { loai: 'thongSo', giaTri: { morale: 0.015 } }], thoiHan: 15,
        phanHoi: ph('Người mới vào thổi thêm sức sống, thêm bàn nữa!', 'Xáo trộn đội hình, đối thủ chớp thời cơ.', 'Đôi chân mới làm mới cả đội.', 'Người mới chưa bắt nhịp, đối thủ lấn sân.', 'Thay người êm ái, thế trận giữ nguyên.'),
      },
    ],
  },
  {
    id: 'thua-2-ban', tieuDe: 'Đang chìm', trongSo: 60,
    moTa: 'Thua {tiSo} ở phút {phut}. Đài truyền hình đã chĩa máy quay vào ghế của bạn.',
    dieuKien: { phut: [46, 82], hieuSo: [-5, -2] },
    luaChon: [
      {
        nhan: 'Tất tay', duoc: 'Cơ hội lội ngược dòng', mat: 'Có thể thua đậm', huong: 1,
        tacDong: [{ loai: 'chienThuat', mentality: 2, tempo: 2 }, { loai: 'thongSo', giaTri: { push: 0.5, line: 6, press: 0.3 } }], thoiHan: 15,
        phanHoi: ph('Tất tay và có bàn! Lửa đã nhóm lại.', 'Tất tay, và thủng lưới thêm. Máy quay zoom vào bạn.', 'Đội nhà lao lên như không còn gì để mất.', 'Tất tay hóa vỡ trận.', 'Lao lên hết mình, lưới đối thủ chưa rung.'),
      },
      {
        nhan: 'Gỡ từng bàn một', duoc: 'Vẫn còn tổ chức', mat: 'Thời gian không chờ', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { morale: 0.025, risk: 0.08, cross: 0.2 } }], thoiHan: 18,
        phanHoi: ph('Một bàn đã. Bàn nữa thôi!', 'Chưa gỡ được bàn nào đã thua thêm.', 'Từng chút một, đội nhà đang quay lại.', 'Đội nhà vẫn loay hoay, đối thủ lại có cơ hội.', 'Vẫn có tổ chức, nhưng đồng hồ thì chạy.'),
      },
      {
        nhan: 'Khóa lại, giữ thể diện', duoc: 'Không thua thêm', mat: 'Coi như buông trận này', huong: -1,
        tacDong: [{ loai: 'chienThuat', mentality: 0 }, { loai: 'thongSo', giaTri: { line: -4, marking: 0.2, push: -0.3 } }], thoiHan: 20,
        phanHoi: ph('Định giữ thể diện mà lại có bàn!', 'Khóa cửa rồi mà vẫn mất thêm.', 'Hàng thủ chắc lại, thỉnh thoảng còn phản công được.', 'Co cụm mà đối thủ vẫn ra vào dễ dàng.', 'Máu đã ngừng chảy.'),
      },
    ],
  },
  {
    id: 'cuoi-hiep-mot', tieuDe: 'Trước giờ nghỉ', trongSo: 22,
    moTa: 'Còn vài phút nữa là hết hiệp một, tỉ số {bangDiem}. Đây là lúc nhiều đội mất tập trung.',
    dieuKien: { phut: [38, 44], hieuSo: [-1, 1] },
    luaChon: [
      {
        nhan: 'Ép thêm một đợt', duoc: 'Bàn cuối hiệp rất nặng đòn', mat: 'Hở lưng đúng lúc mệt', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { push: 0.35, press: 0.35, tempo: 0.2 } }], thoiHan: 10,
        phanHoi: ph('Bàn thắng đúng lúc! Phòng thay đồ sẽ rất vui.', 'Ép thêm một đợt, và ăn đòn phản công.', 'Đợt ép sân làm đối thủ chao đảo.', 'Ép không được, còn để họ phản đòn.', 'Ép một đợt, hai bên vẫn chưa ai gục.'),
      },
      {
        nhan: 'Chơi chắc tới giờ nghỉ', duoc: 'Vào phòng thay đồ yên tâm', mat: 'Bỏ lỡ lúc họ lơi lỏng', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { waste: 0.35, line: -2, marking: 0.12 } }], thoiHan: 10,
        phanHoi: ph('Chơi chắc mà vẫn có bàn. Quá trọn vẹn!', 'Chơi chắc mà vẫn thủng lưới, thật khó chịu.', 'Chắc chắn và vẫn có cơ hội.', 'Chơi chắc thành ra bị động.', 'Mọi thứ yên ổn quanh giờ nghỉ.'),
      },
    ],
  },

  /* ---------------- Theo cầu thủ ---------------- */
  {
    id: 'hau-ve-the-vang', tieuDe: 'Đi trên dây', trongSo: 34,
    moTa: '{cauThu} đã có thẻ vàng mà phải đối mặt {doiPhuong}, người chạy nhanh nhất bên {doiThu}.',
    dieuKien: { phut: [20, 82], conQuyenThay: 1, chuThe: 'hauVeTheVang' },
    luaChon: [
      {
        nhan: 'Thay {cauThu} ra', duoc: 'Hết lo thẻ đỏ', mat: 'Tốn một quyền thay người', huong: -1,
        tacDong: [{ loai: 'thayNguoi', uuTien: ['TRV', 'HVT', 'HVP'] }, { loai: 'thongSo', giaTri: { marking: 0.05 } }], thoiHan: 15,
        phanHoi: ph('Hậu phương yên ổn, phía trên ghi bàn.', 'Người mới vào chưa kịp quen, bàn thua ngay cánh đó.', 'Người thay vào chơi chắc chân.', 'Người mới vào còn bỡ ngỡ, đối thủ xoáy vào đó.', 'Rủi ro thẻ đỏ đã được dẹp bỏ.'),
      },
      {
        nhan: 'Lùi sâu, không vào bóng vội', duoc: 'Bớt khoảng trống cho người chạy nhanh', mat: 'Nhường sân cho đối thủ', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { line: -4 } }, { loai: 'caNhan', quyetLiet: -0.7 }], thoiHan: 20,
        phanHoi: ph('Lùi sâu nhử họ lên, rồi phản công thành bàn.', 'Lùi mãi thì cũng tới khung thành. Thủng lưới.', '{cauThu} đứng vị trí khôn ngoan, không cần vào bóng.', 'Lùi sâu khiến {doiPhuong} thoải mái cầm bóng.', '{cauThu} giữ mình tốt, chưa có gì xảy ra.'),
      },
      {
        nhan: 'Chấp nhận, cứ đá bình thường', duoc: 'Giữ nguyên sức mạnh hàng thủ', mat: 'Thêm một thẻ là mất người', huong: 1,
        tacDong: [{ loai: 'caNhan', quyetLiet: 0.35, tinhThan: 0.04 }], thoiHan: 20,
        phanHoi: ph('Bạn tin {cauThu}, hàng thủ vững và phía trên ghi bàn.', 'Tin tưởng là thế, nhưng cánh này vừa bị khoan thủng.', '{cauThu} đá như chưa từng có thẻ.', '{cauThu} chật vật thấy rõ trước {doiPhuong}.', '{cauThu} vẫn trụ được. Tim bạn thì đập nhanh.'),
      },
    ],
  },
  {
    id: 'tien-dao-im-tieng', tieuDe: 'Chân sút tịt ngòi', trongSo: 26,
    moTa: '{cauThu} đã sút nhiều lần mà bóng không chịu vào lưới. Vai anh bắt đầu chùng xuống.',
    dieuKien: { phut: [35, 80], hieuSo: [-3, 0], conQuyenThay: 1, chuThe: 'tienDaoIm' },
    luaChon: [
      {
        nhan: 'Động viên, tiếp tục dồn bóng', duoc: 'Lấy lại tự tin là bùng nổ', mat: 'Cả đội phụ thuộc một người', huong: 1,
        tacDong: [{ loai: 'caNhan', tinhThan: 0.09 }, { loai: 'doiVe' }], thoiHan: 15,
        phanHoi: ph('Niềm tin của bạn được đáp lại bằng bàn thắng!', 'Mải dồn bóng cho một người, đối thủ ghi bàn.', '{cauThu} chơi tự tin hơn hẳn sau lời của bạn.', 'Bóng dồn về {cauThu} nhưng toàn bị bắt bài.', '{cauThu} vẫn đang tìm lại cảm giác.'),
      },
      {
        nhan: 'Thay người khác', duoc: 'Đôi chân và cái đầu mới', mat: 'Tốn quyền thay, {cauThu} buồn', huong: 0,
        tacDong: [{ loai: 'thayNguoi', uuTien: ['TD', 'CT', 'CP', 'TVC'] }, { loai: 'thongSo', giaTri: { risk: 0.05 } }], thoiHan: 20,
        phanHoi: ph('Thay người và có bàn. Bạn đọc trận quá hay!', 'Đổi chân sút, nhưng người ghi bàn lại là đối thủ.', 'Người mới vào làm hàng thủ họ khó chịu.', 'Người mới vào chưa chạm được mấy bóng.', 'Người mới đang làm quen với nhịp trận.'),
      },
      {
        nhan: 'Lùi {cauThu} làm tường', duoc: 'Mở đường cho tuyến hai sút', mat: 'Vòng cấm vắng người dứt điểm', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { shoot: 0.5, push: 0.25, cross: -0.3 } }], thoiHan: 15,
        phanHoi: ph('Tuyến hai băng lên và ghi bàn. Nước cờ hay!', 'Tuyến hai dâng cao, phía sau trống và thủng lưới.', 'Tuyến hai có nhiều khoảng trống để sút.', 'Sút xa nhiều nhưng chẳng gây khó cho ai.', 'Lối chơi mới còn cần thời gian.'),
      },
    ],
  },
  {
    id: 'chan-sut-dang-nong', tieuDe: 'Đang lên đồng', trongSo: 26,
    moTa: '{cauThu} đã ghi bàn và đang chơi như có lửa dưới chân.',
    dieuKien: { phut: [20, 80], chuThe: 'nguoiGhiBan' },
    luaChon: [
      {
        nhan: 'Dồn bóng cho {cauThu}', duoc: 'Tận dụng lúc đang hay nhất', mat: 'Đối thủ biết cần kèm ai', huong: 1,
        tacDong: [{ loai: 'doiVe' }, { loai: 'caNhan', tinhThan: 0.05 }], thoiHan: 15,
        phanHoi: ph('Dồn bóng đúng người, lại thêm bàn thắng!', 'Mải tìm một người, đội nhà mất bóng và thủng lưới.', '{cauThu} khiến hàng thủ đối phương mất ngủ.', 'Đối thủ kèm {cauThu} ba lớp, bài này đã cũ.', '{cauThu} có nhiều bóng hơn, chưa có bàn nữa.'),
      },
      {
        nhan: 'Dùng {cauThu} làm chim mồi', duoc: 'Người khác có khoảng trống', mat: '{cauThu} ít được sút hơn', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { width: 0.1, shoot: 0.3, dribble: 0.2 } }], thoiHan: 15,
        phanHoi: ph('Cả hàng thủ nhìn {cauThu}, bàn thắng đến từ phía khác!', 'Chim mồi bay mất, đối thủ ghi bàn.', 'Hàng thủ họ bị kéo lệch, khoảng trống mở ra.', 'Mẹo chim mồi không lừa được ai.', 'Đối thủ vẫn canh chừng {cauThu} rất kỹ.'),
      },
    ],
  },
  {
    id: 'ngoi-sao-kiet-suc', tieuDe: 'Ngôi sao thở dốc', trongSo: 45,
    moTa: '{cauThu} chống tay lên gối sau mỗi pha bóng. Anh lắc đầu khi trợ lý ra hiệu.',
    dieuKien: { phut: [52, 82], conQuyenThay: 1, chuThe: 'ngoiSaoMet' },
    luaChon: [
      {
        nhan: 'Rút ra nghỉ', duoc: 'Có đôi chân khỏe', mat: 'Mất cầu thủ hay nhất', huong: -1,
        tacDong: [{ loai: 'thayNguoi' }, { loai: 'thongSo', giaTri: { press: 0.1 } }], thoiHan: 20,
        phanHoi: ph('Người vào thay thổi luồng gió mới, và có bàn!', 'Vắng ngôi sao, đội nhà thủng lưới.', 'Người vào thay chạy không biết mệt.', 'Thiếu {cauThu}, đội nhà mất điểm tựa.', 'Đội hình trẻ khỏe hơn, bớt sáng tạo hơn.'),
      },
      {
        nhan: 'Giữ lại, cho đá nhẹ', duoc: 'Vẫn còn một khoảnh khắc thiên tài', mat: 'Cả đội phải chạy bù', huong: 0,
        tacDong: [{ loai: 'caNhan', tinhThan: 0.06, quyetLiet: -0.5 }, { loai: 'thongSo', giaTri: { press: -0.2, tempo: -0.15 } }], thoiHan: 15,
        phanHoi: ph('Một khoảnh khắc là đủ. Bạn đã đúng khi giữ anh lại!', 'Cả đội chạy bù không kịp, bàn thua đến.', '{cauThu} đi bộ nhiều nhưng mỗi lần chạm bóng đều nguy hiểm.', 'Đá với mười người rưỡi, đội nhà bị lấn.', '{cauThu} vẫn còn đó, chờ một khoảnh khắc.'),
      },
      {
        nhan: 'Ép thêm chút nữa', duoc: 'Giữ nguyên sức mạnh tấn công', mat: 'Càng đá càng xuống sức', huong: 1,
        tacDong: [{ loai: 'doiVe' }, { loai: 'thongSo', giaTri: { push: 0.2, tempo: 0.15 } }], thoiHan: 12,
        phanHoi: ph('Vắt đến giọt cuối cùng và ra bàn thắng!', 'Đôi chân mỏi để mất bóng, đối thủ ghi bàn.', '{cauThu} nghiến răng và vẫn tạo ra khác biệt.', '{cauThu} không theo kịp nhịp nữa rồi.', '{cauThu} gồng mình thêm được một lúc.'),
      },
    ],
  },
  {
    id: 'ngoi-sao-doi-thu', tieuDe: 'Phải khóa người này', trongSo: 13,
    moTa: '{doiPhuong} bên {doiThu} đang là mối nguy lớn nhất. Hậu vệ của bạn xin chỉ đạo.',
    dieuKien: { phut: [14, 78], chuThe: 'ngoiSaoDoiThu' },
    luaChon: [
      {
        nhan: 'Cắt người theo kèm', duoc: '{doiPhuong} khó nhận bóng', mat: 'Đội hình bị kéo lệch', huong: 0,
        tacDong: [{ loai: 'kemNguoi' }, { loai: 'thongSo', giaTri: { push: -0.1 } }], thoiHan: 20,
        phanHoi: ph('Khóa được {doiPhuong}, đội nhà rảnh tay ghi bàn.', 'Kèm một người, quên mười người còn lại. Thủng lưới.', '{doiPhuong} mất hút, đối thủ bí bài.', 'Đội hình bị kéo lệch, người khác của họ tỏa sáng.', '{doiPhuong} bị theo như hình với bóng.'),
      },
      {
        nhan: 'Kèm khu vực, giữ cự ly', duoc: 'Đội hình không bị xé', mat: '{doiPhuong} vẫn có bóng', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { marking: 0.18, line: -2 } }], thoiHan: 20,
        phanHoi: ph('Hàng thủ kín, phía trên lại ghi bàn. Trọn vẹn!', 'Để {doiPhuong} cầm bóng là chơi với lửa. Thủng lưới.', 'Khối đội hình dịch chuyển nhịp nhàng, họ bế tắc.', '{doiPhuong} vẫn quậy tung các khoảng trống.', 'Hai bên giằng co, chưa có đột biến.'),
      },
      {
        nhan: 'Vào bóng rắn để dằn mặt', duoc: 'Làm họ chùn chân', mat: 'Dễ dính thẻ và đá phạt', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { aggression: 0.6, press: 0.1 } }], thoiHan: 12,
        phanHoi: ph('Đoạt bóng rắn rỏi rồi ghi bàn!', 'Rắn quá hóa hở, đối thủ trừng phạt.', 'Họ bắt đầu ngại va chạm.', 'Lỗi nhiều, đối thủ hưởng lợi từ các quả phạt.', 'Trận đấu nóng lên, trọng tài đang để ý.'),
      },
    ],
  },
  {
    id: 'canh-dang-thang-the', tieuDe: 'Cánh này ăn được', trongSo: 10,
    moTa: '{cauThu} liên tục thắng tốc độ bên cánh. Hậu vệ biên của {doiThu} đã thở bằng miệng.',
    dieuKien: { phut: [12, 78], chuThe: 'chayCanh' },
    luaChon: [
      {
        nhan: 'Dồn bóng cho {cauThu}', duoc: 'Đánh mãi vào chỗ yếu', mat: 'Cánh bên kia bị bỏ quên', huong: 1,
        tacDong: [{ loai: 'doiVe' }, { loai: 'thongSo', giaTri: { dribble: 0.35, cross: 0.25 } }], thoiHan: 15,
        phanHoi: ph('Khoét đúng chỗ yếu, bàn thắng đến!', 'Mất bóng bên cánh, bị phản công thành bàn.', 'Cánh này trở thành đường cao tốc.', 'Đối thủ đã bọc kín cánh, bóng cứ đi vào ngõ cụt.', '{cauThu} vẫn đang cày nát đường biên.'),
      },
      {
        nhan: 'Hút họ sang rồi đánh cánh kia', duoc: 'Cánh đối diện trống trải', mat: 'Cần chuyền dài chính xác', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { width: 0.15, long: 0.3 } }], thoiHan: 15,
        phanHoi: ph('Đổi cánh, mở toang hàng thủ, bàn thắng!', 'Đường đổi cánh bị cắt, bàn thua ngay sau đó.', 'Đổi cánh liên tục làm họ chạy đứt hơi.', 'Bóng dài lệch địa chỉ, đối thủ có bóng.', 'Đổi cánh khá nhiều, chưa có pha kết thúc tốt.'),
      },
    ],
  },
  {
    id: 'tuyen-giua-xuong-suc', tieuDe: 'Tuyến giữa hụt hơi', trongSo: 45,
    moTa: 'Phút {phut}, tuyến giữa không còn theo kịp. {cauThu} là người mệt nhất.',
    dieuKien: { phut: [54, 80], theLucTB: [0, 75], conQuyenThay: 1, chuThe: 'metNhat' },
    luaChon: [
      {
        nhan: 'Thay {cauThu}', duoc: 'Có thêm người chạy', mat: 'Tốn một quyền thay người', huong: 0,
        tacDong: [{ loai: 'thayNguoi' }, { loai: 'thongSo', giaTri: { press: 0.12 } }], thoiHan: 18,
        phanHoi: ph('Đôi chân mới tạo khác biệt, bàn thắng!', 'Thay người xong lại lỡ nhịp, thủng lưới.', 'Người vào thay lấp kín khoảng trống giữa sân.', 'Một người mới là chưa đủ, giữa sân vẫn thủng.', 'Tuyến giữa có thêm chút hơi.'),
      },
      {
        nhan: 'Hạ nhịp cả đội', duoc: 'Cầm bóng để thở', mat: 'Tấn công bớt đột biến', huong: -1,
        tacDong: [{ loai: 'chienThuat', tempo: 0, pressing: 0 }, { loai: 'thongSo', giaTri: { risk: -0.12 } }], thoiHan: 15,
        phanHoi: ph('Chậm mà chắc, và có bàn!', 'Đi bộ nhiều quá, đối thủ vượt lên.', 'Cầm bóng để nghỉ mà vẫn có cơ hội. Khéo!', 'Chậm lại, và bị đối thủ bắt chạy theo.', 'Nhịp trận chậm lại, ai cũng dễ thở hơn.'),
      },
      {
        nhan: 'Bỏ qua giữa sân, đá bóng dài', duoc: 'Không cần chạy nhiều', mat: 'Hay mất bóng', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { long: 0.6, line: -2 } }], thoiHan: 15,
        phanHoi: ph('Một đường bóng dài, một bàn thắng. Đơn giản!', 'Phất dài mất bóng, đối thủ ghi bàn.', 'Bóng dài làm hàng thủ họ rối.', 'Phất dài toàn trúng đầu hậu vệ họ.', 'Bóng bay qua bay lại trên đầu tuyến giữa.'),
      },
    ],
  },

  /* ---------------- Theo thế trận ---------------- */
  {
    id: 'bi-pressing', tieuDe: 'Bị vây ráp', trongSo: 22,
    moTa: '{doiThu} pressing rất rát. Hậu vệ của bạn cầm bóng là có người lao vào.',
    dieuKien: { phut: [10, 76], doiThu: { pressing: [2] } },
    luaChon: [
      {
        nhan: 'Phất dài qua đầu', duoc: 'Bỏ qua cả lớp pressing', mat: 'Khó giữ được bóng', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { long: 0.55, push: 0.1 } }], thoiHan: 18,
        phanHoi: ph('Một đường bóng dài xuyên qua lớp pressing. Bàn thắng!', 'Phất dài mất bóng liên tục, cuối cùng thủng lưới.', 'Bóng dài biến pressing của họ thành công cốc.', 'Bóng dài cứ trả lại cho đối thủ.', 'Hai hàng thủ thay nhau đánh đầu.'),
      },
      {
        nhan: 'Chuyền ngắn, dụ họ lên', duoc: 'Thoát được là trống cả sân', mat: 'Sai một ly là mất bóng gần nhà', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { long: -0.4, tempo: 0.25, width: 0.1 } }], thoiHan: 15,
        phanHoi: ph('Thoát pressing đẹp mắt rồi ghi bàn. Bạn gan thật!', 'Chuyền ngắn trước khung thành và trả giá.', 'Họ chạy theo bóng, còn đội nhà thoát lên dễ dàng.', 'Mấy pha chuyền ngắn suýt thành thảm họa.', 'Đôi công trong khoảng hẹp, tim đập chân run.'),
      },
      {
        nhan: 'Lùi tiền vệ về nhận bóng', duoc: 'Thêm chỗ chuyền an toàn', mat: 'Phía trên ít người', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { push: -0.35, risk: -0.18, line: -2 } }], thoiHan: 18,
        phanHoi: ph('Triển khai chắc từ dưới lên, kết thúc bằng bàn thắng!', 'Lùi về đông mà vẫn mất bóng, thủng lưới.', 'Có thêm người, bóng ra khỏi vùng nguy hiểm dễ hơn.', 'Lùi về càng khiến họ ép cao hơn.', 'Bóng luân chuyển an toàn hơn trước.'),
      },
    ],
  },
  {
    id: 'doi-thu-dung-xe-buyt', tieuDe: 'Bức tường trước mặt', trongSo: 22,
    moTa: '{doiThu} lùi cả đội về trước vòng cấm. Bóng của bạn cứ chạy ngang.',
    dieuKien: { phut: [18, 80], hieuSo: [-3, 0], doiThu: { mentality: [0] } },
    luaChon: [
      {
        nhan: 'Sút xa', duoc: 'Kéo họ ra khỏi vòng cấm', mat: 'Phung phí bóng', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { shoot: 0.75 } }], thoiHan: 15,
        phanHoi: ph('Sút xa phá vỡ bức tường! Bàn thắng!', 'Sút xa hỏng, họ phản công thành bàn.', 'Mấy cú sút xa buộc họ phải bước ra.', 'Sút xa lên trời, bóng về tay họ.', 'Sút xa nhiều hơn, thủ môn họ vẫn bình tĩnh.'),
      },
      {
        nhan: 'Kéo rộng và tạt', duoc: 'Vòng qua bức tường', mat: 'Họ đông người đánh đầu', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { width: 0.14, cross: 0.55 } }], thoiHan: 18,
        phanHoi: ph('Vòng qua bức tường và ghi bàn!', 'Kéo rộng quá, họ phản công qua giữa.', 'Hàng thủ họ phải chạy ngang mệt nghỉ.', 'Tạt vào giữa rừng hậu vệ, vô ích.', 'Bóng tạt đều đều, bức tường vẫn đứng.'),
      },
      {
        nhan: 'Kiên nhẫn chuyền tiếp', duoc: 'Chờ đúng khe hở', mat: 'Khán giả sốt ruột', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: -0.15, risk: -0.1, dribble: 0.2, line: 3 } }], thoiHan: 18,
        phanHoi: ph('Kiên nhẫn đúng là chìa khóa. Bàn thắng!', 'Chuyền mãi rồi lỡ tay, họ phản công thành bàn.', 'Khe hở bắt đầu lộ ra.', 'Chuyền qua lại mà họ lại có cơ hội hơn.', 'Bóng vẫn chạy ngang, khe hở chưa thấy.'),
      },
    ],
  },
  {
    id: 'thu-mon-ho-qua-hay', tieuDe: 'Thủ môn họ lên đồng', trongSo: 34,
    moTa: 'Thủ môn {doiThu} cản phá hết cú này đến cú khác. Tỉ số vẫn là {bangDiem}.',
    dieuKien: { phut: [30, 82], hieuSo: [-2, 0], cuuThuaDoiThu: 4 },
    luaChon: [
      {
        nhan: 'Vào gần hơn mới sút', duoc: 'Cơ hội rõ ràng hơn', mat: 'Ít cú sút hơn', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { shoot: -0.6, dribble: 0.25, risk: 0.08 } }], thoiHan: 15,
        phanHoi: ph('Vào tận nơi rồi mới sút. Thủ môn giỏi mấy cũng chịu!', 'Mải tìm cơ hội đẹp, mất bóng và thủng lưới.', 'Cơ hội ít hơn nhưng ngon hơn.', 'Rườm rà quá, hết cả chỗ sút.', 'Đội nhà đang tìm đường vào gần hơn.'),
      },
      {
        nhan: 'Bắn phá liên tục', duoc: 'Rồi cũng có quả lọt lưới', mat: 'Dễ thành phung phí', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { shoot: 0.6, tempo: 0.2, push: 0.15 } }], thoiHan: 12,
        phanHoi: ph('Sút mãi cũng phải vào! Thủ môn họ ngã gục.', 'Sút phí rồi bị phản công. Cay!', 'Khung thành họ rung lên từng hồi.', 'Toàn những cú sút dễ cho thủ môn.', 'Thủ môn họ vẫn chưa chịu mắc lỗi.'),
      },
      {
        nhan: 'Treo bóng tranh chấp trên cao', duoc: 'Thủ môn khó làm chủ', mat: 'Cần thắng bóng bổng', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { cross: 0.6, width: 0.06 } }], thoiHan: 15,
        phanHoi: ph('Bóng bổng làm thủ môn họ lúng túng. Bàn thắng!', 'Treo bóng hỏng, họ lật lại ghi bàn.', 'Thủ môn họ bắt đầu ra vào do dự.', 'Bóng bổng hiền quá, họ bắt gọn.', 'Vòng cấm họ đông như chợ, chưa có bàn.'),
      },
    ],
  },
  {
    id: 'mat-tuyen-giua', tieuDe: 'Mất tuyến giữa', trongSo: 30,
    moTa: '{doiThu} cầm bóng gần như cả trận. Tiền vệ của bạn chạy theo đến hoa mắt.',
    dieuKien: { phut: [18, 78], kiemSoat: [0, 44] },
    luaChon: [
      {
        nhan: 'Thêm người vào giữa', duoc: 'Giành lại bóng', mat: 'Hai biên mỏng đi', huong: 0,
        tacDong: [{ loai: 'soDo', ve: '3-5-2' }, { loai: 'thongSo', giaTri: { width: -0.08, press: 0.15 } }], thoiHan: 20,
        phanHoi: ph('Giành lại tuyến giữa, và có bàn!', 'Đông ở giữa, hở ở biên. Thủng lưới.', 'Tuyến giữa đã là của đội nhà.', 'Đông mà vẫn chậm chân, họ đá sang hai biên.', 'Giữa sân giờ chật như nêm.'),
      },
      {
        nhan: 'Kệ họ cầm bóng, đá trực diện', duoc: 'Đoạt được là lên thẳng', mat: 'Phải chạy theo lâu', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { long: 0.4, tempo: 0.3, line: -3, marking: 0.1 } }], thoiHan: 18,
        phanHoi: ph('Họ cầm bóng, bạn cầm bàn thắng!', 'Chạy theo bóng mãi rồi cũng thủng.', 'Mỗi lần đoạt bóng là một lần họ run.', 'Đoạt được bóng lại trả ngay cho họ.', 'Họ cầm bóng nhiều, nguy hiểm thì chưa.'),
      },
      {
        nhan: 'Pressing giành lại bóng', duoc: 'Cắt mạch chuyền của họ', mat: 'Rất tốn sức', huong: 1,
        tacDong: [{ loai: 'chienThuat', pressing: 2 }, { loai: 'thongSo', giaTri: { aggression: 0.2, line: 2 } }], thoiHan: 12,
        phanHoi: ph('Pressing đoạt bóng rồi ghi bàn. Đúng như bạn vẽ!', 'Pressing bị vượt qua, khoảng trống sau lưng thành bàn thua.', 'Mạch chuyền của họ đứt liên tục.', 'Pressing không tới, chỉ thêm mệt.', 'Trận đấu giằng co hơn hẳn.'),
      },
    ],
  },
  {
    id: 'bi-tat-lien-tuc', tieuDe: 'Bóng bổng dội xuống', trongSo: 20,
    moTa: '{doiThu} tạt vào không ngớt. Trung vệ của bạn đội đầu đến nhức trán.',
    dieuKien: { phut: [22, 80], tatDoiThu: 4 },
    luaChon: [
      {
        nhan: 'Chặn từ hai biên', duoc: 'Bớt bóng tạt vào', mat: 'Trung lộ thoáng hơn', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { width: 0.05, press: 0.25, marking: 0.05 } }], thoiHan: 18,
        phanHoi: ph('Chặn được biên, đoạt bóng, rồi ghi bàn!', 'Chặn biên thì hở giữa. Thủng lưới.', 'Họ hết đường tạt.', 'Chặn không kịp, bóng vẫn bay vào.', 'Bóng tạt đã thưa hơn.'),
      },
      {
        nhan: 'Lùi thêm người vào vòng cấm', duoc: 'Đông người đánh đầu', mat: 'Bóng hai thuộc về họ', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { line: -5, marking: 0.18, push: -0.25 } }], thoiHan: 18,
        phanHoi: ph('Phá bóng từ sân nhà rồi phản công thành bàn!', 'Đông mà vẫn lọt. Thủng lưới từ bóng hai.', 'Vòng cấm vững như đê.', 'Lùi sâu quá, họ sút từ mọi hướng.', 'Hàng thủ đánh đầu giải nguy đều đặn.'),
      },
      {
        nhan: 'Bẫy việt vị', duoc: 'Đẩy họ ra xa khung thành', mat: 'Hỏng bẫy là đối mặt thủ môn', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { trap: 0.6, line: 5 } }], thoiHan: 12,
        phanHoi: ph('Đẩy cao đội hình, giành thế chủ động và ghi bàn!', 'Bẫy việt vị hỏng. Họ đối mặt và ghi bàn.', 'Họ bị đẩy ra xa, cứ lên là việt vị.', 'Bẫy giăng hụt, thủ môn phải cứu.', 'Cờ biên đang rất bận rộn.'),
      },
    ],
  },
  {
    id: 'nhieu-the-vang', tieuDe: 'Trọng tài rút thẻ nhiều', trongSo: 22,
    moTa: 'Đội nhà đã có nhiều thẻ vàng. Trọng tài chỉ tay vào từng người như đếm nợ.',
    dieuKien: { phut: [25, 82], theVang: [2, 9] },
    luaChon: [
      {
        nhan: 'Chơi giữ mình', duoc: 'Tránh thẻ đỏ', mat: 'Tranh chấp yếu đi', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { aggression: -0.6, line: -2 } }], thoiHan: 20,
        phanHoi: ph('Cái đầu lạnh và một bàn thắng!', 'Ngại va chạm nên để họ vào quá dễ.', 'Đá sạch mà vẫn hay.', 'Ngại va chạm, đội nhà lép vế.', 'Không thêm thẻ nào, tạm yên tâm.'),
      },
      {
        nhan: 'Vẫn quyết liệt', duoc: 'Không để họ lấn át', mat: 'Nguy cơ mất người', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { aggression: 0.35, morale: 0.02 } }], thoiHan: 15,
        phanHoi: ph('Máu lửa và có bàn!', 'Quyết liệt mà vẫn thủng lưới.', 'Đối thủ bắt đầu ngại các pha tranh chấp.', 'Lỗi chồng lỗi, thế trận nghiêng về họ.', 'Trận đấu nóng rực, thẻ thì chưa thêm.'),
      },
    ],
  },
  {
    id: 'khan-dai-sot-ruot', tieuDe: 'Khán đài sốt ruột', trongSo: 34,
    moTa: 'Trống dồn dập, khán giả nhà hô "Tiến lên!". Tỉ số đang là {bangDiem}, phút {phut}.',
    dieuKien: { phut: [55, 84], san: 'nha', hieuSo: [-1, 0] },
    luaChon: [
      {
        nhan: 'Nương theo khán đài', duoc: 'Cầu thủ hưng phấn, đá nhanh', mat: 'Dễ mất bình tĩnh', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { morale: 0.03, tempo: 0.35, push: 0.2 } }], thoiHan: 10,
        phanHoi: ph('Khán đài đẩy bóng vào lưới! Cả sân đứng dậy!', 'Cuống theo tiếng trống và thủng lưới.', 'Đội nhà được chắp cánh.', 'Nhanh mà rối, đối thủ hưởng lợi.', 'Không khí bốc lửa, tỉ số thì chưa đổi.'),
      },
      {
        nhan: 'Ra hiệu bình tĩnh', duoc: 'Đá đúng bài', mat: 'Khán giả càng sốt ruột', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { risk: -0.12, tempo: -0.1, marking: 0.1 } }], thoiHan: 14,
        phanHoi: ph('Bình tĩnh và có bàn. Giờ thì khán đài hát tên bạn.', 'Bình tĩnh đến mức thủng lưới. Khán đài la ó.', 'Đội nhà đá đúng bài, cơ hội đến dần.', 'Khán đài sốt ruột, và đối thủ thì tự tin hơn.', 'Đội nhà giữ được cái đầu lạnh.'),
      },
    ],
  },
  {
    id: 'ho-dang-cao', tieuDe: 'Sau lưng họ là đồng trống', trongSo: 24,
    moTa: '{doiThu} dâng cao cả đội hình. Phía sau trung vệ họ rộng mênh mông.',
    dieuKien: { phut: [15, 88], doiThu: { mentality: [2] } },
    luaChon: [
      {
        nhan: 'Bóng dài ra sau lưng', duoc: 'Một đường là đối mặt thủ môn', mat: 'Dễ mất bóng, dễ việt vị', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { long: 0.45, risk: 0.35 } }], thoiHan: 15,
        phanHoi: ph('Một đường bóng ra sau lưng, và bàn thắng!', 'Bóng dài hỏng, họ tràn lên ghi bàn.', 'Hàng thủ họ không dám dâng cao nữa.', 'Bóng dài toàn vào tay thủ môn họ.', 'Mấy đường bóng dài suýt nữa thì thành.'),
      },
      {
        nhan: 'Lùi sâu, chờ rồi phóng', duoc: 'Khoảng trống càng rộng hơn', mat: 'Phải chịu đòn trước', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { line: -4, tempo: 0.3, marking: 0.12, push: -0.1 } }], thoiHan: 18,
        phanHoi: ph('Chịu đòn rồi ra đòn. Bàn thắng!', 'Chịu đòn hơi lâu. Thủng lưới.', 'Mỗi lần phóng lên là họ thót tim.', 'Chỉ thấy chịu đòn, chưa thấy ra đòn.', 'Hai bên rình nhau như mèo với chuột.'),
      },
      {
        nhan: 'Dâng lên đáp trả', duoc: 'Đẩy họ về sân nhà', mat: 'Trận đấu hở cả hai đầu', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { line: 5, press: 0.35, push: 0.15 } }], thoiHan: 12,
        phanHoi: ph('Lấy công trả công, và bạn ghi bàn!', 'Đôi công và họ ra đòn trước.', 'Họ buộc phải lùi về.', 'Đôi công mà lép vế, nguy hiểm liên tục.', 'Trận đấu mở toang hai đầu, chưa có bàn.'),
      },
    ],
  },

  /* ---------------- Chung, luôn phù hợp: bảo đảm trận nào cũng đủ 3 lần ---------------- */
  {
    id: 'doc-the-tran', tieuDe: 'Trợ lý hỏi ý', trongSo: 5,
    moTa: 'Phút {phut}, tỉ số {bangDiem}. Trợ lý đưa bảng chiến thuật: "Thầy muốn đội đánh vào đâu?"',
    dieuKien: { phut: [8, 88] },
    luaChon: [
      {
        nhan: 'Đánh sang trái', duoc: 'Tập trung vào một điểm', mat: 'Dễ bị đọc bài', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { flank: -0.8, cross: 0.2 } }], thoiHan: 15,
        phanHoi: ph('Cánh trái mở khóa, bàn thắng!', 'Dồn hết sang trái, họ đánh ngược bên phải thành bàn.', 'Cánh trái chạy trơn tru.', 'Họ dồn người bịt cánh trái rồi phản công.', 'Cánh trái nhộn nhịp, chưa có kết quả.'),
      },
      {
        nhan: 'Đánh sang phải', duoc: 'Tập trung vào một điểm', mat: 'Dễ bị đọc bài', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { flank: 0.8, cross: 0.2 } }], thoiHan: 15,
        phanHoi: ph('Cánh phải mở khóa, bàn thắng!', 'Dồn hết sang phải, họ đánh ngược bên trái thành bàn.', 'Cánh phải chạy trơn tru.', 'Họ dồn người bịt cánh phải rồi phản công.', 'Cánh phải nhộn nhịp, chưa có kết quả.'),
      },
      {
        nhan: 'Đánh thẳng vào giữa', duoc: 'Đường ngắn nhất tới khung thành', mat: 'Chỗ đông người nhất', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { width: -0.12, dribble: 0.25, risk: 0.15 } }], thoiHan: 15,
        phanHoi: ph('Xuyên thẳng vào giữa và ghi bàn!', 'Mất bóng ở giữa sân, họ trừng phạt ngay.', 'Trung lộ của họ bắt đầu rạn.', 'Đâm đầu vào chỗ đông, mất bóng liên tục.', 'Trung lộ chật chội, chưa chọc thủng được.'),
      },
    ],
  },
  {
    id: 'dieu-chinh-nhip', tieuDe: 'Chỉnh nhịp trận đấu', trongSo: 5,
    moTa: 'Trận đấu đang trôi, tỉ số {bangDiem}. Bạn đứng ra sát đường biên, cả đội liếc nhìn chờ hiệu lệnh.',
    dieuKien: { phut: [8, 88] },
    luaChon: [
      {
        nhan: 'Đẩy nhanh', duoc: 'Đối thủ khó tổ chức', mat: 'Chuyền kém chính xác, mau mệt', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: 0.4, push: 0.2, press: 0.15 } }], thoiHan: 12,
        phanHoi: ph('Tăng tốc và có bàn!', 'Nhanh quá thành ẩu, thủng lưới.', 'Đối thủ không theo kịp nhịp.', 'Nhanh mà mất bóng nhiều, họ hưởng lợi.', 'Nhịp trận nhanh hơn, hai bên cùng thở gấp.'),
      },
      {
        nhan: 'Chậm lại', duoc: 'Giữ bóng, giữ sức', mat: 'Bớt bất ngờ', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { tempo: -0.35, risk: -0.15, marking: 0.08 } }], thoiHan: 15,
        phanHoi: ph('Chậm rãi giăng bẫy, và bàn thắng đến!', 'Chậm quá, họ cướp nhịp và ghi bàn.', 'Đội nhà cầm nhịp rất tốt.', 'Chậm lại, và đối thủ lấn lên.', 'Bóng lăn đều, trận đấu chậm lại.'),
      },
      {
        nhan: 'Siết kỷ luật vị trí', duoc: 'Bớt khoảng trống phía sau', mat: 'Ít người dâng lên', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { marking: 0.2, push: -0.2 } }], thoiHan: 15,
        phanHoi: ph('Kỷ luật đẻ ra bàn thắng!', 'Kỷ luật mấy cũng có lúc hở. Thủng lưới.', 'Đội hình gọn gàng, đoạt bóng dễ hơn.', 'Đứng đúng chỗ mà vẫn bị khoét.', 'Đội hình gọn gàng hơn, hai bên cầm chừng.'),
      },
    ],
  },
  {
    id: 'loi-nhac-truoc-tran', tieuDe: 'Một lời nhắc', trongSo: 5,
    moTa: '{cauThu} chạy ngang khu kỹ thuật lấy nước. Bạn có đúng mười giây để dặn.',
    dieuKien: { phut: [8, 80], chuThe: 'tienVeTru' },
    luaChon: [
      {
        nhan: '"Lên cao hơn, sút đi!"', duoc: 'Thêm mối nguy từ tuyến hai', mat: 'Hở trước mặt hàng thủ', huong: 1,
        tacDong: [{ loai: 'thongSo', giaTri: { shoot: 0.4, push: 0.25 } }, { loai: 'caNhan', tinhThan: 0.04 }], thoiHan: 15,
        phanHoi: ph('Lời dặn mười giây, bàn thắng cả mùa!', 'Tuyến giữa dâng lên, hàng thủ lộ ra. Thủng lưới.', '{cauThu} dâng lên đúng lúc, họ bối rối.', '{cauThu} dâng cao để lại khoảng trống lớn.', '{cauThu} thử vận may từ xa, chưa trúng.'),
      },
      {
        nhan: '"Che chắn cho hàng thủ"', duoc: 'Trung lộ an toàn', mat: 'Bớt một người tấn công', huong: -1,
        tacDong: [{ loai: 'thongSo', giaTri: { marking: 0.18, push: -0.15 } }, { loai: 'caNhan', quyetLiet: 0.3 }], thoiHan: 18,
        phanHoi: ph('Phía sau yên tâm, phía trước ghi bàn!', 'Che chắn chưa đủ, bóng vẫn vào lưới.', '{cauThu} dọn dẹp sạch sẽ trước vòng cấm.', '{cauThu} bị kéo ra khỏi vị trí liên tục.', '{cauThu} làm tốt việc âm thầm.'),
      },
      {
        nhan: '"Cầm nhịp, chuyền cho chắc"', duoc: 'Ít mất bóng', mat: 'Tấn công chậm hơn', huong: 0,
        tacDong: [{ loai: 'thongSo', giaTri: { risk: -0.18, tempo: -0.1 } }, { loai: 'doiVe' }], thoiHan: 15,
        phanHoi: ph('{cauThu} cầm nhịp, đồng đội ghi bàn!', 'Mất bóng đúng một lần, và thủng lưới.', '{cauThu} dắt cả đội chơi nhịp nhàng.', 'Chuyền chắc mà chậm, họ kịp bọc lót hết.', '{cauThu} chạm bóng nhiều hơn hẳn.'),
      },
    ],
  },
];

export const situationById = (id: string): TinhHuong => {
  const t = SITUATIONS.find((x) => x.id === id);
  if (!t) throw new Error(`Không có tình huống ${id}`);
  return t;
};

/** Câu phản hồi riêng cho quả phạt đền. */
export const PENALTY_FEEDBACK = {
  scored: 'Bạn chọn {cauThu}, và {cauThu} không phụ lòng. Bóng trong lưới!',
  missed: 'Bạn chọn {cauThu}, nhưng quả phạt đền không thành bàn.',
};
