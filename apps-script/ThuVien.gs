/**
 * Thư viện 02 Tài liệu gốc. SPEC.md mục 3.3, 3.6, 5.2.
 * Claude giữ file này; Gemini không sửa.
 *
 * - Với thư mục 02 chỉ đọc và THÊM file người dùng tải lên. Không sửa, ghi đè, đổi tên, di chuyển hay xóa file nào trong đó.
 * - Hai thư mục phụ nằm cạnh hộp thư Claude: "Tải lên tạm" và "Chữ đọc từ ảnh" (3.6).
 * - Lệnh đọc chỉ trả về file/thư mục NẰM TRONG thư mục "02 Tài liệu gốc".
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

/* ---------- Tải file lên (SPEC 3.6) ---------- */

var TL_TOI_DA_BYTE = 15 * 1024 * 1024;
var TL_TAM_NGAY = 7;                      // file tạm bỏ dở quá số ngày này thì vào thùng rác
var TEN_THU_MUC_TAM = 'Tải lên tạm';
var TEN_THU_MUC_CHU = 'Chữ đọc từ ảnh';

/** Loại file nhận tải lên. dau: các byte đầu file phải có (tại vị trí tu). */
var LOAI_TAI_LEN = {
  pdf: { mime: 'application/pdf', dau: '%PDF' },
  jpg: { mime: 'image/jpeg', dau: '\u00ff\u00d8\u00ff' }, jpeg: { mime: 'image/jpeg', dau: '\u00ff\u00d8\u00ff' },
  png: { mime: 'image/png', dau: '\u0089PNG' }, webp: { mime: 'image/webp', dau: 'WEBP', tu: 8 },
  heic: { mime: 'image/heic', dau: 'ftyp', tu: 4 }, heif: { mime: 'image/heif', dau: 'ftyp', tu: 4 },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', dau: 'PK' },
  pptx: { mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', dau: 'PK' },
  txt: { mime: 'text/plain' }, md: { mime: 'text/markdown' }, csv: { mime: 'text/csv' }, tsv: { mime: 'text/tab-separated-values' },
  json: { mime: 'application/json' }
};

/** Mục đầu tiên chưa bị bỏ vào thùng rác, null nếu không có. */
function mucDau_(it) {
  while (it.hasNext()) { var m = it.next(); if (!m.isTrashed()) return m; }
  return null;
}

/** Thư mục phụ cạnh hộp thư Claude; tao thì tạo nếu chưa có (gọi trong khóa). */
function thuMucPhu_(ten, tao) {
  var cha = DriveApp.getFileById(canThuocTinh_('ID_FILE_HOP_THU')).getParents().next();
  return mucDau_(cha.getFoldersByName(ten)) || (tao ? cha.createFolder(ten) : null);
}

/** Tên → mã không dấu, giống maMon() trong du-lieu.js. */
function maKhongDau_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Thư mục của một môn trong 02: trùng tên môn, không kể dấu và hoa thường. tao thì tạo nếu chưa có (gọi trong khóa). */
function thuMucMon_(monTen, tao) {
  var goc = thuMucGoc_(), ma = maKhongDau_(monTen), it = goc.getFolders(), gan = null;
  while (it.hasNext()) {
    var f = it.next();
    if (f.isTrashed()) continue;
    if (f.getName() === monTen) return f;
    if (!gan && ma && maKhongDau_(f.getName()) === ma) gan = f;
  }
  return gan || (tao ? goc.createFolder(String(monTen).replace(/[\/\\]/g, '-')) : null);
}

/** File được phép nhập: nằm trong 02, hoặc là file tạm vừa tải lên. Trả { tep, duongDan, tam }. */
function layTepNhap_(fileId) {
  if (!fileId) nem_('THIEU_DU_LIEU', 'Chưa có fileId.');
  var tep = DriveApp.getFileById(String(fileId)), tam = thuMucPhu_(TEN_THU_MUC_TAM, false), cha = tep.getParents();
  while (tam && cha.hasNext()) {
    if (cha.next().getId() !== tam.getId()) continue;
    if (tep.isTrashed()) nem_('KHONG_TIM_THAY', 'File tạm này đã được dọn. Tải lại file để làm tiếp.');
    return { tep: tep, duongDan: [], tam: true };
  }
  var f = layTepTrongGoc_(fileId);
  return { tep: f.tep, duongDan: f.duongDan, tam: false };
}

/** Lưu một file vào thư mục (gọi trong khóa). Trùng nội dung thì dùng file đã có; trùng tên thì thêm "(2)". Trả { tep, daCo }. */
function luuTep_(thuMuc, ten, mime, bytes) {
  var dau = bamByte_(bytes), it = thuMuc.getFiles(), tenDaCo = {};
  while (it.hasNext()) {
    var t = it.next();
    if (t.isTrashed()) continue;
    if (t.getSize() === bytes.length && bamByte_(t.getBlob().getBytes()) === dau) return { tep: t, daCo: true };
    tenDaCo[t.getName().toLowerCase()] = true;
  }
  var duoi = /\.[^.]+$/.exec(ten)[0], than = ten.slice(0, -duoi.length), moi = ten;
  for (var n = 2; tenDaCo[moi.toLowerCase()]; n++) moi = than + ' (' + n + ')' + duoi;
  return { tep: thuMuc.createFile(Utilities.newBlob(bytes, mime, moi)), daCo: false };
}

function bamByte_(bytes) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

/* ---------- Bản chép chữ của ảnh, PDF (SPEC 3.6) ---------- */

/** "anh" · "pdf" · null (file không cần chép chữ). */
function loaiChep_(tep) {
  var mime = tep.getMimeType(), ten = tep.getName();
  if (mime === 'application/pdf' || /\.pdf$/i.test(ten)) return 'pdf';
  return /^image\/(jpeg|png|webp|heic|heif)$/.test(mime) ? 'anh' : null;
}

function dauTep_(tep) { return tep.getSize() + '|' + tep.getLastUpdated().getTime(); }

/** Bản chép đã lưu: { tep (null khi chưa có), chu: { dau, tongTrang, trang, thu } }. File gốc đã đổi thì trả bản trống. */
function docChuTrang_(tep) {
  var thuMuc = thuMucPhu_(TEN_THU_MUC_CHU, false), dau = dauTep_(tep);
  var luu = thuMuc ? mucDau_(thuMuc.getFilesByName(tep.getId() + '.json')) : null, o = null;
  if (luu) { try { o = JSON.parse(luu.getBlob().getDataAsString('UTF-8')); } catch (err) { console.error('Bản chép chữ bị hỏng, chép lại.'); } }
  if (!o || o.dau !== dau || !o.trang || !o.thu) o = { dau: dau, tongTrang: null, trang: {}, thu: {} };
  return { tep: luu, chu: o };
}

/** Ghi bản chép (gọi trong khóa). */
function ghiChuTrang_(tep, mo) {
  var s = JSON.stringify(mo.chu);
  if (mo.tep) mo.tep.setContent(s);
  else thuMucPhu_(TEN_THU_MUC_CHU, true).createFile(tep.getId() + '.json', s, 'application/json');
}

/** Các trang đã chép trong khoảng [tu, den], dạng giống docPhanFile_: [{ ten: "Trang 3", chu }]. Bỏ trang trống. */
function phanTrang_(chu, tu, den) {
  return Object.keys(chu.trang).map(Number).filter(function (n) { return n >= tu && n <= den && chu.trang[n]; })
    .sort(function (a, b) { return a - b; }).map(function (n) { return { ten: 'Trang ' + n, chu: chu.trang[n] }; });
}

function thoiGian_(d) {
  return d ? Utilities.formatDate(d, MUI_GIO, "yyyy-MM-dd'T'HH:mm:ssXXX") : null;
}
