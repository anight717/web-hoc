/**
 * Gọi Gemini API (gói miễn phí) thay cho trình duyệt. SPEC.md mục 6.
 * Khóa API nằm trong Script Properties (GEMINI_API_KEY), không bao giờ gửi về web.
 * Tên mô hình đặt trong Script Properties: MO_HINH_SAU (suy nghĩ sâu), MO_HINH_NHANH (nhẹ).
 * Mô hình dự phòng (500 lượt miễn phí mỗi ngày) ghi ở MO_HINH_DU_PHONG bên dưới.
 */

var GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';
var MO_HINH_DU_PHONG = 'gemini-3.5-flash-lite';

/**
 * Gọi một mô hình. tuyChon: { json: bool, timKiem: bool }. noiDung: chuỗi, hoặc mảng phần [{ text }, { inlineData }] khi gửi kèm ảnh, PDF.
 * Trả về { vanBan, nguon: [{tieuDe, url}], ketThuc: lý do dừng của Gemini }.
 */
function goiGemini_(moHinh, heThong, noiDung, tuyChon) {
  tuyChon = tuyChon || {};
  var than = {
    systemInstruction: { parts: [{ text: heThong }] },
    contents: [{ role: 'user', parts: Array.isArray(noiDung) ? noiDung : [{ text: noiDung }] }],
    generationConfig: {}
  };
  if (tuyChon.json) than.generationConfig.responseMimeType = 'application/json';
  if (tuyChon.timKiem) than.tools = [{ google_search: {} }];

  var khoa = canThuocTinh_('GEMINI_API_KEY');
  var batDau = Date.now(), ma = 0, phanHoi;
  try {
    phanHoi = UrlFetchApp.fetch(GEMINI_URL + encodeURIComponent(moHinh) + ':generateContent', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': khoa },
      payload: JSON.stringify(than),
      muteHttpExceptions: true
    });
    ma = phanHoi.getResponseCode();
  } finally {
    ghiNhatKyGemini_(moHinh, ma, Date.now() - batDau, ma && ma !== 200 ? lyDoLoi_(phanHoi) : '');
  }

  if (ma === 429) nem_('HET_LUOT', 'Gemini (' + moHinh + ') đã hết lượt miễn phí.');
  if (ma !== 200) {
    console.error('Gemini ' + ma + ': ' + phanHoi.getContentText().slice(0, 500));
    nem_('LOI_GEMINI', 'Gemini (' + moHinh + ') trả lỗi ' + ma + '.', { quaTai: ma === 503, maHttp: ma });
  }

  var kq = JSON.parse(phanHoi.getContentText());
  var ungVien = (kq.candidates || [])[0];
  if (!ungVien || !ungVien.content) nem_('LOI_GEMINI', 'Gemini không trả nội dung.', { khongNoiDung: true });
  var vanBan = (ungVien.content.parts || [])
    .filter(function (p) { return p.text && !p.thought; })
    .map(function (p) { return p.text; })
    .join('');

  var nguon = [];
  var meta = ungVien.groundingMetadata;
  if (meta && meta.groundingChunks) {
    meta.groundingChunks.forEach(function (c) {
      if (c.web && c.web.uri) nguon.push({ tieuDe: c.web.title || c.web.uri, url: c.web.uri });
    });
  }
  return { vanBan: vanBan, nguon: nguon, ketThuc: ungVien.finishReason || null };
}

/* ---------- Nhật ký gọi Gemini (SPEC 5.4) ---------- */

var GIU_NHAT_KY = 60;
var DAI_NHAT_KY = 8000;   // mỗi thuộc tính tối đa 9 KB

/**
 * Lý do lỗi ngắn, ví dụ "RESOURCE_EXHAUSTED; <tên hạn mức>=0; cho 30s". Chỉ lấy các trường mã của Google,
 * không chép câu thông báo, vì câu đó có thể lặp lại nội dung đã gửi. Không đọc được thì trả chuỗi trống.
 */
function lyDoLoi_(phanHoi) {
  try {
    var loi = JSON.parse(phanHoi.getContentText()).error || {};
    var sach = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[^\w.\-]/g, '').slice(0, 70); };
    var gioiHan = /\blimit: (\d+)/.exec(String(loi.message || ''));
    var phan = [sach(loi.status)], cho = '', coMuc = false;
    (Array.isArray(loi.details) ? loi.details : []).forEach(function (d) {
      if (d.reason) phan.push(sach(d.reason));
      (Array.isArray(d.violations) ? d.violations : []).slice(0, 2).forEach(function (v) {
        var ten = sach(v.quotaId || String(v.quotaMetric || '').split('/').pop());
        var muc = sach(v.quotaValue);
        if (muc) coMuc = true;
        if (ten) phan.push(ten + (muc ? '=' + muc : ''));
      });
      if (d.retryDelay) cho = 'cho ' + sach(d.retryDelay);
    });
    if (!coMuc && gioiHan) phan.push('limit=' + gioiHan[1].slice(0, 12));
    phan.push(cho);
    return phan.filter(Boolean).join('; ').slice(0, 200);
  } catch (err) {
    return '';
  }
}

/**
 * Ghi một lần gọi: giờ xong, lệnh, mô hình, mã trả lời (0 = không gọi được), mili giây, lý do nếu lỗi.
 * Không ghi nội dung, không ghi khóa. Quá dài thì bỏ bớt dòng cũ nhất.
 * Không dùng khóa ghi: hai lệnh chạy cùng lúc có thể mất một dòng. Hỏng thì bỏ qua, không ảnh hưởng câu trả lời.
 */
function ghiNhatKyGemini_(moHinh, ma, mili, lyDo) {
  try {
    var ds = docNhatKyGemini_();
    ds.push([bayGio_(), LENH_DANG_CHAY, String(moHinh).slice(0, 40), ma, mili].concat(lyDo ? [lyDo] : []));
    ds = ds.slice(-GIU_NHAT_KY);
    while (ds.length > 1 && JSON.stringify(ds).length > DAI_NHAT_KY) ds.shift();
    PropertiesService.getScriptProperties().setProperty('NHAT_KY_GEMINI', JSON.stringify(ds));
  } catch (err) {
    console.error('Chưa ghi được nhật ký Gemini.');
  }
}

function docNhatKyGemini_() {
  try {
    var ds = JSON.parse(thuocTinh_('NHAT_KY_GEMINI') || '[]');
    return Array.isArray(ds) ? ds : [];
  } catch (err) {
    return [];
  }
}

/** Trả { cacLan: [{ gio, lenh, moHinh, ma, giay, lyDo }] }, mới nhất trước; lyDo trống khi không lỗi hoặc không rõ. */
function lenhNhatKyGemini() {
  return { cacLan: docNhatKyGemini_().reverse().map(function (x) {
    return { gio: x[0], lenh: x[1], moHinh: x[2], ma: x[3], giay: Math.round(x[4] / 100) / 10, lyDo: x[5] || '' };
  }) };
}

/** Thời gian chờ (mili giây) trước khi thử lại lúc Gemini quá tải. */
var CHO_QUA_TAI = 4000;

/**
 * Thử lần lượt các cách gọi; hết lượt hoặc lỗi thì chuyển cách sau.
 * Hỏng hết mà có cách báo quá tải (503) thì chờ rồi thử lại đúng các cách đó, một lần duy nhất.
 */
function goiCoDuPhong_(cacCach, heThong, noiDung) {
  var loiCuoi = null;
  var canThu = cacCach;
  for (var luot = 0; luot < 2 && canThu.length; luot++) {
    if (luot) Utilities.sleep(CHO_QUA_TAI);
    var quaTai = [];
    for (var i = 0; i < canThu.length; i++) {
      var c = canThu[i];
      var moHinh = c.ten || thuocTinh_(c.moHinh);
      if (!moHinh) continue;
      try {
        var kq = goiGemini_(moHinh, heThong, noiDung, c);
        kq.nhan = c.nhan;
        kq.moHinh = moHinh;
        return kq;
      } catch (err) {
        if (!err || !err.ma) throw err;
        loiCuoi = err;
        if (err.kem && err.kem.quaTai) quaTai.push(c);
      }
    }
    canThu = quaTai;
  }
  if (loiCuoi) throw loiCuoi;
  nem_('THIEU_CAI_DAT', 'Chưa đặt MO_HINH_SAU / MO_HINH_NHANH trong Script Properties.');
}

var CACH_SAU_JSON = [
  { moHinh: 'MO_HINH_SAU', json: true, nhan: 'gemini' },
  { moHinh: 'MO_HINH_NHANH', json: true, nhan: 'gemini-nhanh' }
];
/** Các phép xét (xin đáp án, lộ đáp án, câu cùng ý): không có dự phòng. Không xét được thì nơi gọi cảnh báo, không giao cho mô hình yếu hơn. */
var CACH_NHANH_JSON = [
  { moHinh: 'MO_HINH_NHANH', json: true, nhan: 'gemini-nhanh' }
];
/** Gợi ý và câu trả lời Góc hỏi: mô hình nhanh hết 20 lượt mỗi ngày thì dùng mô hình dự phòng (SPEC 6). */
var CACH_NHANH_DU_PHONG_JSON = CACH_NHANH_JSON.concat([
  { ten: MO_HINH_DU_PHONG, json: true, nhan: 'gemini-nhanh' }
]);

function docJson_(vanBan) {
  var s = String(vanBan || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(s); } catch (err) { nem_('LOI_GEMINI', 'Gemini trả về không đúng dạng JSON.'); }
}

/** Gemini đôi khi trả "true"/"false" dạng chữ. */
function laDung_(x) { return x === true || String(x).toLowerCase() === 'true'; }

function khoiBoiCanh_(o) {
  return Object.keys(o).filter(function (k) { return o[k] !== undefined && o[k] !== null && o[k] !== ''; })
    .map(function (k) { return '### ' + k + '\n' + o[k]; }).join('\n\n');
}

/* ---------- 6.1 Gợi ý ---------- */

/**
 * duLieu = { monTen, cauHoi, dapAnGoc, cap, luaChon: [..] (trắc nghiệm), boiCanh (đoạn đọc chung), goiYNho: bool }
 * goiYNho: gợi ý tự hiện khi hỏi lại câu đã bỏ, chỉ 1–2 từ khóa.
 */
function lenhXinGoiY(yc) {
  var luaChon = Array.isArray(yc.luaChon) ? yc.luaChon.filter(function (x) { return x !== null && x !== undefined && x !== ''; }) : [];
  var heThong = [
    'Bạn là trợ giảng. Người học đang tự trả lời một câu hỏi ôn tập và xin MỘT gợi ý.',
    quyTacChung_(['chung', 'goiY']),
    'Trả về JSON: {"goiY": "..."}'
  ].join('\n\n');
  var noiDung = khoiBoiCanh_({
    'Loại gợi ý': yc.goiYNho ? 'gợi ý nhỏ' : 'gợi ý thường',
    'Môn': yc.monTen, 'Cấp': yc.cap, 'Đoạn đọc chung': yc.boiCanh, 'Câu hỏi': yc.cauHoi,
    'Các phương án (không nêu lại, không chỉ ra, không loại phương án nào)': luaChon.map(function (x) { return '- ' + x; }).join('\n'),
    'Đáp án gốc (không được lộ)': yc.dapAnGoc
  });

  for (var lan = 0; lan < 2; lan++) {
    var kq = goiCoDuPhong_(CACH_NHANH_DU_PHONG_JSON, heThong, noiDung + (lan ? '\n\nLần trước gợi ý lộ quá nhiều đáp án. Viết gợi ý mơ hồ hơn.' : ''));
    var goiY = String(docJson_(kq.vanBan).goiY || '');
    if (goiY && !loDapAn_(goiY, yc.dapAnGoc) && !nhacPhuongAn_(goiY, luaChon)) return { goiY: goiY, loai: 'gemini' };
  }
  return { goiY: goiYChung_(yc.dapAnGoc, luaChon.length > 0), loai: 'chung' };
}

/** Câu trắc nghiệm: gợi ý nhắc nguyên một phương án, hoặc gọi phương án theo chữ cái / số thứ tự. */
function nhacPhuongAn_(goiY, luaChon) {
  if (!luaChon.length) return false;
  var g = ' ' + chuanHoa_(goiY) + ' ';
  if (/ (phương án|lựa chọn|đáp án|option|choice|answer) ([a-d]|[1-4]) /.test(g)) return true;
  return luaChon.some(function (x) {
    var p = chuanHoa_(x);
    return !!p && g.indexOf(' ' + p + ' ') >= 0;
  });
}

function chuanHoa_(s) {
  return String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

/** Gợi ý lộ đáp án khi chứa nguyên đáp án ngắn, hoặc trùng từ 50% số từ nội dung của đáp án. */
function loDapAn_(goiY, dapAn) {
  var g = chuanHoa_(goiY);
  var a = chuanHoa_(dapAn);
  if (!a) return false;
  if (a.length <= 40 && g.indexOf(a) >= 0) return true;
  var tuDapAn = {};
  a.split(' ').forEach(function (w) { if (w.length >= 3) tuDapAn[w] = true; });
  var ds = Object.keys(tuDapAn);
  if (ds.length < 2) return false;
  var tuGoiY = {};
  g.split(' ').forEach(function (w) { tuGoiY[w] = true; });
  var trung = ds.filter(function (w) { return tuGoiY[w]; }).length;
  return trung / ds.length >= 0.5;
}

/** Gợi ý chung khi Gemini vẫn lộ. Câu trắc nghiệm và đáp án bằng số: không cho ký tự nào của đáp án. */
function goiYChung_(dapAn, tracNghiem) {
  if (tracNghiem) return 'Tìm điểm khác nhau giữa các phương án, rồi đối chiếu từng điểm với đúng điều đề hỏi.';
  var a = String(dapAn || '').trim().split('\n')[0];
  if (!a || /\d/.test(a.split(/\s+/)[0])) return 'Xác định đại lượng hoặc dữ kiện đề hỏi, rồi tìm thứ cần biết trước để ra được nó.';
  var soTu = a.split(/\s+/).filter(Boolean).length;
  return 'Đáp án bắt đầu bằng "' + a.charAt(0) + '…", dòng đầu khoảng ' + soTu + ' từ.';
}

/* ---------- 6.2 Góc hỏi ---------- */

var CANH_BAO_LO = 'Câu này sẽ lộ đáp án, lượt chấm Đỏ. Tiếp tục?';

/**
 * duLieu = {
 *   cauHoiNguoiDung, lichSuHoi: [{vai: "nguoi"|"gemini"|"claude", noiDung}],
 *   dangLamCau: bool, boiCanh: { monTen, chuDe, tieuDe, dapAnGoc, luaChon: [..], doanDoc },
 *   traLoiDaXem: [chữ]  // câu trả lời đã cho xem trong cùng câu đang làm, để xét lộ cộng dồn; thiếu thì lấy từ lichSuHoi
 *   chiDinh: null | "gemini" | "claude"  // người dùng chỉ định người trả lời (SPEC 6.2)
 *   maXacNhan (khi người dùng đã đồng ý xem câu trả lời có lộ đáp án)
 * }
 * Trả { traLoi, loDapAn, nguoiTraLoi, canBan } hoặc { canXacNhan, maXacNhan, thongBao, lyDo }.
 * canBan ("khong"·"kho"·"moi"): câu có nên để hai bên bàn không (6.6). Có chỉ định thì luôn "khong".
 * lyDo: "xin-dap-an" · "lo-dap-an" · "chua-kiem-tra-duoc".
 */
function lenhHoiGemini(yc) {
  if (yc.maXacNhan) {
    var daLuu = CacheService.getScriptCache().get('xacnhan_' + yc.maXacNhan);
    if (!daLuu) nem_('HET_HAN', 'Câu trả lời đã hết hạn, hãy hỏi lại.');
    var cu = JSON.parse(daLuu);
    return { traLoi: cu.traLoi, loDapAn: true, nguoiTraLoi: cu.nguoiTraLoi, canBan: cu.canBan };
  }

  var chiDinh = yc.chiDinh || null;
  if (chiDinh && chiDinh !== 'gemini' && chiDinh !== 'claude') nem_('THIEU_DU_LIEU', 'Người được chỉ định không hợp lệ.');
  // Không tự đổi người: câu chỉ định Claude không để Gemini trả lời thay (SPEC 6.2, 6.6).
  if (chiDinh === 'claude') nem_('SAI_LENH', 'Câu chỉ định Claude phải gửi bằng lệnh moBan.');
  if (!String(yc.cauHoiNguoiDung || '').trim()) nem_('THIEU_DU_LIEU', 'Chưa có câu hỏi.');

  var heThong = [
    'Bạn là trợ lý học tập, trả lời trong Góc hỏi của trang Web học.',
    quyTacChung_(['chung', 'hoi', 'nguPhap', 'khiNaoBan']),
    yc.dangLamCau
      ? 'Người học ĐANG làm câu hỏi trong phần bối cảnh. Áp mục "Khi người học đang làm một câu" để đặt xinDapAn.'
      : 'Người học KHÔNG đang làm câu nào: xinDapAn = false.',
    'Trả về JSON: {"xinDapAn": true|false, "canBan": "khong"|"kho"|"moi", "traLoi": "..."}'
  ].join('\n\n');

  var kq = goiCoDuPhong_(CACH_NHANH_DU_PHONG_JSON, heThong, noiDungHoi_(yc));
  var o = docJson_(kq.vanBan);
  var traLoi = String(o.traLoi || '').trim();
  if (!traLoi) nem_('LOI_GEMINI', 'Gemini không trả nội dung.');
  var canBan = !chiDinh && (o.canBan === 'kho' || o.canBan === 'moi') ? o.canBan : 'khong';
  var ketQua = { traLoi: traLoi, loDapAn: false, nguoiTraLoi: 'gemini', canBan: canBan };
  if (!yc.dangLamCau) return ketQua;

  var lyDo = null;
  if (laDung_(o.xinDapAn)) {
    lyDo = 'xin-dap-an';
  } else {
    var mucLo = kiemTraLo_(yc, traLoi);
    if (mucLo === 'phan-lon') lyDo = 'lo-dap-an';
    else if (!mucLo) lyDo = 'chua-kiem-tra-duoc';
  }
  if (!lyDo) return ketQua;

  var ma = Utilities.getUuid();
  // Bộ nhớ tạm nhận tối đa 100 KB mỗi giá trị; một chữ tiếng Việt có thể chiếm 3 byte.
  CacheService.getScriptCache().put('xacnhan_' + ma,
    JSON.stringify({ traLoi: traLoi.slice(0, 30000), nguoiTraLoi: ketQua.nguoiTraLoi, canBan: canBan }), 600);
  return { canXacNhan: true, maXacNhan: ma, thongBao: CANH_BAO_LO, lyDo: lyDo };
}

/** Câu hỏi kèm bối cảnh và trao đổi trước, dùng chung cho Góc hỏi và lần bàn. */
function noiDungHoi_(yc) {
  var b = yc.boiCanh || {};
  var lichSu = (yc.lichSuHoi || []).slice(-10).map(function (m) {
    return (m.vai === 'gemini' || m.vai === 'claude' ? 'Trợ lý: ' : 'Người học: ') + m.noiDung;
  }).join('\n');
  return khoiBoiCanh_({
    'Bối cảnh: môn': b.monTen, 'Bối cảnh: chủ đề': b.chuDe, 'Bối cảnh: đoạn đọc chung': b.doanDoc,
    'Bối cảnh: câu đang xem': b.tieuDe, 'Bối cảnh: các phương án': danhSach_(b.luaChon),
    'Bối cảnh: đáp án gốc': b.dapAnGoc,
    'Câu trả lời của người học cho câu đang xem': yc.baiSai && yc.baiSai.traLoi,
    'Bài chấm câu trả lời đó': yc.baiSai && yc.baiSai.cham,
    'Trao đổi trước': lichSu, 'Câu hỏi mới': yc.cauHoiNguoiDung
  });
}

/**
 * Kiểm tra lộ đáp án lần hai, theo nội dung (SPEC 6.2 điểm 4), cộng dồn các câu trả lời đã cho xem.
 * Trả "khong" · "mot-phan" · "phan-lon"; không kiểm tra được thì trả null (nơi gọi phải cảnh báo).
 */
function kiemTraLo_(yc, traLoi) {
  var b = yc.boiCanh || {};
  if (!String(b.dapAnGoc || '').trim()) return null;
  var daXem = Array.isArray(yc.traLoiDaXem) ? yc.traLoiDaXem
    : (yc.lichSuHoi || []).filter(function (m) { return m.vai === 'gemini' || m.vai === 'claude'; })
      .map(function (m) { return m.noiDung; });
  var heThong = [
    'Bạn kiểm tra xem một câu trả lời có làm lộ đáp án của câu hỏi người học đang làm không. Chỉ xét, không trả lời câu hỏi.',
    quyTacChung_(['chung', 'loDapAn']),
    'Trả về JSON: {"yLo": ["ý chính bị lộ"], "mucLo": "khong"|"mot-phan"|"phan-lon"}'
  ].join('\n\n');
  var noiDung = khoiBoiCanh_({
    'Câu đang làm': b.tieuDe, 'Các phương án': danhSach_(b.luaChon), 'Đáp án gốc': b.dapAnGoc,
    'Các câu trả lời đã cho xem trước đó': daXem.join('\n---\n'),
    'Người học hỏi': yc.cauHoiNguoiDung, 'Đoạn cần kiểm tra': traLoi
  });
  try {
    var mucLo = docJson_(goiCoDuPhong_(CACH_NHANH_JSON, heThong, noiDung).vanBan).mucLo;
    return ['khong', 'mot-phan', 'phan-lon'].indexOf(mucLo) >= 0 ? mucLo : null;
  } catch (err) {
    console.error('Chưa kiểm tra được lộ đáp án: ' + (err && (err.thongBao || err.message) || err));
    return null;
  }
}

function danhSach_(ds) {
  return Array.isArray(ds) ? ds.map(function (x) { return '- ' + x; }).join('\n') : '';
}

/* ---------- 6.3 Chấm tự luận ---------- */

var PHAN_CHAM = ['chung', 'cham', 'dangBai', 'nguPhap'];

/** Câu cần chấm, dùng chung cho Gemini chấm và lần bàn. */
function noiDungCham_(yc) {
  return khoiBoiCanh_({
    'Môn': yc.monTen, 'loaiLuot': yc.loaiLuot, 'Cấp': yc.cap,
    'Đoạn đọc chung': yc.boiCanh, 'Câu hỏi': yc.cauHoi,
    'Đáp án gốc': yc.dapAnGoc, 'Trích tài liệu gốc': yc.nguonGoc,
    'Có dùng gợi ý': yc.dungGoiY ? 'có' : 'không',
    'Câu trả lời của người học': yc.traLoi
  });
}

/**
 * duLieu = { monTen, loaiLuot: "hoc"|"on"|"lam-lai", cauHoi, cap, dapAnGoc, nguonGoc, boiCanh (đoạn đọc chung), traLoi, dungGoiY }
 * Trả { khongCham, phanTram, saiBanChat, doKho, doTinCay, cacY, dung, thieu, sai, nhanXet, nguoiCham, nenChuyenClaude, lyDoChuyen, phienBanQuyTac }.
 * khongCham = true (bài luận chưa có thang điểm): phanTram là null, người dùng tự chọn mức, không chuyển Claude.
 */
function lenhChamGemini(yc) {
  var heThong = [
    'Bạn là giám khảo chấm câu trả lời tự luận của người học, đối chiếu với đáp án gốc, theo đúng quy tắc dưới đây.',
    quyTacChung_(PHAN_CHAM),
    [
      '# Kết quả trả về',
      'Làm đúng thứ tự: tách ý và cho điểm từng ý vào cacY, rồi mới tính phanTram từ đó và áp các mức tối đa của dạng bài.',
      'Không phải bài luận thiếu thang điểm thì khongCham = false và phanTram phải là số.',
      'JSON: {"cacY": [{"y": "ý trong đáp án", "diem": 0|0.5|1}], "khongCham": bool, "phanTram": số hoặc null, "saiBanChat": bool, "doKho": "thuong"|"kho", "doTinCay": số, "dung": [..], "thieu": [..], "sai": [..], "nhanXet": "..."}'
    ].join('\n')
  ].join('\n\n');
  var kq = goiCoDuPhong_(CACH_SAU_JSON, heThong, noiDungCham_(yc));
  var o = docJson_(kq.vanBan);
  var khongCham = laDung_(o.khongCham);
  // Thiếu điểm mà không phải bài luận: báo lỗi để người dùng tự chấm, không âm thầm tính thành 0 (Đỏ).
  var coDiem = o.phanTram !== null && o.phanTram !== undefined && o.phanTram !== '' && isFinite(Number(o.phanTram));
  if (!khongCham && !coDiem) nem_('LOI_GEMINI', 'Gemini chưa cho điểm câu này.');
  var ketQua = {
    khongCham: khongCham,
    phanTram: khongCham ? null : Math.max(0, Math.min(100, Math.round(Number(o.phanTram)))),
    saiBanChat: !khongCham && laDung_(o.saiBanChat),
    doKho: !khongCham && o.doKho === 'kho' ? 'kho' : 'thuong',
    doTinCay: Math.max(0, Math.min(1, Number(o.doTinCay) || 0)),
    cacY: Array.isArray(o.cacY) ? o.cacY : [],
    dung: mangChu_(o.dung), thieu: mangChu_(o.thieu), sai: mangChu_(o.sai),
    nhanXet: String(o.nhanXet || ''),
    nguoiCham: kq.nhan,
    phienBanQuyTac: phienBanQuyTac_(PHAN_CHAM)
  };
  var lyDo = khongCham ? null
    : ketQua.saiBanChat ? 'sai-ban-chat'
    : (ketQua.doKho === 'kho' || ketQua.doTinCay < 0.6) ? 'kho' : null;
  ketQua.nenChuyenClaude = !!lyDo;
  ketQua.lyDoChuyen = lyDo;
  return ketQua;
}

/** Gemini đôi khi trả một chuỗi thay vì danh sách; giao diện cần danh sách chữ. */
function mangChu_(x) {
  if (x === null || x === undefined || x === '') return [];
  return (Array.isArray(x) ? x : [x]).map(String).filter(function (s) { return s.trim() !== ''; });
}

/* ---------- 6.5 Ra câu hỏi ---------- */

/** duLieu = { monTen, tieuDe, dapAnGoc, nguonGoc, boiCanh (đoạn đọc chung), cap, cheDo: "nho-lai"|"trac-nghiem", cauTruoc } */
function lenhRaCauGemini(yc) {
  var tracNghiem = yc.cheDo === 'trac-nghiem';
  var heThong = [
    [
      'Bạn soạn câu hỏi ôn tập cho một mục kiến thức theo cấp độ:',
      'Cấp 1 Tái hiện (nêu, định nghĩa, kể các bước) · Cấp 2 Giải thích (tại sao, điều gì xảy ra nếu, so sánh) · Cấp 3 Vận dụng (bài tập, tình huống chưa gặp) · Cấp 4 Tổng hợp (liên kết chủ đề dễ nhầm).',
      'Câu hỏi phải bám đáp án gốc, không dùng lại nguyên văn câu hỏi trước. Viết bằng ngôn ngữ của mục kiến thức.'
    ].join('\n'),
    quyTacChung_(['chung', 'dangBai']),
    [
      '# Kết quả trả về',
      'Câu tính toán (phải tính mới ra đáp án): laTinhToan = true, giải lại từ đầu bằng số liệu trong đề vào loiGiai, rồi ghi kết quả vào ketQuaTinh. Câu khác: laTinhToan = false, để trống loiGiai và ketQuaTinh.',
      tracNghiem
        ? 'Soạn câu trắc nghiệm: đúng 4 phương án khác nhau, đúng 1 phương án đúng; phương án nhiễu dựa trên khái niệm dễ nhầm hoặc lỗi hay gặp, cùng độ dài và văn phong; không dùng "tất cả đều đúng/sai"; câu và phương án ngắn gọn. Câu tính toán: ketQuaTinh phải chép đúng nguyên văn phương án đúng.\nJSON: {"cauHoi": "...", "laTinhToan": bool, "loiGiai": "...", "ketQuaTinh": "...", "luaChon": ["","","",""], "dapAn": chỉ số 0-3, "giaiThichNgan": "..."}'
        : 'Soạn một câu hỏi tự luận. Không ghi lời giải hay đáp án vào cauHoi.\nJSON: {"cauHoi": "...", "laTinhToan": bool, "loiGiai": "...", "ketQuaTinh": "..."}'
    ].join('\n')
  ].join('\n\n');
  var noiDung = khoiBoiCanh_({
    'Môn': yc.monTen, 'Cấp': yc.cap, 'Mục': yc.tieuDe, 'Đoạn đọc chung': yc.boiCanh,
    'Đáp án gốc': yc.dapAnGoc, 'Trích tài liệu gốc': yc.nguonGoc,
    'Câu hỏi lượt trước (không lặp lại)': yc.cauTruoc
  });

  // Câu không đạt thì bỏ, soạn lại một lần; vẫn không đạt thì báo lỗi để web dùng câu gốc.
  var loi = '';
  for (var lan = 0; lan < 2; lan++) {
    var kq = goiCoDuPhong_(CACH_SAU_JSON, heThong, noiDung + (lan ? '\n\nCâu vừa soạn bị bỏ vì: ' + loi + ' Soạn câu khác.' : ''));
    var o = docJson_(kq.vanBan);
    loi = loiCauSoan_(o, tracNghiem);
    if (!loi) {
      var ketQua = { cauHoi: String(o.cauHoi), moHinh: kq.nhan };
      if (tracNghiem) {
        ketQua.luaChon = o.luaChon.map(String);
        ketQua.dapAn = Number(o.dapAn);
        ketQua.giaiThichNgan = String(o.giaiThichNgan || '');
      }
      return ketQua;
    }
  }
  nem_('LOI_GEMINI', 'Câu Gemini soạn không đạt: ' + loi);
}

/** Trả lý do câu soạn không dùng được, hoặc chuỗi rỗng nếu đạt. */
function loiCauSoan_(o, tracNghiem) {
  if (!o || !String(o.cauHoi || '').trim()) return 'thiếu câu hỏi.';
  var tinh = laDung_(o.laTinhToan);
  if (tinh && !(String(o.loiGiai || '').trim() && String(o.ketQuaTinh || '').trim())) return 'câu tính toán chưa được giải lại.';
  if (!tracNghiem) return '';
  if (!Array.isArray(o.luaChon) || o.luaChon.length !== 4) return 'không đủ 4 phương án.';
  var ds = o.luaChon.map(gonPhuongAn_);
  if (ds.some(function (x, i) { return !x || ds.indexOf(x) !== i; })) return 'có phương án trống hoặc trùng nhau.';
  if (['0', '1', '2', '3'].indexOf(String(o.dapAn)) < 0) return 'chỉ số đáp án không hợp lệ.';
  if (tinh && ds.indexOf(gonPhuongAn_(o.ketQuaTinh)) !== Number(o.dapAn)) return 'kết quả giải lại không khớp phương án đúng.';
  return '';
}

/** So phương án theo chữ và dấu (giữ dấu phẩy, %, dấu âm: 1,5 khác 15); chỉ bỏ khác biệt hoa thường và khoảng trắng. */
function gonPhuongAn_(x) {
  return String(x === null || x === undefined ? '' : x).normalize('NFC').toLowerCase().replace(/\s+/g, '').replace(/\.$/, '');
}

/* ---------- 6.4 Giải thích hai tầng ---------- */

/**
 * duLieu = { monTen, cauHoi, dapAn, nguonGoc, tiengAnhChuyenNganh: bool }
 * Không tra Google: gói miễn phí không cho (SPEC 6.4). Có gói trả tiền thì thêm timKiem: true vào cách gọi.
 * Mô hình nhanh soạn trước, rồi tới mô hình dự phòng, để dành lượt mô hình sâu (20 lượt miễn phí mỗi ngày) cho chấm, ra câu, bàn luận (SPEC 6).
 */
function lenhSoanGiaiThich(yc) {
  var heThong = [
    'Bạn soạn phần giải thích cho một câu hỏi ôn tập, bằng Markdown, theo đúng cấu trúc:',
    '## Câu hỏi — chép lại nguyên văn.',
    '## Đáp án',
    '## Từ tài liệu gốc — chỉ trích nguyên văn đoạn liên quan trong phần "Trích tài liệu gốc"; không có thì ghi "(Chưa có trích dẫn tài liệu gốc.)".',
    '## Mở rộng — suy luận từ đáp án, phần trích tài liệu gốc và kiến thức chắc chắn, rồi đúc kết. Bạn không tra cứu được: không viết như thể đã tra cứu, không viết dòng "Nguồn", không nêu tên sách, giáo trình, trang web làm nguồn.',
    '## Lưu ý quan trọng — chỉ khi thật sự có.',
    'Số liệu, tỉ lệ, mức thuế, điều luật không có trong đáp án hoặc tài liệu gốc có thể đã cũ: chỉ nêu khi cần để hiểu bài và ghi "(cần đối chiếu)" ngay sau.',
    'Trình bày: ngắt dòng hợp lý, chọn lọc ý, cân đối độ dài giữa các phần, không dồn hết chữ vào một khối.',
    yc.tiengAnhChuyenNganh
      ? 'Môn Tiếng Anh chuyên ngành: phần Đáp án ghi bằng tiếng Anh (bài matching kèm định nghĩa chính bằng tiếng Anh); phần Mở rộng giải thích chi tiết bằng tiếng Việt; kèm lưu ý quan trọng.'
      : 'Viết bằng tiếng Việt, giữ nguyên thuật ngữ gốc khi cần.',
    '',
    quyTacChung_(yc.tiengAnhChuyenNganh ? ['chung', 'nguPhap'] : ['chung'])
  ].join('\n');
  var noiDung = khoiBoiCanh_({
    'Môn': yc.monTen, 'Câu hỏi': yc.cauHoi, 'Đáp án': yc.dapAn, 'Trích tài liệu gốc': yc.nguonGoc
  });

  var kq = goiCoDuPhong_([
    { moHinh: 'MO_HINH_NHANH', nhan: 'gemini-nhanh' },
    { ten: MO_HINH_DU_PHONG, nhan: 'gemini-nhanh' },
    { moHinh: 'MO_HINH_SAU', nhan: 'gemini' }
  ], heThong, noiDung);
  return {
    giaiThich: kq.nguon.length ? kq.vanBan : ghiChuaTraCuu_(kq.vanBan),
    nguon: kq.nguon, nguoiSoan: kq.nhan, soanLuc: bayGio_()
  };
}

var CHUA_TRA_CUU = '(Chưa tra cứu nguồn, viết theo kiến thức chung.)';

/** Không có nguồn tra cứu: bỏ dòng nguồn Gemini tự ghi ở cuối phần Mở rộng, thay bằng câu nói rõ là chưa tra cứu. */
function ghiChuaTraCuu_(vanBan) {
  var s = String(vanBan || '').normalize('NFC').replace(/\r\n/g, '\n');
  var moRong = s.search(/^#+[ \t\d.)*_]*Mở rộng/mi);
  var keTiep = moRong < 0 ? -1 : s.slice(moRong).search(/\n##?[ \t]/);
  var het = keTiep < 0 ? s.length : moRong + keTiep + 1;
  var truoc = s.slice(0, het), sau = s.slice(het);
  if (moRong >= 0) {
    // Chỉ bỏ khi sau dòng "Nguồn:" không còn gì ngoài danh sách, để không cắt nhầm nội dung bài.
    var dau = truoc.slice(0, moRong), giua = truoc.slice(moRong);
    giua = giua.replace(/\n[ \t#*_]*(?:nguồn tham khảo|tài liệu tham khảo|nguồn)[ \t*_]*(?::[^\n]*)?(?:\n[ \t]*(?:(?:[-*+]|\d+[.)])[ \t][^\n]*)?)*$/i, '\n');
    truoc = dau + giua;
  }
  return truoc.replace(/\s+$/, '') + '\n\n' + CHUA_TRA_CUU + (sau ? '\n\n' + sau : '');
}
