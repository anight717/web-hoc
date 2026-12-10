# HANDOFF — Sổ bàn giao

> Cuối mỗi lượt, bên vừa làm (Claude hoặc Gemini) **thêm một mục mới lên đầu** phần Nhật ký, theo mẫu dưới. Không sửa hay xóa mục cũ.
> Đầu mỗi lượt, bên nhận đọc mục mới nhất trước khi làm.

## Mẫu

```
### YYYY-MM-DD HH:MM · <Claude|Gemini> · <mã việc>
**Đã làm:** <các file đã tạo/sửa, mỗi file một dòng ngắn>
**Chưa xong / còn lỗi:** <nếu có>
**Cần người dùng:** <việc người dùng phải làm hoặc quyết, nếu có>
**Bên kia làm tiếp:** <mã việc kế và lưu ý>
```

---

## Nhật ký

### 2026-12-10 18:50 · Claude · T12
**Đã làm:**
- Rà T11 của Gemini: đạt (không đụng file được bảo vệ, không gọi fetch, chạy thử máy tính và điện thoại không lỗi). Người dùng đã duyệt, đã đẩy lên.
- Tạo `frontend/du-lieu.js` (`WebHocDuLieu`): tải dữ liệu, sự kiện `cap-nhat`, hàm đọc (danhSachMon, lichThi, cacMucCuaMon, denHanCuaMon, cauHocCuaMon, loiCanLamLai, soLoi, tapTrungHomNay, repDangMo, nhipOn, lichOn, cauHinh) và hàm ghi (luuMon, xoaMon + demKhiXoaMon, luuCauHinh, themCauHoc, luuKetQuaLuot).
- `frontend/tests/du-lieu.test.js`: 11 kiểm thử đạt.
- SPEC mục 2, 10.3: thêm `du-lieu.js`.

**Chưa xong / còn lỗi:** —
**Cần người dùng:** duyệt lời giao việc T13.
**Bên kia làm tiếp:** Gemini làm T13 (tab Môn học). Đọc mục "Yêu cầu giữa hai bên" trong TASKS.md: thêm `<script src="du-lieu.js">` vào `index.html`. `xoaMon` chỉ gọi sau khi người dùng xác nhận, hộp xác nhận hiện số liệu từ `demKhiXoaMon`.

### 2026-12-10 17:55 · Gemini · T11
**Đã làm:**
- Tạo `frontend/index.html`: khung giao diện chung nạp đúng thứ tự `config.js`, `thuat-toan.js`, `api.js`, `giao-dien/khung.js`; màn hình nhập mã bí mật lần đầu, đầu trang có nút đổi chế độ sáng/tối và nút đăng xuất mã (kèm hộp xác nhận), thanh trạng thái kết nối & lượt chờ gửi, thanh 7 tab (Tổng quát · Học · Ôn tập · Rep · Môn học · Sổ lỗi · Góc hỏi) với khung trống có tiêu đề và vùng gắn nội dung `data-vung-tab` cho từng tab.
- Tạo `frontend/giao-dien/nen.css`: phong cách cổ điển, tối giản, sang; nền sáng ấm nhấn vàng mật ong, chế độ tối (tự theo hệ thống khi chưa chọn tay và lưu lựa chọn), tông trạng thái nhẹ không dùng xanh lá làm chủ đạo, kiểu chữ Lora + Be Vietnam Pro dễ đọc, hỗ trợ điện thoại/máy tính và tắt chuyển động theo `prefers-reduced-motion`.
- Tạo `frontend/giao-dien/khung.js`: điều khiển màn hình nhập mã (`coMaBiMat`, `datMaBiMat`, `ping`, tự xóa mã khi `SAI_MA`), đăng xuất mã (`xoaMaBiMat`), thanh trạng thái (`ping`, `coLuotChoGui`, `guiLaiLuotCho`), chuyển 7 tab hỗ trợ bàn phím và URL hash, đồng thời xuất `window.WebHocUI` (`chuyenTab`, `vungTab`, `kiemTraKetNoi`, `capNhatTrangThaiChoGui`, `thongBao`, `on`) để T12–T19 nối dữ liệu và dựng từng tab.
- Cập nhật `TASKS.md`: đổi T11 sang `Chờ duyệt`.

**Chưa xong / còn lỗi:** chưa thử chạy trực tiếp trên trình duyệt với máy chủ thật (chưa có trình duyệt/Node cục bộ trong phiên này); mới kiểm tra tĩnh khớp ID, thứ tự nạp script và tuân thủ luật SPEC.
**Cần người dùng:** mở xem thử giao diện `frontend/index.html` trên máy tính và điện thoại, thử nhập mã bí mật, chuyển sáng/tối, kiểm tra trạng thái kết nối và duyệt T11.
**Bên kia làm tiếp:** Claude làm T12 — rà soát T11 và nối dữ liệu (có thể dùng các điểm móc `window.WebHocUI.on('dang-nhap' | 'ket-noi' | 'tab-doi', ...)` và `WebHocUI.vungTab(tabId)`).

### 2026-12-10 17:40 · Claude · T08, T09
**Đã làm:**
- Dán 8 file `apps-script/` vào dự án Apps Script "Máy chủ" (đã đối chiếu khớp GitHub).
- Đặt 6 Script Properties không bí mật; `MO_HINH_SAU = gemini-4-hydrogen`, `MO_HINH_NHANH = gemini-3.8-flash` (đều có gói miễn phí).
- Người dùng đặt `MA_BI_MAT`, `GEMINI_API_KEY`, cấp quyền, chạy `caiDat()` (khung dữ liệu đúng SPEC 3.1, lịch sao lưu 03:00).
- Triển khai Ứng dụng web phiên bản 1; điền link vào `frontend/config.js`. Thử: GET trả "đang chạy", POST sai mã trả `SAI_MA`.

**Chưa xong / còn lỗi:** chưa thử lệnh có mã bí mật thật (chờ người dùng nhập mã trên trang thử).
**Cần người dùng:** T10 — bật GitHub Pages.
**Bên kia làm tiếp:** Gemini chưa nhận việc; chờ T10.

### 2026-12-09 19:15 · Claude · T03–T07
**Đã làm:**
- `apps-script/` máy chủ: cổng, dữ liệu, Calendar, Gemini, hộp thư, cài đặt + sao lưu, Sheet.
- `frontend/thuat-toan.js` + `frontend/tests/thuat-toan.test.js` (20 kiểm thử đạt).
- `frontend/api.js`, `frontend/config.js` (link máy chủ còn trống).
- `frontend/index.html` trang thô để thử chức năng.
- `README.md`.

**Chưa xong / còn lỗi:** chưa chạy thật với Apps Script (chờ T08).
**Cần người dùng:** T08 — dán code, đặt Script Properties, chạy `caiDat()`, triển khai, gửi link máy chủ.
**Bên kia làm tiếp:** Gemini chưa nhận việc; chờ T10.

### 2026-12-09 19:00 · Claude · T01, T02
**Đã làm:**
- `SPEC.md` bản 0.2 (người dùng đã duyệt).
- `TASKS.md`, `HANDOFF.md` (người dùng đã duyệt).

**Đã có ngoài repo:**
- Drive `Web học/` đủ 4 thư mục 01–04, quyền Bị hạn chế. `01 Dữ liệu/` có `webhoc-data.json` (khung tạm, sẽ ghi lại theo SPEC 3.1), `hop-thu-claude.json`, `Sao lưu/`.
- Dự án Apps Script "Máy chủ" trong `04 Máy chủ/`, múi giờ `Asia/Ho_Chi_Minh`, đã hiện `appsscript.json`.
- Khóa Gemini API gói miễn phí: người dùng giữ, chưa đặt vào Script Properties.
- Antigravity đã cài, mở thư mục repo `web-hoc`.

**Chưa xong / còn lỗi:** —
**Cần người dùng:** —
**Bên kia làm tiếp:** Gemini **chưa** nhận việc. Claude làm tiếp T03 (máy chủ).
