# RibbonPen – TinyMCE + Ribbon cho Betterbird / Thunderbird

Add-on thay trình soạn thư của Betterbird/Thunderbird bằng **TinyMCE 8** và điều khiển nó qua **thanh ribbon kiểu Outlook**.

## Tính năng

- Ribbon nhiều tab: Trang chủ, Chèn, Định dạng, Tùy chọn, Xem lại. Có chế độ sáng/tối và thu gọn.
- Soạn thảo bằng TinyMCE: danh sách, bảng, liên kết, ảnh, mã, ký hiệu, tìm và thay thế…
- **Kéo thả đổi kích thước ảnh** (8 tay nắm; góc giữ tỷ lệ, giữ Shift để kéo tự do).
- **Thước kẻ** kéo mốc để căn lề, thụt dòng đầu, thụt treo, lề phải.
- **Menu chuột phải** theo ngữ cảnh (văn bản, liên kết, ảnh, bảng). Shift + chuột phải để mở menu gốc.
- **Chèn mẫu nhanh**: mẫu trong thư mục Templates của Betterbird và mẫu nhanh của RibbonPen.
- Phông chữ và cỡ chữ mặc định; ẩn thanh định dạng gốc khi ribbon đang bật.
- Nút **Trình soạn gốc** để quay về trình soạn của Betterbird (ví dụ khi cần chèn/dán ảnh bằng chức năng gốc).
- Sửa bố cục hộp tệp đính kèm trong cửa sổ soạn thư (có thể tắt trong Cài đặt).
- Tối ưu tốc độ mở cửa sổ soạn thư: TinyMCE được gộp sẵn thành một bundle; có chốt an toàn 15 giây quay về trình soạn gốc nếu khởi tạo lỗi.

## Yêu cầu

Betterbird hoặc Thunderbird **128 trở lên**. Add-on dùng Manifest V2 và một Experiment API nhỏ (`experiments/chromecss`), nên Betterbird sẽ hỏi cấp quyền truy cập đầy đủ khi cài.

## Cài đặt

1. Tải `RibbonPen-<phiên bản>.xpi` ở mục **Releases** (hoặc tự đóng gói, xem bên dưới).
2. Trong Betterbird: **Công cụ → Tiện ích bổ sung và Giao diện → ⚙ → Cài đặt tiện ích bổ sung từ tệp…** rồi chọn tệp `.xpi`.

## Tự đóng gói

Cần Windows PowerShell 5.1 trở lên:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

Lệnh này gộp TinyMCE thành `compose/tinymce.bundle.js` (tệp sinh ra, không nằm trong git), rồi tạo `../RibbonPen-<phiên bản>.xpi`.

## Thử giao diện ngoài Betterbird

`test/harness.html` chạy ribbon trên một trang thường với API WebExtension giả lập:

```bash
node test/serve.js   # rồi mở http://localhost:5178/test/harness.html
```

## Cấu trúc

| Đường dẫn | Vai trò |
|---|---|
| `background.js` | Đăng ký compose script, cầu nối RPC, đồng bộ nội dung trước khi gửi |
| `compose/` | `inject.js` (khởi động TinyMCE), `ribbon.js` + `ribbon.css` (giao diện), `icons.js` |
| `experiments/chromecss/` | Experiment API: chèn CSS bố cục, ẩn/hiện thanh định dạng gốc |
| `chrome/compose-layout.css` | CSS bố cục hộp tệp đính kèm |
| `options/` | Trang cài đặt |
| `tinymce/` | TinyMCE 8.6.0 tự lưu trữ (GPL) |
| `tools/bundle.ps1` | Tạo bundle TinyMCE |
| `KE-HOACH.md` | Kế hoạch, đánh giá khả thi, nhật ký các bản |

## Ghi nhận

- Ý tưởng nạp TinyMCE vào cửa sổ soạn thư tham khảo [Thunderpen](https://github.com/kencncmis-spec/Thunderpen).
- Bố cục và phong cách ribbon lấy cảm hứng từ [ThunderbirdComposeBar](https://github.com/vagner-dias/ThunderbirdComposeBar). Mã nguồn của hai dự án trên **không** được sao chép; RibbonPen được viết mới.
- [TinyMCE](https://www.tiny.cloud/) © Tiny Technologies, dùng theo GPL-2.0-or-later (xem `LICENSES/tinymce-license.md`).
- Biểu tượng từ [Lucide](https://lucide.dev/) (ISC, xem `LICENSES/lucide-ISC.txt`).

## Giấy phép

[GPL-3.0-or-later](LICENSE). Các thành phần bên thứ ba giữ giấy phép riêng như nêu trên.
