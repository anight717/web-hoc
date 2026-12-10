# TASKS — Danh sách việc

> Sổ việc chung của Claude và Gemini. Luật làm việc nằm ở `SPEC.md` mục 2.
> Mỗi lượt chỉ một bên làm. Bắt đầu lượt: đọc `SPEC.md`, file này và mục mới nhất của `HANDOFF.md`.

## Cách ghi

- **Trạng thái:** `Chờ` · `Đang làm` · `Chờ duyệt` (xong, chờ người dùng xem) · `Xong` · `Tạm dừng`.
- **Ai làm:** `Claude` · `Gemini` · `Người dùng`.
- Nhận việc → đổi sang `Đang làm`. Xong → `Chờ duyệt`. Chỉ **người dùng** chuyển sang `Xong`.
- Chỉ nhận việc của mình. Cần bên kia sửa gì → thêm một dòng vào mục **Yêu cầu giữa hai bên**, không tự sửa file của bên kia.
- **Lỗi của ai người đó sửa.** Trong lượt của mình, mỗi bên được rà phần của bên kia; thấy lỗi thì ghi vào **Yêu cầu giữa hai bên** (file, dòng, lỗi gì, đề xuất sửa).
- **Đề xuất cải tiến chéo.** Cũng trong lượt đó, nếu thấy phần của bên kia có thể làm tốt hơn thì ghi vào **Đề xuất cải tiến** (không bắt buộc). Không tự làm: chờ người dùng duyệt. Được duyệt → bên giữ file thêm thành việc mới.
- Việc phát sinh → thêm dòng mới với mã kế tiếp, không xóa dòng cũ.

---

## Chặng 2 · Dựng khung

| Mã | Việc | Ai làm | Trạng thái | Cần xong trước |
|---|---|---|---|---|
| T01 | Soạn `SPEC.md` | Claude | Xong | — |
| T02 | Soạn `TASKS.md`, `HANDOFF.md` | Claude | Xong | T01 |
| T03 | Soạn máy chủ `apps-script/` | Claude | Xong | T02 |
| T04 | Soạn `frontend/api.js`, `frontend/config.js` | Claude | Xong | T03 |
| T05 | Soạn `frontend/thuat-toan.js` kèm bộ kiểm thử | Claude | Xong | T02 |
| T06 | Soạn `frontend/index.html` thô để thử chức năng | Claude | Xong | T04, T05 |
| T07 | Viết lại `README.md` (giới thiệu, cài đặt) | Claude | Xong | T06 |
| T08 | Dán code vào Apps Script, đặt Script Properties, triển khai, gửi link máy chủ | Người dùng | Xong | T03 |
| T09 | Điền link máy chủ vào `config.js`, thử kết nối | Claude | Xong | T08 |
| T10 | Bật GitHub Pages | Người dùng | Xong | T06 |

## Chặng 3 · Giao diện và tính năng

| Mã | Việc | Ai làm | Trạng thái | Cần xong trước |
|---|---|---|---|---|
| T11 | Dựng giao diện chung: khung trang, thanh tab, phong cách, chế độ tối | Gemini | Xong | T10 |
| T12 | Rà T11; lớp dữ liệu chung `frontend/du-lieu.js` + kiểm thử | Claude | Xong | T11 |
| T13 | Tab Môn học (thêm môn, ngày/giờ/hình thức thi, hồ sơ môn) | Gemini | Xong | T12 |
| T14 | Tab Tổng quát (lịch thi + đếm ngược, đến hạn theo môn) | Gemini | Chờ duyệt | T13 |
| T15 | Tab Học (nhập câu, sửa/xóa, chạy lượt Học) | Gemini | Chờ duyệt | T24 |
| T16 | Tab Ôn tập (Nhớ lại / Trắc nghiệm, gợi ý, đáp án) | Gemini | Chờ | T15 |
| T17 | Tab Sổ lỗi | Gemini | Chờ | T16 |
| T18 | Tab Rep | Gemini | Chờ | T12 |
| T19 | Góc hỏi và hộp thư Claude | Gemini | Chờ | T16 |
| T20 | Rà và nối từng tab sau mỗi lượt Gemini | Claude | Chờ | mỗi tab |
| T21 | Lịch [Ôn] trùng giờ: chia phiên nối tiếp theo luật người dùng (SPEC 7) + kiểm thử | Claude | Chờ duyệt | T14 |
| T22 | Lớp dữ liệu kho trung chuyển trong `du-lieu.js` (đối chiếu skill `web-hoc`) + kiểm thử | Claude | Chờ | T15 |
| T23 | Giao diện kho trung chuyển trong tab Môn học | Gemini | Chờ | T22 |
| T24 | Lớp dữ liệu tab Học: bộ điều khiển lượt Học, sửa/xóa/nhập nhiều câu, giải thích chi tiết + kiểm thử | Claude | Chờ duyệt | T14 |

## Giai đoạn 2 (chưa mở)

| Mã | Việc | Ai làm | Trạng thái |
|---|---|---|---|
| T30 | Google Tasks (SPEC mục 9) | Claude | Tạm dừng |
| T31 | Sửa plugin Cố vấn học tập theo SPEC mục 14 | Claude | Chờ |

---

## Đề xuất cải tiến

Trạng thái: `Chờ người dùng` · `Duyệt → Txx` · `Không duyệt`. Chỉ người dùng đổi trạng thái.

| Ngày | Từ | Gửi | Phần | Đề xuất | Lợi ích · ảnh hưởng | Trạng thái |
|---|---|---|---|---|---|---|

---

## Yêu cầu giữa hai bên

| Ngày | Từ | Gửi | Nội dung | Trạng thái |
|---|---|---|---|---|
| 2026-12-10 | Claude | Gemini | T14: thẻ Lịch thi / Đến hạn bị kéo cao trên điện thoại (`nen.css`, `flex: 1 1 240px / 220px` khi xếp dọc); hiện nhãn "Phiên N" trong Lịch [Ôn] hôm nay. | Xong |
| 2026-12-10 | Claude | Gemini | T13: thêm `<script src="du-lieu.js"></script>` vào `frontend/index.html`, ngay sau `api.js`, trước `giao-dien/khung.js`. Các tab dùng `WebHocDuLieu` để đọc/ghi. | Xong |
