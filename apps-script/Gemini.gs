/**
 * Gọi Gemini API (gói miễn phí) thay cho trình duyệt. SPEC.md mục 6.
 * Khóa API nằm trong Script Properties (GEMINI_API_KEY), không bao giờ gửi về web.
 * Tên mô hình đặt trong Script Properties: MO_HINH_SAU (suy nghĩ sâu), MO_HINH_NHANH (nhẹ).
 */

var GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';

/**
 * Gọi một mô hình. tuyChon: { json: bool, timKiem: bool }
 * Trả về { vanBan, nguon: [{tieuDe, url}] }.
 */
function goiGemini_(moHinh, heThong, noiDung, tuyChon) {
  tuyChon = tuyChon || {};
  var than = {
    systemInstruction: { parts: [{ text: heThong }] },
    contents: [{ role: 'user', parts: [{ text: noiDung }] }],
    generationConfig: {}
  };
  if (tuyChon.json) than.generationConfig.responseMimeType = 'application/json';
  if (tuyChon.timKiem) than.tools = [{ google_search: {} }];

  var phanHoi = UrlFetchApp.fetch(GEMINI_URL + encodeURIComponent(moHinh) + ':generateContent', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': canThuocTinh_('GEMINI_API_KEY') },
    payload: JSON.stringify(than),
    muteHttpExceptions: true
  });

  var ma = phanHoi.getResponseCode();
  if (ma === 429) nem_('HET_LUOT', 'Gemini (' + moHinh + ') đã hết lượt miễn phí.');
  if (ma !== 200) {
    console.error('Gemini ' + ma + ': ' + phanHoi.getContentText().slice(0, 500));
    nem_('LOI_GEMINI', 'Gemini (' + moHinh + ') trả lỗi ' + ma + '.');
  }

  var kq = JSON.parse(phanHoi.getContentText());
  var ungVien = (kq.candidates || [])[0];
  if (!ungVien || !ungVien.content) nem_('LOI_GEMINI', 'Gemini không trả nội dung.');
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
  return { vanBan: vanBan, nguon: nguon };
}

/** Thử lần lượt các cách gọi; hết lượt hoặc lỗi thì chuyển cách sau. */
function goiCoDuPhong_(cacCach, heThong, noiDung) {
  var loiCuoi = null;
  for (var i = 0; i < cacCach.length; i++) {
    var c = cacCach[i];
    var moHinh = thuocTinh_(c.moHinh);
    if (!moHinh) continue;
    try {
      var kq = goiGemini_(moHinh, heThong, noiDung, c);
      kq.nhan = c.nhan;
      kq.moHinh = moHinh;
      return kq;
    } catch (err) {
      if (!err || !err.ma) throw err;
      loiCuoi = err;
    }
  }
  if (loiCuoi) throw loiCuoi;
  nem_('THIEU_CAI_DAT', 'Chưa đặt MO_HINH_SAU / MO_HINH_NHANH trong Script Properties.');
}

var CACH_SAU_JSON = [
  { moHinh: 'MO_HINH_SAU', json: true, nhan: 'gemini' },
  { moHinh: 'MO_HINH_NHANH', json: true, nhan: 'gemini-nhanh' }
];
var CACH_NHANH_JSON = [
  { moHinh: 'MO_HINH_NHANH', json: true, nhan: 'gemini-nhanh' }
];

function docJson_(vanBan) {
  var s = String(vanBan || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(s); } catch (err) { nem_('LOI_GEMINI', 'Gemini trả về không đúng dạng JSON.'); }
}

function khoiBoiCanh_(o) {
  return Object.keys(o).filter(function (k) { return o[k] !== undefined && o[k] !== null && o[k] !== ''; })
    .map(function (k) { return '### ' + k + '\n' + o[k]; }).join('\n\n');
}

/* ---------- 6.1 Gợi ý ---------- */

/** duLieu = { monTen, cauHoi, dapAnGoc, cap } */
function lenhXinGoiY(yc) {
  var heThong = [
    'Bạn là trợ giảng. Người học đang tự trả lời một câu hỏi ôn tập và xin MỘT gợi ý.',
    'Quy tắc bắt buộc:',
    '- Chỉ đưa một gợi ý ngắn (tối đa 25 từ), hướng tới từ khóa hoặc hướng suy nghĩ.',
    '- TUYỆT ĐỐI không nêu đáp án, không liệt kê các ý của đáp án, không dịch đáp án.',
    '- Viết bằng ngôn ngữ của câu hỏi.',
    'Trả về JSON: {"goiY": "..."}'
  ].join('\n');
  var noiDung = khoiBoiCanh_({ 'Môn': yc.monTen, 'Cấp': yc.cap, 'Câu hỏi': yc.cauHoi, 'Đáp án gốc (không được lộ)': yc.dapAnGoc });

  for (var lan = 0; lan < 2; lan++) {
    var kq = goiCoDuPhong_(CACH_NHANH_JSON, heThong, noiDung + (lan ? '\n\nLần trước gợi ý lộ quá nhiều đáp án. Viết gợi ý mơ hồ hơn.' : ''));
    var goiY = String(docJson_(kq.vanBan).goiY || '');
    if (goiY && !loDapAn_(goiY, yc.dapAnGoc)) return { goiY: goiY, loai: 'gemini' };
  }
  return { goiY: goiYChung_(yc.dapAnGoc), loai: 'chung' };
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

function goiYChung_(dapAn) {
  var a = String(dapAn || '').trim().split('\n')[0];
  var soTu = a.split(/\s+/).filter(Boolean).length;
  return 'Đáp án bắt đầu bằng "' + a.charAt(0) + '…", dòng đầu khoảng ' + soTu + ' từ.';
}

/* ---------- 6.2 Góc hỏi ---------- */

/**
 * duLieu = {
 *   cauHoiNguoiDung, lichSuHoi: [{vai: "nguoi"|"gemini", noiDung}],
 *   dangLamCau: bool, boiCanh: { monTen, chuDe, tieuDe, dapAnGoc },
 *   maXacNhan (khi người dùng đã đồng ý xem câu trả lời có lộ đáp án)
 * }
 */
function lenhHoiGemini(yc) {
  if (yc.maXacNhan) {
    var daLuu = CacheService.getScriptCache().get('xacnhan_' + yc.maXacNhan);
    if (!daLuu) nem_('HET_HAN', 'Câu trả lời đã hết hạn, hãy hỏi lại.');
    return { traLoi: daLuu, loDapAn: true };
  }

  var b = yc.boiCanh || {};
  var heThong = [
    'Bạn là trợ lý học tập. Trả lời như một cuộc trò chuyện mới: được dùng mọi kiến thức chung, không giới hạn trong tài liệu.',
    'Trình bày ngắn gọn, ngắt dòng hợp lý, chọn lọc ý. Trả lời bằng ngôn ngữ người hỏi dùng.',
    yc.dangLamCau
      ? 'Người học ĐANG tự làm câu hỏi trong phần bối cảnh. Hãy xác định câu họ hỏi có phải đang xin đáp án (hoặc phần lớn đáp án) của câu đó không, đặt vào trường xinDapAn.'
      : 'Đặt xinDapAn = false.',
    'Trả về JSON: {"xinDapAn": true|false, "traLoi": "..."}'
  ].join('\n');

  var lichSu = (yc.lichSuHoi || []).slice(-10).map(function (m) {
    return (m.vai === 'gemini' ? 'Trợ lý: ' : 'Người học: ') + m.noiDung;
  }).join('\n');

  var noiDung = khoiBoiCanh_({
    'Bối cảnh: môn': b.monTen, 'Bối cảnh: chủ đề': b.chuDe,
    'Bối cảnh: câu đang xem': b.tieuDe, 'Bối cảnh: đáp án gốc': b.dapAnGoc,
    'Trao đổi trước': lichSu, 'Câu hỏi mới': yc.cauHoiNguoiDung
  });

  var kq = goiCoDuPhong_(CACH_NHANH_JSON, heThong, noiDung);
  var o = docJson_(kq.vanBan);
  var traLoi = String(o.traLoi || '');

  if (yc.dangLamCau && o.xinDapAn) {
    var ma = Utilities.getUuid();
    CacheService.getScriptCache().put('xacnhan_' + ma, traLoi.slice(0, 90000), 600);
    return { canXacNhan: true, maXacNhan: ma, thongBao: 'Câu này sẽ lộ đáp án, lượt chấm Đỏ. Tiếp tục?' };
  }
  return { traLoi: traLoi, loDapAn: false };
}

/* ---------- 6.3 Chấm tự luận ---------- */

/** duLieu = { monTen, cauHoi, cap, dapAnGoc, nguonGoc, traLoi, dungGoiY } */
function lenhChamGemini(yc) {
  var heThong = [
    'Bạn là giám khảo chấm câu trả lời tự luận của người học, đối chiếu với đáp án gốc.',
    'Chấm THEO NỘI DUNG: ý đúng, cơ chế, lập luận, mức hiểu. Không đếm số từ trùng; diễn đạt khác mà đúng ý vẫn tính đúng.',
    'Tiêu chí "đúng" theo cấp: Cấp 1 đủ ý chính; Cấp 2 giải thích đúng cơ chế; Cấp 3 áp dụng đúng, ra kết quả đúng; Cấp 4 đúng và liên kết đúng với chủ đề khác.',
    'saiBanChat = true khi hiểu ngược cơ chế hoặc nhầm khái niệm, dù tỉ lệ ý đúng cao.',
    'phanTram: mức đúng về nội dung, 0–100.',
    'doKho: "kho" nếu câu cần lập luận nhiều bước hoặc bạn không chắc cách chấm; còn lại "thuong".',
    'doTinCay: 0–1, mức bạn tin vào điểm mình chấm.',
    'KHÔNG chọn màu. Chỉ trả số liệu.',
    'Trả về JSON: {"phanTram": số, "saiBanChat": bool, "doKho": "thuong"|"kho", "doTinCay": số, "dung": [..], "thieu": [..], "sai": [..], "nhanXet": "ngắn gọn, ngắt dòng hợp lý"}'
  ].join('\n');
  var noiDung = khoiBoiCanh_({
    'Môn': yc.monTen, 'Cấp': yc.cap, 'Câu hỏi': yc.cauHoi,
    'Đáp án gốc': yc.dapAnGoc, 'Trích tài liệu gốc': yc.nguonGoc,
    'Có dùng gợi ý': yc.dungGoiY ? 'có' : 'không',
    'Câu trả lời của người học': yc.traLoi
  });

  var kq = goiCoDuPhong_(CACH_SAU_JSON, heThong, noiDung);
  var o = docJson_(kq.vanBan);
  var ketQua = {
    phanTram: Math.max(0, Math.min(100, Math.round(Number(o.phanTram) || 0))),
    saiBanChat: !!o.saiBanChat,
    doKho: o.doKho === 'kho' ? 'kho' : 'thuong',
    doTinCay: Math.max(0, Math.min(1, Number(o.doTinCay) || 0)),
    dung: o.dung || [], thieu: o.thieu || [], sai: o.sai || [],
    nhanXet: String(o.nhanXet || ''),
    nguoiCham: kq.nhan
  };
  var lyDo = ketQua.saiBanChat ? 'sai-ban-chat'
    : (ketQua.doKho === 'kho' || ketQua.doTinCay < 0.6) ? 'kho' : null;
  ketQua.nenChuyenClaude = !!lyDo;
  ketQua.lyDoChuyen = lyDo;
  return ketQua;
}

/* ---------- 6.5 Ra câu hỏi ---------- */

/** duLieu = { monTen, tieuDe, dapAnGoc, nguonGoc, cap, cheDo: "nho-lai"|"trac-nghiem", cauTruoc } */
function lenhRaCauGemini(yc) {
  var tracNghiem = yc.cheDo === 'trac-nghiem';
  var heThong = [
    'Bạn soạn câu hỏi ôn tập cho một mục kiến thức theo cấp độ:',
    'Cấp 1 Tái hiện (nêu, định nghĩa, kể các bước) · Cấp 2 Giải thích (tại sao, điều gì xảy ra nếu, so sánh) · Cấp 3 Vận dụng (bài tập, tình huống chưa gặp) · Cấp 4 Tổng hợp (liên kết chủ đề dễ nhầm).',
    'Câu hỏi phải bám đáp án gốc, không dùng lại nguyên văn câu hỏi trước.',
    tracNghiem
      ? 'Soạn câu trắc nghiệm: đúng 4 phương án, đúng 1 phương án đúng; phương án nhiễu dựa trên khái niệm dễ nhầm hoặc lỗi hay gặp, cùng độ dài và văn phong; không dùng "tất cả đều đúng/sai"; câu và phương án ngắn gọn. Trả JSON: {"cauHoi": "...", "luaChon": ["","","",""], "dapAn": chỉ số 0-3, "giaiThichNgan": "..."}'
      : 'Soạn một câu hỏi tự luận. Trả JSON: {"cauHoi": "..."}',
    'Viết bằng ngôn ngữ của mục kiến thức.'
  ].join('\n');
  var noiDung = khoiBoiCanh_({
    'Môn': yc.monTen, 'Cấp': yc.cap, 'Mục': yc.tieuDe,
    'Đáp án gốc': yc.dapAnGoc, 'Trích tài liệu gốc': yc.nguonGoc,
    'Câu hỏi lượt trước (không lặp lại)': yc.cauTruoc
  });

  var kq = goiCoDuPhong_(CACH_SAU_JSON, heThong, noiDung);
  var o = docJson_(kq.vanBan);
  if (!o.cauHoi) nem_('LOI_GEMINI', 'Gemini không soạn được câu hỏi.');
  if (tracNghiem) {
    var hop = Array.isArray(o.luaChon) && o.luaChon.length === 4 && o.dapAn >= 0 && o.dapAn <= 3;
    if (!hop) nem_('LOI_GEMINI', 'Câu trắc nghiệm Gemini soạn không đúng dạng 4 phương án.');
  }
  o.moHinh = kq.nhan;
  return o;
}

/* ---------- 6.4 Giải thích hai tầng ---------- */

/** duLieu = { monTen, cauHoi, dapAn, nguonGoc, tiengAnhChuyenNganh: bool } */
function lenhSoanGiaiThich(yc) {
  var heThong = [
    'Bạn soạn phần giải thích cho một câu hỏi ôn tập, bằng Markdown, theo đúng cấu trúc:',
    '## Câu hỏi — chép lại nguyên văn.',
    '## Đáp án',
    '## Từ tài liệu gốc — chỉ trích nguyên văn đoạn liên quan trong phần "Trích tài liệu gốc"; không có thì ghi "(Chưa có trích dẫn tài liệu gốc.)".',
    '## Mở rộng — suy luận, tra cứu và tổng hợp nhiều nguồn rồi đúc kết; nêu nguồn ở cuối phần này.',
    '## Lưu ý quan trọng — chỉ khi thật sự có.',
    'Trình bày: ngắt dòng hợp lý, chọn lọc ý, cân đối độ dài giữa các phần, không dồn hết chữ vào một khối.',
    yc.tiengAnhChuyenNganh
      ? 'Môn Tiếng Anh chuyên ngành: phần Đáp án ghi bằng tiếng Anh (bài matching kèm định nghĩa chính bằng tiếng Anh); phần Mở rộng giải thích chi tiết bằng tiếng Việt; kèm lưu ý quan trọng.'
      : 'Viết bằng tiếng Việt, giữ nguyên thuật ngữ gốc khi cần.'
  ].join('\n');
  var noiDung = khoiBoiCanh_({
    'Môn': yc.monTen, 'Câu hỏi': yc.cauHoi, 'Đáp án': yc.dapAn, 'Trích tài liệu gốc': yc.nguonGoc
  });

  var kq = goiCoDuPhong_([
    { moHinh: 'MO_HINH_SAU', timKiem: true, nhan: 'gemini' },
    { moHinh: 'MO_HINH_SAU', nhan: 'gemini' },
    { moHinh: 'MO_HINH_NHANH', nhan: 'gemini-nhanh' }
  ], heThong, noiDung);
  return { giaiThich: kq.vanBan, nguon: kq.nguon, nguoiSoan: kq.nhan, soanLuc: bayGio_() };
}
