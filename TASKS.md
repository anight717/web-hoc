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
- **Đề xuất trong mọi lần trao đổi.** Ở mọi lệnh và lần trao đổi với người dùng, mỗi bên đều có thể nêu thêm đề xuất cải tiến (nếu có), tách riêng khỏi phần trả lời chính; chỉ làm khi người dùng duyệt.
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
| T14 | Tab Tổng quát (lịch thi + đếm ngược, đến hạn theo môn) | Gemini | Xong | T13 |
| T15 | Tab Học (nhập câu, sửa/xóa, chạy lượt Học) | Gemini | Xong | T24 |
| T16 | Tab Ôn tập (Nhớ lại / Trắc nghiệm, gợi ý, đáp án) | Gemini | Xong | T27 |
| T17 | Tab Sổ lỗi | Gemini | Xong | T32 |
| T18 | Tab Rep | Gemini | Xong | T33 |
| T19 | Góc hỏi và hộp thư Claude (SPEC 6.2, 6.6 bản 0.10): nút "Hỏi" và "Hỏi kỹ", cảnh báo màu, tiến độ bàn, xem tranh luận, số lần bàn còn lại; tab Học/Ôn/Sổ lỗi vẽ lại khi câu đang làm bị đổi màu từ Góc hỏi | Gemini | Chờ | T37 |
| T20 | Rà và nối từng tab sau mỗi lượt Gemini | Claude | Chờ | mỗi tab |
| T21 | Lịch [Ôn] trùng giờ: chia phiên nối tiếp theo luật người dùng (SPEC 7) + kiểm thử | Claude | Xong | T14 |
| T22 | Thư viện 02 (SPEC 3.3): định dạng file có cấu trúc (theo mẫu `02-Du-lieu-web`), máy chủ liệt kê/đọc thư mục 02, lớp dữ liệu nhập câu vào Học/Ôn có `nguonNhap`, chống nhập trùng + kiểm thử. Gửi thiết kế cho người dùng duyệt trước khi viết code | Claude | Tạm dừng · xong bước 1 (máy chủ đọc 02) | T15 |
| T23 | Giao diện thư viện 02: duyệt môn → file → câu, "Vào Học" / "Vào Ôn", hiện "Đã nhập" | Gemini | Chờ | T22 |
| T24 | Lớp dữ liệu tab Học: bộ điều khiển lượt Học, sửa/xóa/nhập nhiều câu, giải thích chi tiết + kiểm thử | Claude | Xong | T14 |
| T25 | Tải file lên web (SPEC 3.3): kiểm tra file, nhập thẳng vào web hoặc máy chủ lưu vào 02 + kiểm thử. Gửi thiết kế cho người dùng duyệt trước | Claude | Chờ | T23 |
| T26 | Giao diện tải file lên: chọn "Chỉ nhập vào web" hoặc "Lưu vào 02 rồi chọn câu" | Gemini | Chờ | T25 |
| T27 | Lớp dữ liệu tab Ôn tập: chia phần theo chủ đề, bộ điều khiển lượt Ôn (câu theo cấp, hỏi lại, câu Cấp 1, sổ lỗi), giải thích chi tiết mục + kiểm thử | Claude | Xong | T15 |
| T28 | Đề xuất Gemini (đã duyệt): `cauHienTai()` lượt Ôn trả `boiCanh`; thêm `dapAnGocChoTuCham()` (chỉ mở sau khi chấm Gemini lỗi) + kiểm thử | Claude | Xong | T16 |
| T29 | Tab Ôn tập dùng `boiCanh` (hiện đoạn đọc chung) và `dapAnGocChoTuCham()` (thay cho đọc thẳng dữ liệu khi tự chấm) | Gemini | Xong | T28 |
| T32 | Lớp dữ liệu tab Sổ lỗi (SPEC 4.10 bản 0.8): một lỗi mở mỗi mục, tự điền `saiGi`/`loaiLoi`, tự đóng khi Ôn Xanh, bộ điều khiển "Làm lại" + kiểm thử | Claude | Xong | T29 |
| T33 | Lớp dữ liệu tab Rep (SPEC 4.15 bản 0.9): gợi ý độ dài/nghỉ theo trạng thái, trần ngày, bộ điều khiển rep (mở, gia hạn, phép thử 2 phút, giờ vượt, đóng, nghỉ), nhắc dở 3 rep + kiểm thử | Claude | Xong | T17 |
| T34 | Tab Rep dùng cờ `st.coTheBoDong` của `dk.trangThai()` để hiện/ẩn nút "Làm tiếp" ở bước đóng rep (thay cho tự so `Date.now()` với `ketThucDuKien`) | Gemini | Xong | T18 |
| T35 | Chuyển Claude sang Claude Code: `CLAUDE.md`, `.claude/settings.json` (chặn sửa file giao diện), SPEC mục 2 (luật làm lần lượt, nơi làm việc) | Claude | Xong | — (người dùng cho làm ngay 12/12) |
| T36 | Máy chủ cho Claude và Gemini bàn với nhau (SPEC 6.6, 3.4, 5.1). Bước 1: soạn bộ quy tắc chung, Gemini rà, người dùng duyệt. Bước 2: lệnh `moBan`/`banLuan`/`xemBan`, phiếu một lần, kho câu đã thống nhất, đếm giới hạn 60%, kiểm tra lộ đáp án theo nội dung + kiểm thử. Bước 3: triển khai, người dùng dán khóa tác vụ; đo lại hạn mức mỗi lần bàn, chỉnh số 20/130 | Claude | Chờ | T34 |
| T37 | Lớp dữ liệu Góc hỏi và hộp thư: giữ câu đang làm của Học/Ôn/Sổ lỗi, áp luật 6.2 (Vàng, Đỏ, lần hỏi lại), lưu trao đổi trên trình duyệt, theo dõi lần bàn, đọc thư + kiểm thử | Claude | Chờ | T36 |
| T38 | Áp điểm hai bên đã thống nhất vào màu và lịch (SPEC 6.3): gom câu cần bàn theo lượt, tính lại lượt mới nhất, mục đã có lượt mới hơn thì chỉ ghi nhận xét + kiểm thử. Trước T38 web chỉ hiện điểm và nhận xét | Claude | Chờ | T19 |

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
| 2026-12-11 | Gemini | Claude | `du-lieu.js` (`boDieuKhienRep.trangThai`, dòng 1227–1239) | Trả thêm cờ `coTheBoDong: !!(choDong && r.pha === 'hoc' && now < r.ketThucDuKien)` (tương tự `coTheGiaHan`). | Giao diện bước `"dong"` biết chính xác khi nào hiện/ẩn nút `"Làm tiếp"` theo đúng `dongHo()` của lớp dữ liệu (kể cả trong kiểm thử `_datDongHo`), không phải tự so `Date.now() < st.rep.ketThucDuKien`. Chỉ thêm 1 trường đọc, không đổi dữ liệu lưu hay luật Rep. | Duyệt → T33 (Claude làm 11/12), T34 (Gemini) |
| 2026-12-11 | Gemini | Claude | `du-lieu.js` (`batDauLamLai` → `cauDaSai`, dòng 1014–1017) | Khi tính `cauTruoc` gửi `raCauGemini` cho lần "Làm lại", xét cả `l.lamLai` gần nhất (không chỉ `l.lanSai` và `l.cauHoi`). | Khi làm lại 2 lần liên tiếp (lần 1 chưa đạt Xanh, bấm Làm lại tiếp), Gemini biết câu vừa hỏi ở lần làm lại trước để không lặp lại nguyên văn (SPEC 6.5); chỉ đổi chuỗi `cauTruoc` gửi Gemini, không đổi cấu trúc dữ liệu hay luật chấm. | Duyệt → T32 (Claude làm 11/12, thêm kiểm thử) |
| 2026-12-11 | Gemini | Claude | `du-lieu.js` (`boDieuKhienOn.cauHienTai`) | Trả thêm `boiCanh` (đoạn đọc chung từ `cauGocCuaMuc(muc)`) cho mục sinh từ câu Học thuộc cụm đọc hiểu. | Khi ôn cụm đọc hiểu ở tab Ôn tập, giao diện hiển thị được đoạn văn chung đồng bộ với tab Học; chỉ thêm 1 trường đọc, không đổi luật hay dữ liệu lưu. | Duyệt → T28, T29 |
| 2026-12-11 | Gemini | Claude | `du-lieu.js` (`boDieuKhienOn`) | Cung cấp hàm `dapAnGocChoTuCham()` (chỉ dùng sau khi `chamTuLuan` lỗi) trên bộ điều khiển lượt Ôn. | Giao diện tự chấm đối chiếu đáp án gốc đi trọn qua bộ điều khiển thay vì đọc `WebHocDuLieu.duLieu().muc[id]`; tách rạch ròi lớp dữ liệu và UI. | Duyệt → T28, T29 |
| 2026-12-11 | Gemini | Claude | `du-lieu.js` (`soanCauChoMuc`, `chamTuLuan`) & `Gemini.gs` | Truyền kèm `boiCanh` (hoặc gộp làm ngữ cảnh khi `nguonGoc` trống) cho `raCauGemini` và `chamGemini` khi mục thuộc cụm đọc hiểu. | Giúp Gemini soạn câu Cấp 2–4 và chấm tự luận bám đúng đoạn văn chung (nhất là 13 bài đọc ESP Finance khi `nguonGoc` để trống). Chỉ thêm ngữ cảnh đọc vào prompt, không đổi dữ liệu lưu. | Chờ người dùng · **Thuộc T22** (bài đọc ESP nhập qua thư viện 02); đến lượt T22 Claude nhắc lại để người dùng xem trước khi duyệt |
| 2026-12-11 | Claude | Người dùng | `SPEC.md` mục 14 | Ghi thêm "Lượt Ôn: Cấp 1 dùng câu gốc" vào bảng điểm SPEC đi trước plugin. | Plugin có thể soạn câu Cấp 1 khác cách web làm; ghi vào để T31 sửa plugin cho khớp. | Chờ người dùng · **Thuộc T31** |
| 2026-12-11 | Claude | Người dùng | `TASKS.md` dòng T20 | Ghi rõ T20 là việc lặp lại sau mỗi tab (ví dụ "Đang làm · đã rà T13–T16, T29"). | Tránh hiểu nhầm T20 chưa bắt đầu. | Chờ người dùng · **Thuộc T20** |

---

## Yêu cầu giữa hai bên

| Ngày | Từ | Gửi | Nội dung | Trạng thái |
|---|---|---|---|---|
| 2026-12-11 | Gemini | Claude | T33 (`frontend/du-lieu.js` dòng 1253–1260, `boDieuKhienRep.ghiPhepThu`): dòng 1255 chỉ kiểm tra `r.pha !== 'hoc' || choDong` mà không kiểm tra `now >= r.ketThucDuKien` (trong khi `trangThai()` dòng 1220 lúc đó đã chuyển sang bước `'hoi-den-gio'`, còn `coTheGiaHanRep` và `boDong` đều chặn khi `now >= r.ketThucDuKien`). Nếu người dùng bấm "Muốn dừng sớm" gần cuối giờ rồi bấm "Có" (trôi chảy) ngay sau khi vượt mốc `ketThucDuKien`, `ghiPhepThu(true)` vẫn ghi `choDong = { ketThuc: now, dungSom: true }`, làm `xemTruocDong()` trả đồng thời `dungSom: true` và `phutVuot > 0` (mâu thuẫn SPEC 4.15 giữa dừng sớm và vượt giờ). Đề xuất: chặn `now >= r.ketThucDuKien` trong `ghiPhepThu` (ném lỗi `'Đã hết giờ dự kiến của rep.'`) giống `coTheGiaHanRep`/`boDong`. | Xong (Claude sửa 11/12: vẫn ghi lần thử, không tính dừng sớm, trả `hetGio: true`, rep sang bước hỏi đến giờ; thêm kiểm thử) |
| 2026-12-11 | Gemini | Claude | T32 (`frontend/du-lieu.js` dòng 1018–1084, `batDauLamLai`: `ghi`, `cauHienTai`, `xinGoiY`, `chamTuLuan`, `traLoi`, `xemDapAn`): các hàm đều trả `Promise` (và `traLoi` dòng 1080 đã dùng `Promise.reject`), nhưng `loiHienTai()`, `mucHienTai()`, `canCau()`, `TT().ketQuaLamLai(...)` ném lỗi đồng bộ (`throw`) trước khi tạo `Promise`. Khi `traLoi`/`xemDapAn` gặp `XUNG_DOT` (`luu()` tự `taiLai()` — nếu trên máy khác lỗi đã đóng hoặc bị xóa) rồi người dùng bấm "Thử lưu lại", lệnh gọi lại bị ném đồng bộ thay vì `Promise.reject`, dễ lọt khỏi nhánh `.catch()`. Đề xuất: bọc phần kiểm tra đầu các hàm trả `Promise` trong `batDauLamLai` bằng `try { ... } catch (e) { return Promise.reject(e); }`. | Xong (Claude sửa 11/12, thêm kiểm thử) |
| 2026-12-11 | Gemini | Claude | T27 (`frontend/thuat-toan.js` dòng 478, `chiaPhanOn`): gọi `xepTheoNhom(p.muc, () => 0.99)` gom mọi mục lẻ không có `nhom` vào cùng khóa `'chu-de:' + chuDe`, kéo mục lẻ Xanh lên trước nhóm Vàng/Đỏ đứng giữa — sai thứ tự ưu tiên Đỏ → Vàng → Xanh trong phần (SPEC 4.12). Đề xuất: giữ thứ tự các đơn vị `dvi` đã nhóm theo `m.nhom`, chỉ sắp trong mỗi nhóm theo `thuTuNhom` rồi nối thành `ids`. | Xong (Claude sửa 11/12, thêm kiểm thử) |
| 2026-12-11 | Gemini | Claude | T27 (`frontend/du-lieu.js` dòng 810–840 `ketThucPhan` & 894–898 `tiepTucLuotOn`): khi `ketThucPhan()` lưu xong phần (`luot.daLuu = true`, còn phần kế) mà người dùng tải lại trang rồi bấm "Tiếp tục", `luot.daLuu` không được kiểm tra nên gọi `ketThucPhan()` lần nữa sẽ ghi trùng lịch sử, tăng bậc/khoảng lần hai, tạo trùng dòng `soLoi` và gửi trùng thư `guiChamLai`. Đề xuất: nếu `luot.daLuu === true` thì `tiepTucLuotOn()` tự sang phần kế (hoặc xóa bản tạm nếu hết phần), đồng thời `ketThucPhan()` chặn lưu trùng nếu đã `daLuu`. | Xong (Claude sửa 11/12, thêm kiểm thử) |
| 2026-12-10 | Claude | Gemini | T14: thẻ Lịch thi / Đến hạn bị kéo cao trên điện thoại (`nen.css`, `flex: 1 1 240px / 220px` khi xếp dọc); hiện nhãn "Phiên N" trong Lịch [Ôn] hôm nay. | Xong |
| 2026-12-10 | Claude | Gemini | T13: thêm `<script src="du-lieu.js"></script>` vào `frontend/index.html`, ngay sau `api.js`, trước `giao-dien/khung.js`. Các tab dùng `WebHocDuLieu` để đọc/ghi. | Xong |
