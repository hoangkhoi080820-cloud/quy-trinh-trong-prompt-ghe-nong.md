# Ghế Nóng

Game quản lý bóng đá trên trình duyệt, giao diện tiếng Việt. Bạn dẫn dắt một trong 10 câu lạc bộ hư cấu qua 18 vòng đấu, xem trận 2D và ra quyết định ở những thời điểm then chốt. Chín đội còn lại do huấn luyện viên AI cầm. Không cần máy chủ, không cần đăng nhập, ván chơi lưu ngay trong trình duyệt.

## Chạy

Cần Node.js 22 trở lên.

```bash
npm install
npm run dev        # mở địa chỉ hiện ra trong trình duyệt
npm run build      # kiểm tra kiểu và đóng gói vào dist/
npm run build:motfile   # gộp tất cả vào một tệp dist/ghe-nong.html, bấm đúp là chơi
npm run preview    # xem bản đã đóng gói
npm test           # kiểm thử
npm run sim        # báo cáo cân bằng 1.000 trận, khoảng 2 phút
```

`dist/` là trang tĩnh, đặt lên bất kỳ chỗ nào phục vụ được tệp tĩnh. Riêng `index.html` không mở thẳng từ ổ đĩa được vì trình duyệt chặn module, muốn vậy hãy dùng bản một tệp.

### Phím tắt trên máy tính

| Phím | Tác dụng |
| --- | --- |
| Cách | Tạm dừng, chạy tiếp, bỏ qua chiếu lại |
| 1, 2, 4 | Tốc độ |
| Q, W, E | Dâng cao, Lùi sâu, Pressing |
| R | Thay người |
| 1, 2, 3 | Chọn phương án khi có tình huống |

## Cấu trúc

```
src/engine   Luật và diễn biến trận đấu. TypeScript thuần, không React, không DOM, không Math.random
src/ai       Huấn luyện viên AI, xếp đội hình, trợ lý, chạy trọn một trận
src/data     CLB, cầu thủ, tình huống, câu bình luận
src/store    Mùa giải, lưu và đọc ván chơi
src/render   Vẽ sân bằng Canvas, nội suy, chiếu lại, màu áo
src/ui       Các màn hình React
scripts      Công cụ đo cân bằng
tests        Kiểm thử
```

Vài nguyên tắc giữ cho game ổn định:

- **Cùng hạt giống và cùng lệnh thì ra cùng kết quả.** Trận đang dở được lưu bằng hạt giống cộng danh sách lệnh, mở lại là dựng đúng thời điểm đó.
- **Một engine duy nhất.** Xem trực tiếp, đá nhanh và mô phỏng các trận khác đều gọi `step()` trong `engine/match.ts`. Phần vẽ chỉ đọc trạng thái.
- **Chiến thuật, chỉ đạo và quyết định chỉ tác động qua `Params`** (`engine/types.ts`). Không có chỗ nào cộng thẳng bàn thắng.
- Sửa engine làm trận cũ diễn ra khác đi thì tăng `ENGINE_VERSION` trong `store/storage.ts`: trận đang dở sẽ đá lại từ đầu thay vì sai lệch. Đổi cấu trúc bản lưu thì tăng `SAVE_VERSION` và thêm bước chuyển vào `MIGRATIONS`.

## Thêm một tình huống

Mở `src/data/situations.ts`, thêm một mục vào mảng. Không phải sửa engine hay giao diện.

```ts
{
  id: 'mua-lon', // không trùng ai
  tieuDe: 'Mưa như trút',
  trongSo: 20, // càng lớn càng được ưu tiên khi nhiều tình huống cùng khớp
  moTa: 'Phút {phut}, sân đọng nước. {minh} chuyền bóng ngắn bắt đầu khó.',
  dieuKien: { phut: [30, 75], hieuSo: [-1, 1] }, // ghi trường nào thì phải thỏa trường đó
  luaChon: [
    {
      nhan: 'Phất dài qua vũng nước', duoc: 'Bóng lên nhanh', mat: 'Dễ mất bóng hơn',
      huong: 1, // -1 thận trọng, 0 trung tính, 1 mạo hiểm: trợ lý dựa vào đây
      tacDong: [{ loai: 'thongSo', giaTri: { long: 0.4, risk: 0.1 } }],
      thoiHan: 15, // phút trong trận
      phanHoi: ph('câu khi ghi bàn', 'câu khi thủng lưới', 'câu khi có lợi', 'câu khi bất lợi', 'câu khi chưa rõ'),
    },
    // thêm 1 hoặc 2 lựa chọn nữa
  ],
}
```

- Mọi điều kiện, loại tác động và chỗ thay tên (`{minh}`, `{doiThu}`, `{cauThu}`...) nằm trong `src/engine/situation-types.ts`, có ghi chú từng dòng.
- Mỗi lựa chọn phải có cả được lẫn mất, và phải làm thay đổi trạng thái engine. `npm test` tự kiểm tra điều này cho mọi tình huống.
- `npm run sim:quyetdinh` tách mỗi tình huống thành các nhánh song song và so kết quả, để thấy lựa chọn nào mạnh quá mức.

## Chỉnh cân bằng

Mọi hằng số nằm trong `src/engine/balance.ts`. Thử một giá trị mà không cần sửa tệp:

```bash
npm run sim -- 300 shot.want=1.8                 # ít trận hơn, ghi đè một hằng số
npm run sim -- 700 nhom:0                        # chỉ so sơ đồ (1 tâm thế, 2 pressing, 3 nhịp độ, 9 không so)
npx tsx scripts/sens.ts 600                      # độ nhạy của từng thông số
npx tsx scripts/orders.ts                        # tác dụng của ba chỉ đạo nhanh
npx tsx scripts/scorers.ts                       # bàn thắng chia theo vị trí
```

Các lựa chọn thiết kế mà bản yêu cầu để ngỏ được ghi trong [DECISIONS.md](DECISIONS.md).
