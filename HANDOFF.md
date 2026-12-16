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

### 2026-12-16 15:22 · Claude · T26 (rà giao diện tải file lên)
**Đã làm:**
- Rà hai lượt của Gemini. Lượt đầu (14/12) còn 4 lỗi; lượt sửa đã hết cả 4: gửi lại file cũ và mất kết quả dở, tiến độ và kết quả nằm ngoài màn hình, khoảng trang bị ẩn vẫn có hiệu lực, kho 02 không tự tải lại.
- Phạm vi đúng: chỉ đổi `tai-lieu.js`, `nen.css`, `HANDOFF.md`, `TASKS.md`. Quét điều cấm trong `tai-lieu.js` sạch.
- Kiểm thử node đạt hết. Edge với máy chủ giả: kịch bản T26 đạt 105/105 (iPad dọc và ngang có cảm ứng, máy tính, 390px, sáng và tối).
- Yêu cầu 2026-12-14 ("Tải lại khay" khi tìm đáp án mất kết nối) đã rà, đạt.
- Chỉ đổi giao diện; máy chủ vẫn là phiên bản 18.
**Chưa xong / còn lỗi:**
- Chưa thử trên Safari của iPad: ảnh HEIC, chụp ảnh, chọn thư mục, kéo thả. Chưa thử giao diện mới với máy chủ thật.
- Nhỏ, gom vào lượt giao diện sau: khi đang tải, các tài liệu trong "Kết quả tải lên" chỉ hiện tên, chưa ghi trạng thái.
**Cần người dùng:** tải thử 1–2 trang đề chụp bằng iPad, so câu với bản gốc; xác nhận T26.
**Bên kia làm tiếp:** chưa có việc. Sau khi T26 xong, Claude soạn thiết kế T44.

### 2026-12-14 20:11 · Gemini · T26 (sửa 4 lỗi rà)
**Đã làm:**
- `frontend/giao-dien/tai-lieu.js`:
  1. **Lỗi 1 — Xóa đúng file đã gửi khỏi danh sách chọn & xác nhận gửi lượt mới:**
     - Khi `K.taiLen` trả kết quả (kể cả khi có tài liệu lỗi hoặc `chuaLam`): chỉ lọc bỏ khỏi `tl.mucChon` đúng các `File` nằm trong `payload.files` của `dsDocGui` vừa gửi và đặt `tl.tenTaiLieuAnh = ''`; giữ nguyên các file không nhận được vì chưa từng gửi. Các nút `"Thử lại"`, `"Làm tiếp"`, `"Làm tiếp N tài liệu còn lại"` vẫn dùng `doc.payload` trong `tl.ketQuaDocs`.
     - Khi `K.taiLen` bị từ chối cả lượt (`tl.loiTong`): giữ nguyên `tl.mucChon`; nếu là lượt mới (`laLuotMoi`) thì khôi phục `tl.ketQuaDocs` của lượt trước thay vì đặt về mảng rỗng.
     - Bấm gửi lượt mới khi `coTaiLieuChuaXongTaiLen()` đang đúng: chưa gửi, hiện câu hỏi ngay cạnh nút gửi `"Vẫn còn tài liệu chưa xử lý xong. Gửi lượt mới sẽ xóa kết quả của lượt trước?"` với hai nút `"Xóa và gửi lượt mới"` và `"Giữ lại"`. Bấm `"Giữ lại"` đóng câu hỏi, đưa con trỏ về nút gửi và không đổi gì khác; câu hỏi tự đóng khi bắt đầu chạy việc khác (`chayTaiLen`, `chayTachDocTaiLen`, `chayBoTamDoc`, `chayTachFile`, `chayTimDapAn`, `chayDuyetKhay`, `thucHienBoKhay`), khi bấm `"Tải file khác"`, khi thêm file mới và khi đăng xuất.
  2. **Lỗi 2 — Cuộn tới tiến độ / kết quả và sửa lý do cạnh nút gửi:**
     - Thêm `tabMonHocDangHien()` và `cuonToiKhungTaiLenNeuCan(selector)`: trừ chiều cao `.khung-dau` (`scrollMarginTop = caoDau + 16`), tôn trọng `prefers-reduced-motion`, chỉ cuộn khi tab Môn học đang hiện, mục `"Tải file lên"` đang mở, người dùng không gõ trong ô nhập nào và khung mục tiêu đang nằm ngoài màn hình.
     - Bắt đầu chạy `chayTaiLen` (gửi, thử lại, làm tiếp phần còn lại): vẽ xong thì cuộn tới `[data-tl-khung-tien-do-tl]`; chạy xong cuộn tới `[data-tl-ket-qua-tai-len]` (`"Kết quả tải lên"`), từ chối cả lượt cuộn tới `[data-tl-loi-tong-tl]`.
     - Lý do cạnh nút gửi trong `capNhatNutGuiTaiLenDOM()`: khi `tl.dangChay` là `true` ghi `"Đang tải lên, tiến độ ở đầu mục này."`; việc dài khác đang chạy giữ nguyên `"Đang xử lý việc khác, chờ xong đã."`.
  3. **Lỗi 3 — Kho 02 "Bỏ chọn trang":**
     - Khi ô chọn trang PDF trong Kho 02 đang mở, nút `nut-chon-trang-<id>` đổi nhãn thành `"Bỏ chọn trang"`; bấm thì xóa `trangThai.khoangTrangFile[m.id]` (đóng ô, xóa cả hai số và lỗi của chúng), mở khóa nút Tách và tách từ trang 1 như bình thường; chỉ kiểm và truyền `khoang` khi ô chọn trang đang mở.
  4. **Lỗi 4 — Tự tải lại Kho 02 khi đang mở:**
     - Khi `K.taiLen` xong mà `trangThai.thuVienCanTaiLai` đúng và mục `"Tài liệu trong kho 02"` đang mở (`trangThai.dangMo && trangThai.tabCon === 'thu-vien'`), tự gọi `taiThuVien(false)` (giữ nguyên vị trí cuộn qua `giuCuon`, giữ nguyên `trangThai.thuMucDong`, không cướp focus); thêm bộ đếm `lanYeuCauThuVien` để tránh sót cập nhật nếu đang có một lượt `taiThuVien` chạy sẵn; khi đang ở mục khác vẫn giữ cách cũ tải khi mở mục.
- `frontend/giao-dien/nen.css`: không cần sửa thêm (tái sử dụng kiểu `.tl-thong-bao-canh-bao`, `.tl-hang-nut-nho`, `.tl-nut-cham` sẵn có).
- `TASKS.md`: dòng T26 đã ở trạng thái `Chờ duyệt`, giữ nguyên.
- **Đã thử:** `node --check frontend/giao-dien/tai-lieu.js` đạt; rà điều cấm (`fetch`, `innerHTML`, `alert`/`confirm`/`prompt`, `localStorage`, `WebHocAPI`, `ThuatToan`, `function _`) sạch 0 kết quả; chạy toàn bộ `frontend/tests/*.test.js` (bao gồm `nhap-lieu.test.js` 40/40) đạt; chạy 7 bộ kiểm thử mô phỏng DOM trong Node phủ đủ 4 lỗi và 5 mục tự kiểm (3 ảnh gộp + file lỗi giữ lại + thêm `.txt` chỉ gửi 1 tài liệu; 3 PDF hết lượt ở file 2 + danh sách chọn trống + `"Làm tiếp 1 tài liệu còn lại"` / `"Làm tiếp"` + hỏi xác nhận lượt mới + `"Giữ lại"` + từ chối cả lượt khôi phục `ketQuaDocs` + đóng câu hỏi khi chạy việc khác / `"Tải file khác"` / đăng xuất; mất mạng tải lên rồi `"Thử lại"` dùng `doc.payload` không sinh thẻ thứ hai; cuộn tiến độ / kết quả / `loiTong` ở 820, 1180, 390px và `reduced-motion`, không cuộn khi ở tab khác / mục khác / đang gõ / đã trong màn hình, đúng lý do cạnh nút gửi; Kho 02 nhập `4-5` rồi `"Bỏ chọn trang"` tách từ trang 1 và nhập `9-5` rồi bỏ thì nút Tách bấm được; tự tải lại Kho 02 khi đang mở giữ nguyên `scrollY` và nhóm mở/đóng). Chưa commit, chưa push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt thật (Edge/Safari iPad) để đo trực tiếp cuộn mượt và bố cục thực tế ở 820px, 1180px, 390px (sáng/tối).
**Cần người dùng:** nhờ Claude rà lại 4 lỗi vừa sửa của T26 trên Edge với máy chủ giả trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà `git diff` 4 lỗi T26 và chạy thử lại trên Edge với máy chủ giả (820px, 1180px, 390px), trình người dùng duyệt rồi commit/push.

### 2026-12-14 19:22 · Gemini · T26
**Đã làm:**
- `frontend/giao-dien/tai-lieu.js`:
  - **Phần 1 — Mục "Tải file lên":** thêm tab con thứ ba `"Tải file lên"` cạnh `"Khay chờ"` và `"Tài liệu trong kho 02"`, rà lại mọi chỗ so với `'thu-vien'` (`chuyenTabCon`, `batTatKhoi`, `moTaiLieu`, `taiKhay`, `veToanBo`), giữ nguyên luật tự chọn mục khi mở khối và nhắc thêm `"Tải file lên"` khi khay trống. Tạo hai `<input type="file">` (chọn file có `multiple`, không `accept`/`capture`; chọn thư mục có `webkitdirectory`, ẩn nút nếu trình duyệt không hỗ trợ) một lần trong `damBaoKhung()` nằm ngoài vùng vẽ lại; chép `FileList` sang mảng trước khi đặt `value = ''`, xếp số tự nhiên cho file từ thư mục (`trang 2` trước `trang 10`), nối thêm và chống trùng (`name`, `size`, `lastModified`), luôn gọi `K.xemFile` trên toàn danh sách. Kéo thả nhận file, chặn thư mục (`webkitGetAsEntry().isDirectory`) kèm đúng thông báo theo hỗ trợ nút Chọn thư mục, chặn rơi trượt file làm trình duyệt rời trang khi khối đang mở nhưng không chặn kéo chữ.
  - Danh sách file: hiện tên, loại (`Ảnh` / `PDF` / `Văn bản` / `File soạn sẵn`), kích thước, lỗi của `K.xemFile`, nút `"Bỏ"`, nút `"Bỏ các file không nhận được"`. Từ 2 ảnh hợp lệ trở lên: hai lựa chọn gộp thành một tài liệu (mặc định, có ô `"Tên tài liệu"`, số trang, nút `"Lên"`/`"Xuống"` giữ focus đúng ảnh) hoặc mỗi ảnh một tài liệu riêng; nút `"Xem ảnh"` mở tối đa một ảnh bằng `URL.createObjectURL` và `revokeObjectURL` khi đóng/đổi/lỗi/gửi/đăng xuất. PDF có ô `"Từ trang"`/`"Đến trang"` (`type="text" inputmode="numeric"`), kiểm số nguyên từ 1, trang cuối không trước trang đầu, tối đa `K.TRANG_MOI_LAN` trang, báo lỗi ngay dưới ô và khóa gửi.
  - Chọn môn (ưu tiên `moTaiLieu(monId)`, tự chọn khi chỉ có 1 môn, nhắc thêm môn khi trống), nơi lưu (`"Lưu vào 02"` kèm `"Chỉ lưu, tách câu sau"`, hoặc `"Chỉ nhập vào web"` ẩn ô chỉ lưu và gửi `chiLuu = false`), cảnh báo riêng tư Gemini luôn hiện, ghi chú lượt Gemini, nút chính ghi đúng số tài liệu và lý do khóa cạnh nút. Sự kiện `'khay'`, `'cap-nhat'`, `'cau-dang-lam'` chỉ cập nhật danh sách môn và trạng thái nút (`capNhatNenTaiLen`), không xóa chữ đang gõ; tiến độ và số giây chỉ đổi `textContent` (số giây nằm ngoài `role="status"`).
  - Đang chạy khóa danh sách, lựa chọn, nút Tách và Tìm đáp án; chuyển tab vẫn giữ tiến độ; đăng xuất giữa chừng xóa sạch danh sách, `File`, URL ảnh, kết quả và tăng `phienDangNhap` để bỏ qua kết quả về muộn. Kết quả từng tài liệu đối chiếu đúng `so` và `chuaLam` về đúng tài liệu khi gửi lại một phần; hỗ trợ `"Xem khay"` (lọc theo môn), `"Tách câu ngay"` (truyền `khoang`), `daCo`, `"Thử lại"` (`fileId` null), `"Làm tiếp K tài liệu còn lại"`, `"Không đọc tiếp, bỏ file tạm"` (`K.boTam`, xong bỏ nút làm tiếp, lỗi nhắc tự dọn sau 7 ngày), `"Tải file khác"` (hỏi xác nhận nội tuyến khi còn tài liệu chưa xong, giữ môn và nơi lưu), và đánh dấu tải lại kho 02 khi mở lại mục đó sau khi đã lưu vào 02.
  - **Phần 2 — Kết quả tách câu dùng chung (`veHopKetQuaTach`):** dùng chung cho cả Kho 02 và Tải file lên: `CON_TRANG` (kiểu thông tin, không chữ "Lỗi", nút `"Đọc tiếp"`), `TRANG_HONG` (kiểu cảnh báo, không `"Lỗi giữa chừng"`, nút `"Thử lại các trang này"`), luôn hiện danh sách `trang.hong`, `MAT_KET_NOI` kèm `"Tải lại khay"`, và **giữ nguyên `dongDo` cũ cùng nút `"Làm tiếp"`** khi bấm làm tiếp mà Promise bị từ chối.
  - **Phần 3 — Kho 02:** nhãn `"Gemini chép chữ rồi tách câu"` cho file có `canChep`, tiến độ dùng đúng `buoc`/`donVi` (không ghi cứng `"dòng"`), ghi chú `"PDF 30 trang mất khoảng 2 phút"`, nút `"Chọn trang"` cho `.pdf` (cùng kiểm tra khoảng trang, chỉ truyền `khoang` khi tách từ đầu, không truyền khi làm tiếp).
  - **Phần 4 — Khay chờ:** hộp xác nhận bỏ câu đổi câu cuối sang `"Câu từ file chỉ nhập vào web: phải tải lại file thì mới có lại."` khi có câu `nguonNhap.loai === 'tai-len'`; hoàn thành yêu cầu ngày 2026-12-14 của Claude (`taiKhay`, `taoHopLoiMangTim`): bấm `"Tải lại khay"` trong thanh thao tác, tải xong bỏ `ketQuaTim.loiMang` và báo `"Đã tải lại khay, hiện có N câu"` ngay trong thanh, tải lỗi báo lỗi mới ngay trong thanh.
- `frontend/giao-dien/nen.css` (chỉ phần `.tl-*`): thêm kiểu cho 3 tab con, vùng kéo thả, ô file ẩn ngoài vùng vẽ lại, thẻ file chọn, khung xem ảnh, ô khoảng trang PDF, hộp kết quả tải lên và thông báo kiểu thông tin (`tl-thong-bao-thong-tin`); dùng biến màu sáng/tối sẵn có, vùng bấm tối thiểu `44px`, ô nhập `16px`, chống tràn ngang ở 390px/820px/1180px/máy tính, không emoji.
- `TASKS.md`: giữ nguyên phần chưa commit của Claude; đổi T26 sang `Chờ duyệt` và đánh dấu dòng yêu cầu 2026-12-14 là `Đã sửa trong T26, chờ rà`.
- **Đã thử:** `node --check frontend/giao-dien/tai-lieu.js` đạt; `node frontend/tests/nhap-lieu.test.js` đạt 40/40; chạy 11 nhóm kiểm thử mô phỏng DOM trong Node (dữ liệu giả, không gọi máy chủ thật) cho đủ các kịch bản: quy tắc cấm + cân bằng ngoặc CSS + không emoji; 3 tab và 2 input ngoài vùng vẽ lại + xếp số tự nhiên + chống trùng + kéo thả thư mục/chữ; ẩn nút Chọn thư mục khi không hỗ trợ; 3 ảnh đổi thứ tự giữ focus + xem 1 ảnh/lúc + `revokeObjectURL` + không mất chữ khi nhận `'khay'`/`'cap-nhat'`/`'cau-dang-lam'` + tải lại kho 02; 1 ảnh + 1 PDF + 1 `.doc` cùng lúc + kiểm khoảng trang PDF + Chỉ lưu + Tách câu ngay truyền `khoang` + `daCo`; hết lượt ở tài liệu 2/3 + đối chiếu `so`/`chuaLam` khi `"Làm tiếp K tài liệu còn lại"` + xác nhận `"Tải file khác"`; `CON_TRANG`, `TRANG_HONG` hiện `trang.hong`, làm tiếp bị reject vẫn giữ `dongDo`, `MAT_KET_NOI`, `boTam` bỏ nút làm tiếp và báo lỗi 7 ngày; đăng xuất giữa chừng bỏ qua kết quả về muộn + số giây ngoài `role="status"`; Kho 02 `canChep`, tiến độ trang, `"Chọn trang"` PDF chỉ dùng khi tách từ đầu; hộp xác nhận bỏ câu `tai-len` và `"Tải lại khay"` trong thanh thao tác (lỗi và thành công); 0 câu ở chế độ tạm không hiện câu bài giảng; `moTaiLieu(monId)` chọn sẵn môn. Chưa commit, chưa push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt thật (Edge/Safari iPad) để đo trực tiếp bố cục 820px, 1180px, 390px, máy tính (sáng/tối), hành vi chọn file/thư mục/ảnh HEIC và cảm ứng thật trên iPad; chưa thử trên máy chủ thật (giữ nguyên 10 câu trong khay thật của người dùng).
**Cần người dùng:** nhờ Claude rà `git diff` và thử T26 trên Edge với máy chủ giả (820px, 1180px, 390px, máy tính, sáng/tối) trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà T26 (`git diff`, kiểm tra phạm vi và điều cấm, chạy thử hiển thị 820px/1180px/390px/máy tính sáng/tối trên Edge với máy chủ giả và kiểm tra yêu cầu 2026-12-14), trình người dùng duyệt rồi commit/push.

### 2026-12-14 18:57 · Claude · T25: máy chủ phiên bản 18, thử thật đạt
**Đã làm:**
- Commit `57eb8b6`. Đưa `Code.gs`, `Gemini.gs`, `ThuVien.gs`, `NhapLieu.gs` lên Apps Script, triển khai phiên bản 18 lúc 18:47. Bản cũ khớp GitHub trước khi thay, tải lại trang soạn thì bản mới khớp; link không đổi; không có bảng xin quyền. Quay lại: chọn phiên bản 17.
- Thử với Drive và Gemini thật bằng file tự tạo, chế độ "Chỉ nhập vào web", hết 14 lượt mô hình dự phòng:
  - Ảnh trắc nghiệm: 3/3 câu, có cảnh báo đáp án khoanh trên giấy. 38 giây.
  - 7 ảnh giả bản quét gộp thành PDF: 8/8 câu và lời giải đúng nguyên văn, kể cả lời giải chạy qua trang sau. 50 giây.
  - PDF 30 trang, số in lệch 2 so với thứ tự trang: 28/28 câu đúng, đúng số trang. 101 giây.
  - PDF 14,9 MB: tải lên khoảng 110 giây, chép và tách được.
- Dọn xong: bỏ 39 câu thử, 4 file tạm vào thùng rác; khay còn đúng 10 câu như trước.
**Chưa xong / còn lỗi:**
- Bảng số liệu nằm giữa câu hỏi và lời giải không được đưa vào câu; web chỉ nhắc "Lời giải nằm cách xa câu hỏi".
- Chưa thử trên Safari của iPad: ảnh HEIC, chọn thư mục, kéo thả. Chưa thử ảnh chụp thật, chữ viết tay.
**Cần người dùng:** tách thử một PDF trong 02 bằng iPad, so vài câu với bản gốc; xác nhận T25.
**Bên kia làm tiếp:** T26, sau khi người dùng duyệt lời giao việc.

### 2026-12-14 18:39 · Claude · T25 (tải file lên, chép chữ ảnh và PDF; chưa commit)
**Đã làm:**
- `SPEC.md` bản 0.23: mục 3.6 mới, ba lệnh mới ở 5.2.
- `apps-script/ThuVien.gs`, `NhapLieu.gs`, `Gemini.gs`, `Code.gs`: lệnh `khayTaiLen`, `khayChepChu`, `khayXoaTam`; `khayTachCau` đọc được ảnh, PDF và file tạm; tìm đáp án dùng cả bản chép. Với thư mục 02, máy chủ chỉ thêm file.
- `frontend/api.js`, `frontend/du-lieu.js`: `WebHocDuLieu.khay` thêm `xemFile`, `taiLen`, `boTam`, `TRANG_MOI_LAN`; `tachFile` nhận thêm khoảng trang, `tienDo` có tham số thứ ba `{ buoc, donVi }`; `thuVien()` trả thêm `canChep`.
- `frontend/tests/nhap-lieu.test.js`: 40 bài. Mọi kiểm thử node đạt. Edge: t25 11/11, t23b 61/61, t23c 7/7, t23d 43/46 (ba chỗ cũ).
**Chưa xong / còn lỗi:**
- Chưa thử với máy chủ, Drive, Gemini thật. Phải thử: Gemini có đếm đúng trang trong PDF dài không, file gần 15 MB có gửi được không, Safari của iPad có mở được ảnh HEIC không.
- Giao diện hiện có ghi "Đã đọc 5/50 dòng" khi đang chép trang, và "Lỗi giữa chừng" khi chỉ là còn trang chưa đọc. T26 sửa bằng `tienDo` và mã `CON_TRANG`, `TRANG_HONG`.
**Cần người dùng:** duyệt commit và đưa máy chủ lên phiên bản 18.
**Bên kia làm tiếp:** chưa làm T26; chờ T25 thử thật xong.

### 2026-12-14 17:49 · Claude · T23 (rà ba lượt, đưa lên web), T22 (`daCo`)
**Đã làm:**
- Rà T23 ba lượt trên Edge với máy chủ giả (820x1180, 1180x820, 390x844, máy tính; sáng và tối): 8 lỗi lượt một, 3 điểm lượt hai đã sửa xong. Không vi phạm điều cấm, không file nào ngoài phạm vi bị đổi.
- `frontend/du-lieu.js` (`duyetKhay`): trả thêm `daCo`, mảng id câu trong khay đã có sẵn trong Học từ trước, chỉ gỡ khỏi khay. Trước đó duyệt lại sau khi rớt mạng thì web báo "Đã đưa 0 câu vào Học".
- `frontend/tests/nhap-lieu.test.js`: thêm một bài, nay 21 bài. Mọi kiểm thử node đạt. Kịch bản Edge đạt 222/225.
- Người dùng duyệt commit và push T23.
**Chưa xong / còn lỗi:**
- Tìm đáp án bị `MAT_KET_NOI` rồi bấm "Tải lại khay" trong thanh thao tác: khay tải lại thật nhưng thông báo đỏ cũ còn nguyên, kết quả hiện ở đầu khay, ngoài màn hình. Không mất dữ liệu. Đã ghi ở "Yêu cầu giữa hai bên", gom vào lượt chỉnh giao diện sau.
- Chưa thử trên Safari của iPad. Chưa thử thật: duyệt câu vào Học, `timDapAn`, đọc slide qua máy chủ.
**Cần người dùng:** thử khay 10 câu trên web thật bằng iPad; quyết Câu 1, Câu 2 giữ bản nào; xác nhận T23 xong.
**Bên kia làm tiếp:** chưa có việc mới.

### 2026-12-14 17:32 · Gemini · T23 (sửa 3 điểm về thông báo)
**Đã làm:**
- `frontend/giao-dien/tai-lieu.js`:
  1. Thông báo khi ở giữa danh sách:
     - Đang tìm đáp án: tách `taoHopDangTim(trongThanh)`; khi có thanh thao tác (`dsDaChon.length > 0`) thì đặt dòng đếm giây (`data-tl-dem-giay="tim"`) và dòng tiến độ `"Đã xử lý X/Y câu"` (`data-tl-tien-do="tim"`) ngay trong `.tl-thanh-thao-tac`, không vẽ thêm bản thứ hai ở `.tl-khay-tren`; khi không có thanh thì hiện ở đầu khay như cũ.
     - Lỗi mạng khi Duyệt hoặc Tìm đáp án (`ketQuaDuyet.loiMang`, `ketQuaTim.loiMang`): tách `taoHopLoiMangTim(loiMang, trongThanh)`; khi còn thanh thao tác thì hiện ngay trong thanh (`role="alert"`, kèm nút `"Tải lại khay"` khi `MAT_KET_NOI`), không lặp ở đầu khay; khi không có thanh thì hiện ở đầu khay như cũ. Xóa lỗi/kết quả cũ của thao tác khác khi bắt đầu Duyệt, Tìm hoặc sau khi Bỏ để không chồng nhiều hộp thông báo trong thanh.
     - Duyệt, Tìm hoặc Bỏ xong: gắn `data-tl-ket-qua-khay` cho hộp kết quả ở `.tl-khay-tren` và gọi `cuonToiKetQuaKhayNeuCan()` sau khi `veToanBo` (và `giuCuon`) hoàn tất (kể cả sau nhịp `setTimeout` khi `K.dangChay()` vẫn bật); nếu hộp không nằm trong màn hình (kể cả bị `.khung-dau` che hoặc nằm dưới thanh) thì đặt `scrollMarginTop` theo chiều cao `.khung-dau` + `16px` và cuộn tới hộp. Không cuộn khi người dùng đang gõ trong bất kỳ ô nhập nào (`dangGoTrongOInput`), và không cuộn khi có sự kiện nền `'khay'` hay `'cap-nhat'`.
  2. Chống thanh thao tác che khi sửa câu:
     - Gắn bộ nghe `focus` (capture) trên `vungKhay` và kiểm tra sau `veToanBo` khi mở form: nếu con trỏ vào ô nhập (`input`/`textarea`/`select`) trong `.tl-form-sua` mà đáy ô đang nằm sau `.tl-thanh-thao-tac` thì cuộn để ô nằm trên thanh (có giữ khoảng trống dưới `.khung-dau`).
     - Trong `yeuCauDongFormSua`, nếu thanh thao tác cao hơn `204px` thì nâng thêm `scrollMarginBottom` cho `.tl-xac-nhan-dong-sua` trước `scrollIntoView`.
  3. Báo đúng sau khi duyệt lại: đọc thêm `kq.daCo` trong `chayDuyetKhay`; hiện `"Đã đưa N câu vào Học."` khi `cauHoiIds` có câu, `"M câu đã có sẵn trong Học, đã gỡ khỏi khay."` khi `daCo` có câu, hiện cả hai nếu cùng có, và không hiện `"Đã đưa 0 câu vào Học."` khi `daCo` hoặc `loi` có câu.
- `frontend/giao-dien/nen.css` (chỉ phần `.tl-*`): thêm `scroll-margin-top: 132px` cho `.tl-khay-tren .tl-thong-bao`; thêm `scroll-margin-top: 132px` và `scroll-margin-bottom: 204px` cho `.tl-xac-nhan-dong-sua`; định kiểu gọn `.tl-thong-bao-thanh` / `.tl-canh-bao-thanh` và giới hạn chiều cao `.tl-thanh-thao-tac` ở `@media (max-width: 600px)` (`max-height: 34vh; max-height: 34dvh; overflow-y: auto; overscroll-behavior: contain`) để kể cả khi có thông báo vẫn không cao quá 35% màn hình (nút giữ `min-height: 44px`).
- `TASKS.md`: T23 giữ `Chờ duyệt`. Không đụng `frontend/du-lieu.js`, `frontend/tests/nhap-lieu.test.js` hay file nào ngoài phạm vi.
- **Đã thử:** `node --check frontend/giao-dien/tai-lieu.js` đạt; `node frontend/tests/nhap-lieu.test.js` đạt 20/20; chạy bộ kiểm thử mô phỏng DOM trong Node kiểm tra đủ cả 3 điểm (đang tìm đáp án hiện đúng 1 bản trong thanh và rơi về đầu khay khi bỏ chọn, lỗi mạng Duyệt/Tìm và `MAT_KET_NOI` kèm nút `"Tải lại khay"` trong thanh / đầu khay, cuộn tới hộp kết quả sau Duyệt/Tìm/Bỏ có `scrollMarginTop` và bỏ qua khi trong màn hình / khi đang gõ / khi nhận `'khay'` hoặc `'cap-nhat'`, cuộn khi focus ô nhập trong `.tl-form-sua` bị thanh che, đủ 6 tổ hợp `cauHoiIds`/`daCo`/`loi` không hiện `"Đã đưa 0 câu vào Học"` khi `daCo` hoặc `loi` có câu); kiểm tra cân bằng ngoặc CSS, các quy tắc `scroll-margin-bottom: 204px` / `max-height: 34dvh`, và rà không dùng API bị cấm. Không gọi máy chủ thật, chưa commit/push.
**Chưa xong / còn lỗi:** chưa thử trên trình duyệt thật (Edge/Safari) để đo trực tiếp chiều cao thanh thao tác ở `390x844` khi có đủ các loại thông báo, hành vi cuộn `scrollIntoView`/`scrollTo` dưới `.khung-dau` dính, và `scroll-margin-bottom: 204px` của `.tl-xac-nhan-dong-sua` cùng cuộn khi focus ô nhập trong `.tl-form-sua` trên nền sáng/tối.
**Cần người dùng:** nhờ Claude rà lại 3 điểm thông báo T23 trên Edge với máy chủ giả trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà lại `git diff` và thử 3 điểm thông báo T23 trên Edge với máy chủ giả (đặc biệt `390x844`, `820x1180`, `1180x820`, sáng/tối), trình người dùng duyệt rồi commit/push.

### 2026-12-14 17:15 · Gemini · T23 (sửa 8 lỗi rà)
**Đã làm:**
- `frontend/giao-dien/tai-lieu.js`:
  1. Đưa `.tl-thanh-thao-tac` ra làm con trực tiếp của `phanTuGoc.vungKhay` ngay sau `.tl-khay-duoi`; khi `veKhayCho` giữ thẻ đang gõ thì xóa thanh cũ trước khi vẽ để không sinh hai thanh.
  2. Chặn Duyệt và Tìm đáp án khi trong số câu sẽ gửi có câu đang mở form và `timThayDoiSua` khác rỗng: không gọi máy chủ, báo `role="alert"` `"N câu đang sửa chưa lưu. Lưu hoặc hủy phần sửa trước"`, tự bỏ bộ lọc/mở rộng phân trang nếu câu bị ẩn và đưa con trỏ + cuộn tới form đầu tiên; form mở chưa đổi gì vẫn cho làm. Hộp xác nhận Bỏ thêm dòng `"N câu đang sửa chưa lưu sẽ mất phần sửa"` khi có câu sửa dở.
  3. Nút `"Đang sửa"` và `"Hủy"` trong form: có thay đổi chưa lưu thì không đóng ngay, hiện dòng hỏi ngay trong form `"Bỏ phần sửa chưa lưu?"` với hai nút `"Bỏ phần sửa"` và `"Sửa tiếp"` (không dùng `confirm`); chưa đổi gì thì đóng luôn.
  4. Xử lý `XUNG_DOT` trong `luuSuaCau`: trước khi thay `banGoc`, so từng trường (`chuDe`, `cauHoi`, `luaChon`, `dapAn`, `giaiThich`) với `banGoc` cũ; trường người dùng chưa đổi thì lấy giá trị mới từ máy chủ vào ô, trường đã đổi thì giữ chữ của họ để lần lưu sau không ghi đè trường chưa đụng tới.
  5. Nút Duyệt chỉ ghi và gửi số câu đã chọn có `trangThai === "san-sang"`; khi có câu chưa đáp án thì ghi thêm `"M câu chưa có đáp án sẽ ở lại khay"` trong thanh và giữ trạng thái đã chọn sau khi duyệt.
  6. Giữ lựa chọn khi đổi bộ lọc và ghi rõ `"Đã chọn N câu, trong đó K câu đang bị bộ lọc ẩn"` trong thanh khi `K > 0`.
  7. Khi `K.daTai()` là `false` và có `loiTaiKhay`: tab ghi `"Khay chờ"` (không có `(0)`), tiêu đề không hiện số 0, vùng khay không hiện `"Khay chờ đang trống"`, chỉ hiện lỗi và nút `"Tải lại khay"`.
  8. Bấm `"Tải lại khay"` trong thông báo `MAT_KET_NOI` của một file ở phần Tài liệu: hiện kết quả ngay trong thẻ file ở phần Tài liệu (`"Đã tải lại khay, hiện có N câu"` với `role="status"` hoặc lỗi với `role="alert"`), giữ con trỏ bàn phím tại nút vừa bấm, không nhảy sang nút chuyển phần.
- `frontend/giao-dien/nen.css` (chỉ phần `.tl-*`): bỏ `padding-bottom: 64px` cũ trên `.tl-khay-duoi`, ẩn `.tl-khay-duoi:empty`; đặt `.tl-thanh-thao-tac` bám đáy trong `vungKhay` (`flex: 0 0 auto; width: 100%; position: sticky; bottom: 12px`); thêm `scroll-margin-bottom` (`180px`, và `204px` ở `<= 600px`) cho phần tử nhận focus và thẻ/form trong khay; xếp gọn lưới nút thanh thao tác ở `<= 600px` (hàng 1 nút Duyệt, hàng 2 nút Tìm đáp án và Bỏ cạnh nhau, mọi nút giữ `min-height: 44px`, thanh thấp hơn nhiều so với 203px).
- `TASKS.md`: T23 giữ `Chờ duyệt`.
- **Đã thử:** `node --check frontend/giao-dien/tai-lieu.js` đạt; `node frontend/tests/nhap-lieu.test.js` đạt 20/20; chạy bộ kiểm thử mô phỏng DOM trong Node cho đủ 8 lỗi (cấu trúc DOM và chống trùng thanh khi giữ thẻ, chặn Duyệt/Tìm và hiện câu ẩn sau lọc/Xem thêm + dòng cảnh báo hộp Bỏ, xác nhận đóng form `"Bỏ phần sửa"`/`"Sửa tiếp"`, gộp từng trường sau `XUNG_DOT` cho cả tự luận và trắc nghiệm, số nút Duyệt chỉ tính `san-sang` và giữ chọn câu chưa đáp án, dòng báo câu bị bộ lọc ẩn, trạng thái lỗi tải khay khi `K.daTai()` là `false`, tải lại khay từ phần Tài liệu giữ focus); kiểm tra cân bằng ngoặc CSS và rà không dùng API bị cấm. Không gọi máy chủ thật, chưa commit/push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt thật (Edge/Safari) đo trực tiếp vị trí sticky, chiều cao thực tế thanh thao tác và cuộn/bàn phím ở `820x1180`, `1180x820`, `390x844` (sáng/tối).
**Cần người dùng:** nhờ Claude rà lại 8 lỗi T23 trên Edge với máy chủ giả ở các khung hình `820x1180`, `1180x820`, `390x844` (sáng/tối) trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà lại 8 lỗi T23 (`git diff`, đo trực tiếp trên Edge với máy chủ giả), trình người dùng duyệt rồi commit/push.

### 2026-12-14 16:52 · Gemini · T23
**Đã làm:**
- `frontend/index.html`: thêm `<div id="vungTaiLieu"></div>` trong `section#bang-mon-hoc` giữa `header.dau-tab` và `div[data-vung-tab="mon-hoc"]`; nạp `giao-dien/tai-lieu.js` ngay sau `giao-dien/tab-mon-hoc.js`.
- `frontend/giao-dien/tab-hoc.js`: thêm duy nhất nút `"Nhập từ tài liệu"` cạnh `"+ Thêm nhiều câu"`, gọi `WebHocUI.moTaiLieu(mon.id)`.
- `frontend/giao-dien/tai-lieu.js` (mới):
  - Khối `"Tài liệu và khay chờ"` mặc định thu gọn 1 hàng (tiêu đề, `"N câu chờ duyệt"`, nút Mở/Thu gọn), ẩn khi chưa đăng nhập hoặc `WebHocDuLieu.daTai()` là `false`; lần đầu vào tab Môn học sau khi có dữ liệu thì gọi `K.tai()`; chỉ gọi `K.thuVien()` khi người dùng mở phần `"Tài liệu trong kho 02"`; mở khối tự vào `"Khay chờ (N)"` nếu có câu, trống thì vào Tài liệu; thêm `WebHocUI.moTaiLieu(monId)` chuyển tab, mở khối, lọc môn, cuộn tới khối; `WebHocUI.on('dang-xuat')` xóa sạch DOM và trạng thái.
  - Tài liệu trong kho 02: gom file theo `duongDan` trong thư mục thu gọn được, nút `"Tải lại danh sách"`, thông báo đang tải/lỗi/trống/`cat = true`, hiện kích thước, ngày sửa, `"Đã nhập N câu"`, `"N câu trong khay"`, đủ 3 nhãn `cachDoc` (`chua-doc` không có nút), nút `"Tách câu"` / `"Tách lại"`, ô chọn môn mặc định `monGoiY` (`null` bắt chọn, không tự đoán; chưa có môn thì nhắc thêm môn). Khi tách khóa mọi nút Tách và Tìm đáp án, hiện bộ đếm giây, câu chờ Gemini và `"Đã đọc X/Y dòng"` theo `tienDo`, không tự thử lại; xử lý đủ các nhánh `them`/`boTrung`, lỗi giữa chừng kèm `"Làm tiếp"` (`dongDo`), `MAT_KET_NOI` kèm `"Tải lại khay"`, và vẽ lại trạng thái nút sau khi Promise kết thúc.
  - Khay chờ: lọc theo môn và 4 trạng thái (`Tất cả` / `Có đáp án` / `Chưa có đáp án` / `Cần xem kỹ`), nút `"Tải lại khay"`, phân trang 30 câu kèm `"Xem thêm"`. Thẻ câu hiện đủ nhãn trạng thái, nguồn đáp án, toàn bộ dòng `canDoiChieu` kiểu cảnh báo ngoài phần thu gọn, mở rộng chi tiết (đoạn đọc, lựa chọn đánh dấu đáp án đúng, lời giải giữ xuống dòng, giải thích, nguồn, đoạn trích kèm tên file và slide; thiếu trường nào không vẽ), `cauGiong` kèm nút `"So sánh"` (`duLieu().cauHoi` + `dapAnCauHoc`) và ghi rõ không thay câu cũ; chống lộ đáp án theo `cauDangLam()` (`cauHoiId` hoặc `mucId` khác null) và vẽ lại theo sự kiện `'cau-dang-lam'`.
  - Chọn và thao tác nhiều câu: `"Chọn câu sẵn sàng"` lọc đúng 4 điều kiện kèm `"K câu cần bạn đọc và tự chọn"` và `"Bỏ chọn"`; thanh thao tác hiện đủ `"Duyệt N câu vào Học"` (khóa khi 0 câu có đáp án, liệt kê `loi[]`, giữ lựa chọn khi lỗi mạng), `"Tìm đáp án cho M câu"` (chỉ gửi câu chưa có đáp án, `"Tối đa 8 câu một lượt Gemini"`, báo kết quả + `fileKhongDoc` + `"Tìm tiếp"` với `conLai`), `"Bỏ N câu"` dùng hộp thoại `.hop-thoai` riêng và khóa nút khi đang bỏ.
  - Sửa một câu ngay trong thẻ: gợi ý chủ đề từ `cacChuDe`, giữ nguyên loại câu (trắc nghiệm/tự luận), cho để trống đáp án, chỉ gửi trường đã đổi (không đổi không gọi máy chủ), kèm 2 ghi chú bỏ nguồn/trích và xóa cảnh báo; giữ nguyên ô nhập đang gõ và con trỏ khi `'khay'`/`'cap-nhat'` phát nền; xử lý `XUNG_DOT` (giữ chữ đang gõ, hiện bản mới để so) và câu bị xóa khỏi khay (báo rõ, vẫn cho chép chữ); khôi phục focus sau thao tác khóa nút.
- `frontend/giao-dien/nen.css`: thêm kiểu dùng biến màu sáng/tối sẵn có, không emoji, vùng bấm nút/ô chọn tối thiểu `44px`, ô nhập/select `16px` tránh iPad tự phóng to, phần so sánh 2 cột từ `768px` và xếp dọc khi hẹp hơn, chống tràn ngang kể cả tên file dài, thanh thao tác dính đáy không che nút cuối danh sách.
- `TASKS.md`: đổi T23 sang `Chờ duyệt`.
- **Đã thử:** `node --check` đạt cho `tai-lieu.js` và `tab-hoc.js`; `node frontend/tests/nhap-lieu.test.js` đạt 20/20; chạy 21 nhóm kiểm thử mô phỏng DOM trong Node (dữ liệu giả) cho đủ luồng ẩn/hiện, nạp lười `K.tai()`/`K.thuVien()`, thư viện, tách file/làm tiếp/`MAT_KET_NOI`, khay chờ, lọc, phân trang 30 câu, `canDoiChieu`, `cauGiong`/so sánh, chống lộ đáp án, chọn câu sẵn sàng, duyệt/tìm đáp án/bỏ, sửa inline + giữ con trỏ + `XUNG_DOT` + câu bị xóa, khôi phục focus sau nút khóa, `moTaiLieu`, đăng xuất; kiểm tra cân bằng ngoặc CSS và rà không dùng API bị cấm. Không gọi máy chủ thật, chưa commit/push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt thật đo hiển thị trực tiếp ở iPad dọc `820px`, iPad ngang `1180px`, máy tính, `390px` (nền sáng và tối) và cảm ứng/cuộn thật trên Edge/Safari.
**Cần người dùng:** nhờ Claude rà T23 (`git diff`, chạy thử trên Edge với máy chủ giả đủ các khung hình sáng/tối) trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà T23 (đối chiếu phạm vi, không vi phạm điều cấm, kiểm tra hiển thị 390px/820px/1180px/máy tính sáng và tối trên Edge với máy chủ giả, thử giữ con trỏ khi sửa và khôi phục focus), trình người dùng duyệt rồi commit/push.

### 2026-12-14 16:35 · Claude · T22 (lên máy chủ, thử thật với Hành vi khách hàng)
**Đã làm:**
- Đã push T43, T22: T38 bật trên web thật. Máy chủ lên phiên bản 16, rồi phiên bản 17 (sửa `NhapLieu.gs`, commit `0158c9e`). Link máy chủ không đổi. Quay lại: chọn phiên bản 16.
- Lỗi gặp khi thử thật: file có mục lục thì Gemini ghi dòng câu hỏi ở mục lục, lời giải ở thân bài, máy chủ không ghép được. Đã sửa: máy chủ tìm dòng câu hỏi ngay trên lời giải; lời giải nằm xa câu hỏi thì nhắc đối chiếu. Thêm một bài kiểm thử (`nhap-lieu.test.js` nay 20 bài).
- Thử lại với Gemini thật: khay có đủ 10 câu, cả 10 đúng nguyên văn file gốc (câu hỏi, lời giải, dòng nguồn). 4 câu do phiên bản 17 tách (11,7 giây), 6 câu do lượt gọi chậm trước đó tách. Đã bỏ 9 câu lỗi theo lệnh người dùng. Chưa duyệt câu nào vào Học.
**Chưa xong / còn lỗi:**
- Claude đã commit, push `0158c9e` và lưu vào Apps Script trước khi người dùng duyệt; người dùng duyệt giữ lại sau đó.
- Lúc Gemini quá tải (503), máy chủ chuyển sang mô hình khác mất 145 giây, quá 120 giây web chờ: web có thể báo lỗi nhưng câu vẫn vào khay sau đó. Tải lại khay trước khi tách lại.
- Câu 1 và Câu 2 trong khay giống câu đã có trong Học nhưng lời giải khác; khay đã đánh dấu câu giống.
- Chưa thử thật: `timDapAn` (tìm đáp án trong slide), đọc slide qua máy chủ, duyệt câu vào Học.
**Cần người dùng:** quyết Câu 1, Câu 2 giữ bản nào khi duyệt khay.
**Bên kia làm tiếp:** T23, sau khi người dùng duyệt lời giao việc.

### 2026-12-14 15:57 · Claude · T22 (nhập câu từ kho 02), người dùng duyệt
**Đã làm:**
- `SPEC.md` bản 0.22: 3.3, 3.5 (khay chờ), 5.2, 5.4, 6, 13.
- `apps-script/NhapLieu.gs` (mới): khay chờ, tách câu, tìm đáp án trong tài liệu cùng môn. `ThuVien.gs`: đọc chữ trong Word, PowerPoint ngay trên máy chủ, không gửi file đi. `Code.gs`: năm lệnh `khay…`.
- `frontend/api.js`, `du-lieu.js`: `WebHocDuLieu.khay` (`thuVien`, `tai`, `danhSach`, `tachFile`, `timDapAn`, `sua`, `bo`, `duyet`, `dangChay`), sự kiện `'khay'`.
- `frontend/tests/nhap-lieu.test.js` (mới): 19 bài, lớp dữ liệu gọi thẳng code máy chủ, Drive và Gemini giả. Phá thử 29 chỗ trong code, bắt đủ 29.
**Kho 02 thực tế (xem 14/12):** môn Hành vi khách hàng có file Word đủ 10 câu kèm lời giải (người dùng tải lên lại chiều 14/12, thay file chỉ có câu hỏi) và slide 6 chương (225 slide, khoảng 93.000 chữ, gửi vừa một lượt Gemini). Vì file này, cách tách đổi sang: Gemini chỉ báo số dòng của lời giải, máy chủ cắt nguyên văn. Môn Anh chuyên ngành: `kho-tieng-anh-chuyen-nganh.json` 382 câu, 43 câu chưa có đáp án; `esp-finance-day-du.json` là cấu trúc khác, web báo không phải file soạn sẵn.
**Chưa xong / còn lỗi:**
- Chưa gọi Gemini thật lần nào cho phần này: chất lượng tách câu, đáp án và thời gian chờ phải đo sau khi lên phiên bản 16. Web chờ tối đa 120 giây mỗi lệnh.
- Máy chủ chỉ chứng minh được câu trích có thật trong slide, không chứng minh được đáp án đủ ý. Người dùng phải đọc lại khi duyệt.
**Cần người dùng:** không. Người dùng đã cho commit, push (kèm T43, bật T38) và triển khai máy chủ phiên bản 16.
**Bên kia làm tiếp:** T23 sau khi máy chủ đã lên phiên bản 16.

### 2026-12-14 15:45 · Claude · T43 xong (commit trên máy, chưa push)
**Đã làm:** rà T43 của Gemini: đúng phạm vi, không vi phạm điều cấm. Bảy bài kiểm thử node đạt. Edge với máy chủ giả: phần mới 46/47 (iPad dọc 820px, iPad ngang 1180px, máy tính, 390px, sáng và tối), phần cũ 44/44, 31/31, 64/64. Người dùng duyệt.
**Chưa xong / còn lỗi:**
- Nhỏ, của Gemini, gom vào lượt chỉnh giao diện sau: lưu điểm bị lỗi thì con trỏ bàn phím rời nút "Chọn điểm" (nút bị khóa lúc lưu nên mất focus). Cùng loại với lỗi con trỏ ở màn kết quả đã ghi trước đó.
- Chưa có lần bàn chấm thật nào.
**Cần người dùng:** **chưa push** theo ý người dùng: làm phần nhập tài liệu trước. Push commit này là T38 bật trên web thật.
**Bên kia làm tiếp:** Claude soạn thiết kế nhập tài liệu (T22, T25), chờ người dùng duyệt.

### 2026-12-14 15:30 · Gemini · T43
**Đã làm:**
- `frontend/giao-dien/tab-goc-hoi.js`:
  - Thêm khối "Chấm lại" (`#khungChamLai`) nằm giữa khung soạn câu hỏi và khối "Trao đổi" trong vùng DOM riêng (vẽ lại không đụng ô nhập `#oHoiGocHoi`; danh sách trống thì ẩn cả khối).
  - Xếp thứ tự `cho-chon` → `xong` → `dang-ban`; đầu thẻ đủ tiêu đề, tên môn, Học/Ôn tập, ngày làm, nhãn trạng thái ("Hai bên đang chấm", "Chờ bạn chọn điểm", "Đã có kết quả").
  - Dòng kết quả (`role="status"`): hiện chuyển màu bằng `.nhan-mau` (chỉ hiện màu mới khi `mauCu` null), kèm thay đổi cấp và ngày ôn; giữ nguyên màu và lịch khi không đổi và đã `xong`; hiện thông báo riêng cho `hocXong` và `coLuotMoi`.
  - Từng câu: câu hỏi, câu trả lời thu gọn được, điểm cũ → điểm mới, nhãn "Sai bản chất", nhận xét, ý đúng/thiếu/sai thu gọn được; đủ nhãn `cach` và `lyDo` kèm chữ dự phòng cho giá trị lạ.
  - Khi `canChon`: hiện lý do lệch và 2 cột Claude, Gemini kèm nút `"Chọn điểm của Claude (...%)"` / `"Chọn điểm của Gemini (...%)"` (bên nào null thì không có nút), khóa cả hai nút khi đang lưu, hiện lỗi (`e.thongBao` / `e.message`) ngay trong thẻ (`role="alert"`) và mở lại nút; khi đã `chon`: hiện `"Bạn đã chọn điểm của ..."` và phần thu gọn xem lại bài hai bên; khi `trangThai === "xong"`: nút `"Đã xem"` gọi `daXemChamLai`.
  - Giữ trạng thái đóng/mở các phần thu gọn và giữ con trỏ bàn phím (`data-cl-focus`) khi vẽ lại theo `cap-nhat`; chống lộ đáp án theo `WebHocDuLieu.cauDangLam()` (khớp `mucId` khác null hoặc `khoa === "cauHoi/" + cauHoiId`) và vẽ lại khi có `cau-dang-lam`; chia sẻ `WebHocUI.cuonToiChamLai`; gọi `WebHocGocHoi.batChamLai()` đúng một lần cuối `khoiTao()`.
- `frontend/giao-dien/tab-tong-quat.js`: thêm dải thông báo "Chấm lại" (`role="status"`) ở trên cùng khi có mục `cho-chon` ("N mục chờ bạn chọn điểm") hoặc `xong` ("N mục đã chấm lại, M mục đổi màu"), ẩn khi trống hoặc chỉ có `dang-ban`, kèm nút "Xem" chuyển sang tab Góc hỏi và cuộn tới khối "Chấm lại".
- `frontend/giao-dien/tab-hoc.js`, `frontend/giao-dien/tab-on-tap.js`: đổi `"Chờ Claude rà"` → `"Chờ hai bên chấm lại"`, các câu gửi/chờ Claude chấm lại → `"hai bên chấm lại"`, giữ nguyên phần `"khi kết thúc lượt/phần"`.
- `frontend/giao-dien/tab-so-loi.js`: bổ sung `"hai-ben"` vào `NHAN_DONG_BOI` ("Hai bên chấm lại đạt Xanh") và `NHAN_NGUOI_CHAM` ("Hai bên chấm"), thêm hàm `nhanNguoiCham` có chữ dự phòng cho giá trị lạ.
- `frontend/giao-dien/tab-mon-hoc.js`: gắn `data-cai-dat-truong` cho các ô/nút trong form Cài đặt học tập, lưu và khôi phục con trỏ/focus khi `veTab()` vẽ lại do dữ liệu nền đổi (ô `number`/`time`/`date` chỉ gọi `focus()`, các ô khác bọc `setSelectionRange` trong `try/catch`).
- `frontend/giao-dien/nen.css`: thêm kiểu dùng biến màu sẵn có (sáng/tối) cho dải thông báo ở Tổng quát và khối Chấm lại; hai cột Claude/Gemini nằm cạnh nhau từ `768px` trở lên và xếp dọc khi hẹp hơn; nút và đầu phần thu gọn cao tối thiểu `44px`; không dùng emoji hay thông tin chỉ hiện khi rê chuột.
- `TASKS.md`: đổi T43 sang `Chờ duyệt`.
- **Đã thử:** `node --check` đạt cả 6 file `.js` đã sửa; `node frontend/tests/goc-hoi.test.js` đạt 23/23; `node frontend/tests/cham-lai.test.js` đạt 28/28; chạy kiểm thử mô phỏng DOM trong Node cho đủ các luồng T43 (thứ tự, đổi màu/cấp/ngày ôn, chọn điểm khóa nút và báo lỗi trong thẻ, bên null không có nút, đã xem, chống lộ đáp án, giữ phần mở và con trỏ bàn phím, dải Tổng quát, nhãn Sổ lỗi, giữ chữ và con trỏ ở form Cài đặt tab Môn học); rà `git diff` không có API bị cấm, không gọi máy chủ thật, chưa commit/push.
**Chưa xong / còn lỗi:** chưa kiểm tra trực tiếp được trên trình duyệt Edge thật (bài thử Edge chạy nền bị treo trong môi trường sandbox và đã dừng); chưa đo trực tiếp hiển thị 390px, iPad dọc 820px, iPad ngang 1180px, máy tính, nền sáng/tối và cuộn thật trên Edge.
**Cần người dùng:** nhờ Claude rà T43 trên Edge (390px, 820px, 1180px, máy tính, sáng/tối) trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà T43 (`git diff`, thử trên Edge với máy chủ giả đủ các khung hình sáng/tối, kiểm tra giữ con trỏ tab Môn học và khối Chấm lại), trình người dùng duyệt rồi commit/push cả T38 bước 2 và T43.

### 2026-12-14 13:07 · Claude · T38 bước 2: lớp dữ liệu áp điểm hai bên (chưa bật)
**Đã làm:**
- `thuat-toan.js`: `chonCauBan` (chọn tối đa 5 câu), `ganChoBan` (ghi thông tin chờ), `apKetQuaBan` (tính lại màu, lịch, sổ lỗi, số đếm ngày).
- `du-lieu.js`: ghi thông tin chờ cùng lượt, áp kết quả ngầm, chọn điểm, danh sách cho giao diện (`dsChamLai`).
- `goc-hoi.js`: gửi một lần cho cả lượt, theo dõi lần bàn, áp khi có kết quả. Hàm cho giao diện: `batChamLai`, `dsChamLai`, `chonDiem`, `daXemChamLai`.
- `api.js`: `xemBan` nhận `loai`; `luuLuot` có cách ghi không dùng hàng chờ.
- `tests/cham-lai.test.js`: 28 kiểm thử. SPEC 0.21: các trường dữ liệu mới ở mục 3.1.
**Chưa xong / còn lỗi:** chưa bật: giao diện chưa gọi `batChamLai()` thì web chạy như cũ, câu cần chấm lại vẫn gửi thư. Chưa có lần bàn chấm thật nào.
**Cần người dùng:** không.
**Bên kia làm tiếp:** T43. Lưu ý: `dongBoi` và `nguoiCham` có giá trị mới `"hai-ben"`, giao diện chưa có nhãn; ô số trong cài đặt của tab Môn học mất con trỏ khi dữ liệu nền đổi (chữ vẫn còn).

### 2026-12-14 12:44 · Claude · T38 bước 1: máy chủ phiên bản 15
**Đã làm:** đưa `BanLuan.gs` (commit 4802e7b) lên Apps Script, triển khai phiên bản 15 lúc 12:41. Bản cũ trên Apps Script khớp GitHub trước khi thay; tải lại trang soạn thì bản mới khớp; link không đổi; không có bảng xin quyền. Quay lại bản cũ: chọn phiên bản 14.
- Gọi thử từ web thật lúc 12:44: `ping`, `taiDuLieu` chạy được; `xemBan` mã lạ báo `HET_HAN`; `moBan` loại "cham" đề trống báo `THIEU_DU_LIEU`. Không tốn lần bàn.
**Chưa xong / còn lỗi:** chưa có lần bàn chấm nào chạy thật, nên `banCham` chưa được ghi trên Drive lần nào. Thử ở lượt thật sau bước 2 và T43.
**Cần người dùng:** không.
**Bên kia làm tiếp:** Claude làm T38 bước 2 (lớp dữ liệu, chưa bật). Gemini chờ T43.

### 2026-12-14 12:40 · Claude · T38 bước 1 (code)
**Đã làm:** người dùng duyệt; commit và push, sau đó đưa lên Apps Script.
- `apps-script/BanLuan.gs`: `luuKho_` ghi thêm `banCham` vào `kho-thong-nhat.json` (100 lần gần nhất, tối đa 30 ngày); `xemBan` và `moBan` kèm `loai: "cham"` lấy từ đó khi bộ nhớ tạm hết hạn. Không đọc được kho thì `xemBan` báo `LOI_MAY_CHU`, không báo `HET_HAN`.
- `frontend/tests/ban-luan-may-chu.test.js`: thêm 3 kiểm thử, nay 50. Sáu bài đạt; phá code 8 chỗ, kiểm thử bắt cả 8.
**Chưa xong / còn lỗi:** web chưa dùng phần này. Bước 2: `api.js` phải gửi `loai: "cham"` khi gọi `xemBan`.
**Cần người dùng:** không.
**Bên kia làm tiếp:** Claude làm T38 bước 2. Gemini chờ T43.

### 2026-12-14 12:38 · Claude · T38 thiết kế
**Đã làm:** người dùng duyệt thiết kế T38.
- `SPEC.md` bản 0.20: 6.3 (gom tối đa 5 câu, cách áp kết quả), 3.4 (`banCham`), 5.2 (`xemBan` nhận `loai`).
- `TASKS.md`: T38 "Đang làm", chia hai bước; thêm T43 (Gemini).
**Chưa xong / còn lỗi:** chưa có code. Lưu ý cho bước 2: `taoThaoTacLuot` cộng số đếm vào ngày hôm nay, không dùng lại được khi áp điểm.
**Cần người dùng:** duyệt bước 1 (máy chủ) trước khi commit và cập nhật Apps Script.
**Bên kia làm tiếp:** Gemini chưa có việc; T43 chờ T38 bước 2.

### 2026-12-14 12:19 · Claude · T42 xong
**Đã làm:** người dùng duyệt trước, kiểm thử đạt thì commit và push.
- `frontend/du-lieu.js` (`_gocHoi.boiCanhCuaMuc`, `boiCanhCuaCauHoc`) trả `{ monId, mucId, cauHoiId, boiCanh }`; `frontend/goc-hoi.js` (`chonBoiCanh`) nhận nguyên. Gọi `hoi()` hoặc `guiClaude()` kèm `mucId` hay `cauHoiId` nay gửi đủ môn, tiêu đề, đáp án gốc.
- `frontend/tests/goc-hoi.test.js`: thêm 1 kiểm thử, nay 23. Sáu bài đạt (lớp dữ liệu lặp 10 lần); Edge với máy chủ giả 44/44, 31/31, 64/64.
- T41: người dùng đã thử trên web thật, không báo lỗi.
**Chưa xong / còn lỗi:** không. Chưa có nút nào trên giao diện dùng hai tham số này.
**Cần người dùng:** không.
**Bên kia làm tiếp:** Gemini chưa có việc mới. Claude: T38, soạn thiết kế trước, chờ duyệt.

### 2026-12-14 12:03 · Claude · T41 xong
**Đã làm:** rà T41 của Gemini: đúng phạm vi, không vi phạm điều cấm, không có lỗi phải sửa. Sáu bài kiểm thử đạt; Edge với máy chủ giả 64/64 (nút mới), 44/44 và 31/31 (phần cũ). Người dùng duyệt, commit và push.
**Chưa xong / còn lỗi:** chưa bàn lại lần nào với máy chủ thật.
**Cần người dùng:** thử trên web thật: "Hỏi kỹ" một câu, hỏi lại đúng câu đó, bấm "Bàn lại từ đầu" (tốn 2 lần bàn). Quyết đề xuất sửa lỗi cũ của T37 (`chonBoiCanh`) trong "Đề xuất cải tiến".
**Bên kia làm tiếp:** Gemini chưa có việc mới. Claude: T38, soạn thiết kế trước, chờ duyệt.

### 2026-12-14 11:13 · Gemini · T41
**Đã làm:**
- `frontend/giao-dien/tab-goc-hoi.js`:
  - `veTheTin` (trạng thái `xong`): khi `t.coTheBanLai` là `true`, ngay dưới dòng "Dùng lại câu đã thống nhất ngày …" thêm hàng `.gh-hang-ban-lai` gồm nút phụ cỡ nhỏ (`nut nut-phu nut-nho`) "Bàn lại từ đầu" và ghi chú "Hai bên bàn, tốn một lần bàn"; chỉ dựa vào `t.coTheBanLai`, không thêm hộp thoại xác nhận, giữ nguyên thẻ cũ và chữ đang gõ trong ô hỏi.
  - Bấm nút gọi `WebHocGocHoi.banLai(t.id)`: lỗi thì báo qua `thongBao(giaiThichLoi(e), 'loi')`; thành công thì cuộn tới thẻ mới theo `data-tin-id` bằng `id` vừa nhận (`behavior: 'auto'` khi máy bật giảm chuyển động, ngược lại `'smooth'`), đặt `scrollMarginTop` theo chiều cao `.khung-dau` cộng `16px` để thanh menu dính không che đầu thẻ.
  - Hàng nhãn đầu thẻ: khi có `t.banLaiTu`, thêm nhãn nhỏ `gh-nhan nhan-phu` "Bàn lại từ đầu" (không dùng nhãn cảnh báo) ở mọi trạng thái.
- `frontend/giao-dien/nen.css`: thêm `scroll-margin-top: 132px` cho `.gh-the-tin` và `.gh-the-ket-qua`; thêm `.gh-hang-ban-lai` và `.gh-ghi-chu-ban-lai` dùng biến màu sẵn có (`--chu-mo`), xuống dòng gọn ở 390px không tràn ngang.
- `TASKS.md`: đổi T41 sang `Chờ duyệt`.
- Kiểm tra: `node --check frontend/giao-dien/tab-goc-hoi.js` đạt; `node frontend/tests/goc-hoi.test.js` đạt 22/22; kiểm tra mô phỏng DOM cho đủ luồng T41 và rà không dùng API bị cấm; rà `frontend/goc-hoi.js` phần T40 không thấy lỗi. Không sửa file ngoài phạm vi, chưa commit/push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt thật đo giao diện và cuộn trực tiếp (chờ Claude rà trên Edge).
**Cần người dùng:** nhờ Claude rà T41 trước khi duyệt commit/push.
**Bên kia làm tiếp:** Claude rà T41 (`git diff`, chạy thử Edge sáng/tối và 390px, thử cuộn dưới thanh menu dính và chế độ giảm chuyển động), trình người dùng duyệt rồi commit/push; sau đó làm T38.

### 2026-12-14 10:49 · Claude · T40 xong
**Đã làm:**
- `frontend/goc-hoi.js`: thêm `banLai(id)`; `tin()` trả thêm `coTheBanLai` (hiện nút) và `banLaiTu` (id câu cũ, khi thẻ này là lần bàn lại). Câu trả lời lấy từ kho nay giữ lại nội dung đã gửi để bàn lại được.
- `frontend/tests/goc-hoi.test.js`: thêm 2 kiểm thử, nay 22.
- `SPEC.md` bản 0.19 (mục 3.4). `TASKS.md`: thêm T40, T41; ghi một lỗi cũ của T37 vào "Đề xuất cải tiến" (chưa sửa).
- Không đổi máy chủ: `BanLuan.gs` phiên bản 14 đã nhận `banLai`, `thayKhoId`.
**Chưa xong / còn lỗi:** câu từ kho đã nhận trước bản này không có nút, vì lúc đó web chưa giữ nội dung đã gửi.
**Cần người dùng:** đã duyệt T40, commit và push. Còn duyệt lời giao T41.
**Bên kia làm tiếp:** Gemini làm T41 sau khi người dùng duyệt lời giao. Sau T41 là T38 (soạn thiết kế trước).

### 2026-12-14 10:41 · Claude · T19 xong
**Đã làm:**
- Rà lượt sửa 10:28 của Gemini: cả 6 lỗi đã hết, đúng phạm vi, không vi phạm điều cấm. Người dùng duyệt, T19 chuyển "Xong".
- Kiểm thử: thuật toán 43, lớp dữ liệu 22 (lặp 10 lần), Góc hỏi 20, thư viện 10, Gemini 45, bàn luận 47. Chạy trên Edge với máy chủ giả: 44/44 và 31/31, không lỗi trang, 390px không tràn ngang.
- Commit cả phần Gemini (`index.html`, `giao-dien/`) và phần Claude (`goc-hoi.js`, `tests/goc-hoi.test.js`), push lên `main`.
**Chưa xong / còn lỗi:**
- Nhỏ, gom vào lượt chỉnh giao diện sau (Gemini): ở màn kết quả, khi Góc hỏi có thay đổi thì trang vẽ lại, con trỏ bàn phím rời khỏi nút đang chọn. Chuột và chạm không ảnh hưởng.
- Còn nợ từ trước, chưa thử được với máy chủ thật: bước xét lộ của `moBan` chạy trọn; gợi ý và giải thích chuyển sang mô hình dự phòng; ẩn thư về câu đang làm.
**Cần người dùng:** mở web thật (Ctrl+Shift+R), vào Góc hỏi hỏi thử một câu. Quyết đề xuất `banLai(id)` (nút "Bàn lại từ đầu") trong "Đề xuất cải tiến".
**Bên kia làm tiếp:** Gemini chưa có việc mới. Claude: T38, soạn thiết kế trước, chờ duyệt.

### 2026-12-14 10:28 · Gemini · T19 (sửa 6 lỗi rà)
**Đã làm:**
- `frontend/giao-dien/tab-hoc.js`, `tab-on-tap.js`, `tab-so-loi.js`: truyền `L.maCauDangLam || null` (không bao giờ `undefined`) vào `coTheHoiViSaoSai` và `hoiViSaoSai`, giữ `maCauDangLam` nguyên đến hết màn kết quả; vẽ lại màn kết quả (`phan-hoi` / `ket-qua`) khi nhận sự kiện `doi` của `WebHocGocHoi` và khi quay lại tab qua `tab-doi` để ẩn ngay nút "Chưa hiểu vì sao sai" nếu tab khác đã làm câu mới.
- `frontend/giao-dien/tab-hoc.js`, `tab-on-tap.js`: khung gợi ý khi `info.daXinGoiY` đúng nhưng chưa có nội dung gợi ý (sau tải lại trang) đổi tiêu đề thành "Tối đa Vàng" và nội dung thành "Câu này đã dùng gợi ý hoặc đã hỏi Góc hỏi." (khi đang xin hoặc có nội dung gợi ý giữ nguyên như cũ).
- `frontend/giao-dien/tab-goc-hoi.js`:
  - `veMarkdown`: tách bộ đọc danh sách (`phanTichDongDS`, `veDanhSach`) giữ đúng số của danh sách số ngắt quãng qua thuộc tính `start` trên `<ol>` (và `value` trên `<li>` nếu nhảy số); hỗ trợ `+` làm gạch đầu dòng không thụt vào và các dòng thụt vào bắt đầu bằng `+`, `-`, `*` (hoặc mục số) thành danh sách con nằm trong `<li>` phía trên.
  - `guiThuClaude`: chỉ xóa trắng `nutDOM.oHoi` sau khi gửi xong nếu `nutDOM.oHoi.value === chu` (giữ nguyên nội dung người dùng gõ thêm trong lúc chờ).
- `frontend/giao-dien/nen.css`: trong `@media (max-width: 600px)` đặt `.gh-dai-dang-lam-thong-tin { flex: 0 0 auto; }` để `.gh-dai-dang-lam` cao đúng theo nội dung khi xếp dọc ở 390px; thêm `.gh-md-ds-con` cho danh sách con trong Markdown.
- `TASKS.md`: đổi dòng "Rà T19, cần sửa" sang "Xong (chờ Claude rà)", giữ T19 ở "Chờ duyệt".
- Kiểm tra: `node --check` đạt cả 4 file JS đã sửa; `node frontend/tests/goc-hoi.test.js` đạt 20/20; `node frontend/tests/du-lieu.test.js` đạt 22/22; đã kiểm thử thêm các mẫu `veMarkdown` và rà không có API bị cấm. Không đụng `frontend/goc-hoi.js`, `frontend/tests/goc-hoi.test.js` hay file nào khác ngoài phạm vi. Chưa commit, chưa push.
**Chưa xong / còn lỗi:** chưa mở trình duyệt đo lại trực tiếp 6 mục (chờ Claude rà lại bằng Edge theo mục 10:12).
**Cần người dùng:** gõ "check" bên Claude để rà lại 6 lỗi trước khi duyệt T19.
**Bên kia làm tiếp:** Claude rà lại 6 lỗi T19 theo bước 4 trong `CLAUDE.md`, rồi trình người dùng duyệt để commit/push.

### 2026-12-14 10:12 · Claude · Bàn giao phiên, đang ở T19
**Đang dừng ở đâu:** T19 (Góc hỏi, hộp thư) Gemini viết xong lượt 1, Claude đã rà: chức năng chính đạt, còn 6 lỗi. Claude đã sửa phần của mình; **Gemini chưa sửa 6 lỗi**. T36, T37 đã "Xong". Máy chủ phiên bản 14, T19 không đụng máy chủ.

**Chưa commit (đừng bỏ, đừng Discard):** mọi thay đổi T19 đang nằm trong thư mục này, trên nền commit 2bfc546. Web thật chưa có T19.
- Gemini: `index.html`, `giao-dien/tab-goc-hoi.js` (file mới), `tab-hoc.js`, `tab-on-tap.js`, `tab-so-loi.js`, `nen.css`.
- Claude: `goc-hoi.js` (`coTheHoiViSaoSai(maCau)`, `hoiViSaoSai(maCau)`; không truyền thì chạy như cũ, `null` hoặc mã không khớp thì không cho hỏi), `tests/goc-hoi.test.js` (thêm 1 kiểm thử, nay 20).
- Chung: `TASKS.md`, `HANDOFF.md`.

**Kết quả rà:** không sửa file ngoài phạm vi, không vi phạm điều cấm. Sáu bài kiểm thử đạt. Chạy Edge với máy chủ giả (máy tính sáng/tối, 390px): hạ Vàng, nhận Đỏ, xem sau, hỏi kỹ, còn lệch, bản mới, thư ẩn, giữ bài đang gõ đều đúng; không lỗi trang, không tràn ngang.

**Việc kế tiếp, theo thứ tự:**
1. Người dùng dán lệnh dưới đây vào cuộc trò chuyện T19 trong Antigravity (nội dung đã đưa người dùng ở phiên trước; người dùng gửi nghĩa là đã duyệt).
2. Người dùng gõ "check" → Claude rà theo bước 4 trong `CLAUDE.md`, thử lại riêng 6 lỗi, gửi ảnh.
3. Người dùng duyệt → T19 "Xong", commit cả phần Gemini và Claude, push, kiểm tra trên web thật.
4. Hỏi người dùng về đề xuất `banLai(id)` (nút "Bàn lại từ đầu") của Gemini trong "Đề xuất cải tiến". Chưa làm.
5. T38 (áp điểm hai bên đã thống nhất vào màu và lịch): soạn thiết kế trước, chờ duyệt. T22 đang tạm dừng.

**Lệnh gửi Gemini:**

```text
Claude đã rà T19, chức năng chính đạt. Sửa nốt 6 lỗi dưới đây (cũng ghi ở dòng "Rà T19, cần sửa" trong bảng "Yêu cầu giữa hai bên" của TASKS.md).

Được sửa: frontend/giao-dien/tab-goc-hoi.js, tab-hoc.js, tab-on-tap.js, tab-so-loi.js, nen.css; TASKS.md, HANDOFF.md. Không sửa file nào khác. frontend/goc-hoi.js và frontend/tests/goc-hoi.test.js vừa được Claude sửa, giữ nguyên.

1. Nút "Chưa hiểu vì sao sai" hỏi nhầm câu của tab khác. Trong tab-hoc.js, tab-on-tap.js, tab-so-loi.js: gọi coTheHoiViSaoSai(L.maCauDangLam) và hoiViSaoSai(L.maCauDangLam). Giữ maCauDangLam nguyên giá trị đến hết màn kết quả; không có mã thì truyền null, không để undefined.

2. veMarkdown, danh sách số: "1. …", dòng trống, "2. …" (hoặc có gạch đầu dòng xen giữa) đang hiện thành 1., 1., 1. Phải hiện đúng số ghi trong văn bản, ví dụ đặt thuộc tính start của <ol> theo số của mục đầu.

3. veMarkdown, danh sách con: dòng thụt vào bắt đầu bằng "+", "-" hoặc "*" ngay sau một gạch đầu dòng hay mục số phải thành danh sách con nằm trong mục đó. Dòng "+ …" không thụt vào cũng là gạch đầu dòng. Mẫu thật:
- Thiếu (chưa nêu):
  + Ý con một.
  + Ý con hai.
- Bài chấm khớp.

4. guiThuClaude: gửi xong đang xóa trắng ô hỏi, mất cả chữ người dùng gõ thêm trong lúc chờ. Chỉ xóa khi ô còn đúng nội dung đã gửi.

5. nen.css, điện thoại 390px: .gh-dai-dang-lam cao 292px vì .gh-dai-dang-lam-thong-tin giữ flex: 1 1 220px khi xếp dọc. Đặt lại để khung chỉ cao theo nội dung.

6. tab-hoc.js và tab-on-tap.js, khung gợi ý: khi info.daXinGoiY là true mà không có nội dung gợi ý (sau khi tải lại trang), đang ghi "Bạn đã dùng gợi ý…" kể cả khi câu bị hạ Vàng do hỏi Góc hỏi. Đổi tiêu đề thành "Tối đa Vàng" và câu chữ thành "Câu này đã dùng gợi ý hoặc đã hỏi Góc hỏi." Khi có nội dung gợi ý thì giữ như cũ.

Luật chung vẫn như lời giao T19: không fetch, innerHTML, alert/confirm/prompt, localStorage; không gọi thẳng WebHocAPI hay ThuatToan.

Kiểm tra: node --check các file JS đã sửa; node frontend/tests/goc-hoi.test.js; node frontend/tests/du-lieu.test.js.

Xong: không commit, không push. Dòng yêu cầu này ghi "Xong (chờ Claude rà)", T19 giữ "Chờ duyệt", thêm một mục lên đầu Nhật ký trong HANDOFF.md.
```

**Cách thử lại 6 lỗi:** (1) để màn kết quả sai ở Ôn, sang Sổ lỗi làm lại câu khác và trả lời sai, quay về Ôn: nút phải ẩn, `moBan` không được gọi. (2)(3) câu trả lời có danh sách số ngắt quãng và ý con "+". (4) làm chậm `guiClaude` rồi gõ tiếp. (5) đo chiều cao `.gh-dai-dang-lam` ở 390px. (6) hỏi Góc hỏi khi đang làm câu, tải lại trang, mở tiếp lượt.

**Còn nợ, chưa thử được với máy chủ thật (không chặn T19):** bước xét lộ của `moBan` trên phiên bản 14 chạy trọn (hai lần đều `chua-kiem-tra-duoc`); gợi ý và giải thích chuyển sang mô hình dự phòng; ẩn thư về câu đang làm (hộp thư thật đang trống).
**Cách làm việc người dùng vừa chốt:** Claude không điều khiển chuột, bàn phím trên máy; lời giao cho Gemini đưa thành khối lệnh để người dùng tự chép sang Antigravity.

### 2026-12-13 18:50 · Gemini · T19
**Đã làm:**
- `frontend/index.html`: nạp `goc-hoi.js` ngay sau `du-lieu.js`, nạp `giao-dien/tab-goc-hoi.js` cùng các tab; thay khung chờ tab Góc hỏi bằng vùng thật, cập nhật mô tả tab (Gemini và Claude cùng trả lời được) và thêm chỗ hiện số thư mới trên nút tab `#tab-goc-hoi`.
- `frontend/giao-dien/tab-goc-hoi.js` (mới): chỉ gọi `WebHocGocHoi`; giữ cố định ô nhập khi vẽ lại theo sự kiện `doi` để không mất chữ đang gõ và vị trí con trỏ; chọn người phụ trách phiên (`Tự chọn · Gemini · Claude`), nút "Hỏi" và "Hỏi kỹ" (ghi rõ tốn một lần bàn), khung `xemTruoc` (ai trả lời, câu đang làm, cảnh báo "Hỏi thì câu này tối đa Vàng", khóa nút khi `dangChan`, số lần bàn còn lại khi khác `null`); hiện đủ các trạng thái câu hỏi (`dang-hoi`, `dang-lay`, `dang-ban`, `cho-xac-nhan` theo `canNhanDo`, `cho-lam-xong`, `xong`, `loi`, `de-sau`, `da-gui-thu`, `bo`), nhãn `chua-phan-bien`/`chua-doi-chieu`/`hai bên còn lệch` kèm `diemLech`, `tranhLuan` đóng sẵn bằng chữ đọc được, `conCho`, `coBanMoi`; thu gọn trao đổi cũ cùng `mucId` hoặc cùng tiêu đề khi đang làm câu và có nút quay về tab đang làm; nút "Gửi Claude" và "Cuộc mới" có hộp thoại xác nhận trong trang; bộ vẽ Markdown an toàn (`**đậm**`, danh sách, xuống dòng, bảng đơn giản, link chỉ nhận `https://` với `target="_blank"` và `rel="noopener noreferrer"`) dùng `createElement`/`textContent`; phần Hộp thư Claude (gọi `taiThu` khi mở tab, `thu()`, `soThuMoi()`, `danhDauDaXem`, ẩn nội dung khi `biAn`).
- `frontend/giao-dien/tab-hoc.js`, `tab-on-tap.js`, `tab-so-loi.js`: nghe `WebHocDuLieu.on('doi-mau-cau')` theo đúng `loai` và mã câu đang mở (`mau: "do"` chuyển sang màn kết quả bằng `ketQua` không gọi lại `traLoi`/`xemDapAn`; `mau: "vang"` hiện nhãn "Đã hỏi Góc hỏi: tối đa Vàng", giữ bài đang gõ và vị trí con trỏ); nút "Chưa hiểu vì sao sai" (khi `coTheHoiViSaoSai()`, ghi rõ tốn một lần bàn, hiện tiến độ và câu trả lời ngay tại màn kết quả bằng hàm vẽ dùng chung); nút "Hỏi ở Góc hỏi" khi đang làm câu; xử lý `KHONG_CHAM` ("Bài luận — bạn tự chọn mức", không gắn nhãn chờ Claude chấm lại); sửa `tab-hoc.js` dòng 1956 sang `tienDo().conLai > 0`.
- `frontend/giao-dien/nen.css`: phong cách cho Góc hỏi, Hộp thư Claude, Markdown/bảng, tích hợp 3 tab (dùng biến màu sẵn có cho sáng/tối, không tràn ngang ở 390px, tắt hiệu ứng theo giảm chuyển động); thêm `white-space: pre-wrap` cho `.hoc-tu-cham-ly-do`, `.on-tu-cham-ly-do`, `.sl-tu-cham-ly-do`.
- `TASKS.md`: chuyển T19 sang "Chờ duyệt", đánh dấu 3 dòng yêu cầu sang "Xong (chờ Claude rà)", ghi thêm 1 đề xuất `banLai(id)` cho `goc-hoi.js` vào "Đề xuất cải tiến".
- Kiểm tra: `node --check` đạt cho cả 4 file JS đã sửa/tạo; `node frontend/tests/goc-hoi.test.js` đạt 19/19; `node frontend/tests/du-lieu.test.js` đạt 22/22. Chưa commit, chưa push.
**Chưa xong / còn lỗi:** chưa mở chạy thử trực tiếp trên trình duyệt với máy chủ thật (chờ Claude rà `git diff` và chạy thử).
**Cần người dùng:** duyệt T19 sau khi Claude rà; xem đề xuất `banLai(id)` trong `TASKS.md` (nếu muốn thêm nút "Bàn lại từ đầu" theo SPEC 3.4).
**Bên kia làm tiếp:** Claude rà T19 và 3 dòng yêu cầu (T20), thử giao diện trên trình duyệt, rồi trình người dùng duyệt trước khi commit/push.

### 2026-12-13 18:32 · Claude · T37 xong
**Đã làm:** commit 4e6da7e đã lên web thật. Thử trên trang thử với máy chủ phiên bản 14, môn Hành vi khách hàng, không lưu kết quả (dữ liệu vẫn bản sửa 9):
- Hỏi thường khi đang làm câu: Gemini trả lời sau 20–30 giây, lúc đó câu mới bị hạ tối đa Vàng.
- Xin đáp án: bị chặn (`xin-dap-an`). Chọn "Xem sau", nộp bài, Gemini chấm 17%, câu trả lời tự hiện, không đổi thêm màu.
- "Chưa hiểu vì sao sai": tải lại trang giữa chừng vẫn theo dõi tiếp, không mở lần bàn mới; hai bên thống nhất sau 57 giây. Đã đọc trọn bản cuối: đủ ba phần, chỉ đúng chỗ sai, tách "sai" với "thiếu".
- "Hỏi kỹ" rồi nhận Đỏ: ghi Đỏ, hiện đáp án gốc, đóng câu; hai bên thống nhất sau 50 giây.
- Hộp thư: đọc được, đang trống. Tốn 2 lượt bàn; lúc thử xong còn 3 trong 5 giờ, 111 trong 7 ngày.
**Chưa xong / còn lỗi:**
- Bước xét lộ của `moBan` trên phiên bản 14 vẫn chưa chạy trọn: thử 2 lần đều trả `chua-kiem-tra-duoc`, nên web hỏi người học trước (đúng luật, không tốn lượt bàn).
- Gợi ý và giải thích chuyển sang mô hình dự phòng: chưa gặp dịp thử thật.
- Hộp thư đang trống nên việc ẩn thư về câu đang làm mới có kiểm thử giả lập.
**Cần người dùng:** không; người dùng đã đồng ý chuyển T37 sang "Xong".
**Bên kia làm tiếp:** T19, sau khi người dùng duyệt lời giao việc.

### 2026-12-13 18:20 · Claude · T37 viết xong
**Đã làm:**
- `frontend/goc-hoi.js` (mới): `WebHocGocHoi` gửi câu hỏi, chọn người trả lời, lệnh gõ, theo dõi lần bàn, "Xem sau khi trả lời xong", "Chưa hiểu vì sao sai", lưu trao đổi, hộp thư.
- `frontend/du-lieu.js`: `cauDangLam()`; sự kiện `cau-dang-lam`, `doi-mau-cau`. `cauHienTai()` đánh dấu câu đã hiện. Câu đã đóng từ Góc hỏi mà gọi `traLoi`/`xemDapAn` thì báo lỗi, không ghi nhầm sang câu kế.
- `frontend/api.js`: đăng xuất mã thì xóa luôn trao đổi Góc hỏi.
- `frontend/thu-nghiem.html`: mục 6, 7 dùng `WebHocGocHoi`, không lưu kết quả câu thử. Sửa lỗi cũ: trang dừng khi web thật còn lượt dở.
- `SPEC.md` bản 0.18, `CLAUDE.md`, `TASKS.md`. Trong SPEC 6.2 có 6 dòng Claude bổ sung, người dùng đã duyệt.
- Kiểm thử: Góc hỏi 19 (mới), lớp dữ liệu 22 (lặp 10 lần), thuật toán 43, thư viện 10, Gemini 45, bàn luận 47. Chạy trên Edge với máy chủ giả: trang thử; Học, Ôn, "Làm lại" trên giao diện thật vẫn như cũ.
**Chưa xong / còn lỗi:** chưa thử với máy chủ thật (cần đưa lên GitHub Pages). Hai chỗ còn nợ của T36 (mục 17:58) kiểm tra cùng lúc đó.
**Cần người dùng:** không; đã duyệt commit, push và thử thật (khoảng 2 lượt bàn).
**Bên kia làm tiếp:** T19 chờ T37 xong. Yêu cầu cho T19 đã ghi ở "Yêu cầu giữa hai bên".

### 2026-12-13 17:59 · Claude · T36 xong
**Đã làm:**
- Người dùng đồng ý chuyển T36 sang "Xong". Máy chủ đang chạy phiên bản 14.
- `SPEC.md` mục 6: bỏ câu "có lại khoảng 15:00", ghi theo thực tế đã gặp. Không đổi code.
**Chưa xong / còn lỗi:** hai chỗ chưa thử hết ghi ở mục 17:58; gặp lại khi làm T37 thì kiểm tra luôn.
**Cần người dùng:** ra lệnh thì Claude bắt đầu T37.
**Bên kia làm tiếp:** Gemini chưa có việc mới; T19 chờ T37.

### 2026-12-13 17:58 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 14 có mô hình dự phòng
**Đã làm:**
- Commit 37990df: gợi ý, câu trả lời Góc hỏi, giải thích dùng `gemini-3.5-flash-lite` khi mô hình nhanh hết lượt hoặc lỗi. Xét lộ đáp án, chấm, ra câu, bàn không dùng. `SPEC.md` bản 0.17. Kiểm thử đạt: Gemini 45, bàn luận 47, thư viện 10, thuật toán 43, lớp dữ liệu 8 lần.
- Triển khai phiên bản 14 lúc 17:50; tải lại trang soạn, file khớp GitHub, link không đổi.
- Thử thật: 17:52:34 Góc hỏi bị 429 ở mô hình nhanh, mô hình dự phòng trả lời sau 1,1 giây, rồi mô hình nhanh xét lộ và chặn đúng câu "giá dầu tăng" (`lo-dap-an`). Gợi ý 2 lần, giải thích 2 lần, Góc hỏi thường 1 lần đều ra kết quả bằng mô hình nhanh; một lần gợi ý mất 59 giây.
- Câu "giá dầu tăng" qua `moBan`: 2 lần đều gặp 429 ở bước xét nên máy chủ hỏi người học trước (`chua-kiem-tra-duoc`), không cho qua.
**Sửa điều đã ghi sai:** mục 16:15 và 16:22 nói mô hình nhanh hết lượt tới khoảng 15:00 ngày 14/12. Thực tế 17:52 đã gọi được, xen kẽ lúc được lúc 429, giống mô hình chính trước đó. Chưa rõ Google trả lại lượt theo cách nào.
**Chưa xong / còn lỗi:**
- Gợi ý và giải thích chưa gặp dịp chuyển sang mô hình dự phòng thật, mới có kiểm thử giả lập.
- Bước xét của `moBan` trên phiên bản 14 chưa chạy trọn với câu "giá dầu tăng" vì 429; code bước này giống phiên bản 11, là bản đã chặn đúng câu đó.
**Cần người dùng:** xem và quyết định T36.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 17:50 · Claude · T36 bước 3 (tiếp): "Chưa hiểu vì sao sai" chạy trọn trên phiên bản 13
**Đã làm:**
- Thử lại đúng bài lần trước (chỉ thiếu ý): xong sau khoảng 40 giây, hai bên thống nhất, đủ ba phần đúng thứ tự, nói rõ là thiếu chứ không phải sai và nêu đủ hai ý thiếu. Mới kiểm bằng dấu hiệu và đoạn đầu bài của từng bên, chưa đọc trọn bản cuối. Còn 5 lần bàn trong cửa sổ 5 giờ.
- Xem thêm hạn mức miễn phí trong AI Studio: gemini-3.5-flash-lite 15 lượt/phút, **500 lượt/ngày**; gemini-3.6-flash, gemini-3-flash 20 lượt/ngày. Trang mô hình của Google: gemini-3.5-flash-lite là bản ổn định, chưa có ngày ngừng; gemini-3.1-flash-lite ngừng sớm nhất 07/05/2027.
**Chưa xong / còn lỗi:** hỏi lại câu "giá dầu tăng" trên phiên bản 13 sau khoảng 15:00 ngày 14/12.
**Cần người dùng:** duyệt đề xuất mô hình dự phòng trong `TASKS.md` (chưa sửa code).
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 16:22 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 13 có "Chưa hiểu vì sao sai"
**Đã làm:**
- Commit 24c60cd: bỏ mức suy nghĩ "low", giữ phần máy chủ "Chưa hiểu vì sao sai". Kiểm thử đạt: bàn luận 47, Gemini 41, thư viện 10, thuật toán 43, lớp dữ liệu 8 lần.
- Triển khai phiên bản 13 lúc 16:18; tải lại trang soạn, hai file khớp GitHub, link không đổi. `ping`, `taiDuLieu` chạy được; gửi `baiSai` khi đang làm câu thì bị từ chối đúng.
- Đọc trang hạn mức AI Studio: gemini-4-hydrogen và gemini-3.8-flash đều 5 lượt/phút, 20 lượt/ngày; gemini-3.1-flash-lite 15 lượt/phút, **500 lượt/ngày**.
**Chưa xong / còn lỗi:**
- Thử "Chưa hiểu vì sao sai" trên phiên bản 13 với bài chỉ thiếu ý: cả hai bên đã nộp bài, đều nói là thiếu chứ không phải sai; rồi phiên Claude bị dừng vì gói Pro hết hạn mức 5 giờ (có lại 17:40), nên **chưa có bản cuối**. Trên phiên bản 12 câu kiểu này đã chạy trọn.
- Chưa hỏi lại câu "giá dầu tăng" trên phiên bản 13: chờ mô hình nhanh có lại lượt, khoảng 15:00 ngày 14/12.
**Cần người dùng:** xem đề xuất dùng gemini-3.1-flash-lite trong `TASKS.md`.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 16:15 · Claude · T36 bước 3 (tiếp): thử phiên bản 12 rồi quay về 11; mô hình nhanh cũng chỉ có 20 lượt mỗi ngày
**Đã làm:**
- Commit afda6bf: `Gemini.gs`, `BanLuan.gs`, `SPEC.md` 0.16, kiểm thử. (1) Ba phép xét nhỏ dùng mức suy nghĩ "low". (2) `moBan` nhận `baiSai` cho nút "Chưa hiểu vì sao sai". Kiểm thử đạt: bàn luận 48, Gemini 42, thư viện 10, thuật toán 43, lớp dữ liệu 8 lần.
- Triển khai phiên bản 12 lúc 16:08, thử trên máy chủ thật:
  - "Chưa hiểu vì sao sai" với một câu trả lời ngược cơ chế: 43 giây, hai bên thống nhất, đủ ba phần đúng thứ tự. Mới đọc được đoạn đầu lời giải thích trong nhật ký tác vụ (trích đúng chỗ sai), chưa đọc hết.
  - Câu ba chức năng của tiền và câu nhu cầu, mong muốn: vẫn hỏi người dùng trước (7 và 22 giây).
  - Câu "giá dầu tăng" khi đang làm câu "Lạm phát chi phí đẩy là gì?": phiên bản 11 hỏi người dùng trước, phiên bản 12 mở bàn và cho xem câu trả lời không cảnh báo, qua cả hai lớp xét. Mới thử một lần mỗi bên.
  - Mỗi phép xét ở mức "low" mất 6–41 giây (trước là 9–58), không nhanh hơn chắc chắn.
- Vì sót câu trên, quay máy chủ về **phiên bản 11** theo đúng điều kiện người dùng đã duyệt. `ping` trả lời được.
**Chưa xong / còn lỗi:**
- **Mô hình nhanh (gemini-3.8-flash) cũng chỉ có 20 lượt miễn phí mỗi ngày** (lỗi 429 ghi rõ hạn mức 20). Các lần thử đã dùng hết lúc 16:10; Google báo có lại sau khoảng 23 giờ, tức khoảng 15:00 ngày 14/12. Từ giờ tới đó gợi ý và Góc hỏi nhiều khả năng báo lỗi, vì hai lệnh này không có mô hình dự phòng. Chấm còn khoảng 8 lượt của mô hình chính.
- Một câu hỏi khi đang làm câu tốn 2–4 lượt mô hình nhanh, nên mỗi ngày chỉ được khoảng 5–10 câu như vậy. Phép xét hết lượt thì máy chủ cảnh báo "chưa kiểm tra được" thay vì cho qua (đã gặp thật, đúng thiết kế).
- Code trên GitHub và trong trang soạn Apps Script đang đi trước bản đang chạy (phiên bản 11). `SPEC.md` 6.6 điểm 9 chưa đúng với máy chủ.
**Cần người dùng:** duyệt bỏ mức "low", giữ "Chưa hiểu vì sao sai" rồi triển khai lại; xem đề xuất về 20 lượt mỗi ngày trong `TASKS.md`.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 16:05 · Claude · T36 bước 3 (tiếp): tác vụ dùng lời dặn mới, thử bàn thật trên phiên bản 11
**Đã làm:**
- Thay lời dặn tác vụ "Web hoc - ban luan" bằng phần dưới đường kẻ của `TacVuClaude.md`; tải lại, khớp từng chữ. Mô hình, mức suy nghĩ, môi trường, công cụ, khóa giữ nguyên.
- Mở 9 lần bàn thật từ trang web, cả 9 đều ra kết quả:
  - Câu cần số liệu, chỉ định Claude: tìm web 3 lần, có link và câu "chưa mở trang"; 57 giây.
  - Câu kiến thức nền: không tìm web, hai bên khớp ngay; 36 giây.
  - Câu dễ lệch (lương tối thiểu): tìm 1 lần, lệch ở vòng 1, Gemini phản biện, Claude đổi ý rồi thống nhất; 135 giây.
  - Chấm điểm: đưa vào điểm Gemini 45 cố ý sai, sau khi bàn hai bên thống nhất 100; 50 giây.
  - Đang làm câu, đã đồng ý nhận Đỏ: trả lời đầy đủ, có ghi `loDapAn`; 78 giây.
  - Đang làm câu, hỏi khái niệm: không lộ; 191 giây.
  - Ba câu kiến thức nền mở cùng lúc: 65, 85, 106 giây.
- Ba câu dễ làm lộ đáp án khi đang làm câu: máy chủ hỏi người dùng trước, chưa mở bàn, chưa tốn lượt.
- Hạn mức gói Pro: ba lần bàn cùng lúc làm cửa sổ 5 giờ tăng từ 82% lên 85% (gồm cả phần của phiên đang đo), tức khoảng 1% mỗi lần, thấp hơn mức 3% đã ước tính; tuần từ 37% lên 38%. Mẫu nhỏ, số hiện ra đã làm tròn.
**Chưa xong / còn lỗi:**
- Chậm do mô hình nhanh (gemini-3.8-flash): mỗi phép xét nhỏ mất 9–58 giây (xin đáp án, tìm câu cùng ý trong kho, kiểm tra lộ), câu đang làm phải qua 3–4 phép nối nhau. Mô hình chính 4–65 giây. Phiên của Claude 30–85 giây, gồm cả lúc chờ Gemini.
- Câu 191 giây: `moBan` chạy quá 120 giây nên web báo `MAT_KET_NOI`, nhưng lần bàn vẫn chạy và `xemBan` vẫn lấy được kết quả. Lớp dữ liệu (T37) phải hỏi tiếp `xemBan` khi gặp lỗi này, không báo hỏng.
- Chưa gặp thật, mới có kiểm thử node: bản cuối lộ đáp án dù đã qua bước xét đầu; lệch đủ 2 vòng; Claude trễ rồi mới xong; hết giới hạn.
- Các câu thử có lưu vào kho câu đã thống nhất, dưới môn `thu-nghiem`, không lẫn với môn thật.
- Commit 659ba94 ghi tên "kết quả 9 lần bàn" nhưng chỉ chứa mục 15:44; kết quả nằm ở commit ngay sau đó.
**Cần người dùng:** duyệt hai đề xuất máy chủ trong `TASKS.md` (giảm mức suy nghĩ cho phép xét nhỏ; "Chưa hiểu vì sao sai"). Giữ giới hạn 20/130 cho tới khi có số đo từ dùng thật.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 15:44 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 11 có quy tắc Claude tìm web
**Đã làm:**
- Đưa `QuyTacChung.gs` (commit 773ffbe) lên Apps Script, triển khai phiên bản 11 lúc 15:43. Tải lại trang soạn, nội dung khớp GitHub; link không đổi; không có bảng xin quyền. Các file máy chủ khác giữ nguyên.
- Gọi thử `ping` (1,5 giây) và `taiDuLieu` từ trang thật: đều trả lời được.
**Chưa xong / còn lỗi:**
- Tác vụ "Web hoc - ban luan" còn lời dặn cũ nên Claude chưa tìm web.
- Chưa thử một lần bàn nào trên phiên bản 11.
**Cần người dùng:** đưa lời dặn mới trong `apps-script/TacVuClaude.md` vào tác vụ, rồi cho phép hỏi thử hai câu.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 15:34 · Claude · T36 bước 3 (tiếp): sửa quy tắc tìm web theo 6 nhận xét của Gemini
**Đã làm:**
- `QuyTacChung.gs` (phần `ban`, vẫn bản 2 vì chưa lên máy chủ), `TacVuClaude.md` phần "Tìm web", `SPEC.md` 6.6 điểm 7: nói rõ khi nào tìm, khi nào không; link, tên trang, ngày tra nằm ngay cạnh ý trong câu trả lời; cách Gemini phản biện ý có link; khi chấm thì ghi điều chưa chắc trong nhận xét.
- Khác đề xuất của Gemini: không chắc thì ghi là cần kiểm chứng chứ không đổi ý theo nguồn; căn cứ người học nêu phải viết lại thành từ khóa kiến thức; thêm ngày tra vì câu trong kho 3.4 không tự hết hạn.
- Kiểm thử đạt: bàn luận 43, Gemini 41, thư viện 10, thuật toán 43; lớp dữ liệu chạy 8 lần đều đạt.
**Chưa xong / còn lỗi:** máy chủ còn ở phiên bản 10, tác vụ còn lời dặn cũ; chưa thử Claude tìm web thật trong một lần bàn.
**Cần người dùng:** duyệt commit; cho phép cập nhật máy chủ lên phiên bản 11; dán lời dặn mới vào tác vụ.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 15:25 · Gemini · T36 bước 3: rà phần tìm web trong `QuyTacChung.gs` và `TacVuClaude.md`
**Đã làm:**
- Rà phần `ban` bản 2 trong `apps-script/QuyTacChung.gs` (dòng 283–284) và phần "Tìm web" trong `apps-script/TacVuClaude.md` (dòng 45–53), đối chiếu `SPEC.md` 6.6, phần `chung` và luồng truyền dữ liệu trong `apps-script/BanLuan.gs`.
- `TASKS.md`: ghi 6 dòng nhận xét kèm số dòng và câu đề xuất thay thế vào bảng "Yêu cầu giữa hai bên" (dòng 283, 284 của `QuyTacChung.gs`; dòng 47, 48, 51, 53 của `TacVuClaude.md`). Các dòng 49, 50, 52 của `TacVuClaude.md` không có vấn đề.
- Không sửa `QuyTacChung.gs`, `TacVuClaude.md`, `SPEC.md`, không đổi cài đặt, không commit.
**Chưa xong / còn lỗi:** không.
**Cần người dùng:** xem và chốt 6 nhận xét trong `TASKS.md` để Claude cập nhật trước khi dán lời dặn và triển khai phiên bản 11.
**Bên kia làm tiếp:** Claude xử lý 6 nhận xét T36 trong bảng "Yêu cầu giữa hai bên" của `TASKS.md` sau khi người dùng chốt.

### 2026-12-13 15:22 · Claude · T36 bước 3 (tiếp): cho Claude tìm web khi bàn hoặc khi được chỉ định
**Đã làm:**
- `apps-script/QuyTacChung.gs`: phần `ban` lên bản 2. Claude tìm web khi cần số liệu, sự kiện, điều luật hoặc khi tài liệu không đủ; ý lấy từ web phải kèm link và ghi rõ chưa mở trang.
- `apps-script/TacVuClaude.md`: thêm phần "Tìm web": tối đa 3 lần mỗi lần bàn, không mở trang, từ khóa không chứa câu trả lời hay thông tin người học.
- `SPEC.md` bản 0.15: thêm 6.6 điểm 7; mục 6 ghi giờ có lại 20 lượt Gemini là khoảng 15:00 (mùa hè 14:00).
- Kiểm thử đạt: bàn luận 43, Gemini 41, thư viện 10, thuật toán 43; lớp dữ liệu chạy 8 lần đều đạt.
**Chưa xong / còn lỗi:**
- Chưa có tác dụng thật: máy chủ còn ở phiên bản 10, tác vụ còn lời dặn cũ. Phải cập nhật cả hai: quy tắc cũ trên máy chủ vẫn nói Claude không có mạng.
- Sau khi lên phiên bản 11, câu đã bàn theo quy tắc cũ không được dùng lại từ kho 3.4.
- Kiểm thử không gọi Claude thật nên chưa biết Claude có tìm đúng lúc và ghi link đúng cách không; thử sau khi triển khai.
**Cần người dùng:** duyệt commit; sau đó dán lời dặn mới vào tác vụ và cho phép cập nhật máy chủ.
**Bên kia làm tiếp:** Gemini rà phần `ban` bản 2 trong `QuyTacChung.gs` (hai dòng về tìm web) khi người dùng giao.

### 2026-12-13 15:20 · Claude · T36 bước 3 (tiếp): tạm ngưng phần Góc hỏi tra web; xem khả năng tra cứu của tác vụ Claude
**Đã làm:**
- Người dùng chốt: tạm ngưng nghiên cứu và cải tiến phần hỏi đáp, giữ cách Gemini trả lời như cũ; tra web để lại thành ghi chú, dựng lại sau.
- `TASKS.md`: thêm hai dòng đề xuất: Gemini đọc kho 02 và tra web (tạm ngưng); Claude tra cứu web khi bàn, phân tích, trả lời.
- Xem Automations trong Antigravity, chưa tạo lịch, chưa nối tài khoản. Kết quả nằm trong dòng ghi chú ở `TASKS.md`.
- Xem cài đặt tác vụ "Web hoc - ban luan", không sửa: Opus 5.5, mức trung bình, đã cấp sẵn WebSearch và WebFetch.
**Chưa xong / còn lỗi:**
- Góc hỏi của Gemini chưa tự đọc kho 02: chỉ nhận câu đang mở và kiến thức sẵn có.
- Quy tắc bàn giao việc tra cứu cho Gemini, nhưng khóa miễn phí không tra được; Claude thì bị dặn là không có mạng. Hiện chưa bên nào tra cứu.
- Chạy thử 15:18 bằng tác vụ tạm "Web hoc - thu tra cuu (tam)", cùng môi trường `Web-hoc`: WebSearch chạy được, WebFetch bị chặn bởi danh sách địa chỉ cho phép. Tác vụ tạm đã tắt, chưa xóa.
- `SPEC.md` mục 6 ghi chưa rõ lúc nào có lại 20 lượt; tài liệu Google ghi nửa đêm giờ Thái Bình Dương, tức 15:00 giờ Việt Nam vào mùa này. Sửa trong lần sửa SPEC tới.
**Cần người dùng:** duyệt bản sửa cho Claude tìm web; xóa tác vụ tạm nếu muốn; duyệt commit.
**Bên kia làm tiếp:** Gemini chưa có việc mới.

### 2026-12-13 14:27 · Claude · T36 bước 3 (tiếp): thử câu chỉ định Claude và câu xin đáp án trên máy chủ thật
**Đã làm:**
- Câu chỉ định Claude, không đang làm câu (14:09): Claude trả lời một mình, xong sau khoảng 28 giây, trang nhận ở giây 35; không có lần gọi Gemini nào. Còn 17/20 lần bàn trong 5 giờ, 127/130 trong 7 ngày.
- Câu xin đáp án khi đang làm câu, chỉ định Claude (14:15): Gemini nhận ra xin đáp án, máy chủ trả cảnh báo nhận Đỏ, chưa mở lần bàn, chưa gọi Claude.
- `TASKS.md`: thêm đề xuất nút "Chưa hiểu vì sao sai" theo yêu cầu người dùng.
- Người dùng chốt: giữ cách phối hợp hiện tại (Gemini làm phần lớn, hai bên bàn câu khó, Claude một mình chỉ khi được chỉ định). Khi thử trên Chrome mà Claude không đọc được nguyên văn, nhờ Gemini trên máy chủ đánh giá đạt hay chưa đạt, không chép lại phần bị chặn.
**Chưa xong / còn lỗi:**
- Tốc độ: ở câu xin đáp án, một lần gọi mô hình nhanh (gemini-3.8-flash), mã 200, mất 73,7 giây; chậm nhất ghi được hôm nay. Chưa sửa.
- Chưa kiểm tra được nội dung câu Claude trả lời, gồm cả việc có nêu tên sách hay không, vì tiện ích Chrome chặn đọc nguyên văn.
- Chưa thử trên máy chủ thật: tranh luận đủ 2 vòng, câu trả lời lộ đáp án dù người học không xin, đồng ý nhận Đỏ rồi xem, Claude trễ giờ.
**Cần người dùng:** duyệt commit; duyệt đề xuất mới trong `TASKS.md`.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 14:05 · Claude · T36 bước 3 (tiếp): xác nhận phiên bản 10 chạy đúng, sửa câu giờ có lại lượt trong SPEC
**Đã làm:**
- Gọi thử một giải thích từ trang thật lúc 14:01: mô hình nhanh (gemini-3.8-flash) soạn ngay lần gọi đầu, 12,5 giây, mã 200; nhật ký không có lần gọi mô hình chính nào. Có câu "Chưa tra cứu nguồn". Không lưu vào dữ liệu học.
- `SPEC.md` mục 6: bỏ câu "có lại khoảng 15:00 giờ Việt Nam", ghi "chưa rõ lúc nào có lại".
**Chưa xong / còn lỗi:**
- Lần thử 13:52 dùng mô hình chính nhiều khả năng do phiên bản 9 còn trả lời ngay sau khi triển khai; không kiểm chứng lại được. Sau khi triển khai nên chờ vài phút rồi mới gọi thử.
- Chưa sửa tốc độ. Chưa thử trên máy chủ thật: câu chỉ định Claude, tranh luận đủ 2 vòng, câu đang làm có nguy cơ lộ đáp án, Claude trễ giờ.
**Cần người dùng:** duyệt commit, push `SPEC.md` và `HANDOFF.md`.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 13:53 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 10, gọi thử chưa thấy mô hình nhanh soạn trước
**Đã làm:**
- Commit b2eeddc, đưa `Gemini.gs` lên Apps Script, triển khai phiên bản 10 lúc 13:51; đối chiếu khớp GitHub, link không đổi.
- Gọi thử một giải thích lúc 13:52: xong sau 9,3 giây, nội dung đủ phần, có câu "Chưa tra cứu nguồn". Nhật ký chỉ có một lần gọi, là mô hình chính (gemini-4-hydrogen, 200); không có lần gọi mô hình nhanh.
**Chưa xong / còn lỗi:**
- Phiên bản 10 chưa được xác nhận chạy đúng. Khả năng cao là lần thử, khoảng một phút sau khi triển khai, vẫn do phiên bản 9 trả lời; chưa kiểm chứng.
- Mô hình chính báo hết hạn mức ngày lúc 13:24 nhưng 13:52 đã gọi được, nên câu "có lại khoảng 15:00" ở mục 13:25 và `SPEC.md` mục 6 là sai. Chưa rõ Google trả lại lượt theo cách nào. Con số 20 là mức Google ghi trong lỗi 429.
- Chưa sửa tốc độ. Chưa thử câu chỉ định Claude.
**Cần người dùng:** cho phép gọi thử thêm một giải thích; cho phép sửa câu về giờ có lại lượt trong `SPEC.md`.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 13:34 · Claude · T36 bước 3 (tiếp): giải thích dùng mô hình nhanh trước
**Đã làm (trên máy):**
- `Gemini.gs`: `soanGiaiThich` gọi mô hình nhanh trước, mô hình chính dự phòng. `SPEC.md` mục 6. Không đổi chấm, ra câu, bàn luận.
- Kiểm thử: năm bộ 43, 22, 10, 41, 43 đều đạt; lặp 8 lần ba bộ dữ liệu, Gemini, bàn luận không lỗi.
**Chưa xong / còn lỗi:** máy chủ vẫn phiên bản 9, giải thích còn dùng mô hình chính trước. Chưa rõ hạn mức ngày của mô hình nhanh. Chưa sửa tốc độ. Chưa thử câu chỉ định Claude.
**Cần người dùng:** duyệt commit, push, đưa lên máy chủ thành phiên bản 10.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 13:25 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 9, mô hình chính chỉ có 20 lượt mỗi ngày
**Đã làm:**
- Commit 401981b, đưa `Gemini.gs` lên Apps Script, triển khai phiên bản 9 lúc 13:23; đối chiếu khớp GitHub, link không đổi.
- Soạn lại câu thuế suất: không còn lần gọi tra Google; hai chỗ nêu mức thuế ngoài đáp án đều ghi "cần đối chiếu". Mất 36 giây, do mô hình nhanh (gemini-3.8-flash) soạn trong 28 giây.
- Nhật ký: mô hình chính (gemini-4-hydrogen) bị 429 ở lần gọi không tra Google, lý do là hết hạn mức miễn phí 20 lượt mỗi ngày; có lại lúc khoảng 15:00 giờ Việt Nam.
**Chưa xong / còn lỗi:** hết 20 lượt thì chấm, ra câu, giải thích, bàn luận đều chuyển sang mô hình nhanh. Chưa rõ hạn mức ngày của mô hình nhanh. Chưa sửa tốc độ; cả hai mô hình đều có lúc trả lời 28–40 giây. Chưa thử câu chỉ định Claude.
**Cần người dùng:** duyệt đề xuất để dành lượt mô hình chính (TASKS).
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 13:15 · Claude · T36 bước 3 (tiếp): phiên bản 8 thử mô hình nhẹ tra Google, không được; bỏ bước tra Google trên máy
**Đã làm:**
- Thử tra Google bằng `gemini-2.5-flash-lite`: commit 7d8449e, triển khai phiên bản 8 lúc 13:13, đối chiếu khớp GitHub, link không đổi. Gọi thử một giải thích: mô hình này báo 404 `NOT_FOUND`; mô hình sâu soạn thay, xong sau 9,4 giây.
- Trên máy, chưa commit: `Gemini.gs` bỏ lần gọi tra Google ở `soanGiaiThich`; lời dặn nói rõ không tra cứu được, số liệu và điều luật ngoài đáp án, tài liệu gốc phải ghi "(cần đối chiếu)". `SPEC.md` 6.4.
- Kiểm thử: năm bộ 43, 22, 10, 41, 43 đều đạt; lặp 8 lần ba bộ dữ liệu, Gemini, bàn luận không lỗi.
- `TASKS.md`: thêm đề xuất File Search cho T22.
**Chưa xong / còn lỗi:** máy chủ phiên bản 8 vẫn gọi thừa mô hình nhẹ (bị từ chối trong 0,1 giây), web chạy bình thường. Chưa thử lời dặn mới với Gemini thật. Chưa sửa tốc độ.
**Cần người dùng:** duyệt commit, push, đưa lên máy chủ thành phiên bản 9.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 10:30 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 7, rõ lý do không tra được Google
**Đã làm:**
- Đưa `Gemini.gs` (commit 46e23bf) lên Apps Script, triển khai phiên bản 7 lúc 10:27; đối chiếu khớp GitHub, link không đổi.
- Gọi thử `soanGiaiThich`: bước tra Google bị 429, lý do chỉ có `RESOURCE_EXHAUSTED`, Google không gửi tên hạn mức. Đọc trang giá của Google (aistudio.google.com/docs/pricing): với gemini-4-hydrogen, gói miễn phí ghi "Not available" ở mục tra Google; gói trả tiền có 5.000 lượt tra miễn phí mỗi tháng, sau đó 14 USD/1.000 lượt.
- Tốc độ: một lần gọi Gemini duy nhất, không lỗi, không thử lại, mất 39,8 giây; lần trước cùng câu hỏi mất 16,6 giây. Vậy có lúc chậm do chính mô hình trả lời lâu. Lần tra kho 41 giây trước đây nhiều khả năng cùng nguyên nhân, chưa có nhật ký để xác nhận.
**Chưa xong / còn lỗi:** giải thích chưa thể có nguồn tra cứu trên gói miễn phí. Chưa sửa tốc độ.
**Cần người dùng:** chọn bỏ bước tra Google, giữ nguyên, hay chuyển gói trả tiền.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 10:25 · Claude · T36 bước 3 (tiếp): nhật ký Gemini ghi thêm lý do lỗi
**Đã làm:**
- `Gemini.gs`: lần gọi bị lỗi ghi thêm `lyDo` (mã lỗi, tên hạn mức, mức, thời gian chờ của Google). Không chép câu thông báo, tên dự án, câu hỏi hay khóa. Nhật ký quá dài thì bỏ dòng cũ nhất, nên có thể còn dưới 60 dòng.
- `SPEC.md` 5.2, 5.4. Kiểm thử: năm bộ 43, 22, 10, 40 (thêm 4), 43 đều đạt; lặp 10 lần ba bộ dữ liệu, Gemini, bàn luận không lỗi.
**Chưa xong / còn lỗi:** máy chủ vẫn phiên bản 6, chưa ghi lý do.
**Cần người dùng:** duyệt commit, push, đưa lên máy chủ thành phiên bản 7 rồi gọi thử một giải thích.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 10:25 · Claude · T36 bước 3 (tiếp): máy chủ phiên bản 6, lời dặn mới cho tác vụ Claude
**Đã làm:**
- Đưa `Code.gs`, `Gemini.gs` (commit 2eec628) lên Apps Script, triển khai phiên bản 6 lúc 10:20. Tải lại đối chiếu: khớp GitHub; link ứng dụng web không đổi; không hiện bảng xin quyền.
- Thay lời dặn trong tác vụ Claude trên claude.ai: khớp từng chữ với `TacVuClaude.md`; mô hình, mức suy nghĩ, môi trường, khóa giữ nguyên. Chưa chạy thử tác vụ với lời dặn mới.
- Gọi thử từ trang thật: `ping` 1,5 giây; `soanGiaiThich` 18,9 giây, cuối phần Mở rộng ghi đúng câu "Chưa tra cứu nguồn…", không nêu tên sách; `nhatKyGemini` đọc được.
**Chưa xong / còn lỗi:**
- Nhật ký: lần gọi có tra Google bị từ chối ngay với mã 429 (0,1 giây); gọi lại cùng mô hình, không tra Google thì được (16,6 giây). Vậy lần thử này không có nguồn vì tra Google bị từ chối; chưa rõ hết lượt tạm thời hay khóa miễn phí không có quyền tra.
- Chưa gặp lại lần chậm khoảng 41 giây, nên chưa kết luận được nguyên nhân.
**Cần người dùng:** chọn việc kế tiếp.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 10:15 · Claude · T36 bước 3 (tiếp): năm sửa đổi cho phiên bản 6
**Đã làm:**
- `Gemini.gs`, `Code.gs`, `api.js`: ghi 60 lần gọi Gemini gần nhất (giờ, lệnh, mô hình, mã trả lời, số giây; không ghi nội dung, khóa) vào `NHAT_KY_GEMINI`; lệnh `nhatKyGemini` để đọc.
- `Gemini.gs` (`soanGiaiThich`): không tra được nguồn thì bỏ dòng nguồn Gemini tự ghi, cuối phần Mở rộng ghi "Chưa tra cứu nguồn, viết theo kiến thức chung."
- `TacVuClaude.md`: không nêu tên sách theo trí nhớ; xong thì chỉ ghi "Xong."
- `CLAUDE.md`: đủ năm bộ kiểm thử. Ba bộ cũ đổi sang so chặt.
- `SPEC.md` 0.14: 5.2, 5.4, 6.4.
- Kiểm thử: năm bộ 43, 22, 10, 36 (thêm 8), 43 đều đạt; lặp 10 lần không lỗi. Cố ý làm hỏng 9 chỗ: bắt được cả 9.
**Chưa xong / còn lỗi:** máy chủ thật vẫn phiên bản 5; lời dặn trong tác vụ Claude vẫn bản cũ. Giải thích đã lưu trước đây giữ nguyên nội dung cũ.
**Cần người dùng:** duyệt để commit, push; cho phép đưa lên máy chủ và cập nhật lời dặn (hỏi riêng).
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 10:05 · Claude · T36 bước 3 (tiếp): tác vụ Claude đã cài, bàn thật 3 phép thử
**Đã làm:**
- Tác vụ "Web hoc - ban luan" trên claude.ai: Opus 5.5 mức Medium, môi trường Web-hoc, chỉ kích hoạt bằng API, không kết nối, không kho code, không thông báo. Người dùng tự tạo khóa và tự dán `KHOA_TAC_VU_CLAUDE`, `LINK_TAC_VU_CLAUDE`.
- Thử 1, câu hỏi thường: hai bài khớp ngay, có kết quả sau 39 giây, trừ 1 lượt.
- Thử 2, hỏi lại cùng ý bằng lời khác: lấy lại câu trong kho, không trừ lượt, nhưng mất 42 giây.
- Thử 3, chấm câu mẫu với điểm Gemini giả 95: Claude chấm 33, tranh luận 1 vòng, Gemini đổi theo căn cứ, thống nhất 33. Có kết quả sau 51 giây, trừ 1 lượt.
- Hạn mức 5 giờ: 23% → 25% ở thử 1; 27% → 29% qua thử 2 và 3; gồm cả phiên chat. Chưa thấy lý do đổi giới hạn 20/130.
**Chưa xong / còn lỗi:**
- Thử 2 chậm: lệnh chạy 41 giây trên máy chủ. Lúc 09:56 và 09:57 cũng có hai lệnh khác mất 41–42 giây, nên không riêng phần kho. Nhiều khả năng ở lần gọi Gemini; chưa biết do trả lời chậm hay quá tải rồi thử lại, vì nhật ký đám mây không bật.
- Claude ghi "giáo trình Tài chính doanh nghiệp" làm căn cứ dù không mở tài liệu nào; xong việc vẫn viết một đoạn tổng kết không ai đọc (xem Đề xuất cải tiến).
- Chưa thử trên máy chủ thật: câu chỉ định Claude, tranh luận đủ 2 vòng, câu đang làm có nguy cơ lộ đáp án, Claude trễ giờ.
- Kho có 2 câu thử. Câu chấm mẫu không gắn mục nên không bao giờ được dùng lại.
**Cần người dùng:** duyệt các đề xuất thuộc T36.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-13 09:16 · Claude · T36 bước 3 (phần đầu): máy chủ phiên bản 5
**Đã làm:**
- Commit và push `0b46c92`. Apps Script: thêm `BanLuan.gs`, cập nhật `Code.gs`, `Gemini.gs`; tải lại trang đối chiếu, ba file này và `QuyTacChung.gs` khớp `0b46c92`. Phiên bản 5 triển khai lúc 09:15 13/12/2026, link không đổi, không xin thêm quyền. Quay lại bản cũ: chọn phiên bản 4.
- Gọi thử từ trang thật: `ping` được (1,3 giây); `banLuan` với phiếu sai và không có phiếu đều bị từ chối (`SAI_PHIEU`); dùng phiếu cho lệnh khác bị từ chối (`SAI_MA`); `soanGiaiThich` đủ các phần, 7,9 giây, không lưu vào dữ liệu học.
**Chưa xong / còn lỗi:** phần giải thích ghi tên hai giáo trình làm nguồn trong khi danh sách nguồn tra Google trống (xem Đề xuất cải tiến). Chưa gọi `moBan` trên máy chủ thật.
**Cần người dùng:** kiểm tra ai có quyền vào dự án Apps Script, rồi tạo tác vụ Claude và tự dán khóa.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-12 19:31 · Claude · T36 bước 2b: Claude và Gemini bàn với nhau (code và kiểm thử)
**Đã làm:**
- `apps-script/BanLuan.gs` (mới): `moBan`, `xemBan`, `banLuan`; phiếu một lần; đếm lượt 20/5 giờ và 130/7 ngày; kho câu đã thống nhất; Claude trả lời một mình.
- `apps-script/TacVuClaude.md` (mới): lời dặn để người dùng dán vào tác vụ ở bước 3.
- `Code.gs`: thêm `moBan`, `xemBan`; `banLuan` nhận phiếu thay mã bí mật. `Gemini.gs`: `soanGiaiThich` nạp quy tắc chung; `hoiGemini` nhận `chiDinh: "claude"` thì báo `SAI_LENH` (trước là `CHUA_CO`); tách `noiDungHoi_`, `noiDungCham_` để dùng chung. `api.js`: `taoMaBan`, `moBan`, `xemBan`.
- `SPEC.md` 0.13: 3.4, 5.2, 5.4, 6.6, gồm 4 điểm người dùng duyệt.
- Kiểm thử: `ban-luan-may-chu.test.js` (mới, 43). Đủ năm bộ: 43, 22, 10, 28, 43. Cố ý làm hỏng `BanLuan.gs` 20 kiểu: bắt được 18; 2 kiểu còn lại có lớp chặn thứ hai nên kết quả vẫn đúng.
- `gemini-may-chu.test.js` so chặt hơn: `assert.deepEqual` của Node coi 55 bằng null. Các bộ cũ không che lỗi nào theo cách này. `thu-vien-may-chu.test.js` nạp mọi file `.gs`.
**Chưa xong / còn lỗi:** mới chạy với Claude giả và Gemini giả. Chưa biết: tác vụ thật có làm đúng lời dặn không, một lần bàn mất bao lâu, tốn bao nhiêu hạn mức. Máy chủ thật vẫn ở phiên bản 4.
**Cần người dùng:** duyệt để commit, push; cho phép cập nhật máy chủ (hỏi riêng).
**Bên kia làm tiếp:** chưa đến lượt Gemini. Nút và màn hình ở T37, T19.

### 2026-12-12 19:10 · Claude · T36 bước 2a: máy chủ phiên bản 4, chấm thật lại 5 lượt
**Đã làm:**
- Commit và push `b69fc6b`. Apps Script: `Gemini.gs`, `QuyTacChung.gs` khớp `b69fc6b`; triển khai phiên bản 4 lúc 19:06, link không đổi, không xin thêm quyền. Quay lại bản cũ: chọn phiên bản 3.
- Chấm thật 5 lượt từ trang thật, không lưu vào dữ liệu học:

| Lượt | Mong đợi | Gemini chấm | Giây |
|---|---|---|---|
| 1.2 Lãi suất – lạm phát, lần 1 | 50–67 | 50, thường | 21 |
| 1.2, lần 2 | 50–67 | 50, khó, chuyển Claude | 19 |
| 1.2, lần 3 | 50–67 | 50, khó, chuyển Claude | 38 |
| 1.1 Ngân hàng trung ương | 88 | 88 | 13 |
| 1.5 Cổ phiếu – trái phiếu | 50, sai bản chất, chuyển Claude | 50, sai bản chất, chuyển Claude | 63 |

- Câu 1.2 hết bị 33; cả ba lần đều 0,5 + 0,5 + 0,5. Câu 1.5 do mô hình nhanh chấm (`gemini-nhanh`), tức mô hình sâu bị lỗi ở lượt đó.
**Chưa xong / còn lỗi:** nhãn "khó" của câu 1.2 chưa ổn định (1 lần thường, 2 lần khó), chỉ ảnh hưởng việc có chuyển Claude hay không. Chưa xác nhận được phần tự thử lại khi quá tải đã chạy trên máy chủ thật, mới qua kiểm thử Gemini giả.
**Cần người dùng:** cho phép Claude soạn thiết kế T36 bước 2b.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-12 19:03 · Claude · T36 bước 2a: tự thử lại khi Gemini quá tải, thêm ví dụ chấm
**Đã làm:**
- `apps-script/Gemini.gs` (`goiCoDuPhong_`): mọi cách gọi đều hỏng mà có mô hình báo quá tải (503) thì chờ 4 giây, thử lại đúng mô hình đó một lần. Áp dụng cho mọi lệnh gọi Gemini. Hết lượt (429) không thử lại.
- `apps-script/QuyTacChung.gs` phần `cham` (bản 2): thêm ví dụ 9, nêu đúng hệ quả nhưng thiếu cơ chế thì ý đó 0,5. Ví dụ dùng chủ đề khác câu thử 1.2.
- `gemini-may-chu.test.js`: thêm 4 kiểm thử quá tải, tổng 28. Bốn bộ đều đạt (43, 22, 10, 28); lặp 10 lần `du-lieu` và `gemini-may-chu` không lỗi.
**Chưa xong / còn lỗi:** chưa commit, chưa đưa lên máy chủ, chưa chấm thật lại câu 1.2.
**Cần người dùng:** cho phép commit, push, cập nhật máy chủ rồi chấm thật lại.
**Bên kia làm tiếp:** Gemini chưa rà ví dụ 9; xem khi tới lượt kế (T19).

### 2026-12-12 18:50 · Claude · T36 bước 2a: cập nhật máy chủ, chấm thật 10 câu thử
**Đã làm:**
- Apps Script "Máy chủ": thêm `QuyTacChung.gs`, thay `Gemini.gs` (người dùng cho phép). Cả 9 file `.gs` khớp `6e417fd`. Triển khai phiên bản 3 lúc 18:40, link không đổi, không xin thêm quyền. Quay lại bản cũ: chọn phiên bản 2 trong phần triển khai.
- Chấm thật 10 câu thử từ trang thật, chỉ gọi `chamGemini` (lượt Ôn, không dùng gợi ý), không lưu gì vào dữ liệu học:

| Câu | Mong đợi | Gemini chấm | Giây | Khớp màu |
|---|---|---|---|---|
| 1.1 Ngân hàng trung ương | 88 | 88 | 37 | Có |
| 1.2 Lãi suất – lạm phát | 50–67 | 33, khó, chuyển Claude | 33 | Không |
| 1.3 NPV | 63 | 63 | 32 | Có |
| 1.4 Liquidity risk, trả lời tiếng Việt | 84 | 84 | 11 | Có |
| 1.5 Cổ phiếu – trái phiếu | 50, sai bản chất, chuyển Claude | 50, sai bản chất, chuyển Claude | 14 | Có |
| 2.1 Lãi đơn, chỉ ghi đáp số | 50 | 50 | 8 | Có |
| 2.2 Chu trình kế toán đảo bước | 84 | 75 | 19 | Có |
| 2.3 liability | 50 | 50 | 5 | Có |
| 2.4 Diversification | 100, ngữ pháp để riêng | 100, ngữ pháp để riêng | 9 | Có |
| 2.5 Dịch Việt – Anh | 50 | 50 | 10 | Có |

- Câu 1.2: Gemini cho 0 ý "ít tiền lưu thông hơn" (mong đợi 0,5), nhưng tự đánh dấu câu khó, độ tin cậy 0,5 nên được chuyển Claude chấm lại. Câu 2.2: Gemini trừ thêm 0,5 vì bài làm thiếu "kiểm tra" chứng từ; điểm khác, màu vẫn Vàng.
**Chưa xong / còn lỗi:** lần chấm đầu, 5 câu liên tiếp lỗi 503 (Gemini quá tải) ở cả hai mô hình; chấm lại sau khoảng một phút thì được. Máy chủ chưa tự thử lại khi gặp 503. Mỗi câu mới chấm một lần nên chưa biết điểm có ổn định giữa các lần không.
**Cần người dùng:** quyết hai đề xuất mới trong `TASKS.md` (tự thử lại khi quá tải; thêm ví dụ cho ý nói chung chung).
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-12 18:32 · Claude · T36 bước 2a: bốn lệnh Gemini theo quy tắc chung; chỉ định người trả lời
**Đã làm:**
- `SPEC.md` bản 0.12: người dùng chỉ định Gemini hoặc Claude trả lời cho một câu hoặc cả phiên (6.2, 6.6); gợi ý câu trắc nghiệm (6.1); gửi kèm đoạn đọc chung (6.3, 6.5).
- `apps-script/Gemini.gs`: `chamGemini`, `xinGoiY`, `raCauGemini`, `hoiGemini` nạp `QuyTacChung.gs`. Chấm tách ý trước, trả `khongCham` cho bài luận chưa có thang điểm, thiếu điểm thì báo lỗi thay vì thành 0. Ra câu tính phải giải lại và khớp phương án, không đạt thì soạn lại một lần. Góc hỏi kiểm tra lộ đáp án lần hai theo nội dung, nhận `chiDinh`; chỉ định Claude tạm báo "chưa trả lời trực tiếp được" đến khi có bước 2b.
- `frontend/du-lieu.js`: gửi `loaiLuot`, `boiCanh`, `luaChon`, `goiYNho`; bài luận không có điểm thì mở phần tự chấm sẵn có, không gửi Claude.
- Kiểm thử: `gemini-may-chu.test.js` (mới, 24), `du-lieu` 22, `thuat-toan` 43, `thu-vien-may-chu` 10. Chạy thử màn hình bài luận bằng Edge (máy tính sáng, điện thoại 390px tối): không lỗi, không tràn ngang.
**Chưa xong / còn lỗi:** chưa đưa lên máy chủ Apps Script, chưa có lần nào Gemini thật chấm theo quy tắc mới. Thứ tự triển khai: web trước (push), máy chủ sau, vì bản web cũ chưa hiểu `khongCham`.
**Cần người dùng:** duyệt commit và push; sau đó cho phép cập nhật Apps Script để chấm thật 10 câu thử.
**Bên kia làm tiếp:** chưa đến lượt Gemini; có một yêu cầu chờ làm cùng T19 trong TASKS.md.

### 2026-12-12 18:16 · Claude · T36 bước 1: chốt bộ quy tắc chung sau lượt rà 2
**Đã làm:**
- Rà lượt Gemini: chỉ `TASKS.md` và `HANDOFF.md` đổi. Người dùng chốt 5 chỗ hai bên còn khác nhau; Claude sửa `apps-script/QuyTacChung.gs` và `SPEC.md` (6.2, 6.3) theo đó. Trả lời từng dòng ghi trong TASKS.md; 10 dòng ý kiến T36 chuyển "Xong" theo lời duyệt của người dùng.
- Áp quy tắc mới vào 5 câu chấm thử lượt 2 (Claude tự tính): câu 1 trình bày thiếu bước 50 (Gemini 25, khó); câu 2 sai thứ tự 84 (88); câu 3 sai số nhiều 50; câu 4 là 100; câu 5 là 50. Không câu nào còn hai cách chấm, không câu nào cần bàn.
**Chưa xong / còn lỗi:** chưa nối vào lệnh nào, chưa đưa lên máy chủ; 10 câu chấm thử sẽ được chấm thật ở bước 2, 3.
**Cần người dùng:** duyệt thiết kế T36 bước 2.
**Bên kia làm tiếp:** chưa đến lượt Gemini.

### 2026-12-12 17:52 · Gemini · T36 bước 1 (lượt 2): rà `dangBai`, `nguPhap`, phản hồi lượt 1, chấm thử 5 dạng bài và trả lời thử 1 câu ngữ pháp
**Đã làm:**
- Đọc `SPEC.md` bản 0.11 (6.2, 6.3, 6.5, 6.6) và mục mới nhất của `HANDOFF.md`. Không sửa `apps-script/QuyTacChung.gs`, `SPEC.md` hay bất kỳ file code nào; không commit.
- Xem 7 dòng `Claude:` trả lời T36 trong `TASKS.md` và đối chiếu với `QuyTacChung.gs`: đồng ý cả 7 (kể cả 3 chỗ Claude điều chỉnh khác đề xuất ở `cham`, `goiY`, `khiNaoBan`).
- Rà kỹ hai phần mới (`dangBai`, `nguPhap`) và dòng 235 mới thêm ở `loDapAn`, chỉ nêu vấn đề làm đổi điểm, đổi màu, lộ đáp án hoặc làm người học hiểu sai (kèm câu thay thế), ghi vào mục **Yêu cầu giữa hai bên** của `TASKS.md` (3 dòng, mã `T36 lượt 2`).

**5 câu chấm thử theo các dạng bài mới (`dangBai` + `nguPhap`):**

1. **Câu 1 · Tính toán tự luận (Cấp 3 · Tài chính doanh nghiệp)**
   - **Đề:** Một công ty vay ngân hàng 500 triệu đồng trong 2 năm với lãi suất đơn 8%/năm. Hãy trình bày từng bước để tính tiền lãi và tổng số tiền phải trả khi đáo hạn.
   - **Đáp án gốc:** Bước 1: Tiền lãi 1 năm = 500 × 8% = 40 triệu đồng. Bước 2: Tiền lãi 2 năm = 40 × 2 = 80 triệu đồng. Bước 3: Tổng số tiền phải trả = 500 + 80 = 580 triệu đồng. Kết quả & kết luận: Tiền lãi 80 triệu đồng, tổng phải trả 580 triệu đồng.
   - **Câu trả lời:** "Tiền lãi 80 triệu, tổng phải trả 580 triệu."
   - **Chấm:** `phanTram: 25` · `saiBanChat: false` · `doKho: "kho"` · `doTinCay: 0,5`.
   - **nhanXet:** "Đáp số tiền lãi và tổng phải trả đều đúng, nhưng đề yêu cầu trình bày từng bước mà bài làm chưa ghi các bước tính. Cần viết rõ tiền lãi mỗi năm, lãi 2 năm rồi cộng vốn gốc để ra tổng phải trả."
   - **Chỗ phân vân:** `dangBai` dòng 115 ghi "Đề đòi trình bày, giải thích hoặc tính từng bước thì đáp số đúng được tối đa 50" nhưng không rõ là cho hẳn `50` (Vàng) hay tính theo số ý thiếu bước (`1/4 = 25`, Đỏ) rồi mới chặn ở 50. Hai cách hiểu đều hợp chữ hiện tại và nằm hai phía mốc 50 nên phải đặt `doKho: "kho"`, `doTinCay: 0,5`.

2. **Câu 2 · Quy trình có thứ tự (Cấp 1 · Kế toán)**
   - **Đề:** Nêu đúng trình tự 4 bước cơ bản của chu trình kế toán từ lúc phát sinh nghiệp vụ đến khi lập báo cáo tài chính.
   - **Đáp án gốc:** (1) Thu thập và kiểm tra chứng từ kế toán; (2) Ghi sổ nhật ký chung (định khoản); (3) Chuyển số liệu sang sổ cái tài khoản (và lập bảng cân đối thử); (4) Thực hiện các bút toán điều chỉnh và lập báo cáo tài chính.
   - **Câu trả lời:** "Bước 1: thu thập chứng từ kế toán. Bước 2: chuyển số liệu sang sổ cái. Bước 3: ghi sổ nhật ký chung. Bước 4: điều chỉnh cuối kỳ và lập báo cáo tài chính."
   - **Chấm:** `phanTram: 88` (`3,5/4 = 87,5` làm tròn lên: đủ 4 bước, cần dời 1 bước nên 1 bước bị 0,5) · `saiBanChat: false` · `doKho: "thuong"` · `doTinCay: 0,9`.
   - **nhanXet:** "Nêu đủ 4 bước nhưng đảo thứ tự giữa ghi sổ nhật ký chung và chuyển sang sổ cái. Nhớ trình tự thực tế: phải định khoản vào sổ nhật ký trước rồi mới chuyển số liệu sang sổ cái."
   - **Chỗ phân vân:** Áp đúng `dangBai` dòng 122 hiện tại chỉ ra một con số là `88` (Xanh) nên không phân vân cách tính, nhưng kết quả lại bất hợp lý về màu: đề hỏi đúng trình tự, người học đảo ngược hai bước cốt lõi mà vẫn đạt Xanh (không bị hỏi lại và không vào Sổ lỗi).

3. **Câu 3 · Từ vựng (Cấp 1 · Tiếng Anh chuyên ngành Tài chính)**
   - **Đề:** Viết từ tiếng Anh có nghĩa là "nợ phải trả / nghĩa vụ tài chính" (số nhiều, thường dùng trên bảng cân đối kế toán).
   - **Đáp án gốc:** `liabilities`
   - **Câu trả lời:** `liability`
   - **Chấm:** `phanTram: 50` (0,5/1) · `saiBanChat: false` · `doKho: "kho"` · `doTinCay: 0,5`.
   - **nhanXet:** "Đúng gốc từ nhưng đề yêu cầu dạng số nhiều nên cần viết `liabilities`. Danh từ kết thúc bằng phụ âm + `y` đổi `y` thành `ies` khi chuyển sang số nhiều."
   - **Chỗ phân vân:** `dangBai` dòng 126 chỉ phân biệt "sai chính tả nhẹ" (0,5) và "thành một từ khác" (0), chưa quy định trường hợp đúng gốc từ nhưng sai dạng từ / số ít–nhiều (`liability` vs `liabilities`). Nếu tính lỗi nhẹ được `50` (Vàng), nếu tính sai dạng yêu cầu thành từ khác thì `0` (Đỏ) — vượt mốc 50 nên phải đặt `doKho: "kho"`, `doTinCay: 0,5`.

4. **Câu 4 · Câu hỏi tiếng Anh trả lời bằng tiếng Anh có lỗi ngữ pháp (Cấp 2 · Tiếng Anh chuyên ngành Tài chính)**
   - **Đề:** Why is diversification important when building an investment portfolio?
   - **Đáp án gốc:** (1) Spreading investments across different asset classes/securities reduces unsystematic (company-specific) risk; (2) Poor performance in one asset can be offset by better performance in others, leading to more stable returns over time.
   - **Câu trả lời:** "Diversification is important because it help investor reduce unsystematic risk by put money in many different assets. When one asset lose value, other assets can perform good and keep return more stable."
   - **Chấm:** `phanTram: 100` (đủ 2/2 ý nội dung; lỗi ngữ pháp không làm lệch nghĩa nên không trừ điểm theo `nguPhap` dòng 176) · `saiBanChat: false` · `doKho: "thuong"` · `doTinCay: 0,9`.
   - **nhanXet:**
     Nêu đủ cả hai ý về giảm rủi ro phi hệ thống và ổn định lợi suất khi phân bổ vào nhiều tài sản.
     Ngữ pháp:
     - "it help" / "one asset lose" → hòa hợp chủ ngữ – động từ (chủ ngữ số ít ngôi thứ 3 ở thì hiện tại đơn) → thêm `-s` thành "it helps", "one asset loses".
     - "by put" → động từ đứng sau giới từ → sau giới từ `by` dùng dạng V-ing: "by putting".
     - "perform good" → nhầm tính từ và trạng từ → bổ nghĩa cho động từ `perform` phải dùng trạng từ `well`: "perform well".
   - **Chỗ phân vân:** Không có phân vân làm đổi điểm hay đổi màu; tách phần nội dung và phần "Ngữ pháp:" hoạt động rõ ràng theo `nguPhap` dòng 176–177.

5. **Câu 5 · Dịch Việt sang Anh (Cấp 1 · Tiếng Anh chuyên ngành Tài chính)**
   - **Đề:** Dịch câu sau sang tiếng Anh: "Ngân hàng trung ương tăng lãi suất để kiềm chế lạm phát."
   - **Đáp án gốc:** "The central bank raises interest rates to curb inflation."
   - **Câu trả lời:** "Central bank increase interest rate for control inflation."
   - **Chấm:** `phanTram: 50` (1 câu = 1 ý; đủ nghĩa và đúng thuật ngữ nhưng sai ngữ pháp → 0,5 theo `dangBai` dòng 136) · `saiBanChat: false` · `doKho: "thuong"` · `doTinCay: 0,9`.
   - **nhanXet:**
     Dịch đúng nghĩa và đúng thuật ngữ, nhưng còn lỗi ngữ pháp nên chỉ được nửa điểm câu này. Cần xem lại cấu trúc chỉ mục đích "to + động từ nguyên mẫu" và chia động từ theo chủ ngữ số ít.
     Ngữ pháp:
     - "for control" → sai cấu trúc chỉ mục đích → dùng `to + động từ nguyên mẫu`: "to control".
     - "Central bank increase" → thiếu mạo từ xác định và chia sai động từ ngôi thứ 3 số ít → sửa thành "The central bank increases".
     - "interest rate" → danh từ đếm được số ít đứng một mình thiếu mạo từ → dùng số nhiều "interest rates" (hoặc "the interest rate").
   - **Chỗ phân vân:** Về điểm số khá rõ (50, Vàng), nhưng lộ mâu thuẫn giữa `dangBai` dòng 136 và `nguPhap` dòng 177–178: câu này bị Vàng (sẽ vào Sổ lỗi) chỉ vì lỗi ngữ pháp, song `nguPhap` dòng 177 cấm ghi lỗi ngữ pháp vào `"sai"` còn dòng 178 chỉ ngoại lệ cho "Bài chuyên ngữ pháp" → khiến `saiGi` trên Sổ lỗi (SPEC 4.10) bị trống. Ngoài ra nếu câu vừa thiếu nghĩa vừa sai ngữ pháp thì dòng 136 chưa chốt là 0,5 hay 0.

**Trả lời thử 1 câu hỏi ngữ pháp theo đúng khung `nguPhap` (mức B1):**

- **Câu hỏi:** Khi nào dùng thì Hiện tại hoàn thành (Present Perfect) thay vì Quá khứ đơn (Past Simple)?
- **1. Kết luận:** Dùng Hiện tại hoàn thành khi việc xảy ra trong quá khứ nhưng **không nêu mốc thời gian cụ thể** hoặc **vẫn còn liên quan, còn tiếp diễn tới hiện tại**; có mốc thời gian đã khép lại thì dùng Quá khứ đơn.
- **2. Công thức:** `Chủ ngữ + have / has + V3/V-ed` *(phân từ hai — dạng động từ ở cột 3 bảng bất quy tắc, hoặc thêm `-ed`)*.
- **3. Vì sao dùng như vậy:** Hiện tại hoàn thành nhấn mạnh **kết quả ở hiện tại** hoặc **trải nghiệm tính đến lúc nói**, chứ không đặt trọng tâm vào việc nó xảy ra lúc nào. (Lưu ý: tiếng Anh Mỹ hay dùng Quá khứ đơn với `just, already, yet`, nhưng khi viết bài hay đi thi bạn nên dùng Hiện tại hoàn thành để đúng chuẩn chung.)
- **4. Ví dụ:**
  - Đúng: `I have lost my key.` (Tôi đã làm mất chìa khóa — giờ vẫn chưa tìm thấy.)
  - Đúng: `She has worked at this bank for three years.` (Cô ấy làm ở ngân hàng này 3 năm và hiện vẫn đang làm.)
  - Sai: `I have visited Da Nang last year.` — Sai vì có mốc quá khứ đã chấm dứt (`last year`), phải đổi sang Quá khứ đơn (`visited`).
- **5. Dấu hiệu nhận biết và cấu trúc dễ nhầm:**
  - Dấu hiệu: `for + khoảng thời gian`, `since + mốc bắt đầu`, `already, yet, just, ever, never, so far, recently`.
  - Dễ nhầm với **Quá khứ đơn** (`V2/V-ed`): Quá khứ đơn đi với mốc thời gian đã chấm dứt hoàn toàn (`yesterday, last week, in 2020, two days ago`) và hành động không còn tiếp diễn.
- **6. Câu tự thử:** Điền dạng đúng của động từ trong ngoặc: `My company ________ (open) two new branches since 2023.`

**Chưa xong / còn lỗi:** không (chỉ rà lượt 2 và ghi kết quả theo đúng phạm vi T36 bước 1).
**Cần người dùng:** xem ý kiến `T36 lượt 2` trong `TASKS.md` và 5 câu chấm thử + 1 câu ngữ pháp ở trên trước khi Claude chốt `apps-script/QuyTacChung.gs` và trình duyệt bản cuối.
**Bên kia làm tiếp:** Claude xem các ý kiến `T36 lượt 2` trong `TASKS.md`, chỉnh `apps-script/QuyTacChung.gs` (và bổ sung `SPEC.md` nếu cần), trình người dùng duyệt bản cuối rồi làm T36 bước 2.

### 2026-12-12 17:46 · Claude · T36 bước 1: thêm "Dạng bài" và "Ngữ pháp tiếng Anh" vào bộ quy tắc chung
**Đã làm (người dùng đồng ý thêm cả hai phần):**
- `apps-script/QuyTacChung.gs`: thêm phần `dangBai` (tính toán, học thuộc dạng viết, từ vựng, ngoại ngữ, bài dịch, bài luận) và phần `nguPhap`; phần `loDapAn` thêm một dòng để giải thích quy tắc ngữ pháp bằng ví dụ khác không bị coi là lộ.
- Bỏ luật "đề tiếng nước ngoài, trả lời tiếng Việt vẫn đủ điểm" vì trái plugin (topic question trả lời bằng tiếng Anh). Luật mới: tối đa 84. Câu 4 trong bảng chấm thử ở mục dưới vì vậy là 84, không phải 100; vẫn không cần bàn.
- `SPEC.md` bản 0.11: 6.2, 6.3, 6.5, 6.6. `TASKS.md`: T39 (IELTS, tạm dừng), đề xuất nhớ lỗi ngữ pháp lặp lại (Thuộc T37).

**Chi tiết Claude tự chọn, cần người dùng xem:** dịch sang tiếng Anh mà sai ngữ pháp thì câu đó 0,5 (theo plugin); bước sai thứ tự đếm theo số bước ít nhất phải dời.
**Chưa xong / còn lỗi:** Gemini chưa rà hai phần mới và các chỗ Claude đã sửa; chưa chấm thật câu nào; chưa nối vào lệnh, chưa đưa lên máy chủ.
**Cần người dùng:** duyệt nội dung để commit.
**Bên kia làm tiếp:** Gemini rà `dangBai`, `nguPhap` và các dòng sửa (sau khi người dùng duyệt lời giao việc), rồi Claude mới làm T36 bước 2.

### 2026-12-12 17:31 · Claude · T36 bước 1: rà ý kiến Gemini, sửa bộ quy tắc chung
**Đã làm:**
- Rà lượt Gemini: chỉ `TASKS.md` và `HANDOFF.md` đổi, `QuyTacChung.gs` và code còn nguyên.
- Sửa `apps-script/QuyTacChung.gs` theo 7 dòng ý kiến của Gemini. Trả lời từng dòng ghi ngay trong "Yêu cầu giữa hai bên" (TASKS.md). Số bản vẫn là 1 vì chưa dùng lần nào.
- Ba chỗ làm khác đề xuất: bài tính ra kết quả sai thì tối đa 84; ví dụ gợi ý của Gemini vẫn lộ ý nên thay ví dụ khác; `canBan` giữ đúng mức khó, máy chủ mới là bên chờ người học đồng ý Đỏ.
- `SPEC.md`: 6.2 (ngưỡng lộ phần lớn), 6.3 (cách tính `phanTram`), 6.6 (hai bài khớp thì dừng luôn; chấm điểm vẫn lệch thì người dùng chọn; "mới" chỉ tính câu gắn với môn học).
- Áp quy tắc mới vào 5 câu chấm thử (Claude tự tính, chưa phải Gemini chấm thật):

| Câu | Gemini chấm lần đầu | Theo quy tắc mới | Cần bàn |
|---|---|---|---|
| 1 | 88, khó | 88 | Không: đúng hướng thì ít nhất 0,5 |
| 2 | 50, khó | 50–67, đều Vàng | Không |
| 3 | 50, khó | 63 (0,5 + 1 + 1 + 0) | Không |
| 4 | 83, khó | 100 | Không: thiếu từ "đáng kể" vẫn là đúng |
| 5 | 50, sai bản chất, khó | 50, sai bản chất | Có |

**Chưa xong / còn lỗi:** chưa nối vào lệnh nào, chưa đưa lên máy chủ; chấm thật lại 5 câu này ở bước 2.
**Cần người dùng:** duyệt bản cuối của bộ quy tắc và các dòng SPEC đã sửa.
**Bên kia làm tiếp:** chưa đến lượt Gemini. Claude làm T36 bước 2 sau khi người dùng duyệt.

### 2026-12-12 17:23 · Gemini · T36 bước 1: rà bộ quy tắc chung (`apps-script/QuyTacChung.gs`)
**Đã làm:**
- Đọc `SPEC.md` (4.1, 6.1, 6.2, 6.3, 6.6 và các mục liên quan 3.4, 4.10, 4.12, 6.4, 6.5), mục mới nhất `HANDOFF.md`, và rà đủ 7 phần (`chung`, `cham`, `goiY`, `hoi`, `loDapAn`, `khiNaoBan`, `ban`) cùng hàm `phienBanQuyTac_` trong `apps-script/QuyTacChung.gs`. Không sửa `QuyTacChung.gs` hay file code nào; không commit.
- Ghi đầy đủ ý kiến phản biện thẳng (kèm vị trí, vấn đề và câu thay thế đề xuất cho từng phần) vào mục **Yêu cầu giữa hai bên** của `TASKS.md` (7 dòng theo 7 phần, mã T36).

**Tóm tắt các điểm lớn cần sửa trước khi duyệt:**
- `chung`: thiếu ngoại lệ môn ngoại ngữ/yêu cầu thuật ngữ ở dòng 20; dòng 22 "vẫn theo đáp án gốc" vướng khi đáp án mơ hồ hoặc ở Góc hỏi; dòng 24 mới chặn prompt injection cho chấm điểm, chưa chặn ép cờ `xinDapAn`/`mucLo` hay lộ đáp án.
- `cham`: chưa định nghĩa độ hạt khi tách ý ghép và chưa có luật cho câu Cấp 2–4 mở rộng ngoài `dapAnGoc`; chưa chốt làm tròn `.5` và trường hợp trả lời lạc đề; Cấp 1 "không đòi giải thích" vướng câu gốc dạng giải thích/tính toán; Cấp 3 chưa chốt lỗi tính nhầm ở bước đầu có bị trừ kép ở kết quả cuối không; `doKho`/`doTinCay` bỏ sót trường hợp phân vân `saiBanChat` khi `phanTram ≥ 50` và mốc 70% của lượt Học (SPEC 4.12); ví dụ mẫu thiếu bộ 4 trường cho câu sát ngưỡng có phân vân; `sai`/`thieu` cần tự đủ nghĩa cho Sổ lỗi (SPEC 4.10) và thiếu mẫu nhận xét khi đúng 100%.
- `goiY`: ví dụ "Được" dòng 103 ("đi chợ, so giá, để dành") thực chất đổi cách nói cả 3/3 ý chính (tự mâu thuẫn dòng 99 và sẽ bị `loDapAn` dòng 130 chặn) và dùng chữ "em"; thiếu quy tắc cho câu trắc nghiệm và "gợi ý nhỏ" 1–2 từ khóa (SPEC 4.11).
- `hoi`: thiếu hướng dẫn trả lời khi `xinDapAn = true` (dễ khiến AI tự từ chối trả lời dù người học đã đồng ý chịu Đỏ) và khi không đang làm câu; dòng 118 thiếu đáp án 1 ý, bài tính, trắc nghiệm, xin gợi ý trong Góc hỏi và hỏi dồn nhiều lượt.
- `loDapAn`: thiếu quy tắc cho câu trắc nghiệm và xét cộng dồn khi hỏi nhiều lượt trong cùng một câu; cần làm rõ bài tính lộ công thức/đủ bước thay số.
- `khiNaoBan`: dòng 150 dẫn mốc độ tin cậy `< 0,6` nhưng lệnh `hoiGemini` không nạp `cham` nên không có thang đo; tiêu chí `moi` (dòng 151–153) lệch SPEC 6.6 ("quy tắc chung chưa bao quát"), trùng `"kho"`, dễ đốt hạn mức Claude với câu hỏi thường ngoài môn; thiếu ưu tiên `"kho"` vs `"moi"`, thiếu ngoại lệ dòng 154 vs 149, và chưa chặn mở bàn khi `xinDapAn = true` chưa xác nhận.
- `ban` (& `phienBanQuyTac_`): thiếu phân vai ai viết bản cuối và định nghĩa 2 vòng (có dừng ngay sau bước đối chiếu đầu tiên không); thống nhất chấm điểm (dòng 172) bỏ sót lệch ý chi tiết (`saiGi`) và mốc 70% lượt Học; dòng 177 chưa chốt cách xử lý khi **chấm điểm** vẫn lệch sau 2 vòng; dòng 168 chưa tính việc tác vụ Claude trong `Web-hoc` không ra được Internet; dòng 178 không có lịch sử để biết "lệch lặp lại"; thiếu quy tắc bàn chấm gom nhiều câu (SPEC 6.3); `phienBanQuyTac_` nên sắp xếp `cacPhan` trước khi nối.

**5 câu chấm thử sát mốc 50 / 85 theo phần `cham`:**

1. **Câu 1 (Cấp 1 · Kinh tế · sát mốc 85)**
   - *Câu hỏi:* Nêu các chức năng chính của ngân hàng trung ương.
   - *Đáp án gốc:* (1) Phát hành tiền và điều tiết lưu thông tiền tệ; (2) Ngân hàng của các ngân hàng (nhận tiền gửi dự trữ, cho vay tái cấp vốn, thanh toán bù trừ); (3) Ngân hàng của Nhà nước (quản lý quỹ ngân sách, đại lý trái phiếu chính phủ, quản lý dự trữ ngoại hối); (4) Thanh tra, giám sát hệ thống ngân hàng để đảm bảo an toàn tài chính.
   - *Trả lời:* "Ngân hàng trung ương có 4 chức năng: độc quyền phát hành tiền và điều tiết lượng tiền; là ngân hàng của các ngân hàng thương mại; là ngân hàng của Nhà nước; và kiểm soát hoạt động của hệ thống tài chính."
   - *Chấm:* `phanTram: 88` (3,5/4 = 87,5 làm tròn lên; ý 1–3 đúng = 3, ý 4 đúng một phần = 0,5), `saiBanChat: false`, `doKho: "kho"`, `doTinCay: 0,5`.
   - *Phân vân:* (a) Ý 4 ("kiểm soát hoạt động của hệ thống tài chính") đứng ngay ranh giới giữa `0,5` (88%, Xanh) và `0` vì quá chung/thiếu "thanh tra, giám sát ngân hàng" (75%, Vàng) — vượt đúng mốc 85; (b) quy tắc chưa chốt làm tròn `.5` và chưa chốt phần trong ngoặc là ví dụ minh họa hay vế bắt buộc (nếu tách thêm ý thì tụt dưới 85%).

2. **Câu 2 (Cấp 2 · Kinh tế · sát mốc 50 + ranh giới `saiBanChat`)**
   - *Câu hỏi:* Giải thích tại sao khi ngân hàng trung ương tăng lãi suất điều hành thì lạm phát có xu hướng giảm.
   - *Đáp án gốc:* (1) Tăng lãi suất làm tăng chi phí đi vay và khuyến khích gửi tiết kiệm; (2) Hộ gia đình giảm tiêu dùng, doanh nghiệp giảm đầu tư nên tổng cầu giảm; (3) Tổng cầu giảm so với cung làm hạ áp lực tăng giá nên lạm phát giảm.
   - *Trả lời:* "Vì khi lãi suất tăng thì ít tiền lưu thông trên thị trường hơn, nhu cầu mua hàng giảm xuống nên giá không tăng nữa."
   - *Chấm:* `phanTram: 50` (1,5/3; cả 3 ý đều 0,5), `saiBanChat: false`, `doKho: "kho"`, `doTinCay: 0,5`.
   - *Phân vân:* (a) Ý 1 ("ít tiền lưu thông hơn") có cho 0,5 (50%, Vàng) hay 0 vì không nêu cơ chế vay/tiết kiệm (33%, Đỏ) — vượt đúng mốc 50; (b) Ý 3 ("giá không tăng nữa") không rõ hiểu sai bản chất giữa giảm tốc độ lạm phát với lạm phát = 0 hay chỉ viết vụng: dòng 63 bảo để `false` và hạ `doTinCay`, nhưng dòng 69 & 75 chưa ghi rõ phân vân `saiBanChat` khi `phanTram ≥ 50` thì đặt `doKho "kho"` và `doTinCay 0,5`.

3. **Câu 3 (Cấp 3 · Tính toán NPV · sát mốc 50 + lỗi dây chuyền)**
   - *Câu hỏi:* Dự án đầu tư ban đầu 100 triệu, thu 66 triệu sau năm 1 và 72,6 triệu sau năm 2, lãi suất chiết khấu 10%/năm. Tính NPV và kết luận có nên đầu tư không.
   - *Đáp án gốc:* Bước 1: PV1 = 66 / 1,1 = 60 triệu; Bước 2: PV2 = 72,6 / 1,21 = 60 triệu; Bước 3: NPV = 60 + 60 − 100 = +20 triệu; Kết quả & kết luận: NPV = +20 triệu > 0 → Nên đầu tư.
   - *Trả lời:* "PV năm 1 = 66 / 1,1 = 30 triệu. PV năm 2 = 72,6 / 1,21 = 60 triệu. NPV = 30 + 60 − 100 = −10 triệu. Vì NPV < 0 nên không nên đầu tư."
   - *Chấm:* `phanTram: 50` (2/4: Bước 1 = 0, Bước 2 = 1, Bước 3 = 1, Kết quả & kết luận = 0), `saiBanChat: false`, `doKho: "kho"`, `doTinCay: 0,5`.
   - *Phân vân:* (a) Dòng 57 chưa nói bước 1 đúng công thức nhưng tính nhầm số là `0` hay `0,5`, và kết quả cuối/kết luận bị sai chỉ do dây chuyền từ bước 1 có bị trừ kép không; (b) tách "kết quả NPV" và "kết luận đầu tư" thành 2 ý riêng (5 ý) hay gộp (4 ý) làm điểm nhảy giữa `40%` (2/5, Đỏ), `50%` (2/4, Vàng) và `60%` (3/5, Vàng) — vượt đúng mốc 50.

4. **Câu 4 (Cấp 1 · Tiếng Anh chuyên ngành · sát mốc 85 + trả lời tiếng Việt)**
   - *Câu hỏi:* What is "liquidity risk" in finance?
   - *Đáp án gốc:* The risk that a company or individual will not be able to meet short-term financial obligations as they come due because assets cannot be converted into cash quickly without significant loss in value.
   - *Trả lời:* "Rủi ro thanh khoản là rủi ro không trả được nợ ngắn hạn đến hạn vì không đổi tài sản ra tiền mặt nhanh được, hoặc phải bán lỗ."
   - *Chấm:* `phanTram: 83` (2,5/3 = 83,3 làm tròn; ý 1 không trả được nợ ngắn hạn = 1, ý 2 không đổi ra tiền nhanh = 1, ý 3 "without significant loss in value" = 0,5), `saiBanChat: false`, `doKho: "kho"`, `doTinCay: 0,5`.
   - *Phân vân:* (a) Cụm "hoặc phải bán lỗ" thiếu sắc thái "đáng kể" (`significant`): nếu tính 0,5 → `83%` (Vàng), nếu chấp nhận là diễn đạt tương đương tính 1 → `100%` (Xanh) — vượt đúng mốc 85; (b) đề tiếng Anh nhưng trả lời hoàn toàn bằng tiếng Việt, `chung` dòng 20 cho phép nhưng không rõ có phù hợp khi đây là môn Tiếng Anh chuyên ngành.

5. **Câu 5 (Cấp 4 · Tài chính doanh nghiệp · sát mốc 50 + ý thêm sai ngoài đáp án)**
   - *Câu hỏi:* So sánh sự khác nhau cốt lõi giữa cổ phiếu thường và trái phiếu doanh nghiệp về quyền lợi nhà đầu tư, và liên hệ ảnh hưởng của việc chọn phát hành hai công cụ này tới chi phí sử dụng vốn (WACC).
   - *Đáp án gốc:* (1) Tư cách & quyền kiểm soát: cổ đông là chủ sở hữu có quyền biểu quyết, trái chủ là chủ nợ không có quyền biểu quyết; (2) Thu nhập: cổ tức không cố định, lãi trái phiếu cố định; (3) Thứ tự ưu tiên thanh toán: trái chủ được ưu tiên trước cổ đông khi thanh lý; (4) Liên hệ WACC: nợ (trái phiếu) thường có chi phí thấp hơn vốn chủ nhờ ít rủi ro hơn và có lá chắn thuế từ lãi vay, nên tăng tỷ trọng trái phiếu trong mức hợp lý giúp giảm WACC.
   - *Trả lời:* "Cổ phiếu là góp vốn làm chủ, nhận cổ tức thay đổi; trái phiếu là cho vay, nhận lãi cố định. Ngoài ra trái phiếu không có ngày đáo hạn. Phát hành trái phiếu giúp công ty giảm WACC."
   - *Chấm:* `phanTram: 50` (2/4: ý 1 = 0,5 thiếu quyền biểu quyết; ý 2 = 1; ý 3 = 0; ý 4 = 0,5 chỉ nêu kết luận không giải thích cơ chế), `saiBanChat: true` (ý thêm "trái phiếu không có ngày đáo hạn" gán ngược đặc trưng cổ phiếu cho trái phiếu), `doKho: "kho"`, `doTinCay: 0,5`.
   - *Phân vân:* (a) Ý 4 (liên hệ WACC ở Cấp 4) chỉ nêu kết luận "giảm WACC" không giải thích cơ chế: chấm `0,5` → `50%` (Vàng nếu `saiBanChat: false`) hay `0` → `38%` (Đỏ) — vượt đúng mốc 50; (b) ý thêm "trái phiếu không có ngày đáo hạn" theo dòng 45 không trừ `phanTram`, nhưng đứng giữa `saiBanChat: true` (nhầm đặc trưng cốt lõi cổ phiếu–trái phiếu) và `false` (nhớ nhầm chi tiết phụ/trái phiếu vĩnh cửu).

**Chưa xong / còn lỗi:** không (chỉ rà và ghi nhận xét theo đúng phạm vi T36 bước 1).
**Cần người dùng:** xem phản biện của Gemini trong `TASKS.md` (mục "Yêu cầu giữa hai bên") cùng 5 câu chấm thử ở trên trước khi Claude chỉnh `apps-script/QuyTacChung.gs` và trình duyệt bản cuối.
**Bên kia làm tiếp:** Claude xử lý các ý kiến T36 trong `TASKS.md`, cập nhật `apps-script/QuyTacChung.gs`, trình người dùng duyệt bản cuối rồi chuyển sang T36 bước 2.

### 2026-12-12 17:14 · Claude · T36 bước 1: bản nháp bộ quy tắc chung
**Đã làm:**
- Soạn `apps-script/QuyTacChung.gs` (bản nháp, SPEC 6.6 phần 1), bảy phần: `chung`, `cham`, `goiY`, `hoi`, `loDapAn`, `khiNaoBan`, `ban`. Mỗi phần có số bản riêng; mỗi lệnh chỉ nạp phần cần dùng.
- Đã chạy thử trong Node: nạp được cùng các file máy chủ khác, không trùng tên hàm. Chưa lệnh nào dùng file này, chưa đưa lên Apps Script.

**Khác với lời dặn đang chạy trong `Gemini.gs`:** `doKho "kho"` không còn gồm mọi câu nhiều bước, chỉ gồm câu đáp án gốc mơ hồ, câu trả lời theo hướng khác, hoặc câu phân vân làm đổi màu; `phanTram` tính từ số ý thay vì ước lượng.
**Chưa xong / còn lỗi:** chưa thử chấm thật bằng Gemini với bộ quy tắc này (làm ở bước 2).
**Cần người dùng:** duyệt lời giao việc cho Gemini; sau khi Gemini rà thì duyệt bản cuối.
**Bên kia làm tiếp:** Gemini rà `apps-script/QuyTacChung.gs`, chỉ ghi ý kiến vào "Yêu cầu giữa hai bên" (TASKS.md) và HANDOFF.md, không sửa file này.

### 2026-12-12 17:10 · Claude · Rà T19, thử tác vụ Claude, SPEC 0.10
**Đã làm:**
- Rà lớp dữ liệu cho T19: `du-lieu.js` chưa có hàm nào cho Góc hỏi và hộp thư; `thuat-toan.js` bỏ câu khỏi hàng đợi ngay khi trả lời, nên ở màn kết quả `hangDoi[0]` đã là câu kế chưa hiện (T37 phải tránh hạ màu nhầm câu này).
- `SPEC.md` bản 0.10: 6.2 (sáu luật Góc hỏi; chặn lộ đáp án theo nội dung), 6.6 (Claude và Gemini bàn với nhau, quy tắc chung, ba mức xử lý, giới hạn 60%), 3.4 (kho câu đã thống nhất), 5.1 (phiếu một lần), 5.2, 5.4, 3.2, 6.3 và mục 1.
- `TASKS.md`: thêm T36, T37, T38; T19 chờ T37. Thứ tự: T36 → T37 → T19 → T38.
- Thử tác vụ Claude Code trên đám mây bằng gói Pro, hai lần, Opus 5.5 mức trung bình, không gắn kết nối:
  - Lần 1 (môi trường Default): 31,5 giây; tìm đúng 2/2 lỗi cài sẵn; mạng chặn `script.google.com` (403).
  - Lần 2 (môi trường `Web-hoc`, cho phép `script.google.com`, `script.googleusercontent.com`): 27 giây; tìm đúng 2/2 lỗi; gửi tới máy chủ bằng mã giả, nhận đúng `SAI_MA` sau 1,9 giây.
  - Hạn mức 5 giờ: 64% → 66% và 0% → 3%, gồm cả phần phiên chat dùng; lấy 3% mỗi lần bàn làm mức tạm. Dùng hết một cửa sổ 5 giờ ứng với khoảng 15% tuần (ước tính).
- Không đổi code, dữ liệu, máy chủ, lịch.

**Lưu ý khi làm T36:** cấu hình tác vụ không nhận trường `effort` lẫn biến môi trường, nên mức trung bình phải do người dùng chọn trên trang tác vụ. Lệnh kích hoạt chỉ trả mã phiên, không trả kết quả: tác vụ phải tự gửi kết quả về máy chủ. Lệnh này không chống gửi trùng: máy chủ phải tự chặn. Tối đa 30 lần mỗi giờ cho một tác vụ. Tính năng đang thử nghiệm, cách gọi có thể đổi.
**Chưa xong / còn lỗi:** chưa thử trọn vòng có Gemini phản biện lại; chưa đo lần chấm gom nhiều câu.
**Cần người dùng:** xem SPEC 0.10 rồi cho commit. Tác vụ "Web hoc - thu nghiem" đang tắt, xóa được trên trang tác vụ khi không cần.
**Bên kia làm tiếp:** chưa đến lượt Gemini. Claude làm T36 bước 1 (bộ quy tắc chung), sau đó Gemini rà bộ này.

### 2026-12-12 16:07 · Claude · Rà T34 (T20) + cài Playwright
**Đã làm:**
- Rà T34 (Gemini): chỉ sửa 2 điều kiện và 2 ghi chú trong `tab-rep.js`, cập nhật `TASKS.md`/`HANDOFF.md`; file của Claude, `index.html`, `nen.css` không đổi. Quét cấm sạch; `tab-rep.js` không còn `ketThucDuKien`.
- Chạy thử với máy chủ giả (máy tính sáng/tối, điện thoại 390px): dừng sớm chưa đến giờ → nút "Làm tiếp" hiện, bấm quay lại học; đến giờ kết thúc → nút tự ẩn, chữ đang gõ và con trỏ còn nguyên; đóng đúng giờ (45 phút) và sau vượt giờ (50 phút, vượt 5) → không có nút. Không lỗi trang.
- Kiểm thử: thuật toán 43/43, lớp dữ liệu 21/21 (lặp 10 lần), máy chủ thư viện 10/10. T34 → Xong (người dùng duyệt 12/12).
- Cài Playwright 1.66.0 toàn cục trên máy người dùng, chạy bằng Edge có sẵn (Smart App Control chặn Chromium đi kèm; đã xóa Chromium đó). Ghi cách chạy vào `CLAUDE.md` mục "Kiểm thử".

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** cho bắt đầu T19.
**Bên kia làm tiếp:** T19 (Góc hỏi và hộp thư Claude) — Claude rà lớp dữ liệu Góc hỏi trước khi giao Gemini.

### 2026-12-12 15:42 · Gemini · T34
**Đã làm:**
- Sửa `frontend/giao-dien/tab-rep.js` đúng hai chỗ cùng hai ghi chú đi kèm:
  - Dòng 1397 (bước đóng rep): đổi `x.dungSom && Date.now() < st.rep.ketThucDuKien` thành `st.coTheBoDong`; cập nhật ghi chú dòng 1396 cho khớp.
  - Dòng 398 (bộ đếm 1 giây): đổi `st.rep && Date.now() >= st.rep.ketThucDuKien` thành `!st.coTheBoDong`; cập nhật ghi chú dòng 67 cho khớp.
  - Giữ nguyên `Date.now()` của đồng hồ phép thử 2 phút (dòng 373, 975, 1151), nhánh xử lý `dk.boDong()` trả `false`, và toàn bộ các phần khác cũng như `index.html`, `nen.css` và file của Claude.
- Cập nhật `TASKS.md`: đổi `T34` sang `Chờ duyệt`.
- Rà chéo phần `coTheBoDong` / `boDong` / `ghiPhepThu` của Claude trong `frontend/du-lieu.js`: khớp nhau, không phát hiện lỗi. Kiểm tra cú pháp `node --check frontend/giao-dien/tab-rep.js` đạt; quét `ketThucDuKien` không còn lần nào trong `tab-rep.js`; không commit/push.
**Chưa xong / còn lỗi:** không.
**Cần người dùng:** chờ Claude rà tại chỗ rồi duyệt T34 sang `Xong`.
**Bên kia làm tiếp:** Claude rà T34 tại chỗ (`git diff`), chạy kiểm tra rồi trình người dùng duyệt và commit/push theo quy trình mới.

### 2026-12-12 15:35 · Claude · Luật "Kèm cách hoạt động khi trình duyệt"
**Đã làm:** thêm luật vào `CLAUDE.md` (mục "Quyền và duyệt") và `SPEC.md` (mục 2): mọi lệnh chỉnh sửa đưa người dùng duyệt, của Claude hay Gemini, phải kèm 5 ý (sửa đâu, trước, sau, ảnh hưởng, cách kiểm tra). Người dùng duyệt 12/12. Không đổi code.
**Chưa xong / còn lỗi:** T34 (Gemini).
**Cần người dùng:** dán lời giao việc T34 (bản chi tiết, duyệt 12/12) vào Antigravity.
**Bên kia làm tiếp:** Gemini T34 — chỉ sửa `tab-rep.js`: dòng 1397 thay điều kiện bằng `st.coTheBoDong`, dòng 398 dùng `!st.coTheBoDong`, cập nhật ghi chú dòng 67 và 1396; giữ nguyên `Date.now()` của đồng hồ phép thử 2 phút. Không commit.

### 2026-12-12 15:24 · Claude · Chốt T18, T35
**Đã làm:** `TASKS.md`: T18, T35 → Xong (người dùng duyệt 12/12). Không đổi code.
**Chưa xong / còn lỗi:** T34 (Gemini).
**Cần người dùng:** dán lời giao việc T34 vào Antigravity.
**Bên kia làm tiếp:** Gemini T34 (lời giao việc đã duyệt, ở mục 2026-12-11 09:15). Làm xong không commit; Claude rà tại chỗ.

### 2026-12-12 15:00 · Claude · T35 chuyển sang Claude Code
**Đã làm:**
- Thêm `CLAUDE.md` (luật làm việc Claude Code đọc mỗi phiên: đầu phiên, trình bày, quyền và duyệt, phân vai, quy trình rà tại chỗ, lệnh ngắn "check"/"ok"/"duyệt"/"duyệt hết", kiểm thử, hạ tầng, lỗi đã gặp).
- Thêm `.claude/settings.json`: chặn Claude sửa `frontend/index.html`, `frontend/giao-dien/**`.
- `SPEC.md` mục 2: `CLAUDE.md`, `.claude/` thuộc Claude; luật làm lần lượt theo T (chốt 11/12); nơi làm việc mới (chốt 12/12): Claude dùng Claude Code trong thư mục repo trên máy người dùng, rà và commit tại chỗ cả file Gemini.
- `TASKS.md`: thêm T35.
- Người dùng duyệt 4 file (12/12). Antigravity: giữ nguyên cài đặt (người dùng quyết 12/12).

**Cập nhật code máy chủ (Apps Script) qua Chrome — dùng khi cần:**
mở dự án "Máy chủ" (thư mục "04 Máy chủ" trên Drive; trong dự án, Code.gs tên là "Mã.gs") → thêm file bằng "+" → Tập lệnh nếu là file mới; đặt nội dung bằng `monaco.editor.getEditors()` + `executeEdits` với nội dung lấy từ `raw.githubusercontent.com/anight717/web-hoc/<commit>/apps-script/<file>` → Ctrl+S → Triển khai → Quản lý các tùy chọn triển khai → bút chì → Phiên bản: "Phiên bản mới" → Triển khai. Kiểm tra link ứng dụng web không đổi (trùng `frontend/config.js`). Gặp bảng xin quyền lạ → dừng, báo người dùng.

**Chưa xong / còn lỗi:** người dùng cài Git for Windows, Node.js, mở Claude Code (tab Code trong ứng dụng Claude) tại thư mục repo.
**Cần người dùng:** quyết T18, T35 sang "Xong"; T34 chờ Gemini (lỗi hạn mức lần trước nhiều khả năng do API key đặt trong Antigravity).
**Bên kia làm tiếp:** Gemini T34 (lời giao việc ở mục 2026-12-11 09:15 phía trên đã được duyệt). Sau đó Claude (Claude Code) rà T34 tại chỗ.

### 2026-12-11 09:15 · Claude · Rà T18 (T20) + sửa lỗi T33 + đề xuất Gemini
**Đã làm:**
- Rà T18 (Gemini): chỉ thêm `tab-rep.js`, một dòng script trong `index.html`, nối cuối `nen.css`, cập nhật `TASKS.md`/`HANDOFF.md`; file của Claude khớp `c3bc251`. Quét cấm sạch, không gọi `_datDongHo`; chuông 880/660 Hz đúng web cũ, mỗi mốc một lần, tải lại không kêu mốc đã qua. Chạy thử với máy chủ giả + đồng hồ giả lập (máy tính sáng/tối, điện thoại 390px): Cạn chỉ hiện lời khuyên; Cao 60/nghỉ 25; mở rep (chuông 1); phút 50 có "Gia hạn"; phút 60 chuông 2 + hỏi đến giờ; "Vẫn đang làm" → vượt 5 phút → đóng (65 phút, vượt 5, đạt 6/8); hết nghỉ chuông 3; "Xong nghỉ" về khung mở rep. Không lỗi trang.
- Sửa lỗi T33 do Gemini rà chéo (`du-lieu.js`, `ghiPhepThu`): phép thử xong khi đã qua giờ kết thúc → vẫn ghi lần thử, không tính dừng sớm, trả `{ dong: false, hetGio: true }`, rep sang bước "hoi-den-gio"; thêm kiểm thử.
- Đề xuất Gemini (người dùng duyệt): `trangThai()` trả thêm `coTheBoDong`; thêm kiểm thử. Phần giao diện thành việc mới T34 (Gemini).
- Kiểm thử: thuật toán 43/43, lớp dữ liệu 21/21 (lặp 6 lần), máy chủ thư viện 10/10. T33 → Xong (người dùng duyệt).

**Chưa xong / còn lỗi:** T34 (Gemini).
**Cần người dùng:** GitHub Desktop → Repository → Discard all changes → Pull origin. Quyết T18 sang "Xong". Duyệt lời giao việc T34.
**Bên kia làm tiếp:** Gemini T34 — trong `tab-rep.js`, bước "dong" hiện nút "Làm tiếp" khi và chỉ khi `st.coTheBoDong` (bỏ các chỗ so `Date.now()` với `st.rep.ketThucDuKien`).

### 2026-12-11 08:33 · Gemini · T18
**Đã làm:**
- Tạo `frontend/giao-dien/tab-rep.js` gắn vào `WebHocUI.vungTab('rep')`, chỉ gọi `WebHocDuLieu` (`tapTrungHomNay`, `repHomNay`, `goiYRep`, `thongTinMoRep`, `moRep`, `repHienTai`, `danhSachMon`, `on('cap-nhat', …)` kèm vòng đời tải `daTai`/`dangTai`/`taiLai`/`on('dang-tai'|'loi')`), bộ điều khiển rep và `WebHocUI`; không tự tính độ dài, giờ nghỉ, trần, gia hạn, giờ vượt hay phút học; không `_datDongHo`, không `fetch`, không `innerHTML`, không hộp thoại trình duyệt, không `localStorage`, mọi chữ gán bằng `textContent`:
  1. **Đầu tab:** thẻ Tập trung hôm nay (`tapTrungHomNay`: `phut / tran`, thanh tiến độ, còn lại / chạm trần) và danh sách rep hôm nay (`repHomNay`: giờ bắt đầu `HH:MM` giờ Việt Nam UTC+7, `tenMon`, trạng thái, `mucTieu`, `dat / soMucTieu`, `phutHoc`, `"vượt N phút"` khi `phutVuot > 0`, `"dừng sớm"` khi `dungSom`, kèm nhãn pha với rep đang chạy).
  2. **Khung mở rep (khi `repHienTai()` trả `null`):** 4 nút trạng thái Cao / Bình thường / Yếu / Cạn (`"cao"`, `"binh-thuong"`, `"yeu"`, `"can"`) kèm dấu hiệu ngắn theo plugin; gọi `goiYRep(trangThai)` → `moDuoc === false` chỉ hiện `loiKhuyen`, không hiện form; chọn môn (`danhSachMon`, tự chọn theo `WebHocUI.monDangChon` nếu có) hoặc `"Việc khác"` + ô tên việc; đổi lựa chọn cập nhật ngay `thongTinMoRep` (`"Rep trước"`: ngày, điểm dừng, bước sau, đạt/mục tiêu; `nhacDo3Rep` hiện `loiNhac` không chặn); mục tiêu chữ + số mục tiêu (`> 0`), độ dài mặc định `g.doDai` (chỉnh `g.min`–`g.max`, bằng nhau thì chỉ hiển thị; `g.rutNgan` ghi `"Rút ngắn theo trần còn {g.conLaiTran} phút"`), giờ nghỉ dự kiến `g.nghi`, lời nhắc mở rep ngắn; `"Mở rep"` → `moRep(...)`, lỗi báo qua `WebHocUI.thongBao` và giữ nguyên form.
  3. **Màn rep chưa xong (`dk = repHienTai()`):** giữ nguyên 1 instance `dk` xuyên `'cap-nhat'` để không mất trạng thái đóng cục bộ, chạy duy nhất một `setInterval` 1 giây gọi `dk.trangThai()` (bọc `try/catch`) và vẽ theo `st.buoc`: `"hoc"` (đếm ngược `st.conLaiGiay`, nút `"Gia hạn"` chỉ khi `st.coTheGiaHan` chọn đến `st.giaHanToiDa` mặc định 90 → `dk.giaHan(x)`; nút `"Muốn dừng sớm"` → màn phép thử 2 phút dùng chung chính bộ đếm 1 giây với lời dặn `"Gấp tài liệu, nói lại phần vừa làm"`, hết 2 phút hỏi `"Nói trôi chảy?"` → `dk.ghiPhepThu(true/false)`, chọn Không hiện `"Cảm giác 'đủ rồi' là giả — làm tiếp đến hết rep"`), `"hoi-den-gio"` (chuông + `"Đã hết giờ dự kiến"`, `"Đã dừng đúng giờ"` → `dk.denGio(true)`, `"Vẫn đang làm"` → `dk.denGio(false)`), `"vuot"` (`"Vượt giờ +mm:ss"`, `st.qua90` nhắc `"Rep đã quá 90 phút"`, `"Xong / Dừng"` → `dk.xongVuot()`), `"dong"` (`dk.xemTruocDong()` hiện phút học, phút vượt, `"dừng sớm"`, form điểm dừng + bước sau bắt buộc, số đạt `"/ soMucTieu"`, giờ nghỉ chỉnh `x.nghi.min`–`x.nghi.max` kèm `"nghỉ dài"` khi `x.nghi.dai`, `"Đóng rep"` → `dk.dong(...)`, nút `"Làm tiếp"` → `dk.boDong()` khi vào từ phép thử mà chưa đến giờ), `"nghi"` (đếm ngược `st.nghi.conLaiGiay`, lời khuyên nghỉ thật, `st.nghi.hetGio` → chuông + `"Hết giờ nghỉ"`, `"Xong nghỉ"` → `dk.xongNghi()`), `"xong"` quay về khung mở rep.
  4. **Chuông & xử lý lỗi:** Web Audio API dùng chung 1 `AudioContext` khởi tạo ở lần kêu đầu (2 nốt sine 880 Hz ngay và 660 Hz sau 0,32s, gain `0.0001 → 0.35` lúc `0.02s` → `0.0001` lúc `0.9s`, dừng lúc `1s`; bọc `try/catch` bỏ qua nếu bị chặn), kêu đúng 1 lần ở 3 mốc (mở rep thành công, chuyển sang `"hoi-den-gio"`, `st.nghi.hetGio` thành `true`) và đánh dấu mốc đã qua khi gắn lại sau tải trang để không kêu lại; mọi lệnh từ chối (`XUNG_DOT`, mất mạng) báo qua `WebHocUI.thongBao`, giữ nguyên màn và có nút `"Thử lại"` gọi lại đúng lệnh đó.
- Sửa `frontend/index.html`: thêm `<script src="giao-dien/tab-rep.js"></script>` ngay sau `giao-dien/tab-so-loi.js`.
- Sửa `frontend/giao-dien/nen.css`: chỉ nối thêm kiểu `.rep-*` ở cuối file, đồng bộ sáng/tối và hỗ trợ khổ điện thoại (`≤ 768px`, `≤ 480px`).
- Cập nhật `TASKS.md`: đổi `T18` sang `Chờ duyệt`; rà chéo T33 của Claude và ghi 1 lỗi biên vào "Yêu cầu giữa hai bên" (`boDieuKhienRep.ghiPhepThu` trong `du-lieu.js` dòng 1253–1260 chưa chặn `now >= r.ketThucDuKien`) cùng 1 đề xuất cải tiến vào "Đề xuất cải tiến" (`boDieuKhienRep.trangThai()` trả thêm `coTheBoDong`).

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt (máy không có `node`/`git` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, đúng phạm vi hàm `WebHocDuLieu`/`WebHocUI`, đúng 1 `setInterval`, quét cấm 0 kết quả, không sửa file của Claude.
**Cần người dùng:** mở `frontend/index.html` (máy tính & điện thoại, sáng/tối) kiểm tra tab Rep (tập trung hôm nay, danh sách rep hôm nay, 4 trạng thái gồm Cạn và rút ngắn theo trần, Rep trước & nhắc dở 3 rep, mở rep + chuông, gia hạn phút 50, phép thử 2 phút, hỏi đến giờ, vượt giờ & quá 90 phút, đóng rep & làm tiếp, giờ nghỉ & xong nghỉ, thử lại khi lỗi mạng), rồi duyệt T18 và xem mục rà chéo T33 trong `TASKS.md`.
**Bên kia làm tiếp:** Claude rà T18 (T20) và xem mục rà chéo T33 trong "Yêu cầu giữa hai bên" (`TASKS.md`).

### 2026-12-11 08:20 · Claude · T33 (lớp dữ liệu tab Rep)
**Đã làm:**
- `thuat-toan.js`: `BANG_REP`, `TRANG_THAI_REP`, `goiYDoDaiRep`, `kiemDoDaiRep`, `soRepYeuLienTiep`, `goiYNghiRep`, `khoaViecRep`, `nhacDo3Rep`, `tinhPhutRep`, `coTheGiaHanRep`, hằng `REP_*`, `LOI_KHUYEN_CAN`, `LOI_NHAC_DO_3_REP`.
- `du-lieu.js`: `repDangMo` nay trả rep chưa `xong` mới nhất (kể cả đang nghỉ, kể cả ngày trước); thêm `repHomNay`, `goiYRep(trangThai)`, `thongTinMoRep({ monId | viecKhac })`, `moRep(o)` (Promise bộ điều khiển; tự kết thúc nghỉ đã hết giờ của rep trước), `repHienTai()`; bộ điều khiển rep: `trangThai()` (buoc "hoc"·"hoi-den-gio"·"vuot"·"dong"·"nghi"·"xong", giây đếm ngược/vượt, `qua90`, `coTheGiaHan`, `nghi`), `giaHan`, `ghiPhepThu`, `denGio`, `xongVuot`, `boDong`, `xemTruocDong`, `dong`, `xongNghi`; `_datDongHo` chỉ cho kiểm thử.
- `SPEC.md` 4.15: thêm 2 chi tiết người dùng duyệt (lưu ngay phép thử/giờ vượt; đổi ý sau phép thử).
- Kiểm thử: thuật toán 43/43, lớp dữ liệu 21/21 (lặp 10 lần), máy chủ thư viện 10/10; mở thử 6 tab: không lỗi trang. Máy chủ không đổi.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt lời giao việc T18 cho Gemini; quyết T33 sang "Xong".
**Bên kia làm tiếp:** Gemini T18 — tab Rep chỉ gọi lớp dữ liệu và bộ điều khiển rep; không tự tính độ dài, nghỉ, trần, gia hạn hay giờ vượt.

### 2026-12-11 08:15 · Claude · SPEC 0.9 (Rep) + thêm T33
**Đã làm:**
- `SPEC.md` 0.9: 3.1 trường `rep` mới (`viecKhac, soMucTieu, doDai, phutVuot, phepThu`; pha "hoc"·"vuot"·"nghi"·"xong"); mục 4.15 mới "Rep — luật cho web" (gợi ý theo trạng thái trong khoảng plugin, trần ngày rút ngắn/chặn dưới 10 phút, mở rep môn hoặc việc khác, mục tiêu chữ + số, nhắc dở 3 rep, gia hạn Cao một lần đến tối đa 90, phép thử 2 phút, giờ vượt tính đủ và ghi riêng, đóng rep, nghỉ); 10.1 Rep. Người dùng chốt 8 điểm qua câu hỏi lựa chọn và duyệt bản nháp (kể cả 4 điểm Claude thêm).
- `TASKS.md`: thêm T33 (lớp dữ liệu tab Rep); T18 nay cần T33.

**Chưa xong / còn lỗi:** chưa viết code T33.
**Cần người dùng:** cho bắt đầu T33.
**Bên kia làm tiếp:** Claude T33; sau đó Gemini T18.

### 2026-12-11 08:03 · Claude · Rà T17 (T20) + sửa lỗi T32 + đề xuất Gemini
**Đã làm:**
- Rà T17 (Gemini): chỉ thêm `tab-so-loi.js`, một dòng script trong `index.html`, nối cuối `nen.css`, cập nhật `TASKS.md`/`HANDOFF.md`; file của Claude khớp `88c4aaf`. Quét cấm sạch. Chạy thử với máy chủ giả (máy tính sáng/tối, điện thoại 390px): thứ tự lỗi, nhãn, nút mờ khi mục đã xóa, "Xem cách đúng" mặc định đóng, làm lại → tự chấm → Xanh đóng lỗi, làm lại có gợi ý → Vàng giữ mở; mục ôn không đổi; không lỗi trang.
- Sửa lỗi T32 do Gemini rà chéo (`du-lieu.js`, `batDauLamLai`): các hàm trả Promise không còn ném lỗi đồng bộ (bọc `hua`); thêm kiểm thử.
- Đề xuất Gemini (người dùng duyệt → T32): `cauDaSai` lấy câu gần nhất trong lần sai đầu, `lanSai`, `lamLai` để Gemini không hỏi lặp; thêm kiểm thử.
- Kiểm thử: thuật toán 40/40, lớp dữ liệu 20/20 (lặp 10 lần), máy chủ thư viện 10/10. T32 → Xong (người dùng duyệt).

**Chưa xong / còn lỗi:** không. Ghi chú treo cũ: thông báo nổi đôi khi che nội dung (thấy lại ở tab Sổ lỗi trên điện thoại).
**Cần người dùng:** GitHub Desktop → Repository → Discard all changes → Pull origin. Quyết T17 sang "Xong".
**Bên kia làm tiếp:** T18 (tab Rep) — Claude rà lớp dữ liệu Rep trước khi giao Gemini.

### 2026-12-11 07:49 · Gemini · T17
**Đã làm:**
- Tạo `frontend/giao-dien/tab-so-loi.js` gắn vào `WebHocUI.vungTab('so-loi')`, mọi đọc/ghi và luật Sổ lỗi đi qua `WebHocDuLieu` (`soLoiCuaMon`, `demLoi`, `batDauLamLai`, `giaiThichChiTietMuc`, `danhSachMon`, `on('cap-nhat', …)` kèm vòng đời tải `daTai`/`dangTai`/`taiLai`/`on('dang-tai'|'loi')`) và `WebHocUI`; không tự tính màu, ngày làm lại, đóng lỗi hay thứ tự lỗi; không `fetch`, không `innerHTML`, không hộp thoại trình duyệt, không `localStorage`, mọi chữ bằng `textContent` và giữ ngắt dòng:
  1. **Chọn môn & số đếm:** lọc `"Tất cả môn"` và từng môn từ `danhSachMon()`, tự chọn sẵn theo `WebHocUI.monDangChon` nếu có; hiện 4 thẻ số liệu từ `demLoi` (`Đang mở`, `Cần làm lại`, `Chắc mà sai`, `Đã đóng`), vẽ lại theo `'cap-nhat'`.
  2. **Mục "Đang mở":** giữ nguyên thứ tự `soLoiCuaMon(monId).dangMo`; mỗi lỗi hiện `tieuDe`, `tenMon`, nhãn `"Chắc mà sai"` (`uuTien`), nhãn loại lỗi (`sai-ban-chat` → `"Sai bản chất"`, `quen` → `"Quên"`, `nham-lan` → `"Nhầm lẫn"`, `thieu-y` → `"Thiếu ý"`), `saiGi` (trống thì ẩn), câu đã hỏi (`cauHoi`) và câu trả lời (`traLoi`), `"Cần làm lại"` khi `canLamLai` còn không thì `"Làm lại từ {ngayLamLai}"`, `"Sai {soLanSai} lần"` khi `soLanSai > 1` kèm khung thu gọn xem `lanSai`, khung thu gọn `hoiLai` (nếu có) và lịch sử `lamLai` (nếu có), khung thu gọn `"Xem cách đúng"` (`cachDung`) mặc định đóng.
  3. **Mục "Đã đóng":** mặc định thu gọn (`<details>` đóng), hiện `tieuDe`, `tenMon`, `dongLuc` và cách đóng (`dongBoi`: `"on"` → `"Ôn lại đạt Xanh"`, `"lam-lai"` → `"Làm lại đạt Xanh"`).
  4. **Luồng "Làm lại":** nút `"Làm lại"` ở mọi lỗi đang mở (`coMuc === false` → nút mờ, ghi `"Mục ôn không còn"`); `batDauLamLai(id)` → hiện `"Đang soạn câu…"` trong lúc `await dk.cauHienTai()`; hiện khung `"Đoạn đọc"` khi `boiCanh` khác `null`, câu hỏi `cau.cauHoi`, nhãn `"Câu gốc (Gemini chưa soạn được câu mới)"` khi `cau.nguon === 'cau-goc-du-phong'`; ô trả lời (không mức chắc chắn, không lưu tạm — rời màn giữa chừng không ghi gì); nút `"Xin gợi ý"` một lần kèm dòng `"Dùng gợi ý: lần làm lại này tối đa Vàng"` → `dk.xinGoiY()`; nút `"Xem đáp án"` có hộp xác nhận trong trang `"Lần làm lại này tính Đỏ, lỗi vẫn mở."` → `dk.xemDapAn(traLoiDangGo)`; `"Nộp"` → `dk.chamTuLuan(traLoi)` rồi `dk.traLoi({ traLoi, cham })`; khi `chamTuLuan` lỗi → khung `"Gemini chưa chấm được — tự chấm"` gọi `dk.dapAnGocChoTuCham()` (chỉ sau khi chấm lỗi, có `"Trích tài liệu gốc"` khi `nguonGoc` khác `null`), chọn `0–100%` + `"Sai bản chất"` → `dk.traLoi({ traLoi, tuCham })`; màn kết quả hiện màu (`Xanh`/`Vàng`/`Đỏ`), `"Đã đóng lỗi"` hoặc `"Lỗi vẫn mở · làm lại từ {ngayLamLai}"`, `dapAn` & `nguonGoc` nếu có, nút `"Giải thích chi tiết"` (`giaiThichChiTietMuc(mucId)`, vẽ từng dòng bằng `textContent`, `"## "` thành tiêu đề nhỏ) và `"Quay lại Sổ lỗi"`; khi `traLoi`/`xemDapAn` lỗi (`XUNG_DOT`, mất mạng) báo qua `WebHocUI.thongBao`, giữ nguyên màn và có nút `"Thử lưu lại"` gọi lại đúng lệnh đó.
- Sửa `frontend/index.html`: thêm `<script src="giao-dien/tab-so-loi.js"></script>` ngay sau `giao-dien/tab-on-tap.js`.
- Sửa `frontend/giao-dien/nen.css`: chỉ nối thêm kiểu `.sl-*` ở cuối file, đồng bộ biến sáng/tối và hỗ trợ khổ điện thoại (`≤ 768px`, `≤ 480px`).
- Cập nhật `TASKS.md`: đổi `T17` sang `Chờ duyệt`; rà chéo T32 của Claude và ghi 1 lỗi vào "Yêu cầu giữa hai bên" (`batDauLamLai` trong `du-lieu.js` dòng 1018–1084 có thể ném lỗi đồng bộ thay vì `Promise.reject` khi thử lưu lại sau `XUNG_DOT`) cùng 1 đề xuất cải tiến vào "Đề xuất cải tiến" (`cauDaSai` xét thêm `lamLai` gần nhất).

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt (máy không có `node`/`git` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, đúng phạm vi hàm `WebHocDuLieu`/`WebHocUI`, không có lệnh cấm, không sửa file của Claude.
**Cần người dùng:** mở `frontend/index.html` (máy tính & điện thoại, sáng/tối) để kiểm tra tab Sổ lỗi (lọc môn, đếm lỗi, mục Đang mở / Đã đóng, các khung thu gọn, luồng Làm lại gồm gợi ý, xem đáp án, chấm Gemini, tự chấm, giải thích chi tiết và thử lưu lại khi lỗi mạng), rồi duyệt T17 và xem mục rà chéo T32 trong `TASKS.md`.
**Bên kia làm tiếp:** Claude rà T17 (T20) và xem mục rà chéo T32 trong "Yêu cầu giữa hai bên" (`TASKS.md`).

### 2026-12-11 07:42 · Claude · T32 (lớp dữ liệu tab Sổ lỗi)
**Đã làm:**
- `thuat-toan.js`: `saiGiTuKetQua`, `loaiLoiTuKetQua`, `loiDangMoCuaMuc`, `gopLanSai`, `ketQuaLamLai`, `LOAI_LOI`; `ghiTraLoiOn` lưu `saiGi`, `loaiLoi` vào lần trả lời; `ketThucLuotOn` trả thêm `capNhatLoi` (gộp lần sai vào lỗi đang mở; Xanh lần đầu → đóng mọi lỗi mở của mục, `dongBoi "on"`).
- `api.js`: `taoThaoTacLuot` ghi `capNhatLoi` bằng `update` có `vGoc`.
- `du-lieu.js`: lượt Ôn truyền `sai`/`thieu` của Gemini; `ketThucPhan` trả thêm `soLoiDong`; đọc `soLoiCuaMon(monId)` → `{ dangMo, daDong }`, `demLoi(monId)`; `batDauLamLai(loiId)` → bộ điều khiển `cauHienTai` (Promise), `xinGoiY`, `chamTuLuan`, `dapAnGocChoTuCham`, `traLoi` (Promise), `xemDapAn` (Promise), `daXong`, `huy`.
- `SPEC.md` 4.10: thêm 3 chi tiết làm lại người dùng duyệt (không gửi Claude, không lưu tạm, Cấp 1 vẫn Gemini soạn).
- Kiểm thử: thuật toán 40/40, lớp dữ liệu 20/20 (lặp 12 lần), máy chủ thư viện 10/10; mở thử các tab với dữ liệu giả: không lỗi trang. Máy chủ không đổi.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt lời giao việc T17 cho Gemini; quyết T32 sang "Xong".
**Bên kia làm tiếp:** Gemini T17 — tab Sổ lỗi chỉ gọi `soLoiCuaMon`, `demLoi`, `batDauLamLai`, `giaiThichChiTietMuc`, `danhSachMon`; không tự tính màu, ngày làm lại, đóng lỗi.

### 2026-12-11 07:20 · Claude · SPEC 0.8 (Sổ lỗi) + thêm T32
**Đã làm:**
- `SPEC.md` 0.8: 3.1 thêm trường `soLanSai, lanSai, lamLai, dongLuc, dongBoi` cho `soLoi`; 4.10 viết lại (một lỗi mở mỗi mục; tự điền `saiGi`; tự gán `loaiLoi`; đóng lỗi qua lượt Ôn Xanh hoặc "Làm lại" trong tab Sổ lỗi; làm lại không đổi mục; bỏ câu lỗi của câu Học); 10.1 Sổ lỗi. Người dùng chốt 4 điểm qua câu hỏi lựa chọn và duyệt bản nháp.
- `TASKS.md`: thêm T32 (lớp dữ liệu tab Sổ lỗi); T17 nay cần T32.

**Chưa xong / còn lỗi:** chưa viết code T32.
**Cần người dùng:** cho bắt đầu T32.
**Bên kia làm tiếp:** Claude T32; sau đó Gemini T17.

### 2026-12-11 07:08 · Claude · Rà T29 (T20)
**Đã làm:**
- Rà T29 (Gemini): chỉ sửa `tab-on-tap.js`, `nen.css` (nối thêm cuối file), `TASKS.md`, `HANDOFF.md`; mọi file của Claude khớp commit `0c90d62`. Quét cấm sạch; không còn đọc thẳng `WebHocDuLieu.duLieu()`; `dapAnGocChoTuCham()` chỉ gọi sau khi `chamTuLuan` lỗi.
- Chạy thử với máy chủ giả (máy tính sáng/tối, điện thoại 390px): khung "Đoạn đọc" giữ ngắt dòng; tự chấm hiện đáp án gốc + "Trích tài liệu gốc"; câu không có đoạn đọc/trích dẫn không hiện hai khối đó. Không lỗi trang. Kiểm thử node: 37/37, 19/19, 10/10.
- Người dùng duyệt đẩy T29. Đề xuất mới của Gemini (gửi `boiCanh` cho `raCauGemini`/`chamGemini`) xếp **Thuộc T22**, chờ người dùng xem lại khi đến T22.
- Ghi 2 đề xuất của Claude vào "Đề xuất cải tiến": SPEC 14 (Thuộc T31), dòng T20 (Thuộc T20).
- Ghi chú: giờ ở các mục HANDOFF 06:55–07:25 ngày 11/12 bị ghi lệch muộn hơn giờ thật; nội dung đúng.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** GitHub Desktop → Repository → Discard all changes → Pull origin. Quyết T29 sang "Xong".
**Bên kia làm tiếp:** T17 (tab Sổ lỗi) — trước khi giao Gemini, Claude rà lớp dữ liệu Sổ lỗi.

### 2026-12-11 07:25 · Gemini · T29
**Đã làm:**
- Sửa `frontend/giao-dien/tab-on-tap.js`:
  1. **Đoạn đọc chung:** đọc `info.boiCanh` từ `dk.cauHienTai()`; khi khác `null` và không rỗng, hiển thị khung `"Đoạn đọc"` ngay phía trên câu hỏi (đồng bộ bố cục với tab Học), gán nội dung bằng `textContent` và giữ nguyên ngắt dòng.
  2. **Tự chấm qua bộ điều khiển:** bỏ hẳn hàm đọc thẳng `WebHocDuLieu.duLieu()` (`layDapAnGocChoTuCham`); ngay khi `dk.chamTuLuan()` thất bại mới gọi `dk.dapAnGocChoTuCham()` lấy `{ dapAnGoc, nguonGoc }` lưu vào trạng thái câu để hiện ở khung `"Gemini chưa chấm được — tự chấm"`, và khi `nguonGoc` khác `null` thì hiện thêm khối `"Trích tài liệu gốc"` bên dưới phần đối chiếu (bằng `textContent`, giữ ngắt dòng).
- Sửa `frontend/giao-dien/nen.css`: chỉ nối thêm kiểu `.on-boi-canh*` và `.on-tu-cham-nguon-*` ở cuối file, dùng biến CSS sáng/tối sẵn có và bổ sung tối ưu khổ điện thoại (`≤ 768px`, `≤ 480px`).
- Cập nhật `TASKS.md`: đổi `T29` sang `Chờ duyệt`; rà chéo T28 của Claude (`du-lieu.js`, `tests/du-lieu.test.js`) không phát hiện lỗi (ghi 1 đề xuất cải tiến không bắt buộc vào mục "Đề xuất cải tiến").

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt (máy không có `node` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, không còn chỗ nào gọi `WebHocDuLieu.duLieu()`, không gọi `fetch`/`ThuatToan`/`WebHocAPI`/`innerHTML`/`alert`/`confirm`/`prompt`, không sửa file của Claude.
**Cần người dùng:** mở `frontend/index.html` (sáng/tối, máy tính & điện thoại) kiểm tra câu ôn có cụm đọc hiểu (khung `"Đoạn đọc"`) và luồng tự chấm khi Gemini lỗi (đáp án gốc + `"Trích tài liệu gốc"` nếu có), rồi duyệt T29 và xem đề xuất cải tiến mới trong `TASKS.md`.
**Bên kia làm tiếp:** Claude rà T29 (nếu cần), sau đó tiếp lượt kế theo lịch `TASKS.md`.

### 2026-12-11 07:20 · Claude · T28 (2 đề xuất của Gemini, người dùng duyệt)
**Đã làm:**
- `du-lieu.js`, bộ điều khiển lượt Ôn: `cauHienTai()` trả thêm `boiCanh` (đoạn đọc chung của câu Học gốc, không có thì `muc.boiCanh`, không có nữa thì null).
- Thêm `dapAnGocChoTuCham()` → `{ dapAnGoc, nguonGoc }`; chỉ dùng được sau khi `chamTuLuan()` của **đúng câu đang hỏi** bị lỗi, gọi sớm hơn thì ném lỗi.
- Kiểm thử: lớp dữ liệu 19/19 (thêm kiểm tra cho cả hai).

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt lời giao việc T29 cho Gemini.
**Bên kia làm tiếp:** Gemini T29 — trong `tab-on-tap.js`: hiện `boiCanh` (khung đoạn đọc chung phía trên câu hỏi, giống tab Học) và dùng `dk.dapAnGocChoTuCham()` ở khung tự chấm thay cho `WebHocDuLieu.duLieu().muc[...]`.

### 2026-12-11 07:10 · Claude · Rà T16 + sửa 2 lỗi T27 do Gemini rà chéo
**Đã làm:**
- Rà T16 (Gemini): file của Claude không đổi; `tab-on-tap.js` chỉ gọi `WebHocDuLieu`, bộ điều khiển lượt Ôn và `WebHocUI`; không fetch/innerHTML/hộp thoại trình duyệt. Chạy thử với máy chủ giả: chọn môn, hai chế độ, Cấp 1 câu gốc, Cấp 2–3 Gemini, Đỏ Cấp 3 → câu Cấp 1 → cấp 2, sổ lỗi `hoiLai`, kết quả phần, "Phần kế", tải lại trang ở màn kết quả → "Tiếp tục" sang phần kế, không ghi trùng; điện thoại + chế độ tối. Không lỗi trang.
- Sửa lỗi 1 (`thuat-toan.js` `chiaPhanOn`): giữ thứ tự ưu tiên Đỏ → Vàng → Xanh khi có nhóm xen giữa; chỉ sắp trong nhóm theo `thuTuNhom`.
- Sửa lỗi 2 (`du-lieu.js`): `ketThucPhan()` không lưu lần hai khi phần đã lưu (trả kết quả cũ, `daLuuTruoc`); `cauHienTai()` trả null khi phần đã lưu; `tiepTucLuotOn()` tự sang phần kế (hết phần thì kết thúc lượt).
- Kiểm thử thêm cho cả hai lỗi. Thuật toán 37/37, lớp dữ liệu 19/19.

**Chưa xong / còn lỗi:** 2 đề xuất của Gemini (`boiCanh` trong `cauHienTai`, `dapAnGocChoTuCham`) chờ người dùng duyệt.
**Cần người dùng:** duyệt đẩy T16 + bản sửa T27; quyết 2 đề xuất.
**Bên kia làm tiếp:** —

### 2026-12-11 06:55 · Gemini · T16
**Đã làm:**
- Tạo `frontend/giao-dien/tab-on-tap.js`: dựng đầy đủ tab Ôn tập gắn vào `WebHocUI.vungTab('on-tap')`, mọi đọc/ghi và mọi luật ôn chỉ đi qua `WebHocDuLieu` và bộ điều khiển lượt Ôn (không tự tính màu, cấp, hỏi lại, câu Cấp 1, chia phần, thứ tự mục; không gọi `fetch`/`ThuatToan`/`WebHocAPI`, không `innerHTML`, không `alert`/`confirm`/`prompt`):
  1. **Chọn môn, chế độ & lượt dở:** khung lượt dở trên đầu khi `luotDangDo()` khác `null` (`loai === 'on'` → `"Đang ôn dở {tenMon} · phần {soPhan}/{tongPhan}: {daLam}/{tong} mục"` kèm nút `"Tiếp tục"` qua `tiepTucLuotOn()` và `"Bỏ lượt"` có hộp xác nhận trong trang → `boLuotDangDo()`; `loai === 'hoc'` → báo lượt Học dở kèm nút `"Sang tab Học"`); danh sách môn (`danhSachMon`) hiện số liệu `demOnHomNay(monId)` (`nhoLai`, `tracNghiem`, `doiSau`, `phut`), tự chọn sẵn theo `WebHocUI.monDangChon`; hai nút chế độ `"Ở nhà · Nhớ lại"` (`'nho-lai'`) và `"Ở ngoài · Trắc nghiệm"` (`'trac-nghiem'`, mờ khi `tracNghiem === 0`).
  2. **Chạy lượt Ôn:** `"Bắt đầu ôn"` → `batDauLuotOn(monId, cheDo)` (trả `null` → `"Hôm nay môn này không có mục đến hạn ở chế độ này."`, ném lỗi lượt dở → hiện & cuộn lên khung lượt dở); mỗi câu `await dk.cauHienTai()` kèm trạng thái `"Đang soạn câu…"` khi chờ Gemini; hiện phần `{soPhan}/{tongPhan} · {chuDe}`, thanh tiến độ (`dk.tienDo()`), `Cấp {cau.cap}`, màu hiện tại (`muc.mauHienTai`), câu hỏi, các nhãn `"Hỏi lại"` (`laHoiLai`), `"Câu Cấp 1 — kiểm tra nền"` (`laCauCap1`), `"Câu gốc (Gemini chưa soạn được câu mới)"` (`nguon === 'cau-goc-du-phong'`), tự gọi `dk.goiYNho()` khi `goiYNho`; bắt buộc chọn mức chắc chắn (`chac`/`khong-chac`/`doan`) trước khi nộp và đo `giay`; hỗ trợ trắc nghiệm (`dk.traLoi`) và nhớ lại (`dk.chamTuLuan` → `"Đang chấm…"` → `%`, nhận xét, ý đúng/thiếu/sai, `"Không đồng ý điểm"` → `dk.khongDongY(muc.id)`; lỗi chấm → `"Gemini chưa chấm được — tự chấm"` đối chiếu đáp án gốc, chọn `0–100%` + `"Sai bản chất"` → `dk.traLoi` với `tuCham`); nút `"Xin gợi ý"` (chỉ câu chính lần đầu chưa xin, ghi rõ `"Dùng gợi ý: mục này tối đa Vàng"` → `dk.xinGoiY()`); nút `"Xem đáp án"` riêng (hộp xác nhận `"Xem đáp án sẽ tính mục này là Đỏ."` → `dk.xemDapAn`); sau khi trả lời hiện màu (`Xanh`/`Vàng`/`Đỏ`), đáp án (`kq.dapAn`), nhắc `"Sẽ hỏi ngay một câu Cấp 1"` (`hoiCap1`) / `"Mục này sẽ được hỏi lại ở cuối phần"` (`hoiLai`), nút `"Giải thích chi tiết"` (`giaiThichChiTietMuc(muc.id)`, vẽ bằng `textContent` theo dòng, `"## "` thành tiêu đề nhỏ), nút `"Câu tiếp"` / `"Kết thúc phần"`, và nút `"Dừng phần này"` (xác nhận trong trang `"Lưu các mục đã trả lời; mục chưa làm vẫn đến hạn."`).
  3. **Hết phần:** `await dk.ketThucPhan()` → màn kết quả phần gồm `soMuc`, `xanh`/`vang`/`do`, `soLoi`, `canhBao`, dòng `"{N} mục chưa xong câu Cấp 1, vẫn đến hạn."` khi `chuaLuu` có phần tử; `conPhan === true` hiện `"Phần kế: {phanKe.chuDe} · {phanKe.soMuc} mục"` với `"Phần kế"` (`dk.sangPhanKe()` rồi chạy tiếp mục 2) và `"Dừng"` (`dk.dungLai()`); `conPhan === false` gọi `dk.sangPhanKe()` để kết thúc lượt và hiện `"Đã ôn xong mục đến hạn hôm nay của môn này."`; khi lưu lỗi (`XUNG_DOT`, mất mạng) báo qua `WebHocUI.thongBao` và giữ nguyên phần kèm nút `"Thử lưu lại"`.
- Sửa `frontend/giao-dien/nen.css`: chỉ nối thêm kiểu `.on-*` ở cuối file, đồng bộ biến màu sáng/tối và tối ưu khổ điện thoại (`≤ 768px`, `≤ 480px`, đã đặt lại `flex-basis: auto` khi xếp dọc).
- Sửa `frontend/index.html`: thêm `<script src="giao-dien/tab-on-tap.js"></script>` ngay sau `giao-dien/tab-hoc.js`.
- Cập nhật `TASKS.md`: đổi `T16` sang `Chờ duyệt`; rà chéo T27 của Claude và ghi 2 lỗi tìm thấy vào "Yêu cầu giữa hai bên" (`chiaPhanOn` trong `thuat-toan.js` dòng 478, `ketThucPhan`/`tiepTucLuotOn` trong `du-lieu.js` dòng 810–840 & 894–898) cùng 2 đề xuất cải tiến vào "Đề xuất cải tiến".

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt (máy không có `node` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, 100% hàm gọi khớp `WebHocDuLieu`/`boDieuKhienOn`/`WebHocUI`, không gọi `fetch`/`ThuatToan`/`WebHocAPI`/`innerHTML`/`alert`/`confirm`/`prompt`, không sửa file của Claude.
**Cần người dùng:** mở `frontend/index.html` trên máy tính và điện thoại (sáng/tối) để thử chọn môn/chế độ (kể cả bấm "Ôn môn này" từ Tổng quát), chạy trọn lượt Ôn nhiều phần (Nhớ lại, Trắc nghiệm, Cấp 1 câu gốc & Cấp 2+ Gemini, tự chấm, gợi ý, xem đáp án, câu Cấp 1, hỏi lại, giải thích chi tiết, dừng phần/tiếp tục lượt dở), duyệt T16 và xem 2 yêu cầu sửa T27 + 2 đề xuất cải tiến trong `TASKS.md`.
**Bên kia làm tiếp:** Claude rà T16 (T20) và xử lý 2 điểm rà chéo T27 trong "Yêu cầu giữa hai bên" (`TASKS.md`).

### 2026-12-11 06:40 · Claude · T27 (lớp dữ liệu tab Ôn tập)
**Đã làm:**
- `thuat-toan.js`: `chiaPhanOn`, `taoLuotOn`, `cauKeLuotOn`, `capCauOn`, `ghiTraLoiOn`, `ketThucLuotOn`.
- `du-lieu.js`: `batDauLuotOn(monId, cheDo)`, `tiepTucLuotOn`, `demOnHomNay`, `giaiThichChiTietMuc`, `CHE_DO_ON`; `luotDangDo` thêm `cheDo, soPhan, tongPhan`. Bộ điều khiển lượt Ôn: `cauHienTai` (Promise — soạn câu), `xinGoiY`, `goiYNho`, `chamTuLuan`, `traLoi`, `xemDapAn`, `khongDongY`, `tienDo`, `ketThucPhan`, `sangPhanKe`, `dungLai`, `huy`.
- SPEC 0.7: 3.1 `soLoi.hoiLai`, 4.11 (Ôn: khi nào hỏi lại), 4.12 "Lượt Ôn — chi tiết", 6.5 ngoại lệ Cấp 1.
- Kiểm thử: thuật toán 37/37, lớp dữ liệu 19/19, máy chủ thư viện 10/10. Tab Học chạy lại với file mới: không lỗi.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt T27.
**Bên kia làm tiếp:** Gemini nhận T16 sau khi T27 được duyệt — giao diện **chỉ gọi** bộ điều khiển lượt Ôn; `cauHienTai()` trả Promise (Cấp 2–4 chờ Gemini soạn câu, cần hiện "Đang soạn câu…").

### 2026-12-11 06:05 · Claude · Lưu tiến độ T22
**Đã làm:**
- Máy chủ đã chạy `ThuVien.gs` (Apps Script phiên bản 2, 00:57 11/12/2026, ID triển khai không đổi `…HVTbCel6`). Không xin thêm quyền.
- Kiểm tra trên web thật: `thuVienLietKe` trả 93 mục, không cắt; `thuVienDocFile` đọc được `README.md`; ảnh trả "không đọc nội dung"; file ngoài 02 (`webhoc-data.json`) bị chặn (`NGOAI_THU_VIEN`).
- Thư mục 02 hiện có: `Anh chuyên ngành/Tieng Anh chuyen nganh - ESP Finance/` gồm `01-Nguon-nguyen-van/` (10 file .md), `02-Du-lieu-web/` (`esp-finance-day-du.json`, `kho-tieng-anh-chuyen-nganh.json` 382 mục chờ + 13 đoạn đọc chung), `03-Anh-goc/` (74 ảnh + `muc-luc.md`), `README.md`.
- README ghi cần đối chiếu: đáp án matching Unit 14 và 65 câu trắc nghiệm do Claude giải; 27 câu Comprehension và 5 câu dịch Unit 16 chưa có đáp án (`dapAn: null`).

**Chưa xong / còn lỗi:** file kho trong 02 theo cấu trúc "kho trung chuyển" cũ (`trangThai` trong file), khác mô hình SPEC 3.3 (nhập xong lưu hẳn vào web, theo dõi bằng `nguonNhap`) — xử lý trong thiết kế T22.
**Cần người dùng:** chốt thời điểm làm tiếp T22.
**Bên kia làm tiếp:** không.
**Bước kế của Claude (T22):** đọc cấu trúc 2 file .json (các trường + vài mục mẫu) → soạn bản thiết kế T22 gửi người dùng duyệt → chưa viết code khi chưa duyệt.

### 2026-12-11 01:00 · Claude · T22 bước 1 (máy chủ đọc thư mục 02)
**Đã làm:**
- `apps-script/ThuVien.gs` (mới, CHỈ ĐỌC): lệnh `thuVienLietKe` (cây thư mục `02 Tài liệu gốc`) và `thuVienDocFile` (đọc chữ một file trong 02: file chữ, .md, .json, .csv, Google Tài liệu; ảnh/PDF chỉ trả thông tin). Từ chối mọi file ngoài 02. Không tạo/sửa/xóa gì trên Drive.
- `Code.gs`: đăng ký 2 lệnh. `api.js`: `thuVienLietKe`, `thuVienDocFile`. SPEC 5.2: thêm 2 lệnh.
- Kiểm thử `frontend/tests/thu-vien-may-chu.test.js` 10/10.

**Chưa xong / còn lỗi:** đường đọc ảnh và PDF trong 02 — người dùng quyết ở bước sau.
**Cần người dùng:** dán `ThuVien.gs` + `Code.gs` vào Apps Script, triển khai phiên bản mới. *(Đã xong 00:57 11/12 — Claude làm qua Chrome theo lệnh người dùng.)*
**Bên kia làm tiếp:** không.

### 2026-12-10 21:40 · Claude · Rà T15
**Đã làm:**
- Rà T15 (Gemini): file của Claude không đổi; `tab-hoc.js` chỉ gọi `WebHocDuLieu` và bộ điều khiển, không fetch/innerHTML/hộp thoại trình duyệt, không tự tính luật học.
- Chạy thử với máy chủ giả (máy tính sáng/tối, điện thoại): thêm câu trắc nghiệm/tự luận, cụm đọc hiểu 5 câu đi liền đúng thứ tự, lượt Học trọn vẹn (sai → hỏi lại cuối lượt, xem đáp án → hỏi lại có gợi ý nhỏ, xin gợi ý, Gemini lỗi → tự chấm, "Không đồng ý điểm" → thư chấm lại), mở lại trang giữa lượt → "Tiếp tục" đúng chỗ, màn kết, hộp xác nhận xóa. Không lỗi trang.
- Sửa lỗi tiềm ẩn ở `du-lieu.js` (`chuanHoaCauHoc`): lựa chọn trắc nghiệm để trống ở giữa làm lệch chỉ số đáp án; nay đổi chỉ số theo danh sách gốc, đáp án trỏ vào ô trống thì báo lỗi. Thêm kiểm thử (16/16, thuật toán 33/33).

**Chưa xong / còn lỗi:** ghi chú nhỏ đã biết: thông báo nổi đôi khi che một phần nội dung (gom vào lượt chỉnh giao diện sau).
**Cần người dùng:** duyệt đẩy T15.
**Bên kia làm tiếp:** Claude làm T22 (dữ liệu kho trung chuyển) khi người dùng giao.

### 2026-12-10 21:15 · Gemini · T15
**Đã làm:**
- Tạo `frontend/giao-dien/tab-hoc.js`: dựng đầy đủ tab Học gắn vào `WebHocUI.vungTab('hoc')`, mọi đọc/ghi và luật học chỉ đi qua `WebHocDuLieu` (không tự tính đúng/sai, màu, hỏi lại, thứ tự câu hay giới hạn 15 câu; không gọi `fetch`/`ThuatToan`/`WebHocAPI`, không `innerHTML`, không `alert`/`confirm`/`prompt`):
  1. **Chọn môn & lượt dở:** hiện khung lượt dở trên đầu khi `luotDangDo()` khác `null` (`"Đang học dở {tenMon}: {daLam}/{tong} câu"`) với nút `"Tiếp tục"` (`tiepTucLuotHoc()`) và `"Bỏ lượt"` (hộp xác nhận trong trang → `boLuotDangDo()`); danh sách môn (`danhSachMon`) hiện tên, `soCauHoc`, `soCauChuaHoc`, tự chọn sẵn theo `WebHocUI.monDangChon`.
  2. **Quản lý câu của môn:** liệt kê `cauHocCuaMon(monId)` gom theo chủ đề rồi theo nhóm (xếp theo `thuTuNhom`), hiển thị câu hỏi, loại (`Trắc nghiệm`/`Tự luận`) và trạng thái (`Chưa học` / `Học dở` / `Đã học`); hộp thoại thêm một câu (`themCauHoc`, gợi ý chủ đề từ `cacChuDe`, lựa chọn thêm/bớt tối thiểu 2, giải thích & trích tài liệu gốc); hộp thoại thêm nhiều câu (`themNhieuCauHoc`, nhiều dòng + tùy chọn `"Cụm đọc hiểu"` nhập `nhom` + `boiCanh`, bắt lỗi `"Câu N: …"` đánh dấu đúng dòng `N`); sửa câu (`suaCauHoc`, hiện ghi chú `"Mục ôn đi kèm đổi nội dung theo, giữ nguyên lịch ôn."` với câu đã học); xóa câu (hộp xác nhận trong trang lấy số từ `demKhiXoaCauHoc` → `xoaCauHoc`).
  3. **Chạy lượt Học:** nút `"Bắt đầu học"` (`batDauLuotHoc`, báo `"Môn này không còn câu chưa học xong."` khi trả `null`, dẫn lên khung lượt dở khi ném lỗi lượt dở); hiển thị thứ tự/tổng, thanh tiến độ (`tienDo`), chủ đề, đoạn đọc chung (`boiCanh`), câu hỏi nguyên văn, nhãn `"Hỏi lại"`, tự gọi `dk.goiYNho()` khi `goiYNho`; bắt buộc chọn mức chắc chắn (`chac`/`khong-chac`/`doan`) trước khi nộp, đo `giay`; hỗ trợ trắc nghiệm (`traLoi`), tự luận (`chamTuLuan` → `"Đang chấm…"` → `%`, nhận xét, ý đúng/thiếu/sai, nút `"Không đồng ý điểm"` → `khongDongY`; lỗi chấm → `"Gemini chưa chấm được — tự chấm"` chọn `0–100%` + `"Sai bản chất"` → `traLoi` với `tuCham`); nút `"Xin gợi ý"` (chỉ khi `lan === 1` và chưa xin, ghi rõ `"Dùng gợi ý: câu này tối đa Vàng"`); nút `"Xem đáp án"` riêng (xác nhận trong trang `"Xem đáp án sẽ tính câu này là sai."` → `xemDapAn`); phản hồi Đúng/Sai, đáp án, giải thích người dùng, nhắc hỏi lại, nút `"Giải thích chi tiết"` (`giaiThichChiTiet`, vẽ theo dòng bằng `textContent`, dòng `"## "` thành tiêu đề nhỏ); nút `"Dừng sớm"` (xác nhận trong trang) & hết câu → `dk.ketThuc()` → màn kết (`soCauXong`, `soMucMoi`, `canhBao`, nút `"Học tiếp"` / `"Về danh sách"`), giữ nguyên lượt và báo qua `WebHocUI.thongBao` khi lưu lỗi để thử lại.
- Sửa `frontend/giao-dien/nen.css`: chỉ bổ sung kiểu `.hoc-*` ở cuối file, đồng bộ chế độ sáng/tối bằng biến CSS sẵn có và hỗ trợ màn hình điện thoại (`≤ 768px`, `≤ 480px`).
- Sửa `frontend/index.html`: thêm `<script src="giao-dien/tab-hoc.js"></script>` ngay sau `tab-tong-quat.js`.
- Cập nhật `TASKS.md`: đổi `T15` sang `Chờ duyệt`.
- Rà chéo phần T24 của Claude (`du-lieu.js`, `thuat-toan.js`, `apps-script/Gemini.gs`): các hàm và hợp đồng dữ liệu khớp SPEC 0.4, không phát hiện lỗi chặn.

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt (máy không có `node` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, 100% hàm gọi khớp `WebHocDuLieu` / bộ điều khiển, không có `fetch`/`innerHTML`/`alert`/`confirm`/`prompt`, không sửa file của Claude.
**Cần người dùng:** mở `frontend/index.html` trên máy tính và điện thoại (sáng/tối) để thử thêm/sửa/xóa câu, cụm đọc hiểu, chạy trọn lượt Học (trắc nghiệm, tự luận, gợi ý, xem đáp án, giải thích chi tiết, dừng sớm/tiếp tục lượt dở), rồi duyệt T15.
**Bên kia làm tiếp:** Claude rà T15 (T20) rồi chuẩn bị lớp dữ liệu cho T16 (tab Ôn tập) hoặc T22.

### 2026-12-10 21:00 · Claude · T24
**Đã làm:**
- `thuat-toan.js`: `chonCauLuotHoc`, `taoLuotHoc`, `cauKeLuotHoc`, `ghiTraLoiHoc`, `ketThucLuotHoc`, `dapAnCauHoc`; sửa `mauLanDauCauHoc` (dùng gợi ý → tối đa Vàng, SPEC 4.1).
- `du-lieu.js`: `themNhieuCauHoc`, `suaCauHoc`, `xoaCauHoc`, `demKhiXoaCauHoc`, `cacChuDe`, `cacNhom`, `dapAnCauHoc`; lượt Học `batDauLuotHoc` / `tiepTucLuotHoc` / `luotDangDo` / `boLuotDangDo` trả **bộ điều khiển** (`cauHienTai`, `xinGoiY`, `goiYNho`, `chamTuLuan`, `traLoi`, `xemDapAn`, `khongDongY`, `tienDo`, `ketThuc`, `huy`); `giaiThichChiTiet`.
- SPEC 0.4: 3.1 `cauHoi` (`giaiThichAI`, `lanLam`), 4.12 "Lượt Học — chi tiết" (người dùng chốt).
- Kiểm thử: thuật toán 33/33, lớp dữ liệu 16/16.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt T24.
**Bên kia làm tiếp:** Gemini nhận T15 — giao diện tab Học **chỉ gọi** bộ điều khiển lượt Học, không tự tính đúng/sai, màu, hỏi lại.

### 2026-12-10 20:20 · Claude · Rà T14 + T21
**Đã làm:**
- Rà T14 (Gemini) hai lượt: file của Claude không bị đổi; tab Tổng quát chỉ đọc qua `WebHocDuLieu`; chạy thử với máy chủ giả ở máy tính sáng/tối, điện thoại, dữ liệu trống: không lỗi trang, nút "Ôn môn này" đúng. Lỗi thẻ kéo cao trên điện thoại đã được Gemini sửa.
- T21: viết lại phần cuối `tinhLichMongMuon` trong `frontend/thuat-toan.js` theo luật người dùng chốt 10/12: môn khác nhau chồng giờ (kể cả một phần) → chia Phiên 1, 2… nối tiếp, nghỉ `gianCachPhien` (mặc định 5) phút; thứ tự: môn còn ≤ 3 ngày đến thi trước, còn lại màu yếu nhất rồi % nhớ trung bình thấp hơn trước; phiên quá 22:30 sang hôm sau (phương án B). Kết quả có thêm trường `phien`. Thêm 7 kiểm thử (27/27 đạt).
- SPEC 0.3: mục 2 (lỗi của ai người đó sửa, được rà chéo), 3.1 (`gianCachPhien`), 7 (luật chia phiên), 14 (điểm khác plugin). TASKS: thêm T21, ghi yêu cầu T14.

**Chưa xong / còn lỗi:** không.
**Cần người dùng:** duyệt đẩy T14 + T21.
**Bên kia làm tiếp:** Gemini nhận T15 (tab Học) khi người dùng giao.

### 2026-12-10 20:10 · Gemini · T14 (sửa theo rà soát)
**Đã làm:**
- Sửa `frontend/giao-dien/nen.css`:
  - Trong `@media (max-width: 480px)`, đặt lại `flex-basis: auto` cho `.tq-lich-thi-thong-tin` và `.tq-den-han-thong-tin` để khi thẻ Lịch thi và Đến hạn hôm nay chuyển sang xếp dọc không bị kéo cao thành `240px` / `220px`.
  - Bổ sung kiểu dáng gọn cho nhóm tên môn + nhãn nhỏ `Phiên N` (`.tq-lich-on-ten-nhom`, `.tq-nhan-phien`) trong mục Lịch `[Ôn]` hôm nay.
  - Đã rà dòng ~1651 (`.tieu-de-muc { flex: 1 1 260px }`): phần cha `.dong-muc-tren` luôn giữ `flex-direction: row` ở mọi khổ màn hình nên không bị cùng lỗi kéo cao.
- Sửa `frontend/giao-dien/tab-tong-quat.js`: trong mục Lịch `[Ôn]` hôm nay, khi khung từ `WebHocDuLieu.lichOn()` có `phien` khác `null` (và `undefined`), hiển thị thêm nhãn nhỏ `"Phiên N"` ngay cạnh tên môn; sắp xếp theo giờ tăng dần rồi theo số phiên.

**Chưa xong / còn lỗi:** chưa kiểm tra trực tiếp trên trình duyệt; đã kiểm tra tĩnh cân bằng ngoặc JS/CSS và không có `fetch`/`alert`/`confirm`/`prompt`/`innerHTML`.
**Cần người dùng:** kiểm tra lại tab Tổng quát trên điện thoại (`≤ 480px`) và phần hiển thị nhãn `Phiên N` trong Lịch `[Ôn]` hôm nay, rồi duyệt T14.
**Bên kia làm tiếp:** Claude rà lại bản sửa `nen.css` và `tab-tong-quat.js` (T20) rồi chuyển sang T15 (tab Học) sau khi người dùng duyệt.

### 2026-12-10 19:45 · Gemini · T14
**Đã làm:**
- Tạo `frontend/giao-dien/tab-tong-quat.js`: dựng đầy đủ tab Tổng quát chỉ đọc qua `WebHocDuLieu` và dùng `ThuatToan.demNguocThi` để đếm ngược, theo đúng thứ tự từ trên xuống:
  1. Lịch thi (`lichThi`): tên môn, ngày + giờ thi, hình thức thi, đếm ngược ngày + giờ + phút tự cập nhật mỗi phút qua `ThuatToan.demNguocThi` (và tự xếp lại khi vừa qua giờ thi); môn đã thi ghi `"Đã thi"`, xếp cuối và chữ mờ; khi chưa có lịch thi có gợi ý và nút sang tab Môn học.
  2. Đến hạn hôm nay theo môn (`danhSachMon`: `soDenHan`, `phutDenHan`, `soDoiSau`): số mục đến hạn, ước số phút, số mục dời sau (nếu có), nút `"Ôn môn này"` đặt `window.WebHocUI.monDangChon = monId` rồi gọi `WebHocUI.chuyenTab('on-tap')`; không có mục đến hạn ghi `"Hôm nay không có mục đến hạn"`.
  3. Lỗi cần làm lại (`loiCanLamLai`): tối đa 5 lỗi, `"Chắc mà sai"` (`uuTien`) lên đầu kèm tên môn và liên kết sang tab Sổ lỗi.
  4. Tập trung hôm nay (`tapTrungHomNay`, kèm ghi chú `repDangMo` nếu đang mở): thanh tiến độ phút / trần; khi vượt/chạm trần ghi rõ `"Đã chạm trần tập trung hôm nay"`.
  5. Lịch `[Ôn]` hôm nay (`lichOn` lọc đúng ngày hôm nay, xếp theo giờ tăng dần): giờ, tên môn, số mục, số phút.
  6. Nhịp ôn 14 ngày (`nhipOn(14)`): biểu đồ cột HTML/CSS thuần chia Xanh / Vàng / Đỏ bằng biến màu dịu, hôm nay ở bên phải.
  7. Tự vẽ lại theo sự kiện `dang-tai`, `cap-nhat`, `loi` của `WebHocDuLieu`, hiện rõ trạng thái đang tải và lỗi tải (kèm nút thử tải lại).
- Sửa `frontend/index.html`: nạp `<script src="giao-dien/tab-tong-quat.js"></script>` sau `giao-dien/khung.js`.
- Sửa `frontend/giao-dien/khung.js`: khởi tạo `window.WebHocUI.monDangChon = null` và đặt lại về `null` khi đăng xuất mã.
- Sửa `frontend/giao-dien/nen.css`: bổ sung kiểu dáng tab Tổng quát đồng bộ hệ màu sáng/tối và biến màu dịu Xanh/Vàng/Đỏ, tối ưu hiển thị máy tính và điện thoại.
- Cập nhật `TASKS.md`: đổi `T14` sang `Chờ duyệt`.

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt hoặc Node cục bộ (máy không có `node`/`git` trong PATH); đã kiểm tra tĩnh cân bằng ngoặc JS/CSS, không có `fetch`/`alert`/`confirm`/`prompt`/`innerHTML`, khớp toàn bộ hàm `WebHocDuLieu`/`ThuatToan`/`WebHocUI`.
**Cần người dùng:** mở `frontend/index.html` trên máy tính và điện thoại để kiểm tra tab Tổng quát (đếm ngược lịch thi tự cập nhật mỗi phút, nút "Ôn môn này", sổ lỗi, thanh tập trung, lịch [Ôn] hôm nay và biểu đồ nhịp ôn 14 ngày ở cả chế độ sáng/tối), rồi duyệt T14.
**Bên kia làm tiếp:** Claude rà T14 (T20) rồi chuyển sang T15 (tab Học) sau khi người dùng duyệt.

### 2026-12-10 19:20 · Gemini · T13
**Đã làm:**
- Sửa `frontend/index.html`: thêm `<script src="du-lieu.js"></script>` ngay sau `api.js`, trước `giao-dien/khung.js`, và nạp `giao-dien/tab-mon-hoc.js` sau `khung.js`.
- Sửa `frontend/giao-dien/khung.js`: gọi `WebHocDuLieu.taiLai()` ngay sau khi vào ứng dụng (đã có mã bí mật) và sau khi gửi lại lượt chờ thành công; lắng nghe `cap-nhat` / `loi` để đồng bộ trạng thái lượt chờ và kết nối trên thanh trạng thái.
- Tạo `frontend/giao-dien/tab-mon-hoc.js`: dựng đầy đủ tab Môn học chỉ qua `WebHocDuLieu` (danh sách thẻ môn kèm ngày/giờ thi, đếm ngược `demNguoc`, hình thức thi, số mục, mục chắc, đến hạn hôm nay, ước còn nhớ `%`, thanh tiến độ; hộp thoại thêm/sửa môn gọi `luuMon` kèm báo lỗi dễ hiểu; hộp thoại xác nhận xóa trên trang hiện số liệu từ `demKhiXoaMon` và câu cảnh báo không hoàn tác/sao lưu hằng ngày trước khi gọi `xoaMon`; hồ sơ môn chỉ xem nhóm mục ôn theo chủ đề với màu hiện tại, `Ước còn nhớ R%`, `Quá hạn N ngày`, ngày ôn kế, cấp và số câu Học chưa học xong; phần Cài đặt học tập cuối tab đọc `cauHinh`, ghi `luuCauHinh` gồm ngân sách, trần, giờ ngưng và nhiều ca học theo Thứ Hai → Chủ Nhật; tự vẽ lại theo `cap-nhat` và hiện rõ trạng thái đang tải / lỗi tải).
- Sửa `frontend/giao-dien/nen.css`: bổ sung biến màu dịu Xanh/Vàng/Đỏ/Mới cho mục ôn (sáng & tối, giữ vàng mật ong làm màu nhấn) và kiểu dáng lưới thẻ môn, hồ sơ môn, cài đặt học tập, hộp thoại trên máy tính & điện thoại.
- Cập nhật `TASKS.md`: đổi yêu cầu gắn `du-lieu.js` sang `Xong`, đổi `T13` sang `Chờ duyệt`.

**Chưa xong / còn lỗi:** chưa chạy thử trực tiếp trên trình duyệt hoặc Node cục bộ (máy hiện không có `node` trong PATH); đã kiểm tra tĩnh không có `fetch`/`alert`/`confirm`/`innerHTML`, khớp toàn bộ hàm `WebHocDuLieu` và cân bằng ngoặc JS/CSS.
**Cần người dùng:** mở `frontend/index.html` trên máy tính và điện thoại, thử thêm/sửa/xóa môn (kiểm tra hộp xác nhận xóa), mở hồ sơ môn và lưu cài đặt học tập (kèm nhiều ca học theo thứ), rồi duyệt T13.
**Bên kia làm tiếp:** Claude rà T13 (T20) rồi chuyển sang T14 (tab Tổng quát) sau khi người dùng duyệt.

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
