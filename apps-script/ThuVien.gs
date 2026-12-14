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
var TV_TOI_DA_BYTE = 2 * 1024 * 1024; // tối đa 2 MB mỗi lần đọc file chữ
var TV_TOI_DA_OFFICE = 20 * 1024 * 1024; // Word, PowerPoint có ảnh bên trong nên cho tới 20 MB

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
 * Đọc được: file chữ (text/*, .md, .json, .csv, .txt), Google Tài liệu, Google Trang trình bày, Word (.docx), PowerPoint (.pptx).
 * File khác (ảnh, PDF, .doc, .ppt…) trả { docDuoc: false } kèm thông tin file, không đọc nội dung.
 * Trả: { id, ten, mimeType, kichThuoc, duongDan, docDuoc, noiDung, catBot }
 */
function lenhThuVienDocFile(duLieu) {
  var f = layTepTrongGoc_(duLieu.fileId), tep = f.tep;
  var kq = { id: tep.getId(), ten: tep.getName(), mimeType: tep.getMimeType(), kichThuoc: tep.getSize(), duongDan: f.duongDan, docDuoc: false, noiDung: null, catBot: false };
  var doc = docPhanFile_(tep);
  if (doc) {
    kq.docDuoc = true;
    kq.catBot = doc.catBot;
    kq.noiDung = doc.phan.map(function (p) { return (p.ten ? '[' + p.ten + ']\n' : '') + p.chu; }).join('\n\n');
  }
  if (kq.noiDung && kq.noiDung.length > TV_TOI_DA_BYTE) { kq.noiDung = kq.noiDung.slice(0, TV_TOI_DA_BYTE); kq.catBot = true; }
  return kq;
}

/** File theo mã, chỉ khi nằm trong 02: { tep, duongDan }. */
function layTepTrongGoc_(fileId) {
  if (!fileId) nem_('THIEU_DU_LIEU', 'Chưa có fileId.');
  var tep = DriveApp.getFileById(String(fileId));
  var dd = duongDanTrongGoc_(tep, thuMucGoc_().getId());
  if (!dd) nem_('NGOAI_THU_VIEN', 'File này không nằm trong "' + TEN_THU_MUC_GOC + '".');
  return { tep: tep, duongDan: dd };
}

/**
 * Chữ của một file: { phan: [{ ten ("Slide 3", null nếu file không chia phần), chu }], catBot }, null nếu không đọc được loại này.
 * Word, PowerPoint là file nén chứa XML: lấy chữ ngay trên máy chủ, không gửi đi đâu. Chữ nằm trong ảnh thì không lấy được.
 */
function docPhanFile_(tep) {
  var mime = tep.getMimeType(), ten = tep.getName();
  if (/\.docx$/i.test(ten) || mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') return docOffice_(tep, docWord_);
  if (/\.pptx$/i.test(ten) || mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') return docOffice_(tep, docSlide_);

  var laChu = /^text\//.test(mime) || mime === 'application/json' ||
    /\.(md|markdown|txt|json|csv|tsv)$/i.test(ten);
  var chu;
  if (mime === 'application/vnd.google-apps.document' || mime === 'application/vnd.google-apps.presentation') {
    var phanHoi = UrlFetchApp.fetch(
      'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(tep.getId()) + '/export?mimeType=text/plain',
      { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
    if (phanHoi.getResponseCode() !== 200) nem_('KHONG_DOC_DUOC', 'Không xuất được file Google ra chữ (mã ' + phanHoi.getResponseCode() + ').');
    chu = phanHoi.getContentText('UTF-8');
  } else if (laChu) {
    chu = tep.getBlob().getDataAsString('UTF-8');
  } else {
    return null;
  }
  chu = chu.replace(/\r\n?/g, '\n');
  return { phan: [{ ten: null, chu: chu.slice(0, TV_TOI_DA_BYTE) }], catBot: chu.length > TV_TOI_DA_BYTE };
}

function docOffice_(tep, docRuot) {
  if (tep.getSize() > TV_TOI_DA_OFFICE) nem_('QUA_DAI', 'File lớn hơn 20 MB.');
  var ruot = {};
  try {
    Utilities.unzip(tep.getBlob().setContentType('application/zip')).forEach(function (b) { ruot[b.getName()] = b; });
  } catch (err) {
    nem_('KHONG_DOC_DUOC', 'File "' + tep.getName() + '" bị hỏng hoặc có đặt mật khẩu, không mở được.');
  }
  return { phan: docRuot(function (ten) { return ruot[ten] ? ruot[ten].getDataAsString('UTF-8') : ''; }, Object.keys(ruot)), catBot: false };
}

/** Chữ trong XML của Office, mỗi đoạn văn một dòng. the: "w" (Word) hoặc "a" (PowerPoint). */
function chuTrongXml_(xml, the) {
  var mau = new RegExp('<' + the + ':t(?:\\s[^>]*)?>([^<]*)</' + the + ':t>|<' + the + ':(tab|br|cr)(?:\\s[^>]*)?/?>', 'g');
  // Khung chữ của Word được ghi hai lần (bản mới và bản cho Word cũ): bỏ bản cho Word cũ.
  return xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '').split('</' + the + ':p>').map(function (doan) {
    var s = '', m;
    mau.lastIndex = 0;
    while ((m = mau.exec(doan))) s += m[2] ? (m[2] === 'tab' ? ' ' : '\n') : giaiMaXml_(m[1]);
    return s.replace(/[ \t\u00a0]+/g, ' ').trim();
  }).filter(Boolean).join('\n');
}

function giaiMaXml_(s) {
  var ten = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
  return s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, function (_, hex, so, chu) {
    return chu ? ten[chu.toLowerCase()] : String.fromCodePoint(parseInt(hex || so, hex ? 16 : 10));
  });
}

function docWord_(doc) {
  return [{ ten: null, chu: chuTrongXml_(doc('word/document.xml'), 'w') }];
}

/** Slide theo đúng thứ tự trình chiếu (tên file bên trong không theo thứ tự này khi slide từng bị đổi chỗ). */
function docSlide_(doc, cacTen) {
  var noi = {}, thuTu = [];
  (doc('ppt/_rels/presentation.xml.rels').match(/<Relationship\s[^>]*>/g) || []).forEach(function (r) {
    var id = /\sId="([^"]*)"/.exec(r), toi = /\sTarget="([^"]*)"/.exec(r);
    if (id && toi) noi[id[1]] = 'ppt/' + toi[1].replace(/^\/ppt\//, '');
  });
  (doc('ppt/presentation.xml').match(/<p:sldId\s[^>]*>/g) || []).forEach(function (r) {
    var id = /\sr:id="([^"]*)"/.exec(r);
    if (id && cacTen.indexOf(noi[id[1]]) >= 0) thuTu.push(noi[id[1]]);
  });
  if (!thuTu.length) {
    var so = function (t) { return Number(/(\d+)\.xml$/.exec(t)[1]); };
    thuTu = cacTen.filter(function (t) { return /^ppt\/slides\/slide\d+\.xml$/.test(t); }).sort(function (a, b) { return so(a) - so(b); });
  }
  return thuTu.map(function (t, i) {
    // Số trang tự động không phải nội dung.
    return { ten: 'Slide ' + (i + 1), chu: chuTrongXml_(doc(t).replace(/<a:fld\s[\s\S]*?<\/a:fld>/g, ''), 'a') };
  }).filter(function (p) { return p.chu; });
}

function thoiGian_(d) {
  return d ? Utilities.formatDate(d, MUI_GIO, "yyyy-MM-dd'T'HH:mm:ssXXX") : null;
}
