/**
 * Web học — Máy chủ (Google Apps Script)
 * Luật chung: SPEC.md mục 5. Claude giữ file này; Gemini không sửa.
 *
 * Cổng nhận yêu cầu: mọi yêu cầu là POST, nội dung text/plain chứa JSON
 *   { "maBiMat": "...", "lenh": "<tên lệnh>", "duLieu": { ... } }
 * Trả về { ok: true, ketQua } hoặc { ok: false, loi, thongBao }.
 * Ngoại lệ duy nhất không cần mã bí mật: lệnh banLuan của tác vụ Claude, xác thực bằng phiếu một lần (SPEC 5.1).
 */

var MUI_GIO = 'Asia/Ho_Chi_Minh';

/** Tên lệnh của lần chạy này, để ghi nhật ký gọi Gemini. */
var LENH_DANG_CHAY = '';

/** Bảng lệnh tạo khi chạy (các file .gs nạp theo thứ tự, nên không khai báo ở cấp ngoài cùng). */
function bangLenh_() {
  return {
    ping: lenhPing,
    taiDuLieu: lenhTaiDuLieu,
    luuLuot: lenhLuuLuot,
    moRep: lenhMoRep,
    giaHanRep: lenhGiaHanRep,
    dongRep: lenhDongRep,
    xinGoiY: lenhXinGoiY,
    hoiGemini: lenhHoiGemini,
    chamGemini: lenhChamGemini,
    raCauGemini: lenhRaCauGemini,
    soanGiaiThich: lenhSoanGiaiThich,
    nhatKyGemini: lenhNhatKyGemini,
    guiClaude: lenhGuiClaude,
    guiChamLai: lenhGuiChamLai,
    docHopThu: lenhDocHopThu,
    danhDauDaXem: lenhDanhDauDaXem,
    moBan: lenhMoBan,
    xemBan: lenhXemBan,
    thuVienLietKe: lenhThuVienLietKe,
    thuVienDocFile: lenhThuVienDocFile,
    khayDoc: lenhKhayDoc,
    khayTaiLen: lenhKhayTaiLen,
    khayChepChu: lenhKhayChepChu,
    khayXoaTam: lenhKhayXoaTam,
    khayTachCau: lenhKhayTachCau,
    khayTimDapAn: lenhKhayTimDapAn,
    khaySua: lenhKhaySua,
    khayBo: lenhKhayBo
  };
}

/** Trang GET chỉ báo máy chủ đang chạy, không trả dữ liệu. */
function doGet() {
  return ContentService.createTextOutput('Máy chủ Web học đang chạy.');
}

function doPost(e) {
  var yeuCau;
  try {
    yeuCau = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return traVe_(loi_('YEU_CAU_HONG', 'Nội dung gửi lên không phải JSON.'));
  }

  // Chặn trước khi đọc gì khác: phiếu chỉ dùng được với banLuan, và banLuan chỉ nhận phiếu.
  if (yeuCau && yeuCau.lenh === 'banLuan') {
    if (e.postData.contents.length > 100000) return traVe_(loi_('QUA_DAI', 'Nội dung gửi lên quá dài.'));
    LENH_DANG_CHAY = 'banLuan';
    return chayLenh_(xuLyBanLuan_, yeuCau);
  }

  var maDung = thuocTinh_('MA_BI_MAT');
  if (!maDung || !yeuCau || yeuCau.maBiMat !== maDung) {
    return traVe_(loi_('SAI_MA', 'Mã bí mật không đúng.'));
  }

  var bang = bangLenh_();
  var ham = Object.prototype.hasOwnProperty.call(bang, yeuCau.lenh) ? bang[yeuCau.lenh] : null;
  if (!ham) {
    return traVe_(loi_('LENH_KHONG_CO', 'Không có lệnh "' + yeuCau.lenh + '".'));
  }

  LENH_DANG_CHAY = yeuCau.lenh;
  return chayLenh_(ham, yeuCau.duLieu || {});
}

function chayLenh_(ham, duLieu) {
  try {
    return traVe_({ ok: true, ketQua: ham(duLieu) });
  } catch (err) {
    if (err && err.ma) return traVe_(loi_(err.ma, err.thongBao, err.kem));
    console.error(err && err.stack ? err.stack : err);
    return traVe_(loi_('LOI_MAY_CHU', String(err && err.message ? err.message : err)));
  }
}

function lenhPing() {
  return { thoiGian: bayGio_(), phienBan: 1 };
}

/* ---------- Tiện ích dùng chung ---------- */

function traVe_(doiTuong) {
  return ContentService.createTextOutput(JSON.stringify(doiTuong))
    .setMimeType(ContentService.MimeType.JSON);
}

function loi_(ma, thongBao, kem) {
  var o = { ok: false, loi: ma, thongBao: thongBao || '' };
  if (kem !== undefined) o.kem = kem;
  return o;
}

/** Ném lỗi có mã để doPost trả về gọn gàng. */
function nem_(ma, thongBao, kem) {
  throw { ma: ma, thongBao: thongBao, kem: kem };
}

function thuocTinh_(ten) {
  return PropertiesService.getScriptProperties().getProperty(ten);
}

function canThuocTinh_(ten) {
  var v = thuocTinh_(ten);
  if (!v) nem_('THIEU_CAI_DAT', 'Chưa đặt ' + ten + ' trong Script Properties.');
  return v;
}

function bayGio_() {
  return Utilities.formatDate(new Date(), MUI_GIO, "yyyy-MM-dd'T'HH:mm:ssXXX");
}

function homNay_() {
  return Utilities.formatDate(new Date(), MUI_GIO, 'yyyy-MM-dd');
}

function sinhId_(tienTo) {
  return tienTo + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12);
}

/** Chạy hàm trong khóa: một lúc chỉ một lệnh ghi. */
function trongKhoa_(ham) {
  var khoa = LockService.getScriptLock();
  if (!khoa.tryLock(30000)) nem_('KHONG_KHOA', 'Máy chủ đang bận ghi, thử lại sau ít giây.');
  try {
    return ham();
  } finally {
    khoa.releaseLock();
  }
}
