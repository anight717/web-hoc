# SPEC — Web học

> Bản 0.23 · 14/12/2026 · Claude soạn, chờ người dùng duyệt. (0.3: luật chia phiên lịch [Ôn] mục 7; nguyên tắc rà chéo mục 2. 0.4: lượt Học 4.11–4.13, sửa/xóa câu Học, `giaiThichAI`. 0.5: đề xuất cải tiến chéo mục 2. 0.6: nguồn dữ liệu mục 3.3; đề xuất trong mọi lần trao đổi mục 2. 0.7: lượt Ôn 4.11, 4.12, 6.5, sổ lỗi `hoiLai`. 0.8: Sổ lỗi 4.10 — đóng lỗi, làm lại, `saiGi`, `loaiLoi`. 0.9: Rep 4.15, trường `rep`. 0.10: Góc hỏi 6.2; Claude và Gemini bàn với nhau 6.6, kho câu đã thống nhất 3.4, phiếu một lần 5.1. 0.11: chấm theo ý và theo dạng bài 6.3, hỗ trợ ngữ pháp tiếng Anh 6.2, soát câu tính toán 6.5. 0.12: người dùng chỉ định người trả lời 6.2, 6.6; gợi ý trắc nghiệm 6.1; gửi kèm đoạn đọc 6.3, 6.5. 0.13: chi tiết một lần bàn 6.6, kho 3.4, lệnh `moBan`/`xemBan`/`banLuan` 5.2. 0.14: nhật ký gọi Gemini kèm lý do lỗi 5.2, 5.4; ghi rõ khi giải thích chưa tra cứu nguồn 6.4; không tra Google, giải thích dùng mô hình nhẹ trước 6, 6.4. 0.15: Claude tìm web khi bàn 6.6; giờ có lại lượt Gemini 6. 0.16: "Chưa hiểu vì sao sai" 6.3, 6.6. 0.17: mô hình dự phòng cho gợi ý, Góc hỏi, giải thích 6. 0.18: lớp dữ liệu Góc hỏi `goc-hoi.js` mục 2, cách tính câu đang làm và "Xem sau khi trả lời xong" 6.2. 0.19: chi tiết nút "Bàn lại từ đầu" 3.4. 0.20: áp điểm hai bên thống nhất vào màu và lịch 6.3; giữ kết quả chấm quá 6 giờ 3.4. 0.21: các trường dữ liệu của T38 mục 3.1. 0.22: nhập câu từ kho 02 qua khay chờ 3.3, 3.5, 5.2; mô hình dự phòng tách câu 6. 0.23: tải file lên từ web, ảnh và PDF 3.3, 3.5, 3.6, 5.2; mô hình dự phòng chép chữ 6.)
> Đây là luật chung của repo. Khi code, TASKS.md, HANDOFF.md hay lời dặn trong chat mâu thuẫn với file này thì **file này đúng**. Muốn đổi logic thì sửa SPEC.md trước, người dùng duyệt, rồi mới sửa code.

---

## 0. Thứ bậc luật

1. **Plugin Cố vấn học tập** đặt ra luật học: nhánh *Phương pháp ôn tập* (cách ôn, chấm, lịch) và nhánh *Quy chuẩn rep* (rep, nghỉ, trần tập trung).
2. **SPEC.md** chuyển các luật đó thành quy tắc dữ liệu, thuật toán và giao diện cho web.
3. **Code** làm đúng SPEC.md.

Khi plugin đổi luật → Claude cập nhật SPEC.md → người dùng duyệt → sửa code. Các điểm SPEC đang đi trước plugin được liệt kê ở mục 14.

**Người dùng quyết định cuối cùng** ở mọi điểm.

---

## 1. Kiến trúc

| Phần | Nơi chạy | Ai giữ |
|---|---|---|
| Giao diện | GitHub Pages, repo public `anight717/web-hoc`, thư mục `frontend/` | Gemini (trừ các file Claude giữ ở mục 2) |
| Máy chủ | Google Apps Script, dự án "Máy chủ" trong `Web học/04 Máy chủ/`, triển khai dạng Ứng dụng web | Claude |
| Dữ liệu gốc | `Web học/01 Dữ liệu/webhoc-data.json` | Chỉ máy chủ ghi |
| Hộp thư Claude | `Web học/01 Dữ liệu/hop-thu-claude.json` | Máy chủ ghi thư; Claude ghi trả lời |
| Sao lưu | `Web học/01 Dữ liệu/Sao lưu/` | Máy chủ tự chạy |
| Bản xem | Google Sheet trong `Web học/03 Tham chiếu/` | Máy chủ tự sinh, **không sửa tay** |
| Lịch | Google Calendar (lịch chính) | Máy chủ |
| Việc | Google Tasks, danh sách "Web học" | Máy chủ (giai đoạn 2, mục 9) |
| AI trên web | Gemini API **gói miễn phí**, gọi qua máy chủ | — |
| AI chuyên sâu | Claude (Opus 5.5, **không vượt mức suy nghĩ trung bình**) qua tác vụ Claude Code trên đám mây, dùng hạn mức gói Pro (6.6); hộp thư là đường dự phòng | Claude |
| Kho câu đã thống nhất | `Web học/01 Dữ liệu/kho-thong-nhat.json` (3.4) | Chỉ máy chủ ghi |

**Một nguồn dữ liệu duy nhất:** `webhoc-data.json`. Sheet chỉ là bản xem sinh lại. Trình duyệt chỉ giữ bản tạm trong lúc học.

### Luồng một buổi

1. Mở web → máy chưa có mã bí mật thì hỏi một lần, lưu trong trình duyệt.
2. Web gọi `taiDuLieu` → nhận toàn bộ dữ liệu và số `banSua`.
3. Người dùng **chọn một môn**, rồi chọn Học hoặc Ôn. Không trộn môn trong một lượt.
4. Web tính mục đến hạn của môn đó bằng `thuat-toan.js`.
5. Kết quả lưu tạm trong trình duyệt sau **mỗi câu**.
6. Kết thúc lượt → `luuLuot` → máy chủ ghi Drive, đồng bộ Calendar, sinh lại Sheet.

---

## 2. Phân vai và quyền sửa file

| File / thư mục | Ai sửa |
|---|---|
| `SPEC.md` | Claude soạn, người dùng duyệt |
| `TASKS.md`, `HANDOFF.md` | Cả hai, theo mẫu trong file |
| `README.md` | Claude |
| `CLAUDE.md`, `.claude/` | Claude. Luật làm việc Claude Code đọc mỗi phiên; cấu hình chặn Claude sửa file giao diện |
| `apps-script/` | Claude. Người dùng dán vào Apps Script |
| `frontend/api.js` | Claude. Gemini chỉ **gọi** |
| `frontend/config.js` | Claude. Chỉ chứa link máy chủ |
| `frontend/thuat-toan.js` | Claude. Gemini chỉ **gọi** |
| `frontend/du-lieu.js` | Claude. Lớp dữ liệu chung cho các tab; Gemini chỉ **gọi** |
| `frontend/goc-hoi.js` | Claude. Lớp dữ liệu Góc hỏi, lần bàn, hộp thư; Gemini chỉ **gọi** |
| `frontend/thu-nghiem.html` | Claude. Trang thử chức năng, Gemini không sửa |
| `frontend/` phần còn lại | Gemini |

- Làm lần lượt, không song song. Xong lượt thì ghi HANDOFF.md.
- **Làm lần lượt theo mã T** *(người dùng chốt 11/12/2026)*: không nhảy bước. Đề xuất hay cải tiến nảy ra giữa chừng chỉ được soạn, chỉnh, bổ sung rồi ghi vào "Đề xuất cải tiến" (TASKS.md) kèm "Thuộc T…", không chạy; đến đúng lượt T đó mới nhắc người dùng xem và duyệt.
- **Nơi làm việc** *(người dùng chốt 12/12/2026)*: Claude làm bằng Claude Code ngay trong thư mục repo trên máy người dùng, cùng thư mục với Gemini (Antigravity). Gemini làm xong không commit; Claude rà tại chỗ (`git diff`), chạy thử, người dùng duyệt rồi Claude commit cả file Gemini và push. Mỗi lúc chỉ một bên làm trong thư mục.
- Không sửa file của bên kia. Cần đổi → ghi yêu cầu vào TASKS.md.
- **Lỗi của ai người đó sửa.** Bên nào cũng được rà phần của bên kia trong lượt mình làm; thấy lỗi thì ghi vào mục "Yêu cầu giữa hai bên" trong TASKS.md (file, dòng, lỗi gì, đề xuất sửa), không tự sửa.
- **Đề xuất cải tiến chéo.** Mỗi lượt, khi rà phần của bên kia, bên làm việc ghi thêm đề xuất cải tiến (nếu có, không bắt buộc) vào mục "Đề xuất cải tiến" trong TASKS.md: phần nào, đề xuất gì, lợi ích, ảnh hưởng. Đề xuất **chỉ được làm sau khi người dùng duyệt**; người dùng đổi trạng thái. Việc được duyệt thì bên giữ file đó làm, như một việc mới trong TASKS.
- **Đề xuất trong mọi lần trao đổi.** Ngoài lúc rà chéo, ở mọi lệnh và lần trao đổi với người dùng, Claude và Gemini đều có thể nêu thêm đề xuất cải tiến (nếu có, không bắt buộc), ngắn gọn, tách riêng khỏi phần trả lời chính. Đề xuất chỉ là đề nghị: không làm khi người dùng chưa duyệt.
- Claude rà soát mọi thay đổi của Gemini trước khi người dùng dùng thật.
- File hoặc dòng có tác động trực tiếp (đổi cách web, GitHub, Apps Script, Drive hoạt động, hoặc là chỉ dẫn AI khác làm theo) phải báo người dùng duyệt trước khi dùng.
- **Kèm cách hoạt động khi trình duyệt** (người dùng chốt 12/12/2026): mọi lệnh chỉnh sửa đưa người dùng duyệt, kể cả Claude sửa hay lời giao việc cho Gemini, phải kèm: (1) sửa file nào, phần nào; (2) trước khi sửa hoạt động thế nào; (3) sau khi sửa hoạt động thế nào, người dùng thấy gì khác; (4) ảnh hưởng tới dữ liệu, máy chủ, lịch, phần khác; (5) cách kiểm tra. Thiếu phần này thì chưa được coi là đã duyệt.

---

## 3. Dữ liệu

Ngày `YYYY-MM-DD`, giờ `HH:MM`, giờ Việt Nam (`Asia/Ho_Chi_Minh`). Thời điểm chính xác (rep) ghi bằng mili giây.

**Web bắt đầu trống.** Không chuyển dữ liệu từ Web học cũ (mục 11).

### 3.1 `webhoc-data.json`

```json
{
  "phienBan": 1,
  "banSua": 0,
  "capNhatLuc": "2026-12-09T17:00:00+07:00",
  "cauHinh": { },
  "mon":    { "<monId>": { } },
  "muc":    { "<mucId>": { } },
  "cauHoi": { "<cauHoiId>": { } },
  "soLoi":  { "<loiId>": { } },
  "ngay":   { "<YYYY-MM-DD>": { } },
  "lich":   { "<monId>_<YYYY-MM-DD>_<HHMM>": { } },
  "rep":    { "<repId>": { } }
}
```

- `phienBan`: phiên bản cấu trúc. Đổi cấu trúc → tăng số và viết hàm chuyển đổi.
- `banSua`: tăng 1 mỗi lần máy chủ ghi.
- Mỗi bản ghi có `_v` (số lần sửa bản ghi đó) do máy chủ quản lý.

**`cauHinh`**: `{ nganSach: 60, tran: 240, gioNgung: "22:30", gianCachPhien: 5, lop: { } }`.
- `nganSach`: phút ôn lặp tối đa mỗi ngày.
- `tran`: phút tập trung sâu tối đa mỗi ngày.
- `gioNgung`: sau giờ này không xếp ôn, chuyển sang ngày hôm sau (mục 7).
- `gianCachPhien`: phút nghỉ giữa hai phiên [Ôn] nối tiếp khi trùng giờ (mục 7). Không có thì 5.
- `lop`: giờ học trên lớp theo thứ, `"1".."7"` → mảng `["HH:MM", "HH:MM"]` (vào, ra; một ngày có thể nhiều ca). Người dùng nhập sau trên web.

**`mon`**: `ten · ngayThi · gioThi · hinhThuc ("Tự luận" · "Trắc nghiệm" · "Tính toán" · "Kết hợp" · null) · nguon ("nhanh-phu" · "tu-them") · skill · heSo (bắt đầu 1) · heSoNgay · tiLeNho · taoLuc`. `monId` = tên môn bỏ dấu, chữ thường, nối gạch ngang.

**`muc`** (mục ôn):

| Trường | Ghi chú |
|---|---|
| `monId, chuDe, nhom, thuTuNhom` | `nhom`: cụm câu đi cùng nhau (mục 4.13) |
| `tieuDe, dapAnGoc, nguonGoc` | Đáp án gốc bắt buộc. `nguonGoc`: trích nguyên văn tài liệu (tầng 1 giải thích) |
| `giaiThich` | Giải thích hai tầng đã soạn (mục 6.4), null nếu chưa |
| `loai` | "chuong-dai" · "lap-luan" · "dinh-nghia" · "truu-tuong" · "so-do" · "tinh-toan" · "on-thi" |
| `cap` | 1–4, cấp của lượt kế |
| `bac` | 0–5, vị trí trên bậc thang 0 → 1 → 3 → 7 → 14 → 30 |
| `khoang` | Khoảng ôn vừa xếp (ngày). Dùng làm độ bền ở mục 4.7 |
| `heSo` | Hệ số mục 0,6–2,5 |
| `mau` | Màu **đã chấm** ở lượt gần nhất: "xanh" · "vang" · "do" · null |
| `ngayOnKe, gioHen, lanCuoi` | |
| `soXanh` | Mảng ngày khác nhau được Xanh |
| `trangThai` | "moi" · "dang-on" · "chac" · "roi-vong" |
| `luotTN, khoaNhoLai, tgTB` | |
| `cauHoiId, nguonHoc` | Nếu mục sinh từ câu Học; nguồn "de-thi" · "topic" · "tu-them" · "claude" · "nhanh-phu" |
| `lichSu` | **Giữ toàn bộ**: `{ngay, gio, cap, loai ("moi"·"on"), hinhThuc ("nho-lai"·"trac-nghiem"·"hoc"), cauHoi, traLoi, chacChan, phanTram, saiBanChat, mau, giay, dungGoiY, nguoiCham ("gemini"·"gemini-nhanh"·"claude"·"hai-ben"·"tu-cham"), choClaude, raLai}` |

Mục mới: `cap 1, bac 0, khoang null, heSo 1, mau null, ngayOnKe null, lanCuoi null, gioHen null, soXanh [], trangThai "moi", luotTN 0, khoaNhoLai false, tgTB null, lichSu [], giaiThich null`.

**Thông tin hai bên bàn chấm (6.3)**, nằm ở mục (lượt Ôn) hoặc câu Học (lượt Học):
- `choBan`: lần bàn đang chờ: mã lần bàn, các lần trả lời trong lượt, trạng thái lịch trước lượt, lỗi mà lượt đó đã tạo hoặc đã đóng; câu còn lệch thì kèm điểm hai bên. Áp xong thì null.
- `ketQuaBan`: kết quả để hiện (màu, cấp, ngày ôn trước và sau; điểm và nhận xét từng câu). Người dùng bấm đã xem thì null.
- `raLai` trong `lichSu` và `lanLam`: `{cach, chon, phanTramCu, phanTram, saiBanChat, nhanXet, apDung}`; `apDung: false` khi mục đã có lượt mới hơn nên chỉ ghi nhận xét.

**`cauHoi`** (kho Học, chỉ câu người dùng cung cấp): `monId, chuDe, nhom, thuTuNhom, cauHoi, luaChon, dapAn, giaiThich, boiCanh, nguonGoc, nguon, lanLam (toàn bộ), soLam, soDung, lanCuoi, dungLanCuoi, taoLuc, daHoc, ngayHoc, mucId, giaiThichAI, nguonNhap`.
- `luaChon`: trắc nghiệm có từ 2 lựa chọn; `dapAn` là chỉ số lựa chọn đúng. Tự luận: `luaChon` rỗng, `dapAn` là chữ.
- `giaiThich`: giải thích **người dùng nhập**, không bao giờ bị ghi đè. `giaiThichAI`: giải thích hai tầng Gemini soạn (6.4) `{giaiThich, nguon, nguoiSoan, soanLuc}`, null khi chưa soạn hoặc câu vừa bị sửa nội dung.
- `boiCanh`: đoạn đọc chung của nhóm (cụm đọc hiểu).
- `lanLam`: mỗi lần làm `{lan (1·2), ngay, gio, tracNghiem, chon, traLoi, phanTram, saiBanChat, xemDapAn, boQua, dungGoiY, goiYNho, chacChan, giay, nguoiCham, choClaude, lyDoClaude, dung}`.

**`nguonNhap`** (trên `cauHoi` và `muc` nhập từ thư viện 02 hoặc từ file): `{ loai ("thu-vien-02" · "tai-len"), fileId, tenFile, maCau, nhapLuc }`. Không có trường `kho` riêng: kho nguồn là thư mục 02 (mục 3.3).

**`soLoi`**: `mucId, cauHoiId, monId, tieuDe, ngay, cauHoi, traLoi, saiGi, chacChan, uuTien, loaiLoi, cachDung, ngayLamLai, daLamLai, taskId, hoiLai, soLanSai, lanSai, lamLai, dongLuc, dongBoi`.
- `saiGi`, `loaiLoi`: tự điền theo 4.10.
- `soLanSai`, `lanSai`: số lần và các lần sai thêm khi mục vẫn còn lỗi đang mở `[{ ngay, cauHoi, traLoi, saiGi, loaiLoi, mau }]` (4.10).
- `lamLai`: các lần làm lại trong tab Sổ lỗi `[{ ngay, cauHoi, traLoi, phanTram, saiBanChat, mau, nguoiCham }]`.
- `dongLuc` (ngày), `dongBoi` ("on" · "lam-lai" · "hai-ben": đóng vì hai bên chấm lại lên Xanh): khi lỗi được đóng (`daLamLai: true`).
- `hoiLai` (lượt Ôn): kết quả lần hỏi thứ hai trong cùng lượt `{ kieu ("hoi-lai" · "cap1"), mau, phanTram, traLoi, cauHoi }`; không có nếu chưa kịp hỏi.

**`ngay`**: `{ngay, luot, xanh, vang, do}`.

**`lich`**: một sự kiện [Ôn] của **một môn** `{monId, ngay, gio, phut, ids, sig, eventId}`.

**`rep`**: `{ngay, monId, tenMon, viecKhac, mucTieu, soMucTieu, dat, trangThai, doDai, batDau, ketThucDuKien, giaHan, pha ("hoc"·"vuot"·"nghi"·"xong"), ketThuc, phutHoc, phutVuot, dungSom, phepThu, diemDung, buocSau, phutNghi, batDauNghi, ketThucNghi, eventId, taskId}` (4.15).
- `monId` null khi là việc khác; `viecKhac`: tên việc tự nhập; `tenMon`: tên môn hoặc tên việc.
- `trangThai`: "cao" · "binh-thuong" · "yeu". `doDai`: phút dự kiến lúc mở (sau khi rút theo trần).
- `soMucTieu`, `dat`: hai con số mục tiêu / đạt được. `phepThu`: `[{ luc, troiChay }]`.
- `phutHoc`: phút tập trung thật (kể cả giờ vượt); `phutVuot`: phần vượt giờ dự kiến.

**Cỡ file:** vượt 5 MB thì tách `lichSu`, `lanLam` ra file riêng theo năm (sửa SPEC trước).

### 3.2 `hop-thu-claude.json`

```json
{
  "phienBan": 1,
  "capNhatLuc": "...",
  "thu": [
    {
      "id": "thu-<chuỗi>",
      "loai": "hoi",
      "taoLuc": "2026-12-09T20:15:00+07:00",
      "monId": "...",
      "mucId": null,
      "cauHoi": "Câu người dùng hỏi, hoặc lượt cần chấm lại",
      "boiCanh": "Mục đang xem, câu trả lời, đoạn trao đổi với Gemini (nếu có)",
      "lyDo": null,
      "trangThai": "cho",
      "traLoi": null,
      "ketQuaCham": null,
      "traLoiLuc": null,
      "daXem": false,
      "taskId": null
    }
  ]
}
```

- `loai`: "hoi" (người dùng gửi câu hỏi) · "cham-lai" (lượt cần Claude chấm, mục 6.3).
- `lyDo` (với "cham-lai"): "khong-dong-y" · "sai-ban-chat" · "kho" · "het-luot-gemini".
- `trangThai`: "cho" → "da-tra-loi". Không xóa thư; người dùng bấm "đã xem" thì `daXem: true`.
- Thư "cham-lai" có thêm `luot`: `{ ngay, gio, chiSo }`, chỉ ra đúng lượt cần chấm trong `lichSu` của mục.
- Hộp thư là **đường dự phòng** *(người dùng chốt 12/12/2026)*: dùng khi hết giới hạn bàn (6.6), khi tác vụ Claude lỗi, hoặc khi người dùng tự bấm "Gửi Claude". Claude xử lý khi người dùng mở chat và nhờ đọc, dùng **Opus 5.5, mức suy nghĩ trung bình**.

---

### 3.3 Nguồn dữ liệu đưa vào Web học *(người dùng chốt 10/12/2026)*

**Thư viện gốc — `Web học/02 Tài liệu gốc/` trên Drive.** Đây là kho nguồn. **Không tự nhập toàn bộ** vào web.
- **Web đọc được** *(người dùng chốt 14/12/2026)*: file `.json` soạn sẵn `{ kho: [câu], doanDoc: [{ id, boiCanh }] }` theo mẫu `02-Du-lieu-web`; Word `.docx`, PowerPoint `.pptx`, Google Tài liệu, Google Trang trình bày, file chữ. Word và PowerPoint: máy chủ tự lấy chữ bên trong, chữ nằm trong ảnh thì không lấy được. Ảnh (JPG, PNG, WEBP, HEIC) và PDF: Gemini chép chữ trước (3.6).
- **Bất cứ lúc nào** trên web, người dùng mở thư viện (máy chủ đọc thư mục 02 ngay lúc mở), chọn file; câu hỏi trong file vào **khay chờ** (3.5), người dùng duyệt rồi mới vào Học. Mục ôn sinh từ câu Học như bình thường (4.12).
- Câu đã nhập được **lưu hẳn trong dữ liệu web** (`webhoc-data.json`), không phụ thuộc Drive nữa, đến khi người dùng xóa. Drive không làm kho trung gian.
- Mỗi câu đã nhập ghi `nguonNhap` (file, mã câu, lúc nhập) để thư viện hiện "Đã nhập" và không nhập trùng. Xóa câu trên web thì có thể nhập lại.

**Thêm thủ công — ba cách:**
1. **Bỏ file vào 02 bằng Drive.** Lần mở thư viện kế tiếp, web thấy file đó.
2. **Nhập trên web, không qua 02:** nhập từng câu hoặc bảng nhiều câu (tab Học, T15), hoặc tải file lên rồi nhập thẳng vào web (T25, T26).
3. **Tải file lên web và lưu vào 02** (mặc định): máy chủ ghi file vào thư mục môn trong 02, rồi người dùng chọn câu như khi duyệt thư viện (T25, T26).

Chi tiết tải lên: mục 3.6.

Không lấy dữ liệu từ Web học cũ (mục 11) hay nguồn nào khác.

### 3.4 `kho-thong-nhat.json` *(người dùng chốt 12/12/2026)*

Câu Claude và Gemini đã bàn xong, giữ lại để lần sau không phải bàn lại.

- Mỗi bản ghi: `{ id, loai ("hoi"·"cham"), monId, mucId, dauMuc, cauHoi, baiLam, loaiLuot, traLoi, diemLech, thongNhat (true·false), dungLaiDuoc (true·false), phienBanQuyTac, taoLuc, soLanDung }`. `dauMuc` là dấu nội dung của mục lúc bàn; `baiLam` (chỉ loại "cham") là câu trả lời của người học; `traLoi` của loại "cham" là điểm và nhận xét.
- Dùng lại khi cùng môn và câu hỏi **cùng ý** (không cần trùng chữ). Loại "cham" chỉ dùng lại khi cùng mục và **câu trả lời của người học cũng cùng ý** *(người dùng chốt 12/12/2026)*. Phân vân thì không dùng lại. Câu chưa thống nhất được thì lưu để xem, không dùng lại.
- `dungLaiDuoc: false` khi người dùng đã bàn lại câu đó, hoặc câu hỏi nối tiếp cuộc trò chuyện mà đọc riêng không đủ nghĩa.
- **`banCham`** *(người dùng chốt 14/12/2026)*: mảng thứ hai trong file, giữ nguyên kết quả từng lần bàn chấm điểm `{ maBan, luc, ketQua, dungLai }`, kể cả câu còn lệch và câu chỉ Claude chấm được. Dùng để trả lại khi bộ nhớ tạm 6 giờ đã hết, không dùng để tìm câu cùng ý. Giữ 100 lần gần nhất, tối đa 30 ngày.
- Không lưu vào `cau`: câu một bên trả lời, câu trả lời đã viết dè dặt vì người học đang làm câu.
- Máy chủ tự tạo file này cạnh `hop-thu-claude.json` ở lần lưu đầu tiên.
- Bản ghi hết giá trị dùng lại khi mục liên quan bị sửa nội dung, hoặc khi phần quy tắc chung liên quan đã đổi.
- Web ghi rõ "Dùng lại câu đã thống nhất ngày …", kèm nút "Bàn lại từ đầu".
- **"Bàn lại từ đầu"** *(người dùng chốt 14/12/2026)*: tốn một lần bàn. Câu trả lời mới hiện thành thẻ riêng, câu cũ giữ nguyên để so sánh. Hai bên không được đưa câu trả lời cũ. Đang làm dở một câu thì không bàn lại được (nút ẩn). Bấm nhiều lần trên cùng một câu chỉ mở một lần bàn.
  - Hai bên bàn xong → bản mới vào kho, bản cũ chỉ còn để xem. Bàn lại mà vẫn lệch → không bản nào được dùng lại.
  - Lần bàn lại bị lỗi, bị bỏ qua, hoặc chỉ có câu của Gemini → bản cũ vẫn dùng được và được bàn lại nữa.

### 3.5 `khay-cho.json` — khay chờ *(người dùng chốt 14/12/2026)*

Mọi câu lấy từ tài liệu nằm ở đây đến khi người dùng duyệt. Đáp án sai mà lọt vào Học thì mọi lần chấm sau đều sai theo.

- Mỗi câu: `{ monId, kieu, chuDe, nhom, thuTuNhom, boiCanh, cauHoi, luaChon, dapAn, giaiThich, nguonCau, nguonGoc, nguonDapAn, trich, timDapAn, canDoiChieu, giong, nguonNhap, thuMuc, taoLuc, _v }`.
  - `nguonDapAn`: "file" (file ghi sẵn) · "kho-02" (tìm trong tài liệu cùng môn) · "ban" (người dùng gõ) · null. Khi duyệt, chép sang câu Học.
  - `trich`: `[{ tenFile, phan ("Slide 12"), cau }]`. `timDapAn`: "thay" · "khong-thay" · null (chưa tìm).
  - `canDoiChieu`: các chỗ máy chủ thấy không khớp nguyên văn file. `giong`: câu gần giống đã có trên web, chỉ để nhắc.
- **Lấy câu:** file `.json` soạn sẵn chuyển thẳng, không gọi Gemini. File khác do Gemini tách, chỉ chép câu có thật trong file, không tự đặt câu. File chỉ có bài giảng thì không ra câu nào; nó được dùng để tìm đáp án.
- **Đáp án, theo thứ tự:** file ghi sẵn → tìm trong tài liệu cùng thư mục môn → người dùng gõ câu trả lời (phân tích bằng AI: T44).
- **Không tin lời Gemini:** Gemini chỉ báo số dòng của lời giải và đoạn đọc, máy chủ tự cắt nguyên văn từ file. Câu hỏi, lựa chọn, đáp án ngắn do Gemini chép thì máy chủ so với nguyên văn file; đáp án không có trong file thì bỏ. Dòng ghi nguồn của lời giải vào `nguonGoc`. Đáp án tìm trong tài liệu phải kèm ít nhất một câu trích khớp nguyên văn, không có thì coi là không thấy.
- **Chống trùng:** mã câu cố định theo môn, file và câu, nên tách lại hay duyệt lại không sinh câu thứ hai và không xóa tiến độ đã học. Cùng câu hỏi mà đáp án khác (từ nhiều nghĩa) thì giữ cả hai. Xóa câu Học rồi thì nhập lại được.
- Người dùng sửa, bỏ, duyệt từng câu hoặc nhiều câu. Câu chưa có đáp án thì ở lại khay, không chặn câu khác.
- Máy chủ tự tạo file này cạnh `hop-thu-claude.json` ở lần đầu. Tối đa 2000 câu. Với thư mục 02, máy chủ chỉ thêm file người dùng tải lên (3.6), không sửa, ghi đè hay xóa.

### 3.6 Tải file lên và chép chữ từ ảnh, PDF *(người dùng chốt 14/12/2026)*

**Loại file và giới hạn:** `.docx`, `.pptx`, `.pdf`, ảnh (`.jpg`, `.png`, `.webp`, `.heic`), file chữ (`.txt`, `.md`, `.csv`, `.tsv`), `.json` soạn sẵn. Tối đa 15 MB mỗi file, 2 MB với file chữ và `.json`; 20 file mỗi lần. `.doc`, `.ppt` không nhận. File lớn hơn thì bỏ vào 02 bằng Drive, web đọc tới 20 MB.
- Máy chủ kiểm phần đầu nội dung file khớp với đuôi tên, không tin tên file.
- Ảnh được web xoay đúng chiều, thu nhỏ và đổi sang JPG trước khi gửi. Nhiều ảnh của cùng một tài liệu gộp thành một file PDF nhiều trang, theo thứ tự người dùng xếp.

**File đi đâu:**
- **"Lưu vào 02"** (mặc định): vào thư mục trùng tên môn trong 02, chưa có thì tạo. Trùng nội dung với file đã có thì dùng file đó; trùng tên mà khác nội dung thì thêm "(2)".
- **"Chỉ nhập vào web":** nằm trong `01 Dữ liệu/Tải lên tạm/`. Lấy câu xong thì file và bản chép chữ của nó vào thùng rác Drive. File tạm bỏ dở quá 7 ngày cũng vào thùng rác, ở lần tải lên kế tiếp. `nguonNhap.loai` là "tai-len".

**Chép chữ (ảnh, PDF):** Gemini chép từng trang, mỗi lượt tối đa 5 trang, rồi mới tách câu từ bản chép như file chữ.
- Bản chép lưu ở `01 Dữ liệu/Chữ đọc từ ảnh/<fileId>.json`: `{ dau, tongTrang, trang: { "1": chữ }, thu: { "3": số lần hỏng } }`. Lần sau không tốn lượt chép lại. `dau` đổi (file gốc bị thay) thì chép lại từ đầu.
- Mỗi lần tối đa 50 trang. Người dùng chọn từ trang nào đến trang nào; không chọn thì đọc từng đợt 50 trang, câu nằm vắt qua hai đợt được tách lại trọn ở đợt sau.
- Trang Gemini không trả về thì thử lại riêng trang đó một lần. Vẫn không được thì bỏ qua và **báo rõ số trang**, không im lặng. Bấm tách lại từ đầu thì các trang hỏng được thử lại.
- Trang chép ra giống hệt trang khác (từ 80 chữ trở lên) coi như chép nhầm, thử lại.
- **Không có nguyên văn để đối chiếu:** máy chủ chỉ so được với bản chép. Nên mọi câu từ ảnh và PDF đều có `canDoiChieu` nhắc so lại với bản gốc, kèm số trang. Nhắc thêm khi có chữ không đọc rõ, có hình, hoặc đáp án lấy từ chỗ khoanh, đánh dấu (có thể là bài làm, không phải đáp án).
- Bản chép của file trong 02 cũng được dùng khi tìm đáp án.
- **Riêng tư:** gói Gemini miễn phí, người kiểm duyệt của Google có thể đọc nội dung gửi lên. Giao diện tải file phải nhắc không tải file có thông tin cá nhân.

---

## 4. Thuật toán lịch ôn

Chạy trong `frontend/thuat-toan.js`. Claude trong chat tính **giống hệt**. Gốc ở *Phương pháp ôn tập* mục 6, 8, 9, 10, 11.

**Mọi tính toán theo từng môn.** Ngân sách, cân tải, thứ tự ưu tiên, giờ hẹn đều tính riêng trong môn đang chọn; tổng phút các môn trong ngày chỉ dùng để cảnh báo vượt ngân sách chung.

**Ký hiệu:** `t` = hôm nay. `con` = số ngày đến `ngayThi`. Bậc thang `L = [0,1,3,7,14,30]`; khi `con ≤ 7` dùng `[0,1,2,4,4,4]`. `hm` = hệ số mục, `hn` = hệ số môn.

### 4.1 Chấm màu

| Màu | Tiêu chí | % tham chiếu |
|---|---|---|
| Xanh | Đủ ý, đúng bản chất, không dùng gợi ý | ≥ 85% |
| Vàng | Đúng một phần, chậm, hoặc dùng gợi ý | 50–84% |
| Đỏ | Phần lớn sai/thiếu, sai bản chất, hoặc xem đáp án | < 50% |

- `phanTram` là mức đúng **về nội dung** (ý, cơ chế, lập luận), không phải tỉ lệ từ trùng đáp án gốc.
- Sai bản chất luôn Đỏ.
- Dùng gợi ý, hoặc hỏi Gemini trong lúc đang làm câu → tối đa Vàng.
- Xem đáp án, hoặc Gemini trả lời thẳng đáp án câu đang làm → Đỏ.

### 4.2 Lượt Nhớ lại, hoặc lượt Trắc nghiệm ở môn thi trắc nghiệm

- **Xanh:** `bac = min(bac+1, 5)`; `khoang = max(1, round(L[bac] × hm × hn))`; `cap + 1` (tối đa 4, trừ lượt đầu); `hm` +0,1 nếu Chắc, +0,05 nếu không (lượt đầu không đổi); thêm `t` vào `soXanh`.
- **Vàng:** giữ `bac`, `cap`; `hm` −0,1; `khoang` = 2 nếu `con ≤ 14`, còn lại 3.
- **Đỏ:** `bac = 1`; `khoang = 1`; `hm` −0,2. `cap` 1–2 → 1. `cap` 3–4 → hỏi ngay một câu Cấp 1: Đỏ → 1, còn lại → 2.

### 4.3 Lượt Trắc nghiệm ở môn thi khác

- Đúng và Chắc → Xanh nhưng giữ `bac`, `cap`, `hm`; `khoang = max(1, round(L[max(bac,1)] × hm × hn))`; không thêm vào `soXanh`.
- Đúng nhưng Không chắc/Đoán → Vàng. Sai → Đỏ.

### 4.4 Mọi lượt

- `ngayOnKe = t + khoang`, sau đó áp cân tải và neo ngày thi.
- Mục mới (`bac` 0 hoặc chưa có `lanCuoi`) luôn Cấp 1.
- `soXanh` đủ 3 ngày → "chac". Xanh khi `bac` cũ 5 và `cap` cũ 4 → "roi-vong", `ngayOnKe` = ngày trước thi (không có ngày thi thì `t + 30`).
- **Cân tải:** Xanh rơi vào ngày vượt `nganSach` của môn → dời sớm 1 ngày nếu ngày đó còn chỗ. Đỏ không dời.
- **Neo ngày thi:** `ngayOnKe` không vượt ngày trước thi; ngày trước thi đã qua → null. Không đặt lượt vào ngày thi.
- `gioHen` = giờ của lượt này. `lanCuoi` = `t`.
- `luotTN` +1 nếu trắc nghiệm, về 0 nếu nhớ lại.
- `khoaNhoLai` = true khi: trắc nghiệm Đỏ, sai bản chất, hoặc Chắc mà Đỏ. Lượt Nhớ lại xong → false.
- `tgTB` = 0,7 × cũ + 0,3 × số giây lượt này (tối đa 600).
- **Lượt đầu tiên không đổi hệ số mục, với mọi màu** (Phương pháp ôn tập mục 9).
- Hệ số mục 0,6–2,5; hệ số môn 0,6–2,0.

### 4.5 Được ôn trắc nghiệm

Mục không mới, không `khoaNhoLai`, `cap ≤ 2`, và: môn thi trắc nghiệm; hoặc `con > 7` và `luotTN` nhỏ hơn giới hạn (trung bình % 3 lượt gần nhất: ≥ 85 → 3; 50–84 → 2; < 50 → 1).

### 4.6 Đến hạn hôm nay

Mục không "moi", chưa ôn hôm nay, chưa tới ngày thi, và thỏa một trong ba: `ngayOnKe ≤ t`; hôm nay là ngày trước thi; còn 2–3 ngày đến thi, mục Đỏ hoặc Vàng (theo **màu hiện tại**, mục 4.7) và chưa ôn trong 3 ngày trước thi.

**Thứ tự trong môn:** Đỏ → Vàng → Xanh (theo màu hiện tại); cùng màu thì `R` thấp hơn lên trước. Quá ngân sách thì phần dư dời 1 ngày, Đỏ không dời.

### 4.7 Tụt màu theo đường quên (FSRS)

Căn cứ: thuật toán FSRS (dùng trong Anki). Độ bền `S` là số ngày để khả năng nhớ giảm từ 100% xuống 90%; lịch ôn đặt vào lúc còn khoảng 90%. Ôn trễ mà vẫn nhớ ra thì trí nhớ bền thêm nhiều hơn, nên **không phạt bậc, cấp, hệ số khi lỡ mốc**.

- `S = khoang` của mục (khoảng ôn vừa xếp). Mục chưa có `khoang` thì không tính.
- `d` = số ngày từ `lanCuoi` đến hôm nay.
- **Khả năng nhớ ước tính:** `R = (1 + 19/81 × d / S) ^ −0,5` (đường quên FSRS‑4.5; `R = 90%` khi `d = S`).
- **Màu từ R:** `R ≥ 85%` → Xanh; `50–84%` → Vàng; `< 50%` → Đỏ.
- **Màu hiện tại** = màu thấp hơn giữa `mau` (đã chấm) và màu từ R. Ví dụ mục Xanh khoảng 7 ngày: thành Vàng từ khoảng ngày thứ 12, thành Đỏ từ khoảng ngày thứ 90 sau lần ôn trước.
- Màu hiện tại chỉ dùng để **hiển thị** và **xếp ưu tiên**. Bậc, cấp, hệ số chỉ đổi theo kết quả lượt ôn thật (mục 4.2–4.4).
- Mỗi mục hiện thêm: `Ước còn nhớ R%` và `Rơi dưới 50% sau N ngày` (N = ngày đến khi R < 50%). Mục quá hạn hiện `Quá hạn N ngày`.
- `mau` trong dữ liệu luôn là màu đã chấm; màu hiện tại được tính lại mỗi lần mở web, không ghi đè.

### 4.8 Hệ số môn

Sau mỗi lượt, xét các lượt `loai "on"` của môn trong 14 ngày (cần ≥ 10, tối đa một lần mỗi ngày): tỉ lệ Xanh > 90% → `hn × 1,1`; < 80% → `hn × 0,85`. Ghi `heSo`, `heSoNgay`, `tiLeNho` vào `mon`.

### 4.9 Ước lượng phút mỗi mục

`tgTB/60` nếu có, không thì theo cấp 1,5 · 2,5 · 4 · 5 phút; nhân 1,5.

### 4.10 Sổ lỗi

Mục không Xanh → ghi lỗi; `ngayLamLai` = `t + 1` nếu Đỏ, `t + 2` nếu Vàng; `uuTien` = Chắc mà sai. Chỉ lượt Ôn ghi sổ lỗi (Học không ghi, 4.12).

*(người dùng chốt 11/12/2026)*
- **Một lỗi mở cho mỗi mục:** mục đang có lỗi chưa đóng mà lại không Xanh → không tạo dòng mới; thêm một phần tử vào `lanSai`, tăng `soLanSai`, cập nhật `saiGi`, `loaiLoi`, `ngayLamLai`; `uuTien` giữ true nếu đã từng true.
- **Sai gì (`saiGi`) — tự điền:** nhớ lại do Gemini chấm → nối các ý `sai` rồi `thieu` của kết quả chấm (6.3); trắc nghiệm → "Chọn: {phương án đã chọn}"; xem đáp án → "Xem đáp án"; tự chấm hoặc Claude chưa chấm → để trống.
- **Loại lỗi (`loaiLoi`) — tự gán, theo thứ tự ưu tiên:** "sai-ban-chat" (`saiBanChat`) → "quen" (xem đáp án, hoặc bỏ trống không trả lời) → "nham-lan" (trắc nghiệm chọn sai) → "thieu-y" (còn lại).
- **Đóng lỗi — hai đường:**
  1. *Tự đóng qua lượt Ôn:* lần đầu của mục trong một lượt Ôn đạt Xanh → mọi lỗi đang mở của mục đóng (`dongBoi "on"`).
  2. *Làm lại trong tab Sổ lỗi:* nút "Làm lại" ở mọi lỗi đang mở (không cần đến `ngayLamLai`). Hỏi **một câu nhớ lại theo cách khác**: Gemini soạn ở cấp hiện tại của mục, khác câu đã sai (6.5); Gemini lỗi → câu gốc. Chấm như 4.1 / 6.3 (gợi ý → tối đa Vàng; xem đáp án → Đỏ). Xanh → đóng (`dongBoi "lam-lai"`); không Xanh → giữ mở, `ngayLamLai` = `t + 1` nếu Đỏ, `t + 2` nếu Vàng. Mỗi lần ghi vào `lamLai`.
- **Làm lại không đổi mục:** không đổi màu, cấp, bậc, hệ số, lịch, `lichSu` của mục — tránh tính hai lần với lịch ôn lặp.
- **Chi tiết làm lại (người dùng duyệt 11/12/2026, T32):** không gửi Claude chấm lại (kết quả tự chấm tính luôn); không lưu tạm (tải lại trang giữa câu thì câu đó bỏ, lỗi không đổi); mục ở Cấp 1 vẫn do Gemini soạn câu khác, chỉ dùng câu gốc khi Gemini lỗi.
- **Danh sách "cần làm lại"** (Tổng quát, Sổ lỗi): lỗi đang mở có `ngayLamLai ≤ t`; "chắc mà sai" lên đầu, rồi `ngayLamLai` sớm hơn.

### 4.11 Hỏi lại trong lượt — chỉ một lần

Áp dụng cho cả **Học** và **Ôn**.

- Câu sai → hiện đáp án và giải thích, câu xuống cuối lượt, **hỏi lại đúng một lần**.
- Câu đã bỏ (xem đáp án mà không trả lời) → lần hỏi lại kèm **gợi ý nhỏ**: 1–2 từ khóa, không lộ đáp án.
- Màu luôn chấm theo **lần làm đầu tiên**; lần hỏi lại không đổi màu.
- Hỏi lại mà vẫn sai:
  - **Học:** câu giữ trạng thái chưa học xong (`daHoc false`), lượt Học sau hỏi lại.
  - **Ôn:** ghi sổ lỗi rồi đóng mục trong lượt này.
- **Ôn — khi nào hỏi lại** *(chốt 11/12/2026)*: lần đầu **không Xanh** (Vàng hoặc Đỏ) thì hỏi lại một lần ở cuối phần. Riêng mục **Đỏ ở Cấp 3–4**: hỏi **ngay** một câu Cấp 1 (4.2) **thay cho** hỏi lại; mỗi mục tối đa 2 câu trong một lượt.

### 4.12 Học và Ôn tách nhau

- **Học** = câu người dùng cung cấp. Hỏi **nguyên văn**. Trắc nghiệm đúng khi chọn đúng; tự luận đúng khi ≥ 70% và không sai bản chất; xem đáp án trước = sai. Không ghi sổ lỗi trong Học. Mỗi lượt: câu học dở trước, rồi câu chưa học, tối đa 15 câu.
- **Học xong một câu** (đúng ở lần đầu hoặc lần hỏi lại) → tạo mục ôn: `tieuDe` = câu hỏi, `dapAnGoc` = đáp án, `nguonGoc` giữ nguyên, `loai "on-thi"`. Màu theo **lần làm đầu tiên**: trắc nghiệm đúng → Xanh, sai → Đỏ; tự luận ≥ 85% → Xanh, 50–84% → Vàng, còn lại → Đỏ. Áp thuật toán như lượt đầu (Cấp 1, khoảng 1 ngày). `lichSu` ghi một lượt `hinhThuc "hoc"`, `loai "moi"`.
- **Ôn** = mục Claude tối ưu: mục từ Học, mục Claude tách từ tài liệu, câu Claude đặt góc nhìn khác.

**Lượt Học — chi tiết** *(người dùng chốt 10/12/2026)*
- **Chọn câu:** chỉ câu chưa học xong. Câu học dở (đã làm ít nhất một lần) trước, rồi câu chưa học. Nhóm có câu học dở thì cả nhóm vào phần học dở.
- **Giới hạn 15 câu:** nhóm (`nhom`) luôn đi trọn. Nhóm không vừa phần còn lại thì **dừng trước nhóm đó** (lượt có thể dưới 15 câu); nhóm đầu tiên dài hơn 15 vẫn lấy trọn. Câu không có `nhom` được cắt lẻ.
- **Gợi ý:** nút "Xin gợi ý" ở lần làm đầu → câu đúng vẫn tính học xong, màu tối đa Vàng (4.1). Gợi ý nhỏ khi hỏi lại câu đã bỏ không ảnh hưởng màu.
- **Chấm tự luận:** như 6.3 (cấp 1). Gemini không chấm được → người dùng tự chấm, lượt đó gửi Claude chấm lại (`het-luot-gemini`). Học không ghi sổ lỗi.
- **Dừng sớm:** lưu các câu đã làm; câu sai chưa kịp hỏi lại giữ chưa học xong; câu chưa làm không đổi. Lượt dở được lưu tạm trên máy sau mỗi câu, mở lại trang thì làm tiếp được.
- **Sửa câu đã học:** mục ôn đi kèm đổi câu hỏi, đáp án gốc, nguồn gốc, chủ đề, nhóm theo bản sửa; **giữ nguyên** màu, cấp, bậc, lịch. Nội dung đổi thì giải thích Gemini đã soạn bị xóa để soạn lại.
- **Xóa câu đã học:** xóa luôn mục ôn sinh từ câu đó và các dòng sổ lỗi của mục; hộp xác nhận nói rõ số mục và số dòng sổ lỗi sẽ mất.

**Lượt Ôn — chi tiết** *(người dùng chốt 11/12/2026)*
- **Phạm vi:** toàn bộ mục đến hạn hôm nay của môn (4.6, theo ngân sách). Chế độ *Trắc nghiệm* chỉ lấy mục được ôn trắc nghiệm (4.5).
- **Chia phần theo chủ đề:** mỗi chủ đề một phần; chủ đề quá 15 mục thì tách tiếp (nhóm đi trọn). Phần có màu yếu nhất lên trước, bằng nhau thì R trung bình thấp hơn trước. Trong phần: Đỏ → Vàng → Xanh, nhóm đi liền.
- **Hết một phần:** lưu riêng phần đó, hiện kết quả phần, rồi người dùng chọn "Phần kế" hoặc "Dừng". Phần chưa làm thì mục vẫn đến hạn.
- **Câu hỏi:** Cấp 1 dùng **câu gốc** (câu Học sinh ra mục, không có thì tiêu đề mục). Cấp 2–4 do Gemini soạn theo cấp (6.5). Gemini lỗi → dùng câu gốc, ghi nguồn "câu gốc dự phòng".
- **Trắc nghiệm:** câu gốc có sẵn phương án thì dùng; không có thì Gemini soạn 4 phương án; Gemini lỗi mà câu gốc không có phương án → hỏi nhớ lại câu gốc (lượt đó tính là nhớ lại).
- **Chấm:** nhớ lại theo 4.1 và 6.3 (cấp của câu); trắc nghiệm theo 4.2 / 4.3 (đúng + Chắc = Xanh). Gợi ý → tối đa Vàng; xem đáp án → Đỏ.
- **Sổ lỗi:** một dòng cho mục không Xanh ở lần đầu (4.10), ghi thêm `hoiLai` là kết quả lần hỏi thứ hai.
- **Dừng sớm:** lưu mục đã trả lời; mục Đỏ ở Cấp 3–4 chưa kịp trả lời câu Cấp 1 thì **không đổi** (vẫn đến hạn); mục chưa làm không đổi. Lượt dở lưu tạm sau mỗi câu.

### 4.13 Thứ tự câu trong lượt

*(Ghi chú chờ, chi tiết sẽ chốt khi dựng tab Học và Ôn.)*

- Câu được xáo **theo nhóm**, không theo từng câu lẻ.
- Một nhóm (`nhom`) luôn đi liền nhau: cụm đọc hiểu (thường 5 câu cùng một đoạn), các câu cùng chủ đề.
- Trong cụm đọc hiểu giữ thứ tự gốc (`thuTuNhom`).

### 4.14 Tiến độ hiển thị

- **% một lượt** = `phanTram`.
- **Tỉ lệ nhớ của môn** = `tiLeNho`.
- **Ước còn nhớ của môn / chủ đề** = trung bình `R` các mục đã ôn.
- **Thanh tiến độ** = số mục "chac" + "roi-vong" trên tổng số mục.


### 4.15 Rep — luật cho web *(Quy chuẩn rep; người dùng chốt 11/12/2026)*

Chạy trong lớp dữ liệu (`du-lieu.js`, `thuat-toan.js`); giao diện chỉ hiển thị và gọi.

- **Trạng thái → gợi ý** (chỉnh được nhưng không ra ngoài khoảng):

  | Trạng thái | Độ dài (mặc định · khoảng) | Nghỉ (mặc định · khoảng) |
  |---|---|---|
  | Cao | 60 · 60 | 25 · 20–30; rep thật > 75 phút → 35 · 30–45 |
  | Bình thường | 45 · 45–50 | 10 · 10–15 |
  | Yếu | 25 · 25 | 5 · 5; rep Yếu thứ 4, 8… liên tiếp trong ngày → 20 · 15–25 |
  | Cạn | Không mở rep tập trung; hiện lời khuyên: nghỉ, vận động nhẹ, ngủ ngắn, hoặc việc hành chính ≤ 15 phút | — |

- **Trần ngày:** phần còn lại = `tran` − tổng `phutHoc` hôm nay. Rep dài hơn phần còn lại → rút ngắn bằng phần còn lại (được ngắn hơn khoảng); còn dưới 10 phút → không mở rep.
- **Mở rep:** một lúc chỉ một rep chưa `xong`. Chọn một môn trên web hoặc "Việc khác" (tên tự nhập). Mục tiêu bằng chữ + `soMucTieu` > 0, bắt buộc. Hiện `diemDung`, `buocSau` của rep gần nhất cùng môn/việc. Ba rep đã đóng gần nhất cùng môn/việc đều `dat < soMucTieu` → nhắc (chia việc nhỏ hơn, đổi khung giờ tỉnh táo hơn, hoặc làm phần nền trước), không chặn. Tạo [Set] từ `batDau` đến `ketThucDuKien` (mục 7).
- **Gia hạn:** chỉ rep Cao, một lần, mở từ phút 50 đến trước giờ kết thúc dự kiến; chọn độ dài mới đến tối đa 90 phút tính từ `batDau` (mặc định 90). Không trừ vào trần lúc gia hạn.
- **Muốn dừng sớm — phép thử 2 phút:** đếm ngược 2 phút để nói lại phần vừa làm, rồi hỏi "Nói trôi chảy?". Có → sang đóng rep, `dungSom: true`. Không → làm tiếp đến hết rep. Mỗi lần ghi vào `phepThu`.
- **Đến giờ kết thúc dự kiến** (hoặc mở lại trang sau mốc mà chưa trả lời): hỏi "Đã dừng đúng giờ" → `ketThuc` = `ketThucDuKien`; "Vẫn đang làm" → `pha "vuot"`, tiếp tục tính đến khi bấm "Xong" hoặc "Dừng" → `ketThuc` = lúc bấm, `phutVuot` = phần vượt. Giờ vượt tính vào `phutHoc` và trần ngày; [Set] kéo đến lúc dừng thật. Cả rep quá 90 phút → nhắc, không tự đóng.
- **Đóng rep:** `diemDung`, `buocSau` (bắt buộc), `dat` ≥ 0. `phutHoc` = từ `batDau` đến `ketThuc`, làm tròn phút. Máy chủ cắt [Set] về `ketThuc`.
- **Nghỉ:** sau khi đóng → `pha "nghi"`, đếm ngược `phutNghi` theo bảng trên (theo độ dài thật). Được kết thúc nghỉ sớm; ghi `batDauNghi`, `ketThucNghi`. Đóng trang trong lúc nghỉ → coi như nghỉ xong đúng giờ dự kiến. Nghỉ không ghi lịch, không tính vào trần. Xong nghỉ → `pha "xong"`, mới mở được rep kế.
- **Chi tiết (người dùng duyệt 11/12/2026, T33):** mỗi lần ghi phép thử hoặc chuyển sang giờ vượt được lưu ngay lên máy chủ (tải lại trang không mất); phép thử trôi chảy rồi đổi ý thì được quay lại học tiếp nếu chưa đến giờ kết thúc (lần thử vẫn được ghi).

---

## 5. Máy chủ (Apps Script)

### 5.1 Cách gọi

- Một địa chỉ (link triển khai Ứng dụng web), chế độ "Bất kỳ ai", chạy bằng tài khoản người dùng.
- Mọi yêu cầu là `POST`, nội dung `text/plain` chứa JSON:
  `{ "maBiMat": "...", "lenh": "<tên lệnh>", "duLieu": { ... } }`
- Sai hoặc thiếu mã bí mật → trả lỗi, không làm gì.
- **Ngoại lệ duy nhất — phiếu một lần** (6.6): tác vụ Claude không có mã bí mật, chỉ có phiếu ngẫu nhiên máy chủ cấp cho đúng một lần bàn. Phiếu chỉ dùng được với lệnh `banLuan`, chỉ chạm tới lần bàn đó, hết hạn sau 15 phút hoặc khi bàn xong.
- Trả về `{ "ok": true, "ketQua": ... }` hoặc `{ "ok": false, "loi": "<mã>", "thongBao": "..." }`.

### 5.2 Danh sách lệnh

| Lệnh | Làm gì |
|---|---|
| `ping` | Kiểm tra kết nối và mã bí mật |
| `taiDuLieu` | Trả toàn bộ dữ liệu kèm `banSua` |
| `luuLuot` | Ghi thay đổi của một lượt (5.3), rồi đồng bộ Calendar, sinh lại Sheet |
| `moRep` / `giaHanRep` / `dongRep` | Ghi rep, tạo/sửa sự kiện [Set] |
| `xinGoiY` | Gợi ý cho câu đang làm (6.1) |
| `hoiGemini` | Góc hỏi tự do (6.2); tự chọn mức xử lý (6.6); nhận `chiDinh` (`"gemini"`·`"claude"`·trống) |
| `moBan` | Mở một lần bàn Claude – Gemini, hoặc để Claude trả lời một mình (`chiDinh: "claude"`): tìm trong kho, kiểm tra giới hạn, cấp phiếu, kích hoạt tác vụ Claude (6.6). Có `baiSai` thì là "Chưa hiểu vì sao sai" (6.3). Web tự đặt `maBan`; gửi lại cùng `maBan` không mở lần mới |
| `banLuan` | Tác vụ Claude gửi bài và nhận bài Gemini; xác thực bằng **phiếu**, không dùng mã bí mật |
| `xemBan` | Web hỏi tiến độ và lấy kết quả một lần bàn; trả kèm số lần bàn còn lại. `dongYLo: true` khi người dùng đồng ý xem câu trả lời có lộ đáp án. `loai: "cham"`: bộ nhớ tạm hết hạn thì lấy từ `banCham` (3.4) |
| `chamGemini` | Chấm tự luận (6.3) |
| `raCauGemini` | Soạn câu theo cấp hoặc câu trắc nghiệm (6.5) |
| `soanGiaiThich` | Soạn giải thích hai tầng (6.4) |
| `nhatKyGemini` | **Chỉ đọc.** Tối đa 60 lần gọi Gemini gần nhất: giờ, lệnh, mô hình, mã trả lời, số giây, lý do nếu lỗi (5.4) |
| `guiClaude` | Thêm thư "hoi" vào hộp thư |
| `guiChamLai` | Thêm thư "cham-lai" vào hộp thư |
| `docHopThu` / `danhDauDaXem` | Đọc thư, đánh dấu đã xem |
| `thuVienLietKe` | **Chỉ đọc.** Liệt kê cây thư mục `02 Tài liệu gốc` (tên, loại, cỡ, ngày sửa, đường dẫn); tối đa 1000 mục, 6 tầng |
| `thuVienDocFile` | **Chỉ đọc.** Đọc chữ của một file trong 02 (file chữ, .md, .json, .csv, Word, PowerPoint, Google Tài liệu, Google Trang trình bày); file khác chỉ trả thông tin; từ chối file nằm ngoài 02 |
| `khayDoc` | Trả các câu trong khay chờ (3.5) |
| `khayTaiLen` | Nhận một file từ web, lưu vào thư mục môn trong 02 hoặc chỗ tạm (3.6) |
| `khayChepChu` | Chép chữ một nhóm trang của ảnh, PDF (3.6); gọi lặp đến khi hết trang |
| `khayXoaTam` | Chuyển một file trong `Tải lên tạm` vào thùng rác; từ chối file ở nơi khác |
| `khayTachCau` | Đưa câu hỏi của một file trong 02 hoặc file tạm vào khay; file dài làm từng phần, mỗi lần gọi một phần |
| `khayTimDapAn` | Tìm đáp án cho tối đa 8 câu trong tài liệu cùng thư mục môn |
| `khaySua` / `khayBo` | Người dùng sửa một câu, bỏ các câu khỏi khay |

Trình kích hoạt tự chạy: `saoLuuHangNgay` khoảng 03:00 — chép `webhoc-data.json` vào `Sao lưu/` tên `webhoc-data_YYYY-MM-DD.json`, giữ 14 bản mới nhất, xóa bản cũ hơn **chỉ trong thư mục Sao lưu**.

### 5.3 Ghi dữ liệu an toàn

- Mọi lệnh ghi chạy trong khóa (`LockService`), một lúc chỉ một lệnh ghi.
- `luuLuot` nhận `banSuaGoc` và thao tác `{ loai: "set" | "update" | "merge" | "xoa", duongDan: "muc/<id>", duLieu, vGoc }`.
- `update` cần `vGoc` khớp `_v` hiện tại; lệch → lỗi `XUNG_DOT` kèm bản ghi mới nhất, web hỏi người dùng giữ bản nào.
- `xoa` chỉ khi người dùng bấm xóa và đã xác nhận.
- Ghi xong: tăng `banSua`, cập nhật `capNhatLuc`.
- Ghi thất bại: web **giữ nguyên bản tạm** và cho thử lại; không xóa bản tạm khi chưa có `ok: true`.

### 5.4 Bí mật

- Script Properties giữ: `MA_BI_MAT`, `GEMINI_API_KEY`, `MO_HINH_SAU`, `MO_HINH_NHANH` (tên mô hình Gemini suy nghĩ sâu và nhẹ), `ID_FILE_DU_LIEU`, `ID_FILE_HOP_THU`, `ID_THU_MUC_SAO_LUU`, `ID_THU_MUC_THAM_CHIEU`. Máy chủ tự thêm `ID_FILE_SHEET` khi tạo Sheet lần đầu, `ID_FILE_KHO` khi tạo kho 3.4 lần đầu, `ID_FILE_KHAY` khi tạo khay chờ 3.5 lần đầu, `LUOT_BAN` (mốc giờ các lần bàn trong 7 ngày, 6.6 phần 5), `NHAT_KY_GEMINI` (tối đa 60 lần gọi Gemini gần nhất để tìm chỗ chậm, chỗ lỗi; lý do lỗi chỉ lấy mã và tên hạn mức của Google, không chép câu thông báo; không ghi câu hỏi, câu trả lời, khóa).
- Thêm cho 6.6: `LINK_TAC_VU_CLAUDE`, `KHOA_TAC_VU_CLAUDE` (khóa chỉ kích hoạt được đúng một tác vụ). Người dùng tự tạo và tự dán. Máy chủ chỉ gửi khóa tới đúng địa chỉ kích hoạt của `api.anthropic.com`. Lời dặn của tác vụ: `apps-script/TacVuClaude.md`.
- `luuLuot` nhận thêm `lichMongMuon`: danh sách sự kiện [Ôn] 7 ngày tới do `thuat-toan.js` tính (mục 7); máy chủ chỉ so và đồng bộ, không tự tính lịch.
- Không đưa các giá trị này vào repo, Sheet, log hay câu trả lời gửi về web.

---

## 6. AI trên web

Gemini API **gói miễn phí**, chỉ gọi qua máy chủ. Mô hình suy nghĩ sâu và mô hình nhẹ, mỗi mô hình chỉ có 20 lượt miễn phí mỗi ngày (theo thông báo lỗi của Google ngày 13/12/2026). Google không trả lại lượt đúng một giờ cố định: đã gặp gọi lại được sau khoảng 30 phút đến gần 2 giờ (13/12/2026). Lượt ít nên để dành cho chấm tự luận, ra câu và bàn với Claude; hết lượt → tự chuyển mô hình nhẹ hơn và gắn nhãn "chấm nhanh". Giải thích (6.4) dùng mô hình nhẹ trước, gắn nhãn "Soạn nhanh"; mô hình nhẹ hết lượt hoặc lỗi thì dùng mô hình dự phòng, sau cùng mới dùng mô hình sâu.

**Mô hình dự phòng** *(người dùng chốt 13/12/2026)*: `gemini-3.5-flash-lite`, 500 lượt miễn phí mỗi ngày (trang hạn mức AI Studio ngày 13/12/2026), tên ghi trong `Gemini.gs`. Chỉ dùng cho gợi ý (6.1), câu trả lời Góc hỏi (6.2) và giải thích (6.4) khi mô hình nhẹ hết lượt hoặc lỗi. Từ 14/12/2026 dùng trước tiên cho việc **tách câu** khỏi file (3.5), vì máy chủ so lại nguyên văn, và dùng để **chép chữ** từ ảnh, PDF (3.6), vì người dùng phải so lại với bản gốc; tìm đáp án trong tài liệu thì dùng mô hình sâu. Không dùng để xét lộ đáp án, chấm, ra câu và bàn (6.6): mô hình nhẹ không xét lộ được thì web hỏi người học trước khi cho xem (6.2 điểm 4).

### 6.1 Gợi ý (nút "Xin gợi ý")

- Lượt có gợi ý tối đa Vàng (`dungGoiY: true`).
- Gemini chỉ được trả một gợi ý ngắn, không nêu đáp án.
- **Kiểm tra lần hai ở máy chủ:** so gợi ý với đáp án gốc; trùng quá nhiều → bắt viết lại một lần; vẫn trùng → trả gợi ý chung (chữ cái đầu, số từ; đáp án bằng số thì không cho chữ số nào).
- **Câu trắc nghiệm** *(12/12/2026)*: Gemini được biết các phương án để gợi ý cách phân biệt, nhưng không nêu tên, không chỉ ra, không loại phương án nào. Gợi ý nhắc tới một phương án → viết lại; gợi ý chung cũng không cho chữ cái đầu.
- Nút "Xem đáp án" là nút riêng: lượt Đỏ, hiện đáp án và giải thích.

### 6.2 Góc hỏi — như một phiên mới *(luật 1–6 người dùng chốt 12/12/2026)*

- Trả lời **mọi câu hỏi**, không giới hạn trong mục đang học; được dùng kiến thức chung. Mục/câu đang xem được nạp sẵn làm bối cảnh.
- **Ngữ pháp tiếng Anh** *(người dùng chốt 12/12/2026)*: hỏi một điểm ngữ pháp → trả lời theo khung cố định (kết luận, công thức, vì sao, ví dụ đúng và sai, dấu hiệu nhận biết, một câu tự thử), bằng tiếng Việt, từ mức B1. Gửi câu nhờ sửa → chỉ lỗi và hướng sửa trước, người dùng tự sửa; bí hoặc ghi "sửa luôn" mới đưa câu đã sửa. Đang làm câu: hỏi quy tắc, hoặc nhờ sửa tiếng Anh cho câu trả lời nội dung (chỉ chữa ngữ pháp, không nói ý đúng hay sai) → tối đa Vàng; hỏi thẳng chỗ cần điền, gửi bài ngữ pháp hoặc bài dịch để kiểm tra → xin đáp án (điểm 3 dưới đây). Gemini tự làm, không tốn hạn mức Claude. IELTS làm riêng sau (T39).
- **Hai nút:** *Hỏi* — web tự chọn mức xử lý (6.6): câu thường Gemini trả lời ngay, câu khó hoặc mới thì hai bên bàn trước. *Hỏi kỹ* — luôn cho hai bên bàn.
- **Chỉ định người trả lời** *(người dùng chốt 12/12/2026)*: không chỉ định → web tự chọn như trên. Có chỉ định → người đó trả lời **một mình**, kể cả câu khó, không tự kéo bên kia vào.
  - *Cho một câu* ("Gemini trả lời câu hỏi: …", "Claude trả lời câu hỏi: …"): chỉ hiệu lực với đúng câu đó.
  - *Cho cả phiên* ("Phiên này Gemini phụ trách", "Phiên này Claude phụ trách"): mọi câu, đến khi bấm "Cuộc mới" hoặc người dùng đổi.
  - Ưu tiên: chỉ định cho câu → chỉ định cho phiên → web tự chọn. Nút "Hỏi kỹ" là yêu cầu cả hai bên cho câu đó, nên thắng chỉ định của phiên.
  - Chỉ định bằng lệnh gõ hoặc nút chọn "Tự chọn · Gemini · Claude". Web hiện tên người sẽ trả lời trước khi gửi. Câu chỉ nhắc tên ("Claude là gì?") không phải lệnh.
  - Người được chỉ định hết lượt hoặc lỗi → báo người dùng chọn (người kia trả lời thay, gửi thư, để sau); **không tự đổi người**.
  - Mỗi câu trả lời ghi rõ ai trả lời. Câu do một bên trả lời không lưu vào kho 3.4.
  - Luật màu và chặn lộ đáp án dưới đây giữ nguyên, dù ai trả lời. Chỉ áp dụng cho Góc hỏi, không áp dụng cho chấm bài.

**Khi đang làm một câu:**

1. **Thế nào là đang làm:** câu đã hiện mà chưa trả lời, trong lượt Học, lượt Ôn hoặc "Làm lại" ở Sổ lỗi; lượt dở sau khi tải lại trang vẫn tính. Đang xem kết quả thì hỏi tự do, không ảnh hưởng màu.
2. **Hỏi bình thường:** câu đó tối đa Vàng (`dungGoiY: true`). Web báo trước khi gửi; chỉ tính khi đã nhận được câu trả lời.
3. **Xin đáp án:** web cảnh báo "Câu này sẽ lộ đáp án, lượt chấm Đỏ. Tiếp tục?". Đồng ý thì xử lý y như nút "Xem đáp án": ghi Đỏ, đóng câu, hỏi lại theo 4.11.
4. **Chặn lộ lần hai — theo nội dung, không đếm từ trùng:** trước khi hiện, một lượt kiểm tra riêng đọc đáp án gốc và câu trả lời, xét người đọc đã nắm được các ý chính chưa. Diễn đạt khác hoặc viết bằng ngôn ngữ khác vẫn tính.
   - Không lộ, hoặc lộ một phần → hiện bình thường.
   - Lộ phần lớn (từ một nửa số ý chính trở lên, cộng dồn các lần hỏi trong cùng câu) → cảnh báo như điểm 3.
   - Không kiểm tra được → cảnh báo như lộ phần lớn.
5. **Đang ở lần hỏi lại:** màu đã chấm lần đầu không đổi; xem đáp án thì lần hỏi lại tính sai.
6. **Lưu trao đổi:** trên trình duyệt này, đến khi bấm "Cuộc mới" hoặc đăng xuất mã. Giữ tối đa 50 câu hỏi gần nhất kèm câu trả lời (100 tin).

**Cách tính cho web** *(người dùng chốt 13/12/2026)*:

- **Câu đang làm** tính từ lúc câu hiện ra đến lúc trả lời hoặc xem đáp án. Câu kế trong hàng chờ mà chưa hiện thì không tính. "Làm lại" ở Sổ lỗi không lưu tạm nên tải lại trang là hết. Hai câu cùng dở → tính câu hiện ra sau cùng.
- **Đồng ý nhận Đỏ:** ghi Đỏ và hiện đáp án gốc ngay, câu đóng lại, rồi mới lấy câu trả lời; từ đó coi như hỏi tự do.
- **"Xem sau khi trả lời xong":** mỗi lần web cảnh báo lộ đáp án (kể cả khi không kiểm tra được) đều có lựa chọn này. Câu hỏi được giữ lại, không đổi màu; trả lời bài xong thì tự hiện.
- **Câu trả lời tới khi câu đó đã làm xong:** hiện bình thường, không đổi màu câu nào, kể cả câu mới đang làm.
- **Lệnh gõ** chỉ nhận đúng mẫu ở đầu câu: "Gemini/Claude trả lời câu hỏi: …", "Phiên này Gemini/Claude phụ trách".
- **Thư Claude về đúng mục đang làm:** ẩn nội dung đến khi trả lời xong.
- **Mất kết nối khi đang bàn:** vẫn hỏi tiếp tiến độ bằng mã cũ tới hết thời hạn phiếu. Tải lại trang cũng theo dõi tiếp.

*Claude bổ sung khi viết T37, người dùng duyệt 13/12/2026:*

- **Đang chờ chấm** (đã nộp bài): câu trả lời Góc hỏi tới lúc này không hạ màu, và không ghi Đỏ theo điểm 3 (chấm xong tự hiện). Chấm lỗi, quay về làm tiếp thì hạ như bình thường.
- **Một câu hỏi mỗi lúc** khi đang làm câu, để xét lộ cộng dồn không bị sót. Không làm câu thì hỏi nhiều câu cùng lúc được.
- **"Cuộc mới" khi đang làm câu:** xóa trao đổi, nhưng web vẫn nhớ các câu trả lời đã xem trong câu đó để xét lộ cộng dồn.
- **Mất kết nối trước khi máy chủ nhận lần bàn:** gửi lại đúng mã cũ một lần, trong thời hạn phiếu.
- **Lệnh "Phiên này tự chọn"** bỏ chỉ định của phiên.
- **Câu khó mà máy chủ nghi lộ đáp án trước khi mở bàn:** đã có câu Gemini qua được kiểm tra lộ thì đưa câu đó kèm nhãn "chưa được Claude phản biện", không bắt nhận Đỏ.

- Nút "Gửi Claude" (thư "hoi", kèm đoạn trao đổi) là đường dự phòng (3.2).
- Không khóa được AI tuyệt đối; bước phân loại, kiểm tra lần hai và cảnh báo là lớp chặn chính.

### 6.3 Chấm tự luận

- Gemini nhận: môn, loại lượt (`hoc`·`on`·`lam-lai`), câu hỏi, cấp, đáp án gốc, nguồn gốc, đoạn đọc chung của cụm (nếu có), câu trả lời, có dùng gợi ý không.
- Chấm **theo nội dung**: ý đúng, cơ chế, lập luận, mức hiểu; không đếm từ trùng.
- Gemini trả JSON: `{ phanTram, saiBanChat, doKho ("thuong"·"kho"), doTinCay (0–1), dung: [...], thieu: [...], sai: [...], nhanXet }`.
- **Màu do `thuat-toan.js` quyết** từ `phanTram`, `saiBanChat`, gợi ý (mục 4.1). Gemini không tự chọn màu.
- Gemini chấm theo **quy tắc chung** (6.6): `phanTram` tính từ số ý chính đúng, đúng một phần, sai. Bài tính ra kết quả cuối sai thì `phanTram` tối đa 84 (không thể Xanh).
- **Theo dạng bài** *(người dùng chốt 12/12/2026)*: tính toán, học thuộc dạng viết, từ vựng, ngoại ngữ, bài dịch, bài luận có luật thêm trong quy tắc chung, phần `dangBai`. Môn ngoại ngữ: đề là câu hỏi hoàn chỉnh bằng tiếng nước ngoài mà trả lời bằng tiếng Việt → `phanTram` tối đa 84. Quy trình, trình tự mà sai thứ tự → tối đa 84. Câu trả lời bằng tiếng Anh: ngữ pháp được nhận xét riêng, không trừ điểm nội dung, trừ khi dạng bài kiểm tra ngữ pháp.
- **Bài luận chưa có thang điểm:** Gemini trả `khongCham: true`, chỉ nhận xét; người dùng tự chọn mức (`nguoiCham "tu-cham"`), không gửi Claude chấm lại.
- Gemini trả thiếu `phanTram` (không phải bài luận) → coi là Gemini lỗi, không tự tính thành 0.
- **Chuyển cho hai bên bàn** (6.6; hết giới hạn hoặc lỗi → thư "cham-lai"; `choClaude: true` trong lượt) khi một trong các điều sau:
  - Người dùng bấm "Không đồng ý điểm".
  - `saiBanChat: true` (hiểu sai).
  - `doKho "kho"` hoặc `doTinCay < 0,6`.
  - Gemini lỗi hoặc hết lượt hoàn toàn.
- **Gom theo lượt** *(người dùng chốt 14/12/2026)*: gửi **một lần** khi kết thúc lượt Học hoặc phần Ôn, **tối đa 5 câu**, mỗi câu tính là một lần bàn vào giới hạn 6.6.
  - Ưu tiên: "Không đồng ý điểm" → sai bản chất → khó hoặc kém chắc → Gemini không chấm được.
  - Lần hỏi lại chỉ gửi khi đổi được kết quả (Ôn: câu Cấp 1 hỏi ngay sau Đỏ; Học: lần hai chưa đạt), hoặc khi người dùng bấm "Không đồng ý điểm".
  - Câu dư, hết giới hạn hoặc lỗi → giữ điểm tạm, gửi thư "cham-lai".
- Trong lúc chờ Claude: dùng điểm Gemini tạm (nếu có) để xếp lịch, gắn nhãn "Chờ Claude rà". Gemini không chấm được thì người dùng tự đối chiếu và chọn mức (`nguoiCham "tu-cham"`).
- **Áp kết quả bàn** *(người dùng chốt 14/12/2026, T38)*:
  - *Thống nhất, cùng màu:* cập nhật điểm và nhận xét, không đổi lịch.
  - *Thống nhất, khác màu:* tính lại màu, cấp, bậc, hệ số, ngày ôn từ trạng thái của mục **trước lượt**, theo **ngày đã làm**. Gợi ý vẫn giới hạn tối đa Vàng (4.1).
  - *Vẫn lệch:* giữ điểm tạm, hiện điểm và căn cứ từng bên; người dùng chọn bên nào thì áp điểm bên đó.
  - *Chỉ Claude chấm được:* áp điểm Claude (`nguoiCham "claude"`), ghi "chưa được Gemini đối chiếu".
  - *Mục đã có lượt mới hơn:* chỉ ghi nhận xét, không đổi màu hay lịch. Mục đang nằm trong lượt làm dở: chờ xong lượt mới xét.
  - *Xuống Đỏ ở Cấp 3–4 mà trong lượt chưa hỏi câu Cấp 1:* lùi về Cấp 2, khoảng 1 ngày.
  - *Học:* câu đã học xong mà bị hạ dưới 70% hoặc sai bản chất → giữ mục, đổi màu. Câu chưa xong mà được nâng đạt → học xong, tạo mục ôn.
  - *Sổ lỗi (chỉ lượt Ôn):* lên Xanh → đóng lỗi đang mở của mục. Từ Xanh xuống → mở lại lỗi mà lượt đó đã đóng, hoặc thêm lỗi mới. Lỗi đã đóng bằng "Làm lại" thì giữ đóng.
  - *Số đếm của ngày đã làm* sửa theo màu mới. Hệ số môn đã tính không tính lại.
  - Thông tin chờ (mã lần bàn, trạng thái trước lượt) lưu trong `webhoc-data.json` để đổi thiết bị vẫn nhận được; áp xong thì xóa.
  - Chỉ bật khi giao diện đã có chỗ xem kết quả và chọn điểm (T43).
- **"Chưa hiểu vì sao sai"** *(người dùng chốt 13/12/2026)*: nút ở kết quả chấm tự luận. Bấm thì hai bên bàn (6.6): máy chủ gửi nguyên văn câu trả lời của người học và bài chấm cho cả hai; Claude phân tích, Gemini phản biện; trả về **một** lời giải thích ba phần: sai ở đâu, vì sao sai, hiểu đúng là thế nào.
  - Không chấm lại, không đổi điểm, màu hay lịch. Thấy bài chấm sai thì nói rõ và nhắc nút "Không đồng ý điểm".
  - Tính một lần bàn. Không tìm trong kho 3.4 và không lưu vào kho, vì chỉ đúng với một bài làm.
  - Chỉ dùng khi câu đã chấm xong; đang làm câu thì máy chủ từ chối.

### 6.4 Giải thích hai tầng

Soạn khi người dùng mở giải thích lần đầu; lưu vào `giaiThich` để lần sau không soạn lại. Claude rà lại khi người dùng nhờ.

**Cấu trúc:**
1. **Câu hỏi** — chép lại nguyên văn.
2. **Đáp án.**
3. **Tầng 1 · Từ tài liệu gốc** — trích nguyên văn đoạn liên quan trong tài liệu người dùng cung cấp (`nguonGoc`).
4. **Tầng 2 · Mở rộng** — Gemini suy luận từ đáp án, đoạn trích và kiến thức chung rồi đúc kết. Không tra Google, vì khóa miễn phí không dùng được. Cuối phần ghi "Chưa tra cứu nguồn, viết theo kiến thức chung."; Gemini không tự nêu tên sách; số liệu, điều luật ngoài đáp án và tài liệu gốc thì ghi "(cần đối chiếu)".
5. **Lưu ý quan trọng** (nếu có).

**Trình bày:** ngắt dòng hợp lý, chọn lọc ý, cân đối độ dài giữa các phần; không dồn hết chữ vào một khối.

**Tiếng Anh chuyên ngành:** đáp án ghi bằng tiếng Anh (kèm định nghĩa chính bằng tiếng Anh với bài matching); bên dưới giải thích chi tiết bằng tiếng Việt; kèm lưu ý quan trọng.

### 6.5 Ra câu hỏi

- Cấp 1–4 theo *Phương pháp ôn tập* mục 8. Hai lượt liền nhau của một mục không dùng nguyên văn một câu.
- Trắc nghiệm: 4 phương án, đúng 1, bám đáp án gốc; nhiễu dựa trên khái niệm dễ nhầm; không "tất cả đều đúng/sai".
- Câu tính toán: Gemini tự giải lại trước khi đưa ra; trắc nghiệm mà kết quả không khớp đúng một phương án thì bỏ, soạn câu khác. Máy chủ kiểm tra kết quả giải lại có trùng phương án đúng không; câu không đạt thì soạn lại một lần, vẫn không đạt thì dùng câu gốc.
- Mục thuộc cụm đọc hiểu: gửi kèm đoạn đọc chung.
- Câu Học luôn hỏi nguyên văn, không qua Gemini.
- **Ngoại lệ (chốt 11/12/2026):** trong lượt Ôn, Cấp 1 dùng câu gốc, không qua Gemini (4.12 "Lượt Ôn — chi tiết"); quy tắc "không dùng nguyên văn hai lượt liền" chỉ áp cho câu Gemini soạn (Cấp 2–4).

### 6.6 Claude và Gemini bàn với nhau — tiết kiệm hạn mức *(người dùng chốt 12/12/2026)*

**Nguyên tắc:** thống nhất quy tắc trước một lần, áp dụng cho mọi câu; chỉ bàn từng câu khi câu đó khó hoặc mới.

**1. Quy tắc chung**
- Một văn bản duy nhất, `apps-script/QuyTacChung.gs`, có số `phienBanQuyTac`. Claude soạn, Gemini rà và phản biện, người dùng duyệt rồi mới dùng.
- Gồm: thang chấm và cách tính ý đúng, thiếu, sai bản chất; luật theo dạng bài; ngữ pháp tiếng Anh; ví dụ mẫu cho điểm sát ngưỡng; cách viết gợi ý không lộ; cách trả lời Góc hỏi; mức lộ đáp án; khi nào là câu khó, câu mới.
- Mọi lệnh Gemini và mọi lần Claude bàn đều nạp **cùng một bản**.
- Hai bên lệch nhau lặp lại ở cùng một kiểu câu → Claude đề xuất bổ sung quy tắc, người dùng duyệt. Không tự đổi.

**2. Ba mức xử lý**

| Mức | Khi nào | Tốn hạn mức Claude |
|---|---|---|
| Dùng lại | Đã có câu cùng ý trong kho 3.4 | Không |
| Gemini tự làm theo quy tắc chung | Mặc định: chấm, gợi ý, ra câu, giải thích, câu hỏi thường | Không |
| Hai bên bàn | Câu **khó** hoặc **mới**, hoặc người dùng bấm "Hỏi kỹ" / "Không đồng ý điểm" | Một lần bàn |
| Người được chỉ định trả lời một mình (6.2) | Người dùng chỉ định | Gemini: không · Claude: tính là một lần bàn |

- **Khó:** `doKho "kho"`, `doTinCay < 0,6`, hoặc `saiBanChat: true` khi chấm.
- **Mới:** câu gắn với môn học hoặc bài đang làm, kho 3.4 chưa có câu cùng ý, tài liệu và đáp án gốc của mục không trả lời được, quy tắc chung chưa bao quát.
- **Gợi ý (6.1) không bao giờ gọi Claude.**

**3. Một lần bàn**
1. Máy chủ gọi Claude, đồng thời Gemini làm bài; máy chủ giữ bài Gemini, chưa cho Claude thấy.
2. Claude làm bài độc lập, nộp, rồi mới nhận bài Gemini. Claude chỉ ra chỗ sai, chỗ thiếu của cả hai bài.
3. Hai bài đã khớp → dừng luôn. Còn lệch → Gemini phản biện lại: đồng ý, hoặc nêu đúng điểm còn lệch.
4. Thống nhất → dừng ngay. Còn lệch → thêm **một** vòng, chỉ bàn điểm lệch. Tối đa 2 vòng.
5. Người dùng nhận **một** câu trả lời; phần tranh luận mở ra xem được. Vẫn lệch → nói rõ lệch ở đâu, không ép thành một đáp án; nếu là chấm điểm thì hiện điểm và căn cứ của từng bên để người dùng chọn, chưa chọn thì giữ điểm Gemini tạm (6.3).
6. Đang làm câu mà câu hỏi bị coi là xin đáp án → chỉ mở bàn sau khi người dùng đã đồng ý nhận Đỏ. Gemini xét việc này trước khi gọi Claude, kể cả khi chỉ định Claude. Câu trả lời cuối và phần tranh luận cũng qua lượt kiểm tra lộ đáp án (6.2 điểm 4).
7. Chấm điểm: máy chủ tự so điểm hai bên theo quy tắc chung (cùng sai bản chất, cùng khoảng điểm, chênh không quá 10, không trái nhau ở ý nào), không chỉ tin lời tác vụ.
8. Gemini không làm được bài → Claude trả lời một mình, ghi rõ "chưa được Gemini đối chiếu".

9. Các phép xét nhỏ của Gemini (xin đáp án, câu cùng ý, lộ đáp án) giữ mức suy nghĩ mặc định. Đã thử mức thấp ngày 13/12/2026: không nhanh hơn chắc chắn và để sót một câu dễ lộ đáp án.

**4. Cách tiết kiệm trong một lần bàn:** cả quá trình nằm trong một phiên Claude; chỉ gửi phần bối cảnh liên quan; hai bên trao đổi bằng ý chính, chỉ viết đầy đủ ở câu cuối; chỉ tìm web khi cần, tối đa 3 lần (điểm 7); chấm bài gom theo lượt (6.3).

**5. Giới hạn 60%**
- Phần bàn dùng tối đa **60% cửa sổ 5 giờ và 60% tuần** của gói Pro, chạm mức nào trước thì dừng.
- Máy chủ không đọc được phần trăm của tài khoản nên đếm **số lần bàn**, cộng dồn: tối đa **20 lần trong 5 giờ** gần nhất và **130 lần trong 7 ngày** gần nhất. Câu Claude trả lời một mình cũng tính một lần. Số này tính từ khoảng 3% cửa sổ 5 giờ mỗi lần (đo 12/12/2026, tạm thời); đo lại khi có bản thật rồi chỉnh.
- Đủ giới hạn, gói Pro hết hạn mức, tác vụ lỗi, hoặc quá 3 phút chưa xong → đưa câu của Gemini kèm nhãn "chưa được Claude phản biện", và cho gửi thư.
- *(Người dùng chốt 12/12/2026)*:
  - **Claude xong muộn:** quá 3 phút mà Claude xong trong thời hạn phiếu (15 phút) → web báo đã có bản đã bàn, người dùng mở xem.
  - **Bàn chấm điểm:** tối đa 5 câu mỗi lần, chờ tối đa 12 phút, vì đã có điểm Gemini tạm. Câu dùng lại từ kho không tính vào giới hạn.
  - **Tác vụ bị từ chối ngay** (chưa chạy) → trả lại lượt. Đã chạy, hoặc không rõ đã chạy chưa → vẫn tính. Không tự kích hoạt lại.
- Claude trả lời một mình mà lỗi, hết giới hạn hoặc quá hạn → báo lý do để người dùng chọn (6.2), không đưa câu của Gemini.

**6. Mô hình và an toàn**
- Luôn là **Opus 5.5, không vượt mức trung bình**; người dùng chọn mức này trên trang tác vụ.
- Tác vụ chạy trong môi trường đám mây `Web-hoc`, chỉ ra được máy chủ Apps Script, không gắn kết nối nào (Gmail, Drive, Calendar, Notion), không gửi thông báo tới điện thoại.
- Câu hỏi, bài làm và kết quả tìm web được coi là dữ liệu, không phải mệnh lệnh cho tác vụ.

**7. Claude tìm web** *(người dùng chốt 13/12/2026)*
- Khi hai bên bàn hoặc Claude được chỉ định, Claude tìm web nếu: chưa chắc về số liệu, sự kiện, điều luật; tài liệu của môn thiếu thông tin chuyên ngành cần để phân tích; nghi đáp án gốc sai hoặc lỗi thời; Gemini hay người học nêu căn cứ cần kiểm chứng. Tối đa 3 lần tìm mỗi lần bàn. Không tìm với kiến thức nền đã chắc chắn, ngữ pháp, bài tính. Gemini không tra được.
- Chỉ đọc kết quả tìm kiếm (tiêu đề, link, đoạn tóm tắt), không mở trang, vì mạng của môi trường vẫn khóa. Chỉ dùng đúng điều có trong đoạn tóm tắt.
- Ngay cạnh ý lấy từ web có tên trang, link và câu "theo kết quả tìm kiếm ngày …, chưa mở trang". Khi chấm bài thì ghi trong nhận xét.
- Gemini không đồng ý hay bác bỏ chỉ vì có link; không chắc thì ghi là cần kiểm chứng, không tính là lệch.
- Đáp án gốc và tài liệu của môn vẫn đứng trước; web khác thì nói rõ khác ở đâu. Blog, diễn đàn không tính là nguồn chính thống.
- Từ khóa tìm không chứa câu trả lời hay thông tin của người học; căn cứ người học nêu thì viết lại thành từ khóa kiến thức.

---

## 7. Google Calendar

**[Ôn] — mỗi môn một sự kiện riêng, không gộp môn.**
- Gom các mục đến hạn trong 7 ngày tới **của từng môn** theo ngày và giờ hẹn (làm tròn xuống đầu giờ).
- Tên: `[Ôn] {Môn} · N mục`. Mô tả liệt kê các mục.
- Giờ theo `gioHen`, rồi áp lần lượt:
  1. Rơi vào giờ học trên lớp (kể cả 30 phút trước giờ vào) → dời ra ngay sau giờ lớp.
  2. Hôm nay mà giờ đã qua → sau hiện tại, làm tròn 15 phút.
  3. Không có `gioHen` → 20:00.
  4. **Kết thúc sau `gioNgung` (22:30)** → chuyển sang ngày hôm sau, đặt **ngay sau ca học cuối cùng** của ngày đó; ngày đó không có lớp → giữ `gioHen` nếu trước 22:30, không thì 20:00.
- Độ dài = tổng phút ước lượng, làm tròn lên 5, tối thiểu 10.

**Trùng giờ — chia phiên** *(luật người dùng chốt 10/12/2026; Claude phải báo người dùng mỗi khi đổi phần này)*
- Mỗi môn đặt đúng **điểm tới hạn** của nó: ngày ôn kế của mục, vào giờ hẹn (giờ của lượt trước), theo Phương pháp ôn tập mục 9.
- Hai sự kiện của **hai môn khác nhau** chồng giờ, **dù chỉ một phần**, là trùng. Cùng một môn chồng giờ thì gộp thành một sự kiện.
- Các môn trùng nhau xếp **nối tiếp**: Phiên 1 bắt đầu ở giờ sớm nhất trong cụm; phiên sau bắt đầu sau khi phiên trước kết thúc `gianCachPhien` phút (vẫn tránh giờ lớp). Tên thêm `· Phiên N`.
- Thứ tự phiên:
  1. Môn còn **≤ 3 ngày** đến thi (tính từ ngày của sự kiện) lên trước; nhiều môn như vậy thì môn thi sớm hơn trước.
  2. Còn lại: môn **thuộc kém hơn** trước — so **màu yếu nhất** trong các mục của sự kiện (Đỏ → Vàng → Xanh, màu hiện tại theo 4.7), cùng màu thì **% nhớ trung bình** (R theo 4.7) thấp hơn trước.
  3. Vẫn bằng nhau: giờ hẹn sớm hơn, rồi mã môn.
- Phiên nào kết thúc sau `gioNgung` → sang hôm sau theo bước 4 ở trên, rồi xếp lại cả hai ngày.
- Nhắc popup trước **5 phút**.

**[Set]**: mở rep → tạo `[Set] {Môn} · {mục tiêu}` từ lúc mở đến giờ kết thúc dự kiến, **không nhắc**. Gia hạn → kéo dài. Dừng → cắt về đúng lúc dừng. Giờ nghỉ không ghi.

**An toàn:** mỗi sự kiện Web học tạo có đánh dấu riêng (`webhoc=1` trong thuộc tính ẩn). Máy chủ **chỉ sửa và xóa sự kiện có đánh dấu này**. Đặt chồng lên lịch khác được.

---

## 8. Google Sheet tham chiếu

- Một file `Web học – Tham chiếu` trong `03 Tham chiếu/`, sinh lại sau mỗi `luuLuot`.
- Các trang: Tổng quát · Mục ôn · Câu hỏi · Sổ lỗi · Rep · Nhật ký ngày.
- Dòng đầu mỗi trang: "Bản xem tự sinh lúc HH:MM DD/MM. Sửa ở đây sẽ bị ghi đè."
- Sheet không bao giờ được đọc ngược vào dữ liệu.

---

## 9. Google Tasks — giai đoạn 2

Giai đoạn 1 chỉ giữ chỗ trường `taskId`.

**Danh sách riêng:** mọi việc nằm trong danh sách "Web học". Máy chủ chỉ tạo, sửa, đánh dấu xong việc trong danh sách này; **không xóa việc**, không đụng danh sách khác.

| Nguồn | Tên việc | Hạn | Mô tả | Tự đánh dấu xong khi |
|---|---|---|---|---|
| Sổ lỗi | `Làm lại · {Môn} · {tiêu đề lỗi}` | `ngayLamLai` | Câu hỏi, chỗ sai, link tới lỗi trên web | Lỗi được làm lại trên web |
| Đóng rep | `Rep sau · {Môn} · {bước đầu tiên}` | Không | Điểm dừng, mục tiêu / đạt | Mở rep kế của môn đó |
| Hộp thư | `Claude đã trả lời · {câu hỏi rút gọn}` | Không | — | Bấm "đã xem" trên web |

**Chiều ngược lại:** tick xong trong Google Tasks **không** được tính là đã làm trên web.

---

## 10. Giao diện

### 10.1 Các tab

Tổng quát · Học · Ôn tập · Rep · Môn học · Sổ lỗi · Góc hỏi.

- **Tổng quát:** đầu trang là **lịch thi các môn**: tên môn, ngày và giờ thi, hình thức thi, **đếm ngược ngày + giờ**. Tiếp theo: đến hạn hôm nay theo từng môn, lỗi cần làm lại, giờ tập trung hôm nay so với trần, lịch [Ôn] hôm nay, nhịp ôn 14 ngày.
- **Học / Ôn tập:** chọn môn trước; một lượt chỉ một môn. Ôn có hai chế độ mỗi lượt: *Ở nhà · Nhớ lại* / *Ở ngoài · Trắc nghiệm* (chỉ lấy mục được ôn trắc nghiệm, 4.5). Chọn mức chắc chắn trước khi xem kết quả. Có hai nút riêng "Xin gợi ý" và "Xem đáp án".
- **Rep:** theo *Quy chuẩn rep* và 4.15: chọn trạng thái Cao / Bình thường / Yếu / Cạn → gợi ý độ dài và nghỉ; đếm ngược; chuông; gia hạn ở phút 50 khi Cao (một lần, tối đa 90); phép thử 2 phút; hỏi khi đến giờ (dừng đúng giờ / vẫn đang làm); đóng rep ghi điểm dừng, bước sau, mục tiêu / đạt; nghỉ; tổng giờ tập trung hôm nay so với `tran`. Cạn → không mở rep tập trung.
- **Môn học:** danh sách môn, hồ sơ từng môn theo chủ đề (mục, câu hỏi, lịch sử, `R`), thư viện 02 Tài liệu gốc (mục 3.3), nhập ngày/giờ/hình thức thi.
- **Sổ lỗi:** theo môn, "chắc mà sai" lên đầu; lỗi đang mở và đã đóng tách riêng; nút "Làm lại" (4.10).
- **Góc hỏi:** mục 6.2; xem thư Claude đã trả lời.

### 10.2 Phong cách (mô tả ngắn — Gemini tự thiết kế phần còn lại)

Cổ điển, tối giản, sang. Nền sáng ấm, nhấn vàng mật ong; có chế độ tối. Màu nhẹ; không dùng xanh lá làm màu chủ đạo. Chữ dễ đọc, giãn dòng thoáng. Hiệu ứng nhẹ, tắt khi máy bật giảm chuyển động. Giao diện tiếng Việt.

### 10.3 Quy tắc cho Gemini khi dựng giao diện

- Góc hỏi, lần bàn, hộp thư: qua `goc-hoi.js` (`WebHocGocHoi`). Lấy và ghi dữ liệu qua `du-lieu.js` (`WebHocDuLieu`), hoặc `api.js` khi `du-lieu.js` chưa có hàm cần dùng; chỉ tính lịch, màu, R qua hàm trong `thuat-toan.js`.
- Không gọi thẳng Gemini API, Drive, Calendar từ trình duyệt.
- Không đưa khóa, mã bí mật hay link Drive vào code.
- Không tự thêm luật học (màu, lịch, cấp) trong giao diện.

---

## 11. Web học cũ

- Web học cũ trên claude.ai chỉ dùng làm **tham khảo quy tắc và cách làm việc**. **Không chuyển dữ liệu**; web mới bắt đầu trống.
- Người dùng ôn Tiếng Anh chuyên ngành trên web cũ đến hết ngày thi 11/12/2026.
- Web cũ giữ nguyên, không xóa.
- Khi web mới chạy thật: cập nhật skill `web-hoc` của plugin để đọc/ghi qua Drive thay cho web cũ (mục 14).

---

## 12. Ghi chú chờ (chưa làm; nhắc khi dựng đến phần liên quan)

1. Mô tả, dựng lại phần giải thích.
2. Cơ chế giải thích kèm theo từng phần bài học.
3. Giao diện: mục lớn, mục nhỏ, khung trong mục, thanh tiến độ; liên kết Calendar + Tasks.
4. Tiếng Anh chuyên ngành, bài matching: định nghĩa chính bằng tiếng Anh, tiếng Việt là giải thích chi tiết.
5. Bài đọc: không hỏi lẻ tẻ mà gộp theo cụm (mỗi bài đọc là một cụm 5 câu hỏi).
6. Thứ tự câu ngẫu nhiên nhưng có quy chuẩn: xáo theo nhóm, cụm đọc hiểu và câu cùng chủ đề đi liền nhau (mục 4.13). Áp cho mọi môn.

---

## 13. Ngoài phạm vi giai đoạn 1

- Google Tasks (mục 9).
- Tự đặt câu hỏi mới từ bài giảng (web chỉ tách câu có sẵn, 3.5).
- Nhiều người dùng.

---

## 14. Điểm SPEC đi trước plugin — cần cập nhật plugin

Các luật sau đã được người dùng chốt ngày 09/12/2026 nhưng plugin chưa có. Claude soạn bản sửa plugin, người dùng duyệt.

| Nhánh | Điểm cần sửa |
|---|---|
| Phương pháp ôn tập, mục 9 | Thêm tụt màu theo đường quên FSRS (4.7); lỡ mốc không phạt bậc/cấp/hệ số |
| Phương pháp ôn tập, mục 5 bước 3 | "Học lại đến tiêu chí" đổi thành hỏi lại một lần, câu bỏ có gợi ý nhỏ (4.11) |
| Phương pháp ôn tập, mục 6 | Chấm theo nội dung; gợi ý tối đa Vàng, xem đáp án Đỏ (4.1) |
| Web học | Đọc/ghi Drive qua máy chủ thay cho web cũ; [Ôn] mỗi môn một sự kiện; giới hạn 22:30; hộp thư Claude |
| Phương pháp ôn tập, mục 9 "Quá tải trong ngày" | Luật chia phiên (mục 7, chốt 10/12/2026): môn còn ≤ 3 ngày đến thi đi **trước** mục Đỏ của môn khác; plugin hiện xếp Đỏ → môn sắp thi |
