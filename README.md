# Web học

Web cá nhân để học và ôn tập mọi môn theo Active Recall, chạy theo plugin **Cố vấn học tập**.
Luật chung nằm ở [`SPEC.md`](SPEC.md). Danh sách việc ở [`TASKS.md`](TASKS.md), sổ bàn giao ở [`HANDOFF.md`](HANDOFF.md).

## Cấu trúc

| Phần | Ở đâu | Ai giữ |
|---|---|---|
| Giao diện | `frontend/` → GitHub Pages | Gemini (trừ 3 file dưới) |
| Gọi máy chủ | `frontend/api.js`, `frontend/config.js` | Claude |
| Thuật toán lịch ôn | `frontend/thuat-toan.js` (+ `frontend/tests/`) | Claude |
| Máy chủ | `apps-script/` → dán vào Google Apps Script | Claude |
| Dữ liệu | Google Drive `Web học/01 Dữ liệu/webhoc-data.json` | Chỉ máy chủ ghi |

Khóa Gemini API và mã bí mật **chỉ** nằm trong Script Properties của Apps Script, không bao giờ có trong repo.

## Cài đặt

1. **Máy chủ:** dán các file trong `apps-script/` vào dự án Apps Script "Máy chủ", đặt Script Properties (`SPEC.md` mục 5.4), chạy hàm `caiDat()` một lần, rồi triển khai dạng Ứng dụng web (thực thi với: Tôi; ai có quyền truy cập: Bất kỳ ai).
2. **Cấu hình:** dán link triển khai (`.../exec`) vào `frontend/config.js` → `mayChu`.
3. **Giao diện:** bật GitHub Pages cho repo, nguồn là nhánh `main`. Trang nằm ở `https://anight717.github.io/web-hoc/frontend/`; trang thử chức năng ở `frontend/thu-nghiem.html`.
4. Mở trang, nhập mã bí mật một lần.

## Kiểm thử thuật toán

```
node frontend/tests/thuat-toan.test.js
```

## Quy tắc sửa

- Sửa logic → sửa `SPEC.md` trước, người dùng duyệt, rồi mới sửa code.
- Claude và Gemini làm lần lượt; cuối mỗi lượt ghi `HANDOFF.md`.
- Không sửa file của bên kia; cần đổi thì ghi vào `TASKS.md`.
