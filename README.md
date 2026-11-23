<a id="english"></a>

# RibbonPen – TinyMCE + Outlook-style Ribbon for Betterbird / Thunderbird

**English** · [Tiếng Việt](#vietnamese)

An add-on that replaces the Betterbird/Thunderbird compose editor with **TinyMCE 8**, driven by an **Outlook-style ribbon**.

## Features

- Multi-tab ribbon: Home, Insert, Format, Options, Review. Light/dark themes and a collapsible mode.
- TinyMCE editing: lists, tables, links, images, code, symbols, find and replace, and more.
- **Drag-to-resize images** (8 handles; corners keep the aspect ratio, hold Shift to resize freely).
- **Ruler** with draggable markers for first-line indent, hanging indent, left and right margins.
- **Context menu** for text, links, images and tables. Shift + right-click opens the native menu (spelling suggestions).
- **Quick templates**: insert from the Betterbird Templates folder or from RibbonPen's own quick snippets.
- **Paste button** reads the system clipboard (text, HTML and images, including screenshots) through the add-on's Experiment API. It reads only when you click Paste, and nothing is stored or sent anywhere.
- Default font and size; hides the native formatting toolbar while the ribbon is active.
- **Native editor** button to switch back to Betterbird's own editor (for example, to insert or paste images with the native feature).
- Fixes the attachment-pane layout in the compose window (can be turned off in Settings).
- Fast startup: TinyMCE is pre-bundled into one file; a 15-second safety net falls back to the native editor if initialization fails.

## Requirements

Betterbird or Thunderbird **128 or later**. The add-on uses Manifest V2 and a small Experiment API (`experiments/chromecss`), so Betterbird will ask for full-access permission on install.

## Installation

1. Download `RibbonPen-<version>.xpi` from **Releases** (or build it yourself, see below).
2. In Betterbird: **Tools → Add-ons and Themes → ⚙ → Install Add-on From File…**, then pick the `.xpi`.

## Build from source

Requires Windows PowerShell 5.1 or later:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1
```

This bundles TinyMCE into `compose/tinymce.bundle.js` (a generated file, not tracked by git) and creates `../RibbonPen-<version>.xpi`.

## Try the UI outside Betterbird

`test/harness.html` runs the ribbon on a regular page with a mock WebExtension API:

```bash
node test/serve.js   # then open http://localhost:5178/test/harness.html
```

## Project layout

| Path | Role |
|---|---|
| `background.js` | Registers compose scripts, RPC bridge, syncs content before sending |
| `compose/` | `inject.js` (starts TinyMCE), `ribbon.js` + `ribbon.css` (UI), `icons.js` |
| `experiments/chromecss/` | Experiment API: injects layout CSS, shows/hides the native formatting toolbar |
| `chrome/compose-layout.css` | Attachment-pane layout CSS |
| `options/` | Settings page |
| `tinymce/` | Self-hosted TinyMCE 8.6.0 (GPL) |
| `tools/bundle.ps1` | Builds the TinyMCE bundle |
| `KE-HOACH.md` | Plan, feasibility assessment and per-version log (in Vietnamese) |

## Credits

- The idea of loading TinyMCE into the compose window follows [Thunderpen](https://github.com/kencncmis-spec/Thunderpen).
- The ribbon layout and style are inspired by [ThunderbirdComposeBar](https://github.com/vagner-dias/ThunderbirdComposeBar). No source code from either project was copied; RibbonPen was written from scratch.
- [TinyMCE](https://www.tiny.cloud/) © Tiny Technologies, used under GPL-2.0-or-later (see `LICENSES/tinymce-license.md`).
- Icons from [Lucide](https://lucide.dev/) (ISC, see `LICENSES/lucide-ISC.txt`).

## License

[GPL-3.0-or-later](LICENSE). Third-party components keep their own licenses as noted above.

---

<a id="vietnamese"></a>

# RibbonPen – TinyMCE + Ribbon kiểu Outlook cho Betterbird / Thunderbird

[English](#english) · **Tiếng Việt**

Add-on thay trình soạn thư của Betterbird/Thunderbird bằng **TinyMCE 8** và điều khiển nó qua **thanh ribbon kiểu Outlook**.

## Tính năng

- Ribbon nhiều tab: Trang chủ, Chèn, Định dạng, Tùy chọn, Xem lại. Có chế độ sáng/tối và thu gọn.
- Soạn thảo bằng TinyMCE: danh sách, bảng, liên kết, ảnh, mã, ký hiệu, tìm và thay thế…
- **Kéo thả đổi kích thước ảnh** (8 tay nắm; góc giữ tỷ lệ, giữ Shift để kéo tự do).
- **Thước kẻ** kéo mốc để căn lề, thụt dòng đầu, thụt treo, lề phải.
- **Menu chuột phải** theo ngữ cảnh (văn bản, liên kết, ảnh, bảng). Shift + chuột phải để mở menu gốc (gợi ý chính tả).
- **Chèn mẫu nhanh**: mẫu trong thư mục Templates của Betterbird và mẫu nhanh của RibbonPen.
- **Nút Dán** đọc bộ nhớ tạm hệ thống (văn bản, HTML và hình ảnh, kể cả ảnh chụp màn hình) qua Experiment API của add-on. Chỉ đọc khi bạn bấm Dán, không lưu và không gửi đi đâu.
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
| `KE-HOACH.md` | Kế hoạch, đánh giá khả thi, nhật ký các bản (tiếng Việt) |

## Ghi nhận

- Ý tưởng nạp TinyMCE vào cửa sổ soạn thư tham khảo [Thunderpen](https://github.com/kencncmis-spec/Thunderpen).
- Bố cục và phong cách ribbon lấy cảm hứng từ [ThunderbirdComposeBar](https://github.com/vagner-dias/ThunderbirdComposeBar). Mã nguồn của hai dự án trên **không** được sao chép; RibbonPen được viết mới.
- [TinyMCE](https://www.tiny.cloud/) © Tiny Technologies, dùng theo GPL-2.0-or-later (xem `LICENSES/tinymce-license.md`).
- Biểu tượng từ [Lucide](https://lucide.dev/) (ISC, xem `LICENSES/lucide-ISC.txt`).

## Giấy phép

[GPL-3.0-or-later](LICENSE). Các thành phần bên thứ ba giữ giấy phép riêng như nêu trên.
