/**
 * Thư viện 02 Tài liệu gốc — CHỈ ĐỌC. SPEC.md mục 3.3, 5.2.
 * Claude giữ file này; Gemini không sửa.
 *
 * - Không tạo, sửa, đổi tên, di chuyển hay xóa bất kỳ file nào trên Drive.
 * - Chỉ trả về file/thư mục NẰM TRONG thư mục "02 Tài liệu gốc".
 * - Thư mục 02 tìm tự động: là thư mục con tên "02 Tài liệu gốc" của thư mục cha
 *   chứa "01 Dữ liệu" (nơi có webhoc-data.json). Nếu Script Properties có
 *   ID_THU_MUC_GOC thì dùng giá trị đó.
 */

var TEN_THU_MUC_GOC = '02 Tài liệu gốc';
var TV_TOI_DA_MUC = 1000;           // tối đa số mục trả về một lần liệt kê
var TV_TOI_DA_SAU = 6;              // tối đa số tầng thư mục con
var TV_TOI_DA_BYTE = 2 * 1024 * 1024; // tối đa 2 MB mỗi lần đọc file

/** Thư mục 02 Tài liệu gốc. */
function thuMucGoc_() {
  var id = thuocTinh_('ID_THU_MUC_GOC');
  if (id) return DriveApp.getFolderById(id);
  var tepDuLieu = DriveApp.getFileById(canThuocTinh_('ID_FILE_DU_LIEU'));
  var cha = tepDuLieu.getParents();
  while (cha.hasNext()) {
    var thuMucDuLieu = cha.next();
    var ong = thuMucDuLieu.getParents();
    while (ong.hasNext()) {
      var con = ong.next().getFoldersByName(TEN_THU_MUC_GOC);
      if (con.hasNext()) return con.next();
    }
  }
  nem_('KHONG_THAY_THU_MUC', 'Không tìm thấy thư mục "' + TEN_THU_MUC_GOC + '" cạnh "01 Dữ liệu".');
}

/** Đường dẫn tương đối từ thư mục 02 tới một file/thư mục; null nếu nằm ngoài 02. */
function duongDanTrongGoc_(muc, idGoc) {
  var phan = [];
  var hienTai = muc;
  for (var tang = 0; tang < 20; tang++) {
    var cha = hienTai.getParents();
    if (!cha.hasNext()) return null;
    var c = cha.next();
    if (c.getId() === idGoc) return phan.reverse();
    phan.push(c.getName());
    hienTai = c;
  }
  return null;
}

/**
 * Lệnh thuVienLietKe — liệt kê cây thư mục 02.
 * duLieu: { thuMucId (không bắt buộc, phải nằm trong 02) }
 * Trả: { goc: { id, ten }, mucs: [ { id, ten, loai: "thu-muc"|"file", mimeType, kichThuoc, sua, duongDan: [..] } ], cat: bool }
 */
function lenhThuVienLietKe(duLieu) {
  var goc = thuMucGoc_();
  var idGoc = goc.getId();
  var batDau = goc;
  var tienTo = [];
  if (duLieu.thuMucId && duLieu.thuMucId !== idGoc) {
    batDau = DriveApp.getFolderById(String(duLieu.thuMucId));
    var dd = duongDanTrongGoc_(batDau, idGoc);
    if (!dd) nem_('NGOAI_THU_VIEN', 'Thư mục này không nằm trong "' + TEN_THU_MUC_GOC + '".');
    tienTo = dd.concat([batDau.getName()]);
  }
  var mucs = [];
  var cat = false;

  function duyet(thuMuc, duongDan, tang) {
    if (mucs.length >= TV_TOI_DA_MUC) { cat = true; return; }
    var dsThuMuc = thuMuc.getFolders();
    var cacCon = [];
    while (dsThuMuc.hasNext()) cacCon.push(dsThuMuc.next());
    cacCon.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
    cacCon.forEach(function (f) {
      if (mucs.length >= TV_TOI_DA_MUC) { cat = true; return; }
      mucs.push({ id: f.getId(), ten: f.getName(), loai: 'thu-muc', sua: thoiGian_(f.getLastUpdated()), duongDan: duongDan });
      if (tang < TV_TOI_DA_SAU) duyet(f, duongDan.concat([f.getName()]), tang + 1);
      else cat = true;
    });
    var dsFile = thuMuc.getFiles();
    var cacFile = [];
    while (dsFile.hasNext()) cacFile.push(dsFile.next());
    cacFile.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
    cacFile.forEach(function (t) {
      if (mucs.length >= TV_TOI_DA_MUC) { cat = true; return; }
      mucs.push({
        id: t.getId(), ten: t.getName(), loai: 'file', mimeType: t.getMimeType(),
        kichThuoc: t.getSize(), sua: thoiGian_(t.getLastUpdated()), duongDan: duongDan
      });
    });
  }

  duyet(batDau, tienTo, 0);
  return { goc: { id: idGoc, ten: goc.getName() }, mucs: mucs, cat: cat };
}

/**
 * Lệnh thuVienDocFile — đọc nội dung chữ của MỘT file trong thư mục 02.
 * duLieu: { fileId }
 * Đọc được: file chữ (text/*, .md, .json, .csv, .txt), Google Tài liệu (xuất ra chữ thường).
 * File khác (ảnh, PDF, Word…) trả { docDuoc: false } kèm thông tin file, không đọc nội dung.
 * Trả: { id, ten, mimeType, kichThuoc, duongDan, docDuoc, noiDung, catBot }
 */
function lenhThuVienDocFile(duLieu) {
  if (!duLieu.fileId) nem_('THIEU_DU_LIEU', 'Chưa có fileId.');
  var goc = thuMucGoc_();
  var tep = DriveApp.getFileById(String(duLieu.fileId));
  var dd = duongDanTrongGoc_(tep, goc.getId());
  if (!dd) nem_('NGOAI_THU_VIEN', 'File này không nằm trong "' + TEN_THU_MUC_GOC + '".');

  var mime = tep.getMimeType();
  var ten = tep.getName();
  var kq = { id: tep.getId(), ten: ten, mimeType: mime, kichThuoc: tep.getSize(), duongDan: dd, docDuoc: false, noiDung: null, catBot: false };

  var laChu = /^text\//.test(mime) || mime === 'application/json' ||
    /\.(md|markdown|txt|json|csv|tsv)$/i.test(ten);
  if (mime === 'application/vnd.google-apps.document') {
    var phanHoi = UrlFetchApp.fetch(
      'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(tep.getId()) + '/export?mimeType=text/plain',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (phanHoi.getResponseCode() !== 200) nem_('KHONG_DOC_DUOC', 'Không xuất được Google Tài liệu ra chữ (mã ' + phanHoi.getResponseCode() + ').');
    kq.docDuoc = true;
    kq.noiDung = phanHoi.getContentText('UTF-8');
  } else if (laChu) {
    if (tep.getSize() > TV_TOI_DA_BYTE) {
      kq.catBot = true;
      kq.docDuoc = true;
      kq.noiDung = tep.getBlob().getDataAsString('UTF-8').slice(0, TV_TOI_DA_BYTE);
    } else {
      kq.docDuoc = true;
      kq.noiDung = tep.getBlob().getDataAsString('UTF-8');
    }
  }
  if (kq.noiDung && kq.noiDung.length > TV_TOI_DA_BYTE) { kq.noiDung = kq.noiDung.slice(0, TV_TOI_DA_BYTE); kq.catBot = true; }
  return kq;
}

function thoiGian_(d) {
  return d ? Utilities.formatDate(d, MUI_GIO, "yyyy-MM-dd'T'HH:mm:ssXXX") : null;
}
