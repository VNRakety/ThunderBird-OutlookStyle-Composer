# RibbonPen: kế hoạch và đánh giá khả thi

Add-on cho **Betterbird 153.6** (cũng chạy được trên Thunderbird 128 trở lên). Add-on này:

- thay trình soạn thư bằng **TinyMCE 8.6** (theo cách làm của Thunderpen);
- điều khiển TinyMCE bằng **thanh ribbon kiểu Outlook** (theo giao diện của ThunderbirdComposeBar).

## 1. Hai repo nguồn

| | Thunderpen | ThunderbirdComposeBar ("Faixa") |
|---|---|---|
| Kiến trúc | Manifest V2, `composeScripts`. TinyMCE được nạp bằng `fetch` + `eval` vào tài liệu soạn thư. | Manifest V3 cùng **WebExtension Experiment** (mã đặc quyền, chiếm khoảng 600 KB JS). Thanh ribbon được chèn vào `messengercompose.xhtml`. |
| Trình soạn | TinyMCE (inline mode) | Editor gốc Gecko (`nsIHTMLEditor` / `execCommand`) |
| Phiên bản yêu cầu | TB 115 trở lên | TB/ESR 153 trở lên |
| Giấy phép | **Không ghi** | **Không ghi** (chỉ có biểu tượng Lucide theo ISC) |

## 2. Đánh giá khả thi

**Kết luận: khả thi.** Tuy nhiên **không thể ghép thẳng hai add-on lại với nhau.**

- Engine ribbon của ComposeBar sửa DOM qua editor gốc Gecko. TinyMCE lại giữ mô hình và lịch sử hoàn tác (undo) riêng. Nếu chạy cả hai trên cùng một vùng soạn thì sẽ có hai lịch sử undo, trạng thái nút sai và định dạng xung đột. Muốn dùng nguyên engine ComposeBar thì phải viết lại khoảng 130 KB `engine.js` để chuyển lệnh sang TinyMCE. Phần việc này nhiều rủi ro và tốn nhiều tuần.
- Hai repo đều **không có giấy phép**, nên chép nguyên mã của chúng vào add-on để phân phối là không ổn. Riêng biểu tượng Lucide (ISC) và TinyMCE (GPL) thì dùng hợp lệ.
- **Hướng đã chọn:** viết mới một add-on, *mô phỏng* bố cục và phong cách ribbon của ComposeBar, và dùng *kỹ thuật* nạp TinyMCE của Thunderpen. Mọi nút ribbon đều gọi thẳng API của TinyMCE (`editor.execCommand`, `formatter`). Nhờ vậy chỉ có một engine và một lịch sử undo.

### Rủi ro và giới hạn

| Mức | Nội dung |
|---|---|
| Trung bình | Ribbon nằm **trong vùng nội dung thư**, ngay dưới phần Người nhận/Tiêu đề, chứ không nằm trên cùng cửa sổ như ComposeBar. Muốn đưa lên trên cùng thì phải dùng Experiment (xem giai đoạn 3). |
| Trung bình | Phải dùng Manifest **V2**, vì MV3 cấm `eval` trong content script, mà TinyMCE chỉ nạp được theo cách đó trong trang `about:blank?compose`. TB/Betterbird 153 vẫn hỗ trợ MV2. |
| Thấp | Bản nháp lưu bằng Ctrl+S hoặc tự động lưu vẫn còn khung `#rp-content` và vài thuộc tính `data-mce-*`. Khi mở lại bản nháp, add-on tự dọn. Thư **gửi đi** thì sạch, vì nội dung được lấy từ `editor.getContent()` qua `onBeforeSend`. |
| Thấp | Nếu gửi lỗi (ví dụ lỗi SMTP), cửa sổ soạn quay về editor gốc, nội dung vẫn còn nguyên nhưng mất ribbon. |
| Thấp | Sau khi bấm "Trình soạn gốc", không bật lại được ribbon trong cùng cửa sổ; muốn dùng lại thì mở cửa sổ soạn thư mới. |
| Thấp | Ribbon không thay được thanh công cụ gốc của Betterbird (Gửi, Chính tả, Đính kèm…). Thanh gốc vẫn hiển thị song song. |

## 3. Kế hoạch

**Giai đoạn 1 (MVP, đã làm trong bản 0.1.0)**

1. Nạp TinyMCE (bản chính thức từ npm) với 20 plugin và tiếng Việt. Không dùng thanh công cụ và menu của TinyMCE.
2. Dựng ribbon trong **Shadow DOM**. Trình xuất HTML của Thunderbird bỏ qua Shadow DOM, nên ribbon không bị lưu vào thư.
3. Các tab:
   - **Tệp**: Gửi, Gửi sau, Lưu nháp, Lưu làm mẫu, Cài đặt, Phím tắt.
   - **Trang chủ**:
     - Bộ nhớ tạm: Dán, Cắt, Sao chép, Sao chép định dạng.
     - Phông chữ: phông, cỡ, tăng/giảm cỡ, đổi chữ hoa/thường, xóa định dạng, B/I/U/S, chỉ số dưới/trên, màu tô sáng, màu chữ.
     - Đoạn văn: danh sách dấu chấm và đánh số (có kiểu), thụt lề, giãn dòng, căn lề, trích dẫn.
     - Kiểu: gallery (Bình thường, Tiêu đề 1–3, Trích dẫn, Mã).
     - Chèn nhanh và Chỉnh sửa.
   - **Chèn**: đính kèm tệp, bảng (lưới 10×8 kèm thao tác hàng/cột/gộp/tách ô), ảnh từ máy (nhúng base64), ảnh từ URL, liên kết, dấu trang, ngày giờ kiểu Việt, đường kẻ, khoảng trắng không ngắt, khối mã, emoji, ký hiệu.
   - **Định dạng**: định dạng gửi (HTML/văn bản thuần/cả hai), tô nền đoạn, viền đoạn, hướng chữ LTR/RTL, hiện khối, ký tự ẩn, mã HTML.
   - **Tùy chọn**: ưu tiên cao/thấp, xác nhận đã đọc, xác nhận đã nhận, Gửi sau, Lưu nháp, Lưu làm mẫu.
   - **Xem lại**: chính tả, đếm từ, tìm và thay thế, xem trước, phím tắt.
4. Thanh truy cập nhanh: Hoàn tác, Làm lại, Lưu, **Gửi**, Thu gọn ribbon. Ribbon có giao diện sáng/tối.
5. Cầu nối với background: `compose.sendMessage`, `saveMessage`, `addAttachment`, `setComposeDetails`, `onBeforeSend`.

**Bản 0.2.0 (đã làm)**

6. **Bố cục hộp đính kèm**: phần "fix attachment" trong `userChrome.css` được chuyển vào add-on (`chrome/compose-layout.css`). File này được nạp qua một Experiment rất nhỏ (`experiments/chromecss`), chỉ đăng ký stylesheet và chỉ áp dụng cho cửa sổ soạn thư. Có thể bật/tắt trong Cài đặt.
7. **Nút "Trình soạn gốc"** ở thanh truy cập nhanh, trong menu Tệp và trong Chèn → Hình minh họa. Nút này tắt TinyMCE và ribbon cho thư đang soạn, giữ nguyên nội dung, rồi trả quyền soạn về editor gốc của Betterbird, để chèn hoặc dán ảnh bằng chức năng gốc. Khi đó cầu nối gửi thư cũng ngắt, nên những gì soạn sau bằng editor gốc được gửi đúng.

**Bản 0.3.0 (đã làm)**

8. **Phông và cỡ chữ mặc định** (Cài đặt): áp dụng cho vùng soạn, và được bọc vào thư khi gửi (`<div style="font-family…; font-size…">`) để người nhận thấy đúng phông.
9. **Ẩn thanh định dạng gốc** (`#FormatToolbox`) khi ribbon đang bật (có thể tắt trong Cài đặt). Thanh này tự hiện lại khi bấm "Trình soạn gốc" hoặc khi tắt/gỡ add-on.
10. **Chèn → Chèn mẫu**: chèn nhanh mẫu thư trong thư mục Mẫu (Templates) của Betterbird, hoặc *mẫu nhanh* của RibbonPen. Mẫu nhanh có thể lưu từ vùng đang bôi đen, hoặc thêm/xóa trong Cài đặt. Cần thêm quyền `accountsRead` và `messagesRead`.

**Bản 0.4.0 (tối ưu tốc độ mở cửa sổ soạn thư)**

11. TinyMCE core, theme, model, icon, 20 plugin và gói tiếng Việt được gộp sẵn thành `compose/tinymce.bundle.js` (do `tools/bundle.ps1` tạo khi chạy `build.ps1`). File này được đăng ký làm compose script, nên Betterbird biên dịch và cache một lần. Trước đây, mỗi cửa sổ phải fetch và `eval` khoảng 25 file.
12. Lấy chi tiết thư, đọc cài đặt và chờ trích dẫn/chữ ký giờ chạy song song. Thời gian chờ body "yên" giảm từ 350 ms (tối đa 2,5 s) xuống 120 ms (tối đa 0,9 s). Bỏ yêu cầu HEAD kiểm tra file ngôn ngữ. CSS ribbon được tải trước.
13. *(0.4.1)* Bundle được bọc trong hàm `RP_TINYMCE_LOADER`. Gecko vẫn biên dịch sẵn bundle, nhưng TinyMCE chỉ chạy khi tài liệu soạn thư đã ổn định. Ở bản 0.4.0, TinyMCE chạy quá sớm, gắn vào tài liệu mà Betterbird sau đó thay mới, nên bị treo ở "đang nạp". Bản này thêm chốt an toàn 15 s: nếu TinyMCE không khởi tạo xong, add-on tự trả về trình soạn gốc.
14. Mở Error Console (Ctrl+Shift+J) để xem các mốc thời gian `[RibbonPen] … ms`.

**Bản 0.5.0**

15. **Danh sách**: CSS của vùng soạn luôn hiện dấu đầu dòng và số thứ tự (disc/circle/square, decimal). Khi tạo danh sách, Error Console ghi một dòng `[RibbonPen] danh sách:` cho biết kiểu hiển thị thực tế, để dò lỗi.
16. **Trích dẫn** (nút Trích dẫn): có viền trái trong trình soạn. Viền cũng được ghi vào `style` khi gửi, nên người nhận thấy giống vậy. Trích dẫn thư gốc (`type=cite`) giữ kiểu viền xanh của Betterbird.
17. **Menu chuột phải**: cắt, sao chép, dán, dán văn bản thuần; mở, sửa hoặc bỏ liên kết; thuộc tính ảnh; thao tác bảng khi đứng trong bảng; đậm, nghiêng, gạch chân, xóa định dạng; danh sách, thụt lề, trích dẫn; chọn tất cả. Giữ Shift khi nhấp chuột phải để mở menu gốc của Betterbird (gợi ý chính tả).
18. **Thước kẻ** (Định dạng → Hiển thị → Thước kẻ, hoặc trong Cài đặt): đơn vị cm, có 4 mốc giống Outlook: thụt dòng đầu, thụt treo, lề trái và lề phải. Kéo mốc để đổi `margin-left`, `text-indent`, `margin-right` của các đoạn đang chọn, theo bước 0,25 cm; giữ Alt để kéo tự do. Mỗi lần kéo hoàn tác được bằng Ctrl+Z.

**Bản 0.5.1**

19. **Kéo thả đổi kích thước ảnh**: chọn ảnh sẽ hiện khung xanh cùng 8 tay nắm, kèm nhãn kích thước (rộng × cao). Kéo góc để giữ tỷ lệ (giữ Shift để kéo tự do); kéo cạnh để đổi một chiều. Kích thước được ghi vào `width`/`height` và `style`, nên người nhận thấy đúng. Chuột phải vào ảnh có thêm mục "Kích thước gốc". Tay nắm này của RibbonPen, nằm trong Shadow DOM, không phụ thuộc tay nắm của TinyMCE.

**Bản 0.5.2**

20. **Ô Subject rộng bằng To/Cc/Bcc**: quy tắc CSS bố cục trước đây thu hẹp ô Subject hai lần (cả `#subject-box` lẫn `#msgSubject` bên trong), nên ngắn hơn các ô khác đúng 2 × 290 px. Đã bỏ phần thừa.
21. **Dán từ bộ nhớ tạm** (nút Dán, menu chuột phải, Dán văn bản thuần): đọc bằng quyền hệ thống qua Experiment `readClipboard` (văn bản, HTML và hình ảnh). Bấm Dán khi bộ nhớ tạm chỉ có ảnh (chụp màn hình, sao chép ảnh) thì chèn ảnh nhúng. Clipboard API của trình duyệt chỉ còn làm dự phòng. Không cần cấp thêm quyền: Experiment đã có quyền truy cập đầy đủ khi cài; add-on chỉ đọc khi bạn bấm Dán, không lưu và không gửi đi đâu.

**Bản 0.5.3**

22. **Ctrl+V dán ảnh đúng vị trí con trỏ**: trước đây ảnh có thể bị chèn vào đầu thư (lệnh dán ảnh mặc định của Betterbird không theo con trỏ trong vùng soạn). Giờ ribbon chặn lệnh dán ở pha capture khi bộ nhớ tạm chỉ có ảnh, ghi nhớ vị trí con trỏ rồi tự chèn ảnh vào đúng chỗ đó. Nếu `clipboardData` không lộ ảnh thì đọc qua Experiment `readClipboard`. Khi tiêu điểm đang ở ngoài vùng soạn, ảnh cũng được dán vào vị trí con trỏ đã nhớ. Dán có chữ hoặc HTML vẫn do TinyMCE xử lý như cũ; ô nhập trong ribbon không bị ảnh hưởng.

**Bản 0.6.0**

23. **Kéo viền bảng như Outlook**: bộ kéo viền riêng thay cho thanh kéo cột của TinyMCE (hầu như không chạy trong Gecko). Di chuột lên viền thì con trỏ đổi thành mũi tên kéo. Viền giữa hai cột đổi độ rộng hai cột kề nhau, bảng giữ nguyên độ rộng. Viền phải cùng đổi độ rộng bảng. Viền dưới một hàng đổi chiều cao hàng đó. Hỗ trợ ô gộp (colspan/rowspan). Độ rộng ghi bằng px trên từng ô và trên bảng để Outlook hiển thị đúng; mỗi lần kéo hoàn tác được bằng Ctrl+Z. Bảng mới không còn dùng `<colgroup>`.
24. **Định dạng khi chọn nhiều ô bảng**: trước đây bấm nút trên ribbon sẽ đặt lại vùng chọn về một ô, nên định dạng chỉ áp vào ô đầu hoặc ô cuối. Giờ khi đang chọn từ 2 ô trở lên, ribbon giữ nguyên vùng chọn; đậm, nghiêng, phông, cỡ chữ, màu, căn lề, tô nền, khung viền áp cho mọi ô. Menu chuột phải trong vùng ô đã chọn cũng không làm mất vùng chọn.
25. **Dán đúng chỗ sau khi chuyển ứng dụng**: khi cửa sổ mất tiêu điểm, ribbon nhớ vị trí con trỏ. Quay lại mà chưa bấm chuột thì con trỏ được đặt về chỗ cũ, và lệnh dán (văn bản, bảng, ảnh) hoặc gõ phím đi vào đúng vị trí đó thay vì đầu thư. Bấm chuột vào chỗ khác thì bỏ vị trí đã nhớ.

**Giai đoạn 2 (đề xuất)**: chèn và chọn chữ ký theo danh tính, Quick Parts (mẫu đoạn văn), kiểu chữ tự định nghĩa, nhớ màu gần đây, phím Alt hiện gợi ý phím tắt (KeyTips).

**Giai đoạn 3 (đề xuất)**: thêm một Experiment nhỏ để:

- đưa ribbon lên **trên cùng cửa sổ** như ComposeBar;
- ẩn `#FormatToolbox` và thanh công cụ gốc;
- chuyển nút Gửi cạnh danh sách người nhận.

## 4. Cấu trúc

```
RibbonPen/
  manifest.json        MV2, quyền: compose, compose.save, compose.send, storage, clipboard
  background.js        đăng ký composeScripts, RPC sang compose API, onBeforeSend
  compose/icons.js     dữ liệu biểu tượng Lucide (ISC)
  compose/ribbon.js    định nghĩa và dựng ribbon, lệnh TinyMCE, cập nhật trạng thái nút
  compose/ribbon.css   giao diện ribbon (trong Shadow DOM)
  compose/inject.js    nạp TinyMCE, bọc nội dung, cầu nối gửi/lưu
  compose/inject.css   bố cục tài liệu soạn thư
  chrome/compose-layout.css     bố cục hộp đính kèm (chuyển từ userChrome.css)
  experiments/chromecss/        experiment đăng ký CSS trên cho cửa sổ soạn thư
  options/             trang cài đặt (ngôn ngữ, tab mặc định, thu gọn, thanh định dạng nhanh, bố cục đính kèm)
  tinymce/             TinyMCE 8.6.0 chính thức (GPL) cùng gói tiếng Việt
  test/                bộ chạy thử trong trình duyệt (không đóng gói)
  build.ps1            đóng gói ra ../RibbonPen-<version>.xpi
```

## 5. Cài vào Betterbird

1. Mở **Công cụ → Tiện ích bổ sung và giao diện** (Add-ons and Themes).
2. Bấm biểu tượng bánh răng, chọn **Cài đặt tiện ích bổ sung từ tệp…** (Install Add-on From File…), rồi chọn `RibbonPen-0.6.0.xpi`. Vì add-on có Experiment, Betterbird sẽ hỏi cấp quyền truy cập toàn bộ; hãy đồng ý.
   Nếu `userChrome.css` vẫn giữ khối "fix attachment" thì hai bản CSS trùng nhau nhưng không gây xung đột. Có thể xóa khối đó khỏi `userChrome.css` để chỉ còn một nơi quản lý.
3. Nếu Betterbird báo add-on *chưa được ký*: vào **Cài đặt → Chung → Trình chỉnh sửa cấu hình** (Config Editor), đặt `xpinstall.signatures.required` = `false`, rồi cài lại. Cách khác: nạp tạm qua **Gỡ lỗi tiện ích** (Debug Add-ons) → *Load Temporary Add-on* → chọn `manifest.json`.
4. Mở cửa sổ soạn thư mới (định dạng HTML). Ribbon xuất hiện phía trên vùng nội dung.

Đóng gói lại sau khi sửa mã:

```
powershell -ExecutionPolicy Bypass -File build.ps1
```
