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
