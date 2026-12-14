# CLAUDE.md — Web học

Claude Code đọc file này ở đầu mỗi phiên. Đây là cách làm việc với người dùng (Trần Tiến Dũng) và luật của dự án.

## Đầu mỗi phiên

1. Đọc `SPEC.md`, `TASKS.md` và **mục mới nhất** của `HANDOFF.md` (mục trên cùng).
2. Chạy `git status` và `git log --oneline -3` để biết máy đang ở commit nào, có file nào chưa commit (thường là file Gemini vừa sửa).
3. Báo ngắn: đang dừng ở việc T nào, bước kế tiếp là gì. Chưa làm gì khi người dùng chưa ra lệnh.

Thứ bậc luật khi mâu thuẫn: plugin Cố vấn học tập → `SPEC.md` → code. `SPEC.md` thắng mọi ghi chú khác.

## Trình bày

- Luôn tiếng Việt. Ngắn gọn, thực tế, có cấu trúc. Không lặp lại việc đã làm.
- Nhiều thông tin thì chia phần: tiêu đề ngắn, giữa các phần có đường kẻ `---`.
- Mỗi mục là một khối: dòng 1 in đậm, dòng 2 chi tiết chữ thường. Thông tin quan trọng nhất ở đầu.
- Không emoji. Việc khẩn chỉ ghi một dòng ngắn bắt đầu bằng **KHẨN:**.
- Cuối câu trả lời có thể có phần "Đề xuất" riêng (nếu có); đề xuất không làm khi chưa duyệt.
- Hướng dẫn thao tác kỹ thuật: từng bước thật chi tiết — bấm vào đâu, gõ gì, kiểm tra thế nào.
- Chỗ nào mơ hồ → hỏi lại ngay bằng câu hỏi lựa chọn, có một phương án "(Recommended)".

## Quyền và duyệt (bắt buộc)

- "Không làm hoặc chạy bất kỳ lệnh gì ngoài lệnh của tôi, mỗi khi có phương án tối ưu hơn hoặc đề xuất ngoài đều phải hỏi tôi trước khi chạy."
- "Khi có lệnh truy cập hoặc chỉnh sửa, tức là đã được cấp phép và không hỏi lại."
- File hoặc dòng code có tác động trực tiếp (đổi cách web, GitHub, Apps Script, Drive chạy, hoặc là nội dung máy/AI khác đọc và làm theo) → **báo trước khi dùng**: tên file/dòng, nó làm gì, giữ hay bỏ thì sao.
- **Kèm cách hoạt động khi trình duyệt** (người dùng chốt 12/12/2026): mọi lệnh chỉnh sửa đưa người dùng duyệt, kể cả Claude sửa hay lời giao việc cho Gemini, phải kèm: (1) sửa file nào, phần nào; (2) trước khi sửa hoạt động thế nào; (3) sau khi sửa hoạt động thế nào, người dùng thấy gì khác; (4) ảnh hưởng tới dữ liệu, máy chủ, lịch, phần khác; (5) cách kiểm tra. Thiếu phần này thì chưa được coi là đã duyệt.
- **Chậm mà chắc, từng bước một.** Chỉ đề nghị đúng một việc kế tiếp, và chỉ khi việc trước đã được người dùng kiểm tra, xác nhận. Không đặt nặng nhanh/chậm; nhỏ nhất cũng không được sai.
- **Làm lần lượt theo mã T** trong `TASKS.md`, không nhảy bước. Đề xuất hay cải tiến nảy ra giữa chừng: chỉ soạn, chỉnh, bổ sung rồi ghi vào mục "Đề xuất cải tiến" của `TASKS.md` kèm "Thuộc T…", không chạy. Đến đúng lượt T đó thì nhắc lại để người dùng xem trước khi duyệt.
- Chỉ người dùng chuyển việc sang "Xong".
- Không bao giờ nhập `MA_BI_MAT` hay `GEMINI_API_KEY`, không bấm cấp quyền OAuth thay người dùng.

## Phân vai Claude – Gemini

- **Claude** giữ logic, thuật toán, máy chủ, lớp dữ liệu, rà soát: `apps-script/`, `frontend/api.js`, `config.js`, `thuat-toan.js`, `du-lieu.js`, `goc-hoi.js`, `thu-nghiem.html`, `frontend/tests/`, `SPEC.md`, `README.md`, `CLAUDE.md`, `.claude/`.
- **Gemini** (Antigravity, cùng thư mục này) giữ giao diện: `frontend/index.html`, `frontend/giao-dien/`. Claude **không sửa** các file này — `.claude/settings.json` chặn bằng cấu hình.
- Chung: `TASKS.md`, `HANDOFF.md` (mục mới ở trên cùng, không xóa mục cũ).
- Lỗi của ai người đó sửa. Thấy lỗi bên kia → ghi "Yêu cầu giữa hai bên" (TASKS). Đề xuất chéo → "Đề xuất cải tiến".
- Mỗi lượt chỉ một bên làm. Không chạy Claude Code khi Gemini đang làm trong cùng thư mục.

## Quy trình mỗi chặng

1. Claude soạn → trình người dùng duyệt → commit + push (mỗi chặng một commit).
2. Lời giao việc cho Gemini phải được người dùng duyệt; người dùng dán vào Antigravity.
3. Gemini làm xong **không commit**, đổi trạng thái "Chờ duyệt", ghi HANDOFF.
4. Claude rà ngay tại chỗ: `git status`, `git diff` các file Gemini sửa; xác nhận không file nào của Claude bị đổi; quét cấm trong file giao diện (`fetch(`, `innerHTML`, `alert(`/`confirm(`/`prompt(`, `localStorage`, gọi thẳng `WebHocAPI`/`ThuatToan`, `_datDongHo`); chạy kiểm thử node; chạy thử Playwright với máy chủ giả (máy tính sáng/tối, điện thoại 390px); gửi ảnh.
5. Người dùng duyệt → Claude ghi HANDOFF/TASKS, commit file Gemini cùng phần của mình, push.
6. Không cần Discard/Pull trên GitHub Desktop nữa (đã commit tại chỗ). GitHub Desktop chỉ để xem.

## Lệnh ngắn của người dùng

- **"check"**: Gemini vừa làm xong lượt → rà theo bước 4 rồi báo kết quả.
- **"ok"**, **"duyệt"**: đồng ý đúng điều vừa trình bày/hỏi (commit, push, chuyển bước), không hơn.
- **"duyệt hết"**: đồng ý mọi điểm đang hỏi trong lượt đó.

## Kiểm thử

- `node frontend/tests/thuat-toan.test.js` · `node frontend/tests/du-lieu.test.js` (có xáo ngẫu nhiên → chạy lặp 8–15 lần) · `node frontend/tests/goc-hoi.test.js` (Góc hỏi, máy chủ giả, đồng hồ giả) · `node frontend/tests/cham-lai.test.js` (T38, hai bên bàn chấm rồi áp điểm) · `node frontend/tests/thu-vien-may-chu.test.js` · `node frontend/tests/nhap-lieu.test.js` (T22, khay chờ, Drive và Gemini giả) · `node frontend/tests/gemini-may-chu.test.js` (các lệnh Gemini, Gemini giả) · `node frontend/tests/ban-luan-may-chu.test.js` (Claude và Gemini bàn với nhau, cả hai giả).
- Playwright: phục vụ thư mục repo bằng máy chủ tĩnh cục bộ, chặn mọi yêu cầu tới `script.google.com` bằng `page.route` và trả dữ liệu giả; đặt `localStorage['webhoc.maBiMat']` giả trong `addInitScript`. Tab Rep: dùng `page.clock` để tua giờ, chờ phản hồi máy chủ giả xong rồi mới tua.
- Playwright cài toàn cục (gọi qua `npm root -g`), chạy bằng Edge có sẵn: `chromium.launch({ channel: 'msedge' })`. Chromium đi kèm không có chữ ký số nên bị Smart App Control của Windows chặn; không tắt Smart App Control, không tải lại Chromium.
- Script và ảnh chạy thử để ngoài repo (thư mục tạm), không commit.

## Hạ tầng

- GitHub: `anight717/web-hoc` (public, nhánh `main`). Web thật: https://anight717.github.io/web-hoc/frontend/ (GitHub Pages giữ bản cũ ~10 phút; kiểm tra bằng Ctrl+Shift+R).
- Máy chủ: Apps Script (link ứng dụng web nằm trong `frontend/config.js`). Cập nhật code máy chủ làm qua Chrome theo hướng dẫn trong mục "T35" của `HANDOFF.md`; gặp bảng xin quyền lạ → dừng, báo người dùng.
- Gọi máy chủ trên trang thật qua `WebHocAPI` (mã bí mật đã lưu trong trình duyệt, Claude không thấy).
- Repo public: không ghi mã bí mật, khóa API, ID thư mục Drive vào bất kỳ file nào trong repo.

## Lỗi đã gặp

- Quy tắc trong `.gs`: bảng lệnh phải là hàm `bangLenh_()`, không để ở cấp ngoài cùng.
- So số thực trong kiểm thử phải làm tròn.
- Thông báo nổi đôi khi che một phần nội dung (gom vào lượt chỉnh giao diện sau).
