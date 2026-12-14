/**
 * Nhập câu hỏi từ thư viện 02 hoặc file tải lên, qua khay chờ. SPEC.md mục 3.3, 3.5, 3.6, 5.2.
 * Claude giữ file này; Gemini không sửa.
 *
 * - Với thư mục 02 chỉ thêm file người dùng tải lên. Khay là khay-cho.json, nằm cạnh hộp thư Claude.
 * - Câu trong khay chưa phải câu Học. Web đưa vào Học khi người dùng duyệt (du-lieu.js).
 * - Gemini chỉ được chép từ tài liệu. Máy chủ so lại nguyên văn, chỗ không khớp thì bỏ hoặc ghi vào canDoiChieu.
 */

var KHAY = {
  toiDaCau: 2000,               // tối đa số câu nằm trong khay
  cauMoiLuot: 8,                // tối đa số câu mỗi lần tìm đáp án
  chuMoiPhan: 20000,            // file dài tách từng phần, mỗi phần một lượt Gemini
  chuGoiDau: 1000,              // phần không thấy câu nào: phần sau lặp lại đoạn cuối, để không đứt câu
  chuTaiLieu: 160000,           // tối đa chữ tài liệu gửi kèm khi tìm đáp án
  chuMoiDoan: 1200,             // file không chia sẵn slide thì cắt thành đoạn cỡ này
  fileMoiMon: 40,               // tối đa số file đọc khi tìm đáp án
  trangMoiLuot: 5,              // số trang ảnh, PDF chép chữ mỗi lượt Gemini
  trangMoiLan: 50,              // số trang tối đa mỗi lần nhập
  lanThuTrang: 2                // trang không chép được sau số lần này thì bỏ qua và báo lại
};

/** Tách câu: mô hình dự phòng trước (500 lượt mỗi ngày), vì máy chủ so lại nguyên văn từng câu. Là hàm để không phụ thuộc thứ tự nạp file .gs. */
function cachTachCau_() {
  return [{ ten: MO_HINH_DU_PHONG, json: true, nhan: 'gemini-nhanh' }].concat(CACH_NHANH_JSON);
}

/* ---------- So chữ ---------- */

/** Bỏ dấu đầu dòng: "Câu 1.", "1.", "a)", "-". */
function boDauDong_(s) {
  return String(s === null || s === undefined ? '' : s).replace(/^\s*(?:câu\s+\d{1,3}\s*[.:)]|[-–•*+▪]|\(?\d{1,3}[.)]|\(?[a-hA-H][.)])\s+/i, '');
}

/** Để so nguyên văn: chỉ giữ chữ, số, %, và dấu chấm phẩy nằm giữa hai chữ số (1,5 khác 15). */
function gonChu_(s) {
  return String(s === null || s === undefined ? '' : s).normalize('NFC').toLowerCase()
    .replace(/[^\p{L}\p{N}%.,]+/gu, ' ').replace(/(?<!\p{N})[.,]|[.,](?!\p{N})/gu, '').replace(/\s+/g, '');
}

/** Phần của các dòng trong `chu` có nguyên văn trong `goc` (đã gọn), tính theo độ dài: 0–1. */
function phanKhop_(chu, goc) {
  var tong = 0, khop = 0;
  String(chu || '').split('\n').forEach(function (dong) {
    var g = gonChu_(boDauDong_(dong));
    if (!g) return;
    tong += g.length;
    if (goc.indexOf(g) >= 0) khop += g.length;
  });
  return tong ? khop / tong : 0;
}

/** Hai câu hỏi trùng khi cùng chữ và cùng các lựa chọn. */
function khoaCau_(c) {
  return [c.cauHoi].concat(c.luaChon || []).map(function (x) { return gonPhuongAn_(boDauDong_(x)).replace(/[.?:!…]+$/, ''); }).join('|');
}

function dapAnGon_(c) {
  if (c.dapAn === null || c.dapAn === undefined || c.dapAn === '') return '';
  return gonPhuongAn_((c.luaChon || []).length ? c.luaChon[c.dapAn] : c.dapAn);
}

function tapTu_(s) {
  var tap = {};
  String(s || '').normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).forEach(function (t) { if (t) tap[t] = true; });
  return Object.keys(tap);
}

/** Câu trên web gần giống câu này (từ 70% số từ chung), để nhắc người dùng; không tự bỏ. */
function cauGanGiong_(cauHoi, cacCauWeb) {
  var a = tapTu_(cauHoi), tot = null, diem = 0.7;
  if (a.length < 4) return null;
  cacCauWeb.forEach(function (w) {
    var chung = a.filter(function (t) { return w.tu.indexOf(t) >= 0; }).length;
    var d = chung / (a.length + w.tu.length - chung);
    if (d >= diem) { diem = d; tot = w.id; }
  });
  return tot;
}

function bam_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('').slice(0, 14);
}

/* ---------- Khay ---------- */

/** Mở khay; taoMoi thì tạo file nếu chưa có (gọi trong khóa). */
function moKhay_(taoMoi) {
  var id = thuocTinh_('ID_FILE_KHAY'), tep;
  if (!id) {
    var trong = { phienBan: 1, cau: {} };
    if (!taoMoi) return { tep: null, khay: trong };
    tep = DriveApp.getFileById(canThuocTinh_('ID_FILE_HOP_THU')).getParents().next()
      .createFile('khay-cho.json', JSON.stringify(trong), 'application/json');
    PropertiesService.getScriptProperties().setProperty('ID_FILE_KHAY', tep.getId());
    return { tep: tep, khay: trong };
  }
  tep = DriveApp.getFileById(id);
  var khay = JSON.parse(tep.getBlob().getDataAsString('UTF-8'));
  if (!khay.cau || typeof khay.cau !== 'object' || Array.isArray(khay.cau)) nem_('LOI_MAY_CHU', 'File khay chờ không đúng cấu trúc.');
  return { tep: tep, khay: khay };
}

function ghiKhay_(mo) {
  mo.khay.capNhatLuc = bayGio_();
  mo.tep.setContent(JSON.stringify(mo.khay));
}

/** Lệnh khayDoc → { cau: [ { id, ... } ] } theo thứ tự trong file nguồn. */
function lenhKhayDoc() {
  var cau = moKhay_(false).khay.cau;
  return { cau: Object.keys(cau).map(function (id) { return Object.assign({ id: id }, cau[id]); }) };
}

/** Lệnh khayBo — bỏ câu khỏi khay. duLieu: { ids } → { daBo }. Không đụng câu Học hay file trong 02. */
function lenhKhayBo(yc) {
  var ids = Array.isArray(yc.ids) ? yc.ids.map(String) : [];
  if (!ids.length) nem_('THIEU_DU_LIEU', 'Chưa chọn câu nào.');
  return trongKhoa_(function () {
    var mo = moKhay_(false), dem = 0;
    ids.forEach(function (id) {
      if (Object.prototype.hasOwnProperty.call(mo.khay.cau, id)) { delete mo.khay.cau[id]; dem++; }
    });
    if (dem) ghiKhay_(mo);
    return { daBo: dem };
  });
}

var TRUONG_SUA_KHAY = ['chuDe', 'cauHoi', 'luaChon', 'dapAn', 'giaiThich'];

/** Lệnh khaySua — người dùng sửa một câu trong khay. duLieu: { id, vGoc, truong } → { cau }. */
function lenhKhaySua(yc) {
  var truong = yc.truong || {};
  return trongKhoa_(function () {
    var mo = moKhay_(false), id = String(yc.id);
    var c = Object.prototype.hasOwnProperty.call(mo.khay.cau, id) ? mo.khay.cau[id] : null;
    if (!c) nem_('KHONG_TIM_THAY', 'Câu này không còn trong khay.');
    if ((c._v || 0) !== (yc.vGoc || 0)) nem_('XUNG_DOT', 'Câu này vừa được sửa ở nơi khác.', Object.assign({ id: id }, c));
    var cu = dapAnGon_(c);
    TRUONG_SUA_KHAY.forEach(function (t) { if (truong[t] !== undefined) c[t] = truong[t]; });
    // Đáp án do người dùng sửa: không còn là đáp án của file hay của kho, đoạn trích cũ không chứng minh cho nó nữa.
    if (dapAnGon_(c) !== cu) {
      c.nguonDapAn = dapAnGon_(c) ? 'ban' : null;
      c.trich = []; c.nguonGoc = null; c.timDapAn = null;
    }
    c.canDoiChieu = [];
    c._v = (c._v || 0) + 1;
    ghiKhay_(mo);
    return { cau: Object.assign({ id: id }, c) };
  });
}

/* ---------- Tải file lên, chép chữ từ ảnh và PDF (SPEC 3.6) ---------- */

/**
 * Lệnh khayTaiLen — nhận một file từ web. duLieu: { monId, cach: "02" | "tam", ten, noiDung (base64) }
 * Trả { fileId, ten, daCo (trùng nội dung file đã có, dùng lại), tam, canChep }.
 */
function lenhKhayTaiLen(yc) {
  var mon = (docDuLieu_().duLieu.mon || {})[yc.monId];
  if (!mon) nem_('KHONG_TIM_THAY', 'Không có môn này trên web.');
  if (yc.cach !== '02' && yc.cach !== 'tam') nem_('THIEU_DU_LIEU', 'Chưa chọn nơi lưu file.');
  var ten = String(yc.ten || '').normalize('NFC').replace(/[\/\\\x00-\x1f\x7f]+/g, ' ').replace(/^[.\s]+/, '').trim();
  var duoi = (/\.([a-z0-9]+)$/i.exec(ten) || [])[1], loai = duoi && Object.prototype.hasOwnProperty.call(LOAI_TAI_LEN, duoi.toLowerCase()) ? LOAI_TAI_LEN[duoi.toLowerCase()] : null;
  if (!loai) nem_('SAI_DINH_DANG', 'Web không nhận loại file này. Nhận: Word .docx, PowerPoint .pptx, PDF, ảnh, .txt, .md, .csv, .json.');
  if (ten.length > 120) ten = ten.slice(0, 119 - duoi.length).trim() + '.' + duoi;

  var ma = String(yc.noiDung || ''), bytes;
  if (!ma) nem_('THIEU_DU_LIEU', 'File không có nội dung.');
  if (ma.length > TL_TOI_DA_BYTE / 3 * 4 + 4) nem_('QUA_DAI', 'File lớn hơn 15 MB.');
  try { bytes = Utilities.base64Decode(ma); } catch (err) { nem_('SAI_DINH_DANG', 'File gửi lên bị hỏng trên đường đi, thử lại.'); }
  if (loai.dau) {
    if (!coDau_(bytes, loai)) nem_('SAI_DINH_DANG', 'Nội dung file không đúng loại .' + duoi.toLowerCase() + '. File có thể bị hỏng, có đặt mật khẩu hoặc bị đổi đuôi tên.');
  } else {
    if (bytes.length > TV_TOI_DA_BYTE) nem_('QUA_DAI', 'File chữ lớn hơn 2 MB.');
    for (var j = 0; j < bytes.length && j < 2000; j++) if (bytes[j] === 0) nem_('SAI_DINH_DANG', 'File này không phải file chữ UTF-8. Lưu lại dạng UTF-8 hoặc Word rồi thử lại.');
  }

  var tam = yc.cach === 'tam';
  var luu = trongKhoa_(function () {
    if (tam) donTam_();
    var kq = luuTep_(tam ? thuMucPhu_(TEN_THU_MUC_TAM, true) : thuMucMon_(mon.ten, true), ten, loai.mime, bytes);
    // Dấu nội dung giữ mã câu không đổi khi tải lại cùng một file sau khi bản tạm đã được dọn.
    if (tam && !kq.daCo) kq.tep.setDescription('sha256:' + bamByte_(bytes));
    return kq;
  });
  return { fileId: luu.tep.getId(), ten: luu.tep.getName(), daCo: luu.daCo, tam: tam, canChep: !!loaiChep_(luu.tep) };
}

/** File có đúng các byte đặc trưng của loại đó không. Phần đầu PDF được phép lùi lại tới 1024 byte. */
function coDau_(bytes, loai) {
  for (var tu = loai.tu || 0, het = loai.mime === 'application/pdf' ? 1024 : tu; tu <= het; tu++) {
    for (var i = 0; i < loai.dau.length && (bytes[tu + i] & 255) === loai.dau.charCodeAt(i);) i++;
    if (i === loai.dau.length) return true;
  }
  return false;
}

/** Lệnh khayXoaTam — nhập xong thì bỏ file tạm vào thùng rác. duLieu: { fileId } → { daXoa }. File ngoài chỗ tạm thì từ chối. */
function lenhKhayXoaTam(yc) {
  return trongKhoa_(function () {
    var f = layTepNhap_(yc.fileId);
    if (!f.tam) nem_('NGOAI_THU_VIEN', 'File này không nằm trong chỗ tạm nên không được dọn.');
    boTam_(f.tep);
    return { daXoa: true };
  });
}

function boTam_(tep) {
  var chu = docChuTrang_(tep).tep;
  if (chu) chu.setTrashed(true);
  tep.setTrashed(true);
}

/** File tạm bỏ dở quá hạn thì vào thùng rác. Chỉ xét file nằm ngay trong thư mục tạm. */
function donTam_() {
  var thuMuc = thuMucPhu_(TEN_THU_MUC_TAM, false), it = thuMuc ? thuMuc.getFiles() : null, han = Date.now() - TL_TAM_NGAY * 86400000, cu = [];
  while (it && it.hasNext()) { var t = it.next(); if (!t.isTrashed() && t.getLastUpdated().getTime() < han) cu.push(t); }
  cu.forEach(boTam_);
}

/** Khoảng trang [tu, den] người dùng chọn, đã gọt theo giới hạn và số trang thật (tong null khi chưa biết). */
function khoangTrang_(yc, tong) {
  var tu = Math.max(1, Math.floor(Number(yc.tuTrang)) || 1), den = Math.floor(Number(yc.denTrang)) || 0;
  if (den && den < tu) nem_('THIEU_DU_LIEU', 'Trang cuối phải sau trang đầu.');
  if (den && den - tu + 1 > KHAY.trangMoiLan) nem_('QUA_DAI', 'Mỗi lần đọc tối đa ' + KHAY.trangMoiLan + ' trang.');
  if (tong && tu > tong) nem_('THIEU_DU_LIEU', 'File chỉ có ' + tong + ' trang.');
  return { tu: tu, den: Math.min(den || tu + KHAY.trangMoiLan - 1, tong || Infinity) };
}

/** Tình trạng các trang trong khoảng: chuaXong (còn phải chép), hong (đã thử đủ lần mà không được). */
function soatTrang_(chu, k) {
  var kq = { xong: 0, chuaXong: [], hong: [] };
  for (var n = k.tu; n <= k.den; n++) {
    if (chu.trang[n] !== undefined) kq.xong++;
    else if ((chu.thu[n] || 0) >= KHAY.lanThuTrang) kq.hong.push(n);
    else kq.chuaXong.push(n);
  }
  return kq;
}

/**
 * Lệnh khayChepChu — chép chữ một nhóm trang của ảnh hoặc PDF, mỗi lần gọi tối đa một lượt Gemini.
 * duLieu: { fileId, tuTrang, denTrang, thuLai (thử lại các trang đã hỏng; chỉ gửi ở lần gọi đầu) }
 * Trả { tu, den, tongTrang, daXong (số trang đã chép hoặc đã bỏ qua), tong (số trang trong khoảng), trangHong, xong }. Gọi lặp đến khi xong.
 */
function lenhKhayChepChu(yc) {
  var tep = layTepNhap_(yc.fileId).tep, loai = loaiChep_(tep);
  if (!loai) nem_('KHONG_DOC_DUOC', 'File này không phải ảnh hay PDF.');
  if (tep.getSize() > TV_TOI_DA_OFFICE) nem_('QUA_DAI', 'File lớn hơn 20 MB.');
  var chu = docChuTrang_(tep).chu;
  if (loai === 'anh') chu.tongTrang = 1;
  var k = khoangTrang_(yc, chu.tongTrang);
  if (laDung_(yc.thuLai)) for (var n = k.tu; n <= k.den; n++) if (chu.trang[n] === undefined && chu.thu[n]) chu.thu[n] = KHAY.lanThuTrang - 1;

  var can = soatTrang_(chu, k).chuaXong;
  if (can.length) {
    // Trang từng hỏng thì thử riêng, để một trang xấu không kéo hỏng cả nhóm.
    var nhom = [can[0]];
    if (!chu.thu[can[0]]) for (var i = 1; i < can.length && nhom.length < KHAY.trangMoiLuot && can[i] === can[i - 1] + 1 && !chu.thu[can[i]]; i++) nhom.push(can[i]);
    var r = chepTrangGemini_(tep, loai, nhom, chu);
    chu = trongKhoa_(function () {
      var mo = docChuTrang_(tep);
      if (laDung_(yc.thuLai)) for (var n = k.tu; n <= k.den; n++) if (mo.chu.thu[n]) mo.chu.thu[n] = KHAY.lanThuTrang - 1;
      mo.chu.tongTrang = r.tongTrang;
      Object.keys(r.trang).forEach(function (so) { mo.chu.trang[so] = r.trang[so]; delete mo.chu.thu[so]; });
      nhom.forEach(function (so) {
        if (mo.chu.trang[so] === undefined && (!r.tongTrang || so <= r.tongTrang)) mo.chu.thu[so] = (chu.thu[so] || 0) + 1;
      });
      // Chưa biết số trang mà mấy trang đầu đều hỏng: dừng hẳn, xóa số lần thử để bấm lại là thử lại từ đầu.
      var biTuChoi = !r.tongTrang && soatTrang_(mo.chu, k).hong.length >= KHAY.trangMoiLuot;
      if (biTuChoi) mo.chu.thu = {};
      ghiChuTrang_(tep, mo);
      return biTuChoi ? null : mo.chu;
    });
    if (!chu) nem_('KHONG_DOC_DUOC', 'Gemini từ chối đọc file này. Thử chụp ảnh từng trang rồi tải lên.');
    if (chu.tongTrang && k.tu > chu.tongTrang) nem_('THIEU_DU_LIEU', 'File chỉ có ' + chu.tongTrang + ' trang.');
    k = khoangTrang_(yc, chu.tongTrang);
  }
  var s = soatTrang_(chu, k), tong = k.den - k.tu + 1;
  return { tu: k.tu, den: k.den, tongTrang: chu.tongTrang, daXong: tong - s.chuaXong.length, tong: tong, trangHong: s.hong, xong: !s.chuaXong.length };
}

/** Một lượt Gemini chép các trang trong nhom. Trả { tongTrang, trang: { số: chữ } }; trang thiếu thì không có trong kết quả. */
function chepTrangGemini_(tep, loai, nhom, chu) {
  var heThong = [
    'Bạn chép lại chữ trong ảnh hoặc PDF tài liệu học tập thành văn bản. Bạn chỉ chép.',
    '# Cách chép',
    '- Chép đúng từng chữ, kể cả lỗi chính tả. Không sửa, không dịch, không tóm tắt, không thêm, không trả lời câu hỏi trong tài liệu.',
    '- Dòng đầu tiên của câu trả lời: TONG_TRANG: <tổng số trang của file>.',
    '- Mỗi trang bắt đầu bằng một dòng riêng ===TRANG n===. n là thứ tự trang trong file, trang đầu tiên là 1, không phải số in trên trang. Trang không có chữ vẫn ghi dòng đó.',
    '- Chép hết mọi chữ trên trang theo thứ tự đọc; trang chia cột thì hết cột này mới sang cột sau. Bỏ số trang và đầu trang, chân trang lặp lại.',
    '- Dòng bị ngắt chỉ vì hết chiều rộng thì nối lại. Mỗi tiêu đề, câu hỏi, lựa chọn, ý gạch đầu dòng nằm trên một dòng riêng.',
    '- Bảng: mỗi hàng một dòng, các ô cách nhau bằng " | ". Công thức viết thành chữ trên một dòng.',
    '- Hình vẽ, biểu đồ, sơ đồ: ghi [hình] ở đúng chỗ, không mô tả. Chữ không đọc được: ghi [không rõ], không đoán.',
    '- Lựa chọn được khoanh, tô hoặc đánh dấu: ghi thêm [được đánh dấu] ở cuối dòng lựa chọn đó.'
  ].join('\n');
  var loiDan = loai === 'anh' ? 'Chép chữ trong ảnh này. Ảnh là trang 1, file có 1 trang.'
    : 'Chép ' + (nhom.length > 1 ? 'các trang từ ' + nhom[0] + ' đến ' + nhom[nhom.length - 1] : 'đúng trang ' + nhom[0]) + ' của file PDF này. Không chép trang khác.';
  var bytes = tep.getBlob().getBytes(), mime = loai === 'pdf' ? 'application/pdf' : tep.getMimeType(), kq = null;
  try {
    kq = goiCoDuPhong_([{ ten: MO_HINH_DU_PHONG, nhan: 'gemini-nhanh' }], heThong, [{ inlineData: { mimeType: mime, data: Utilities.base64Encode(bytes) } }, { text: loiDan }]);
  } catch (err) {
    if (err && err.kem && err.kem.maHttp === 400) nem_('KHONG_DOC_DUOC', 'Gemini không mở được file này. File có thể bị hỏng hoặc có đặt mật khẩu.');
    // Gemini từ chối trả nội dung: tính là một lần hỏng của các trang này, không chặn các trang khác.
    if (!(err && err.kem && err.kem.khongNoiDung)) throw err;
  }
  var vanBan = kq ? kq.vanBan : '', bao = /TONG_TRANG\s*:\s*(\d+)/.exec(vanBan), doc = {}, thuTu = [];
  var manh = vanBan.split(/^[ \t]*=+[ \t]*TRANG[ \t]+(\d+)[ \t]*=+[ \t]*$/m);
  for (var i = 1; i < manh.length; i += 2) {
    var so = Number(manh[i]);
    if (doc[so] === undefined) thuTu.push(so);
    doc[so] = (doc[so] === undefined ? '' : doc[so] + '\n') + manh[i + 1].replace(/\r/g, '').replace(/```\s*$/, '').trim();
  }
  // Câu trả lời bị dừng giữa chừng thì trang cuối thiếu chữ: bỏ, lần sau chép lại.
  if (kq && kq.ketThuc && kq.ketThuc !== 'STOP' && thuTu.length) delete doc[thuTu[thuTu.length - 1]];

  var daCo = {}, trang = {};
  Object.keys(chu.trang).forEach(function (n) { if (nhom.indexOf(Number(n)) < 0) daCo[gonChu_(chu.trang[n])] = true; });
  nhom.forEach(function (n) {
    if (doc[n] === undefined) return;
    var g = gonChu_(doc[n]);
    if (g.length >= 80 && daCo[g]) return;   // giống hệt một trang khác: Gemini chép nhầm trang
    daCo[g] = true;
    trang[n] = doc[n];
  });
  if (loai === 'anh') return { tongTrang: 1, trang: trang };
  var caoNhat = Math.max.apply(null, [0].concat(Object.keys(chu.trang), Object.keys(trang)).map(Number));
  // Lấy số lớn nhất: báo thiếu trang thì mất câu mà không ai biết, báo thừa thì chỉ hiện trang không đọc được.
  var tong = Math.max(bao ? Number(bao[1]) : chu.tongTrang || 0, caoNhat, demTrangPdf_(bytes));
  if (!kq) return { tongTrang: chu.tongTrang, trang: {} };
  if (!bao && !chu.tongTrang) nem_('LOI_GEMINI', 'Gemini chưa báo được số trang của file, thử lại.');
  return { tongTrang: tong, trang: trang };
}

/** Số trang đọc thẳng từ PDF; 0 khi PDF nén phần mô tả trang. Chỉ dùng làm mức tối thiểu. */
function demTrangPdf_(bytes) {
  var s = Utilities.newBlob(bytes).getDataAsString('ISO-8859-1'), mau = /\/Type\s*\/Page(?![a-zA-Z])/g, so = {}, m;
  while ((m = mau.exec(s))) {
    var doi = s.slice(Math.max(0, m.index - 2000), m.index).match(/\d+\s+\d+\s+obj\b/g);
    if (doi) so[doi[doi.length - 1]] = true;
  }
  return Object.keys(so).length;
}

/* ---------- Tách câu từ một file ---------- */

/**
 * Lệnh khayTachCau — đưa câu hỏi của MỘT file trong 02 hoặc file tạm vào khay.
 * duLieu: { fileId, monId, tu (dòng bắt đầu, từ 0, không bắt buộc), tuTrang, denTrang, noiTiep, thuLai (ảnh, PDF) }
 * File .json soạn sẵn: chuyển thẳng, không gọi Gemini. File chữ, Word, PowerPoint: Gemini tách từng phần.
 * Ảnh, PDF: tách từ bản chép; chưa chép đủ trang thì báo CAN_CHEP_CHU để web gọi khayChepChu trước.
 * thuLai: còn trang từng chép hỏng thì cũng báo CAN_CHEP_CHU, để thử lại các trang đó.
 * noiTiep: web sẽ đọc tiếp các trang sau, nên câu cuối có thể bị cắt ở trang cuối được để lại cho lần sau.
 * Trả: { them, boTrung, ids, tongDong, tiep (dòng bắt đầu của lần gọi sau, null khi hết file), kieu ("soan-san"|"tach"), tam,
 *   trang: null | { tu, den, tongTrang, hong: [số trang], tiep (trang bắt đầu của đợt sau, null khi hết file) } }
 */
function lenhKhayTachCau(yc) {
  var mon = (docDuLieu_().duLieu.mon || {})[yc.monId];
  if (!mon) nem_('KHONG_TIM_THAY', 'Không có môn này trên web.');
  var f = layTepNhap_(yc.fileId);
  var nguon = { loai: f.tam ? 'tai-len' : 'thu-vien-02', fileId: f.tep.getId(), tenFile: f.tep.getName(), thuMuc: f.duongDan[0] || null };
  if (f.tam) nguon.khoa = f.tep.getDescription() || nguon.fileId;
  var kq = { kieu: 'tach', tongDong: 1, tiep: null, tam: f.tam, trang: null }, cau;

  if (/\.json$/i.test(nguon.tenFile)) {
    kq.kieu = 'soan-san';
    cau = docFileSoanSan_(f.tep);
  } else {
    var doc, trang = null;
    if (loaiChep_(f.tep)) {
      var chu = docChuTrang_(f.tep).chu, k = khoangTrang_(yc, chu.tongTrang), soat = soatTrang_(chu, k);
      if (!chu.tongTrang || soat.chuaXong.length || (laDung_(yc.thuLai) && soat.hong.length)) nem_('CAN_CHEP_CHU', 'File này cần chép chữ trước khi tách câu.');
      trang = kq.trang = { tu: k.tu, den: k.den, tongTrang: chu.tongTrang, hong: soat.hong, tiep: k.den < chu.tongTrang ? k.den + 1 : null };
      doc = { phan: phanTrang_(chu, k.tu, k.den) };
      // Khoảng trang không có chữ: đọc từng đợt thì vẫn đi tiếp được tới đợt sau.
      if (!doc.phan.length && (trang.hong.length || (trang.tiep && yc.noiTiep))) return Object.assign(kq, { them: 0, boTrung: 0, ids: [] });
    } else doc = docPhanFile_(f.tep);
    if (!doc) nem_('KHONG_DOC_DUOC', 'Web chưa đọc được loại file này. Đọc được: Word, PowerPoint, PDF, ảnh, Google Tài liệu, .md, .txt, .json soạn sẵn.');
    var dong = dongVanBan_(doc.phan, !!trang), tu = Number(yc.tu) || 0;
    if (!dong.length) nem_('KHONG_CO_CHU', 'File không có chữ nào đọc được. File có thể chỉ gồm ảnh.');
    if (!(tu >= 0 && tu < dong.length)) nem_('THIEU_DU_LIEU', 'File không có dòng ' + (tu + 1) + '.');
    var den = tu, dai = 0;
    while (den < dong.length && (den === tu || dai + dong[den].length <= KHAY.chuMoiPhan)) dai += dong[den++].length;
    cau = tachCauGemini_(dong, tu, den, mon.ten, nguon, !!trang);
    kq.tongDong = dong.length;
    if (den < dong.length) {
      // Câu cuối phần có thể bị cắt dở: bỏ ra, lần sau tách lại trọn từ đầu câu đó (hoặc từ đầu đoạn đọc chung của nó).
      var dau = cau.reduce(function (m, c) { return Math.max(m, c.dauCum); }, -1);
      if (dau > tu) {
        cau = cau.filter(function (c) { return c.dauCum < dau; });
        kq.tiep = dau;
      } else {
        cau.forEach(function (c) { c.canDoiChieu.push('Câu rất dài, có thể bị cắt ở cuối.'); });
        kq.tiep = den;
        for (var n = 0; kq.tiep - 1 > tu && n + dong[kq.tiep - 1].length <= KHAY.chuGoiDau;) n += dong[--kq.tiep].length;
      }
    } else if (trang && trang.tiep && cau.length) {
      // Hết đợt trang nhưng file còn trang sau: câu cuối có thể nằm vắt sang đó.
      var cuoi = cau.reduce(function (m, c) { return Math.max(m, c.dauCum); }, -1), trangCuoi = cuoi >= 0 ? trangCuaDong_(dong, cuoi) : 0;
      if (yc.noiTiep && trangCuoi > trang.tu) {
        cau = cau.filter(function (c) { return c.dauCum < cuoi; });
        trang.tiep = trangCuoi;
      } else {
        cau.forEach(function (c) { if (c.dauCum === cuoi) c.canDoiChieu.push('Câu cuối của phần trang đã chọn, có thể bị cắt ở trang ' + trang.den + '.'); });
      }
    }
  }
  return Object.assign(kq, themVaoKhay_(cau, String(yc.monId), nguon));
}

/** File soạn sẵn: { kho: [câu], doanDoc: [{ id, boiCanh }] } (mẫu 02-Du-lieu-web). */
function docFileSoanSan_(tep) {
  var o;
  if (tep.getSize() > TV_TOI_DA_BYTE) nem_('QUA_DAI', 'File lớn hơn 2 MB.');
  try { o = JSON.parse(tep.getBlob().getDataAsString('UTF-8').replace(/^﻿/, '')); } catch (err) { nem_('SAI_DINH_DANG', 'File .json bị hỏng, không đọc được.'); }
  if (!o || !Array.isArray(o.kho)) nem_('SAI_DINH_DANG', 'File .json này không phải file câu hỏi soạn sẵn (không có danh sách "kho").');
  var doan = {};
  (Array.isArray(o.doanDoc) ? o.doanDoc : []).forEach(function (d) { if (d && d.id) doan[d.id] = d.boiCanh; });
  return o.kho.filter(function (c) { return c && c.id && String(c.cauHoi || '').trim(); }).map(function (c) {
    var luaChon = Array.isArray(c.luaChon) ? c.luaChon.map(String) : [];
    var can = [], dapAn = c.dapAn === undefined || c.dapAn === '' ? null : c.dapAn;
    if (luaChon.length && dapAn !== null && !(Number(dapAn) >= 0 && Number(dapAn) < luaChon.length && Math.floor(Number(dapAn)) === Number(dapAn))) {
      dapAn = null;
      can.push('Đáp án trong file không trỏ tới lựa chọn nào.');
    }
    if (c.boiCanhId && !doan[c.boiCanhId]) can.push('File thiếu đoạn đọc của câu này.');
    var chu = String(c.cauHoi).replace(/\*\*/g, '').trim();
    return {
      maCau: String(c.id), kieu: c.kieu || null, chuDe: c.chuDe || '', nhom: c.nhom || null,
      thuTuNhom: c.thuTu === undefined || c.thuTu === null ? null : Number(c.thuTu),
      boiCanh: c.boiCanh || doan[c.boiCanhId] || null,
      cauHoi: c.huong ? 'Dịch ' + c.huong + ': ' + chu : chu,
      luaChon: luaChon, dapAn: dapAn === null ? null : (luaChon.length ? Number(dapAn) : String(dapAn)),
      // Câu chưa có đáp án thì ô giải thích của file chỉ là lời nhắc, không phải giải thích.
      giaiThich: dapAn === null ? '' : String(c.giaiThich || ''), nguonCau: c.nguonCQ || null, canDoiChieu: can
    };
  });
}

/** Các dòng có chữ của file; file chia slide hoặc trang thì kèm dòng tên. luonGhiTen: một trang vẫn ghi tên, để biết câu nằm trang nào. */
function dongVanBan_(phan, luonGhiTen) {
  var dong = [];
  phan.forEach(function (p) {
    if (phan.length > 1 || luonGhiTen) dong.push('[' + p.ten + ']');
    p.chu.split('\n').forEach(function (d) {
      for (var i = 0; i < d.length; i += KHAY.chuMoiPhan) if (d.trim()) dong.push(d.slice(i, i + KHAY.chuMoiPhan).trim());
    });
  });
  return dong;
}

var MAU_DONG_TRANG = /^\[Trang (\d+)\]$/;

/** Số trang của một dòng trong bản chép; 0 khi không thấy. */
function trangCuaDong_(dong, i) {
  for (; i >= 0; i--) { var m = MAU_DONG_TRANG.exec(dong[i]); if (m) return Number(m[1]); }
  return 0;
}

/**
 * Tách câu trong các dòng [tu, den). Gemini chỉ báo số dòng của lời giải và đoạn đọc; máy chủ tự cắt nguyên văn từ file,
 * nên lời giải dài không bị chép sai. tuAnh: các dòng là bản Gemini chép từ ảnh, PDF. dauCum: dòng bắt đầu câu, hoặc bắt đầu đoạn đọc chung của câu.
 */
function tachCauGemini_(dong, tu, den, monTen, nguon, tuAnh) {
  var heThong = [
    'Bạn tách câu hỏi có sẵn trong một file tài liệu học tập. Bạn chỉ chép, không soạn. Mỗi dòng của file có số dòng đứng trước dấu |.',
    quyTacChung_(['chung']),
    [
      '# Cách tách',
      '- Chỉ lấy câu hỏi, bài tập có thật trong file. Không tự đặt câu hỏi từ nội dung bài giảng. File chỉ có bài giảng thì trả "cau": [].',
      '- Danh sách có tiêu đề như "Câu hỏi ôn tập", "Đề cương": mỗi mục là một câu, kể cả mục chỉ nêu tên chủ đề.',
      '- Mục lục, danh sách "Nội dung" liệt kê lại các câu được trình bày đầy đủ ở phần khác của file: không tách. Chỉ lấy câu ở chỗ có lời giải, dong là dòng câu hỏi ngay trên lời giải, không phải dòng trong mục lục.',
      '- dong: số dòng chứa câu hỏi. cauHoi, luaChon: chép nguyên văn từng chữ, không sửa, không dịch, không rút gọn. Bỏ "Câu 1.", số thứ tự và chữ A, B, C, D đứng đầu.',
      '- Lời giải nằm ở các dòng riêng: dapAnDong = [dòng đầu, dòng cuối], lấy đủ đến hết lời giải, không chép chữ vào dapAn.',
      '- Đáp án nằm chung dòng với chữ khác: chép phần đáp án vào dapAn, dapAnDong null.',
      '- File không ghi đáp án của câu đó: dapAn null, dapAnDong null. Không tự giải.',
      '- Câu trắc nghiệm: luaChon là danh sách, dapAn là chỉ số từ 0, trichDapAn chép nguyên văn chỗ file ghi đáp án, dapAnDong null. Câu khác: luaChon [].',
      '- nguonDong: số dòng ghi nguồn của lời giải (như "Nguồn: Chương 1, slide 8"), không có thì null. giaiThichDong: [dòng đầu, dòng cuối] của phần giải thích thêm mà file tách riêng khỏi đáp án, không có thì null.',
      '- Nhiều câu dùng chung một đoạn đọc: ghi đoạn đó một lần vào "doan" bằng số dòng, mỗi câu ghi mã đoạn.',
      '- chuDe: tên chương, bài hoặc phần mà file ghi ngay trên câu đó; không có thì để trống.',
      'JSON: {"doan": [{"ma": "D1", "dong": [3, 5]}], "cau": [{"dong": 6, "cauHoi": "...", "luaChon": [], "dapAn": null, "dapAnDong": [7, 9], "trichDapAn": "", "nguonDong": null, "giaiThichDong": null, "chuDe": "", "doan": null}]}'
    ].concat(tuAnh ? [
      '- File này chép từ ảnh hoặc PDF. Dòng [Trang n] chỉ báo hết trang, không phải nội dung; câu hỏi hoặc lời giải có thể chạy qua dòng đó.',
      '- [được đánh dấu] ở cuối một lựa chọn: file đánh dấu lựa chọn đó. Nếu không có bảng đáp án thì lấy nó làm dapAn, trichDapAn chép cả dòng đó. Không chép [được đánh dấu] vào luaChon.'
    ] : []).join('\n')
  ].join('\n\n');
  var phan = dong.slice(tu, den);
  var o = docJson_(goiCoDuPhong_(cachTachCau_(), heThong, khoiBoiCanh_({
    'Môn': monTen, 'Tên file': nguon.tenFile, 'Nội dung file': phan.map(function (d, i) { return (tu + i + 1) + '| ' + d; }).join('\n')
  })).vanBan);
  if (!o || !Array.isArray(o.cau)) nem_('LOI_GEMINI', 'Gemini trả về không đúng dạng.');

  var gonDong = phan.map(gonChu_), goc = gonDong.join('');
  /** [dòng đầu, dòng cuối] Gemini báo → chỉ số từ 0 trong file, null nếu nằm ngoài phần đang đọc. */
  function khoang(x) {
    if (!Array.isArray(x) || x.length !== 2) return null;
    var a = Number(x[0]) - 1, b = Number(x[1]) - 1;
    return a >= tu && b >= a && b < den && a % 1 === 0 && b % 1 === 0 ? [a, b] : null;
  }
  /** Dòng của câu hỏi: tin số dòng Gemini báo khi dòng đó có chữ của câu; không thì tự tìm. -1 khi không thấy. */
  function dongCua(cauHoi, bao) {
    var g = gonChu_(boDauDong_(String(cauHoi).split('\n')[0]));
    var i = Number(bao) - 1 - tu;
    if (!g) return -1;
    if (gonDong[i] && gonDong[i].indexOf(g) >= 0) return tu + i;
    for (i = phan.length - 1; i >= 0; i--) if (gonDong[i].slice(-g.length) === g) return tu + i;
    i = gonDong.map(function (x) { return x.indexOf(g) >= 0; }).indexOf(true);
    return i < 0 ? -1 : tu + i;
  }
  var doan = {}, demDoan = {};
  (Array.isArray(o.doan) ? o.doan : []).forEach(function (d) { var k = d && d.ma ? khoang(d.dong) : null; if (k) doan[d.ma] = k; });
  var ds = o.cau.filter(function (c) { return c && String(c.cauHoi || '').trim(); })
    .map(function (c) {
      var x = { c: c, dong: dongCua(c.cauHoi, c.dong), cauHoi: boDauDong_(c.cauHoi).trim() };
      // File có mục lục: Gemini hay lấy câu hỏi ở mục lục nhưng lời giải ở thân bài. Câu hỏi thật là dòng ngay trên lời giải
      // (có thể cách một dòng ghi nguồn), thường đầy đủ hơn trong mục lục.
      var k = khoang(c.dapAnDong), chuHoi = tapTu_(x.cauHoi);
      if (k && (x.dong < 0 || k[0] - x.dong > 2)) {
        // Đoạn đầu lời giải hay nhắc lại cả câu hỏi, nên không lấy dòng đầu tiên đủ chữ mà chấm: ít chữ thừa, có đánh số "Câu N", nằm trên lời giải.
        var tot = null, diem = 0, sau = x.dong;
        [k[0], k[0] - 1, k[0] - 2].forEach(function (i) {
          if (i <= sau || i < tu || !dong[i]) return;
          var co = tapTu_(boDauDong_(dong[i])), chung = chuHoi.filter(function (t) { return co.indexOf(t) >= 0; }).length;
          if (chuHoi.length < 2 || chung < chuHoi.length * 0.8) return;
          var d = chung / co.length + (/^\s*câu\s+\d/i.test(dong[i]) ? 1 : 0) + (i < k[0] ? 0.3 : 0);
          if (d > diem) { diem = d; tot = i; }
        });
        if (tot !== null) { x.dong = tot; x.cauHoi = boDauDong_(dong[tot]).trim(); }
      }
      return x;
    });

  return ds.map(function (x) {
    var c = x.c, can = [], cauHoi = x.cauHoi;
    var luaChon = mangChu_(c.luaChon).map(function (l) { return boDauDong_(tuAnh ? l.replace(/\s*\[được đánh dấu\]/g, '') : l).trim(); });
    if (phanKhop_(cauHoi, goc) < 1) can.push('Câu hỏi không khớp nguyên văn file.');
    if (luaChon.length === 1) luaChon = [];
    if (luaChon.some(function (l) { return phanKhop_(l, goc) < 1; })) can.push('Có lựa chọn không khớp nguyên văn file.');

    /** Chữ của một khoảng dòng sau câu hỏi, không lấn sang câu kế tiếp, bỏ dòng ghi nguồn. */
    var dongNguon = Number(c.nguonDong) - 1;
    function chuKhoang(k) {
      if (!k || x.dong < 0) return '';
      var dau = Math.max(k[0], x.dong + 1);
      var cuoi = ds.reduce(function (m, y) { return y.dong > x.dong ? Math.min(m, y.dong - 1) : m; }, k[1]);
      if (cuoi < k[1]) can.push('Lời giải Gemini báo lấn sang câu sau, đã cắt lại.');
      return dong.slice(dau, cuoi + 1).filter(function (d, i) { return dau + i !== dongNguon && !(tuAnh && MAU_DONG_TRANG.test(d)); }).join('\n');
    }
    var dapAn = c.dapAn === undefined || c.dapAn === '' ? null : c.dapAn;
    if (luaChon.length) {
      if (dapAn !== null) {
        dapAn = Number(dapAn);
        if (!(luaChon[dapAn] && phanKhop_(c.trichDapAn, goc) === 1)) { dapAn = null; can.push('Không thấy chỗ file ghi đáp án, đã bỏ đáp án.'); }
      }
    } else {
      var kGiai = khoang(c.dapAnDong), tron = chuKhoang(kGiai);
      if (tron) {
        dapAn = tron;
        if (kGiai[0] - x.dong > 3) can.push('Lời giải nằm cách xa câu hỏi trong file, có thể ghép nhầm.');
      }
      else if (dapAn !== null) {
        dapAn = mangChu_(dapAn).join('\n').trim();
        var khop = phanKhop_(dapAn, goc);
        if (khop < 0.8) { dapAn = null; can.push('Đáp án không có trong file, đã bỏ.'); }
        else if (khop < 1) can.push('Một phần đáp án không khớp nguyên văn file.');
      } else if (c.dapAnDong) can.push('Gemini báo sai chỗ của lời giải, chưa lấy được.');
    }

    var kDoan = c.doan ? doan[c.doan] || null : null, boiCanh = kDoan ? dong.slice(kDoan[0], kDoan[1] + 1).filter(function (d) { return !(tuAnh && MAU_DONG_TRANG.test(d)); }).join('\n') : null, nhom = null, thuTu = null;
    if (c.doan && !boiCanh) can.push('Thiếu đoạn đọc của câu này.');
    if (boiCanh) {
      nhom = nguon.tenFile.replace(/\.[^.]+$/, '') + ' · ' + boiCanh.slice(0, 40).trim();
      thuTu = demDoan[c.doan] = (demDoan[c.doan] || 0) + 1;
    }
    if (tuAnh) {
      var soTrang = x.dong >= 0 ? trangCuaDong_(dong, x.dong) : 0, het = ds.reduce(function (m, y) { return y.dong > x.dong ? Math.min(m, y.dong) : m; }, den);
      var chuCau = [cauHoi, boiCanh, dapAn].concat(luaChon, x.dong >= 0 ? dong.slice(x.dong, het) : []).join('\n');
      can.unshift('Chữ đọc từ ảnh hoặc PDF' + (soTrang ? ' (trang ' + soTrang + ')' : '') + ', so lại với bản gốc trước khi duyệt.');
      if (chuCau.indexOf('[không rõ]') >= 0) can.push('Có chỗ không đọc rõ trong bản gốc.');
      if (chuCau.indexOf('[hình]') >= 0) can.push('Gần câu này có hình, web không lấy được hình.');
      if (luaChon.length && dapAn !== null && String(c.trichDapAn).indexOf('được đánh dấu') >= 0) can.push('Đáp án lấy từ lựa chọn được đánh dấu trên giấy, có thể là bài làm chứ không phải đáp án.');
    }
    var moi = {
      kieu: luaChon.length ? 'trac-nghiem' : 'tu-luan', chuDe: String(c.chuDe || '').trim(), nhom: nhom, thuTuNhom: thuTu, boiCanh: boiCanh,
      cauHoi: cauHoi, luaChon: luaChon, dapAn: dapAn, giaiThich: chuKhoang(khoang(c.giaiThichDong)), nguonCau: null,
      nguonGoc: dapAn !== null && dongNguon >= tu && dongNguon < den && dongNguon % 1 === 0 ? dong[dongNguon] : null,
      canDoiChieu: can, dauCum: kDoan && x.dong >= 0 ? Math.min(kDoan[0], x.dong) : x.dong
    };
    moi.maCau = 'c-' + bam_(khoaCau_(moi));
    return moi;
  }).filter(function (m, i, tatCa) {
    // Dòng mục lục bị tách thành câu riêng trong khi câu đó đã có ở thân bài kèm lời giải.
    return m.dapAn !== null || !tatCa.some(function (k) { return k !== m && k.dapAn !== null && k.dauCum > m.dauCum && gonChu_(k.cauHoi).indexOf(gonChu_(m.cauHoi)) === 0; });
  });
}

/** Ghi câu vào khay, bỏ câu trùng. Mã câu cố định theo môn + file + câu nên chạy lại không sinh câu thứ hai. */
function themVaoKhay_(cau, monId, nguon) {
  return trongKhoa_(function () {
    var mo = moKhay_(true), khay = mo.khay.cau;
    var web = docDuLieu_().duLieu.cauHoi || {};
    var daCo = {}, cauWeb = [];
    function ghiDaCo(c) { var k = khoaCau_(c); (daCo[k] = daCo[k] || []).push(dapAnGon_(c)); }
    Object.keys(web).forEach(function (id) {
      if (web[id].monId !== monId) return;
      ghiDaCo(web[id]);
      cauWeb.push({ id: id, tu: tapTu_(web[id].cauHoi) });
    });
    Object.keys(khay).forEach(function (id) { if (khay[id].monId === monId) ghiDaCo(khay[id]); });

    var ids = [], trung = 0;
    cau.forEach(function (c) {
      var id = 'k' + bam_([monId, nguon.khoa || nguon.fileId, c.maCau].join('|'));
      var da = dapAnGon_(c), cung = daCo[khoaCau_(c)] || [];
      // Cùng câu hỏi mà đáp án khác (từ vựng nhiều nghĩa) thì vẫn giữ.
      if (khay[id] || web[monId + '-q-' + id] || (cung.length && (!da || cung.indexOf(da) >= 0))) { trung++; return; }
      khay[id] = {
        monId: monId, kieu: c.kieu, chuDe: c.chuDe, nhom: c.nhom, thuTuNhom: c.thuTuNhom, boiCanh: c.boiCanh,
        cauHoi: c.cauHoi, luaChon: c.luaChon, dapAn: c.dapAn, giaiThich: c.giaiThich, nguonCau: c.nguonCau,
        nguonGoc: c.nguonGoc || null, nguonDapAn: da ? 'file' : null, trich: [], timDapAn: null,
        canDoiChieu: c.canDoiChieu, giong: cauGanGiong_(c.cauHoi, cauWeb),
        nguonNhap: { loai: nguon.loai, fileId: nguon.fileId, tenFile: nguon.tenFile, maCau: c.maCau }, thuMuc: nguon.thuMuc,
        taoLuc: bayGio_(), _v: 1
      };
      ghiDaCo(c);
      ids.push(id);
    });
    if (Object.keys(khay).length > KHAY.toiDaCau) nem_('KHAY_DAY', 'Khay chờ tối đa ' + KHAY.toiDaCau + ' câu. Duyệt hoặc bỏ bớt rồi thử lại.');
    if (ids.length) ghiKhay_(mo);
    return { them: ids.length, boTrung: trung, ids: ids };
  });
}

/* ---------- Tìm đáp án trong tài liệu cùng môn ---------- */

/**
 * Lệnh khayTimDapAn — tìm đáp án cho tối đa 8 câu cùng môn, trong các file cùng thư mục môn của 02.
 * duLieu: { ids } → { timThay: [id], khongThay: [id], boQua: [id], soFile, fileKhongDoc: [tên] }
 * boQua: câu đã có đáp án, đã bị bỏ khỏi khay, hoặc khác môn với câu đầu.
 */
function lenhKhayTimDapAn(yc) {
  var ids = Array.isArray(yc.ids) ? yc.ids.map(String) : [];
  if (!ids.length) nem_('THIEU_DU_LIEU', 'Chưa chọn câu nào.');
  if (ids.length > KHAY.cauMoiLuot) nem_('QUA_DAI', 'Mỗi lần tìm tối đa ' + KHAY.cauMoiLuot + ' câu.');
  var khay = moKhay_(false).khay.cau, cau = [], boQua = [];
  ids.forEach(function (id) {
    var c = Object.prototype.hasOwnProperty.call(khay, id) ? khay[id] : null;
    if (!c || dapAnGon_(c) || (cau.length && (c.monId !== cau[0].c.monId || c.thuMuc !== cau[0].c.thuMuc))) boQua.push(id);
    else cau.push({ id: id, ma: 'C' + (cau.length + 1), c: c });
  });
  var kq = { timThay: [], khongThay: [], boQua: boQua, soFile: 0, fileKhongDoc: [] };
  if (!cau.length) return kq;

  var monTen = ((docDuLieu_().duLieu.mon || {})[cau[0].c.monId] || {}).ten || '';
  var tl = docTaiLieuMon_(cau[0].c.thuMuc, monTen);
  kq.soFile = tl.soFile; kq.fileKhongDoc = tl.khongDoc;
  var doan = chonDoan_(tl.doan, cau.map(function (x) { return [x.c.cauHoi].concat(x.c.luaChon || []).join(' '); }));
  var tra = doan.length ? timDapAnGemini_(cau, doan, monTen) : {};

  trongKhoa_(function () {
    var mo = moKhay_(false);
    cau.forEach(function (x) {
      var c = mo.khay.cau[x.id], r = tra[x.ma];
      // Trong lúc tìm, người dùng đã tự nhập đáp án, sửa hoặc bỏ câu: giữ theo người dùng.
      if (!c || (c._v || 0) !== (x.c._v || 0)) { kq.boQua.push(x.id); return; }
      if (r) {
        c.dapAn = r.dapAn; c.nguonDapAn = 'kho-02'; c.trich = r.trich; c.timDapAn = 'thay';
        c.nguonGoc = r.trich.map(function (t) { return t.cau + '\n(' + t.tenFile + (t.phan ? ', ' + t.phan : '') + ')'; }).join('\n\n');
        kq.timThay.push(x.id);
      } else {
        c.timDapAn = 'khong-thay';
        kq.khongThay.push(x.id);
      }
      c._v = (c._v || 0) + 1;
    });
    if (kq.timThay.length + kq.khongThay.length) ghiKhay_(mo);
  });
  return kq;
}

/** Đọc chữ mọi tài liệu trong thư mục môn, cắt thành đoạn. Bỏ file .json soạn sẵn. Ảnh, PDF: chỉ dùng các trang đã chép chữ (3.6). */
function docTaiLieuMon_(tenThuMuc, monTen) {
  var kq = { doan: [], soFile: 0, khongDoc: [] };
  var thuMuc = tenThuMuc ? mucDau_(thuMucGoc_().getFoldersByName(tenThuMuc)) : thuMucMon_(monTen, false);
  if (!thuMuc) return kq;
  var ds = lenhThuVienLietKe({ thuMucId: thuMuc.getId() }).mucs.filter(function (m) {
    return m.loai === 'file' && !/\.json$/i.test(m.ten);
  });
  ds.forEach(function (m) {
    var doc = null, laAnh = /^image\//.test(m.mimeType), thieu = '';
    if (kq.soFile < KHAY.fileMoiMon) {
      try {
        var tep = DriveApp.getFileById(m.id);
        if (loaiChep_(tep)) {
          var chu = docChuTrang_(tep).chu, phan = phanTrang_(chu, 1, Infinity), soTrang = Object.keys(chu.trang).length;
          if (phan.length) doc = { phan: phan };
          if (phan.length && soTrang < chu.tongTrang) thieu = ' (mới đọc ' + soTrang + '/' + chu.tongTrang + ' trang)';
        } else doc = docPhanFile_(tep);
      } catch (err) { console.error('Không đọc được một tài liệu.'); }
    }
    if (!doc) { if (!laAnh) kq.khongDoc.push(m.ten); return; }
    if (thieu) kq.khongDoc.push(m.ten + thieu);
    kq.soFile++;
    doc.phan.forEach(function (p) {
      var chuoi = [], dai = 0;
      function dong() { if (chuoi.length) kq.doan.push({ tenFile: m.ten, phan: p.ten, chu: chuoi.join('\n') }); chuoi = []; dai = 0; }
      p.chu.split('\n').forEach(function (d) {
        if (!d.trim()) return;
        if (dai && dai + d.length > KHAY.chuMoiDoan && !p.ten) dong();
        chuoi.push(d); dai += d.length;
      });
      dong();
    });
  });
  return kq;
}

/** Vừa giới hạn thì gửi hết. Quá thì chọn đoạn có nhiều cặp từ chung với câu hỏi, lần lượt từng câu để câu nào cũng có phần. */
function chonDoan_(doan, cacCau) {
  var tong = doan.reduce(function (s, d) { return s + d.chu.length; }, 0);
  if (tong <= KHAY.chuTaiLieu) return doan;
  function capTu(s) {
    var t = String(s).normalize('NFC').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean), tap = {};
    t.forEach(function (x, i) { if (x.length > 3) tap[x] = true; if (i) tap[t[i - 1] + ' ' + x] = true; });
    return tap;
  }
  var cua = doan.map(function (d) { return capTu(d.chu); }), soDoan = {};
  cua.forEach(function (tap) { Object.keys(tap).forEach(function (k) { soDoan[k] = (soDoan[k] || 0) + 1; }); });
  var hang = cacCau.map(function (cau) {
    var tu = Object.keys(capTu(cau));
    return cua.map(function (tap, i) {
      return { i: i, diem: tu.reduce(function (s, k) { return s + (Object.prototype.hasOwnProperty.call(tap, k) ? Math.log(1 + doan.length / soDoan[k]) : 0); }, 0) };
    }).filter(function (x) { return x.diem > 0; }).sort(function (a, b) { return b.diem - a.diem || a.i - b.i; });
  });
  var chon = {}, dai = 0, con = true;
  for (var v = 0; con; v++) {
    con = false;
    hang.forEach(function (h) {
      if (!h[v]) return;
      con = true;
      var i = h[v].i;
      if (chon[i] || dai + doan[i].chu.length > KHAY.chuTaiLieu) return;
      chon[i] = true; dai += doan[i].chu.length;
    });
  }
  return doan.filter(function (d, i) { return chon[i]; });
}

/** Trả { C1: { dapAn, trich } } — chỉ các câu có đáp án kèm ít nhất một câu trích khớp nguyên văn tài liệu. */
function timDapAnGemini_(cau, doan, monTen) {
  var heThong = [
    'Bạn tìm đáp án cho các câu hỏi ôn tập, CHỈ dựa vào tài liệu môn học được gửi kèm.',
    quyTacChung_(['chung']),
    [
      '# Cách làm',
      '- Mỗi câu hỏi làm riêng. Câu chỉ nêu tên chủ đề thì đáp án là toàn bộ nội dung chính tài liệu viết về chủ đề đó.',
      '- dapAn: viết đủ mọi ý tài liệu nêu cho câu hỏi đó, mỗi ý một dòng bắt đầu bằng "- ", giữ thuật ngữ của tài liệu. Không thêm ý, ví dụ, số liệu ngoài tài liệu.',
      '- Câu trắc nghiệm: dapAn là chỉ số từ 0 của lựa chọn đúng.',
      '- trich: 1 đến 8 câu hoặc dòng chứng minh cho đáp án, chép nguyên văn từng chữ, kèm mã đoạn.',
      '- Tài liệu không trả lời được, hoặc chỉ nhắc tên mà không có nội dung: timThay = false, dapAn null. Không dùng kiến thức ngoài để lấp.',
      'JSON: {"cau": [{"ma": "C1", "timThay": bool, "dapAn": "...", "trich": [{"doan": "T1", "cau": "..."}]}]}'
    ].join('\n')
  ].join('\n\n');
  var noiDung = khoiBoiCanh_({
    'Môn': monTen,
    'Câu hỏi': cau.map(function (x) {
      return '[' + x.ma + '] ' + x.c.cauHoi + (x.c.luaChon || []).map(function (l, i) { return '\n  ' + i + ': ' + l; }).join('') +
        (x.c.boiCanh ? '\n  Đoạn đọc chung: ' + x.c.boiCanh : '');
    }).join('\n\n'),
    'Tài liệu': doan.map(function (d, i) { return '[T' + (i + 1) + '] ' + d.tenFile + (d.phan ? ' · ' + d.phan : '') + '\n' + d.chu; }).join('\n\n')
  });
  var o = docJson_(goiCoDuPhong_(CACH_SAU_JSON, heThong, noiDung).vanBan);
  if (!o || !Array.isArray(o.cau)) nem_('LOI_GEMINI', 'Gemini trả về không đúng dạng.');

  var gon = doan.map(function (d) { return gonChu_(d.chu); }), kq = {};
  o.cau.forEach(function (r) {
    var x = cau.filter(function (y) { return r && y.ma === r.ma; })[0];
    if (!x || !laDung_(r.timThay)) return;
    var soLuaChon = (x.c.luaChon || []).length, dapAn;
    if (soLuaChon) {
      dapAn = r.dapAn === null || r.dapAn === '' ? -1 : Number(r.dapAn);
      if (!(dapAn >= 0 && dapAn < soLuaChon && Math.floor(dapAn) === dapAn)) return;
    } else {
      dapAn = mangChu_(r.dapAn).join('\n').trim();
      if (!dapAn) return;
    }
    var trich = [], daCo = {};
    (Array.isArray(r.trich) ? r.trich : []).forEach(function (t) {
      var chu = String((t && t.cau) || '').trim(), g = gonChu_(boDauDong_(chu));
      if (g.length < 8 || daCo[g]) return;
      var i = Number(String(t.doan || '').replace(/\D/g, '')) - 1;
      // Đúng chữ nhưng ghi nhầm mã đoạn: tìm lại đúng đoạn, không tin mã Gemini ghi.
      if (!gon[i] || gon[i].indexOf(g) < 0) i = gon.map(function (s) { return s.indexOf(g) >= 0; }).indexOf(true);
      if (i < 0) return;
      daCo[g] = true;
      trich.push({ tenFile: doan[i].tenFile, phan: doan[i].phan || null, cau: chu });
    });
    if (trich.length) kq[x.ma] = { dapAn: dapAn, trich: trich };
  });
  return kq;
}
