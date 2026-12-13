// Kiểm thử máy chủ: bốn lệnh Gemini theo quy tắc chung (SPEC 6.1–6.3, 6.5), Gemini giả lập.
// Chạy: node frontend/tests/gemini-may-chu.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');

const hangTra = [];      // câu trả lời giả theo thứ tự; số = mã lỗi HTTP; chuỗi = trả nguyên văn
const daGoi = [];        // { moHinh, heThong, noiDung }
const daCho = [];        // số mili giây mỗi lần chờ
const boNho = {};
const thuocTinh = { GEMINI_API_KEY: 'khoa-gia', MO_HINH_SAU: 'sau', MO_HINH_NHANH: 'nhanh', MA_BI_MAT: 'ma-gia' };
let ghiHong = false, gioGia = 1000;
const ctx = {
  console: { log() {}, error() {} }, gioGia_: () => gioGia,
  PropertiesService: { getScriptProperties: () => ({
    getProperty: (k) => thuocTinh[k] || null,
    setProperty: (k, v) => { if (ghiHong) throw new Error('hết hạn mức ghi'); assert.ok(Buffer.byteLength(v, 'utf8') <= 9 * 1024, 'Quá 9 KB'); thuocTinh[k] = v; }
  }) },
  CacheService: { getScriptCache: () => ({
    get: (k) => boNho[k] || null,
    put: (k, v) => { if (Buffer.byteLength(v, 'utf8') > 100 * 1024) throw new Error('Quá 100 KB'); boNho[k] = v; }
  }) },
  Utilities: { sleep: (ms) => { daCho.push(ms); }, getUuid: () => 'uuid-' + (daGoi.length), formatDate: () => '2026-12-12T00:00:00+07:00' },
  UrlFetchApp: { fetch(url, o) {
    const than = JSON.parse(o.payload);
    daGoi.push({ traGoogle: !!(than.tools && than.tools[0].google_search), moHinh: url.split('/models/')[1].split(':')[0], heThong: than.systemInstruction.parts[0].text, noiDung: than.contents[0].parts[0].text });
    if (!hangTra.length) throw new Error('Gọi Gemini nhiều hơn dự kiến');
    const t = hangTra.shift();
    gioGia += 12340;
    if (t === 'MAT_MANG') throw new Error('mất mạng');
    if (t && t.coNguon) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{
      content: { parts: [{ text: t.chu }] }, groundingMetadata: { groundingChunks: [{ web: { uri: 'https://vi.du/a', title: 'Trang A' } }] } }] }) };
    if (t && t.maLoi) return { getResponseCode: () => t.maLoi, getContentText: () => typeof t.than === 'string' ? t.than : JSON.stringify(t.than) };
    if (typeof t === 'number') return { getResponseCode: () => t, getContentText: () => 'loi' };
    const chu = typeof t === 'string' ? t : JSON.stringify(t);
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: chu }] } }] }) };
  } },
  DriveApp: {}, LockService: {}, ScriptApp: {},
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: (s) => ({ setMimeType: () => s }) }
};
vm.createContext(ctx);
vm.runInContext('Date.now = function () { return gioGia_(); };', ctx);
const thuMuc = path.join(__dirname, '..', '..', 'apps-script');
fs.readdirSync(thuMuc).filter((f) => f.endsWith('.gs')).forEach((f) => vm.runInContext(fs.readFileSync(path.join(thuMuc, f), 'utf8'), ctx, { filename: f }));

let dem = 0;
function kt(ten, fn) {
  hangTra.length = 0; daGoi.length = 0; daCho.length = 0;
  fn();
  assert.equal(hangTra.length, 0, ten + ': còn câu trả lời giả chưa dùng');
  dem++; console.log('✓ ' + ten);
}
const DU_PHONG = 'gemini-3.5-flash-lite';
const nemMa = (ma) => (e) => e.ma === ma;
const giong = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);   // deepEqual thường coi 55 bằng null

/* ---------- Chấm ---------- */
const cauCham = { monTen: 'Vĩ mô', loaiLuot: 'hoc', cap: 1, cauHoi: 'Hỏi', dapAnGoc: 'Gốc', nguonGoc: 'Nguồn', boiCanh: 'Đoạn đọc ABC', traLoi: 'Trả lời' };
const diem = (o) => Object.assign({ cacY: [], khongCham: false, phanTram: 90, saiBanChat: false, doKho: 'thuong', doTinCay: 0.9, dung: ['a'], thieu: [], sai: [], nhanXet: 'x' }, o);

kt('Chấm: nạp quy tắc chung, gửi loại lượt và đoạn đọc, một lần gọi mô hình sâu', () => {
  hangTra.push(diem());
  const r = ctx.lenhChamGemini(cauCham);
  assert.equal(daGoi.length, 1); assert.equal(daGoi[0].moHinh, 'sau');
  ['# Nguyên tắc chung', '# Chấm tự luận', '# Dạng bài', '# Ngữ pháp tiếng Anh'].forEach((t) => assert.ok(daGoi[0].heThong.includes(t), t));
  assert.ok(daGoi[0].noiDung.includes('### loaiLuot\nhoc')); assert.ok(daGoi[0].noiDung.includes('Đoạn đọc ABC'));
  giong([r.khongCham, r.phanTram, r.nguoiCham, r.nenChuyenClaude, r.lyDoChuyen], [false, 90, 'gemini', false, null]);
  assert.ok(/cham\d/.test(r.phienBanQuyTac));
});
kt('Chấm: không có đoạn đọc thì không gửi mục trống', () => {
  hangTra.push(diem()); ctx.lenhChamGemini(Object.assign({}, cauCham, { boiCanh: null }));
  assert.ok(!daGoi[0].noiDung.includes('Đoạn đọc chung'));
});
kt('Chấm: khó, kém tin cậy, sai bản chất thì chuyển Claude', () => {
  hangTra.push(diem({ doKho: 'kho' }), diem({ doTinCay: 0.5 }), diem({ saiBanChat: true, doKho: 'kho' }), diem({ saiBanChat: 'false' }));
  giong([0, 1, 2, 3].map(() => ctx.lenhChamGemini(cauCham).lyDoChuyen), ['kho', 'kho', 'sai-ban-chat', null]);
});
kt('Chấm: bài luận chưa có thang điểm không có điểm, không chuyển Claude', () => {
  hangTra.push(diem({ khongCham: true, phanTram: null, doKho: 'kho', doTinCay: 0.3, saiBanChat: true }));
  const r = ctx.lenhChamGemini(cauCham);
  giong([r.khongCham, r.phanTram, r.saiBanChat, r.nenChuyenClaude], [true, null, false, false]);
});
kt('Chấm: thiếu điểm hoặc điểm không phải số thì báo lỗi, không thành 0', () => {
  [null, undefined, '', 'cao'].forEach((p) => { hangTra.push(diem({ phanTram: p })); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('LOI_GEMINI')); });
  hangTra.push(diem({ phanTram: 0 })); assert.equal(ctx.lenhChamGemini(cauCham).phanTram, 0);
  hangTra.push(diem({ phanTram: '87.5' })); assert.equal(ctx.lenhChamGemini(cauCham).phanTram, 88);
  hangTra.push(diem({ phanTram: 140 })); assert.equal(ctx.lenhChamGemini(cauCham).phanTram, 100);
});
kt('Chấm: dung/thieu/sai luôn là danh sách chữ', () => {
  hangTra.push(diem({ dung: 'một ý', thieu: null, sai: ['x', '', 3] }));
  const r = ctx.lenhChamGemini(cauCham); giong([r.dung, r.thieu, r.sai], [['một ý'], [], ['x', '3']]);
});
kt('Chấm: hết lượt mô hình sâu thì dùng mô hình nhanh; hỏng cả hai thì báo lỗi', () => {
  hangTra.push(429, diem()); assert.equal(ctx.lenhChamGemini(cauCham).nguoiCham, 'gemini-nhanh');
  hangTra.push(429, 500); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('LOI_GEMINI'));
  hangTra.push('không phải JSON'); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('LOI_GEMINI'));
  assert.equal(daCho.length, 0);
});
kt('Quá tải (503): một mô hình còn chạy thì dùng ngay, không chờ', () => {
  hangTra.push(503, diem()); assert.equal(ctx.lenhChamGemini(cauCham).nguoiCham, 'gemini-nhanh');
  assert.equal(daCho.length, 0);
});
kt('Quá tải (503): cả hai hỏng thì chờ rồi thử lại, mô hình sâu trước', () => {
  hangTra.push(503, 503, diem()); assert.equal(ctx.lenhChamGemini(cauCham).nguoiCham, 'gemini');
  giong(daGoi.map((g) => g.moHinh), ['sau', 'nhanh', 'sau']); giong(daCho, [4000]);
});
kt('Quá tải (503): chỉ thử lại một lần, rồi báo lỗi', () => {
  hangTra.push(503, 503, 503, 503); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('LOI_GEMINI'));
  giong(daCho, [4000]);
});
kt('Quá tải (503): chỉ thử lại mô hình quá tải, không gọi lại mô hình đã hết lượt', () => {
  hangTra.push(503, 429, diem()); ctx.lenhChamGemini(cauCham);
  giong(daGoi.map((g) => g.moHinh), ['sau', 'nhanh', 'sau']);
  hangTra.push(429, 429); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('HET_LUOT')); giong(daCho, [4000]);
});

/* ---------- Gợi ý ---------- */
const cauTN = { monTen: 'Vĩ mô', cap: 1, cauHoi: 'Thước đo nào?', dapAnGoc: 'GDP thực tế', luaChon: ['GDP danh nghĩa', 'GDP thực tế', 'Chỉ số giá', 'Tỷ giá'] };
kt('Gợi ý: trắc nghiệm được biết phương án; gợi ý sạch thì dùng ngay', () => {
  hangTra.push({ goiY: 'Nghĩ tới việc loại bỏ ảnh hưởng của giá.' });
  const r = ctx.lenhXinGoiY(cauTN);
  giong(r, { goiY: 'Nghĩ tới việc loại bỏ ảnh hưởng của giá.', loai: 'gemini' });
  assert.ok(daGoi[0].noiDung.includes('- Tỷ giá')); assert.ok(daGoi[0].noiDung.includes('gợi ý thường'));
});
kt('Gợi ý: nhắc tên hoặc chữ cái phương án thì viết lại, vẫn vậy thì gợi ý chung không lộ ký tự nào', () => {
  hangTra.push({ goiY: 'Không phải tỷ giá.' }, { goiY: 'Bỏ phương án B đi.' });
  const r = ctx.lenhXinGoiY(cauTN);
  assert.equal(daGoi.length, 2); assert.equal(r.loai, 'chung'); assert.ok(!/GDP|"G/.test(r.goiY));
});
kt('Gợi ý: phương án là số không khớp nhầm trong số khác', () => {
  hangTra.push({ goiY: 'Nhìn lại số liệu năm 2016 trong đề.' });
  assert.equal(ctx.lenhXinGoiY({ cauHoi: 'x', dapAnGoc: '62%', luaChon: ['6', '16', '62%', '7'] }).loai, 'gemini');
});
kt('Gợi ý: tự luận giữ lớp chặn cũ; đáp án bằng số không lộ chữ số', () => {
  hangTra.push({ goiY: 'Đó là liquidity' }, { goiY: 'liquidity nhé' });
  assert.ok(ctx.lenhXinGoiY({ cauHoi: 'x', dapAnGoc: 'liquidity' }).goiY.includes('"l…"'));
  hangTra.push({ goiY: 'Kết quả 6 triệu' }, { goiY: '6 triệu' });
  assert.ok(!/\d/.test(ctx.lenhXinGoiY({ cauHoi: 'x', dapAnGoc: '6 triệu' }).goiY));
});
kt('Gợi ý nhỏ: báo cho Gemini', () => {
  hangTra.push({ goiY: 'giá cả' }); ctx.lenhXinGoiY({ cauHoi: 'x', dapAnGoc: 'lạm phát kéo dài', goiYNho: true });
  assert.ok(daGoi[0].noiDung.includes('gợi ý nhỏ'));
});

/* ---------- Ra câu ---------- */
const mucOn = { monTen: 'TCDN', cap: 3, tieuDe: 'Lãi đơn', dapAnGoc: 'I = P.r.t', boiCanh: 'Đoạn đọc XYZ' };
const cauTinh = (o) => Object.assign({ cauHoi: 'Tính lãi', laTinhToan: true, loiGiai: '100 x 6% x 1', ketQuaTinh: '6 triệu', luaChon: ['5 triệu', '6 triệu', '7 triệu', '8 triệu'], dapAn: 1, giaiThichNgan: 'g' }, o);
kt('Ra câu: câu tính đã giải lại khớp thì dùng; không gửi lời giải về web', () => {
  hangTra.push(cauTinh());
  const r = ctx.lenhRaCauGemini(Object.assign({ cheDo: 'trac-nghiem' }, mucOn));
  giong(r, { cauHoi: 'Tính lãi', moHinh: 'gemini', luaChon: ['5 triệu', '6 triệu', '7 triệu', '8 triệu'], dapAn: 1, giaiThichNgan: 'g' });
  assert.ok(daGoi[0].noiDung.includes('Đoạn đọc XYZ')); assert.ok(daGoi[0].heThong.includes('# Dạng bài'));
});
kt('Ra câu: kết quả giải lại lệch phương án thì bỏ, soạn lại một lần', () => {
  hangTra.push(cauTinh({ ketQuaTinh: '9 triệu' }), cauTinh({ cauHoi: 'Câu 2' }));
  assert.equal(ctx.lenhRaCauGemini(Object.assign({ cheDo: 'trac-nghiem' }, mucOn)).cauHoi, 'Câu 2');
  assert.ok(daGoi[1].noiDung.includes('không khớp phương án đúng'));
  hangTra.push(cauTinh({ dapAn: 2 }), cauTinh({ loiGiai: '' }));
  assert.throws(() => ctx.lenhRaCauGemini(Object.assign({ cheDo: 'trac-nghiem' }, mucOn)), nemMa('LOI_GEMINI'));
});
kt('Ra câu: phương án trùng, thiếu, chỉ số sai đều bị bỏ; 1,5 khác 15', () => {
  const thuong = (o) => Object.assign(cauTinh({ laTinhToan: false, loiGiai: '', ketQuaTinh: '' }), o);
  [{ luaChon: ['a', 'A ', 'b', 'c'] }, { luaChon: ['a', 'b', 'c'] }, { luaChon: ['a', '', 'b', 'c'] }, { dapAn: null }, { dapAn: 4 }, { dapAn: 1.5 }, { cauHoi: ' ' }]
    .forEach((o) => assert.ok(ctx.loiCauSoan_(thuong(o), true), JSON.stringify(o)));
  assert.equal(ctx.loiCauSoan_(thuong({ luaChon: ['1,5', '15', '-15', '15%'] }), true), '');
  hangTra.push(thuong({ dapAn: '2' }));
  assert.strictEqual(ctx.lenhRaCauGemini(Object.assign({ cheDo: 'trac-nghiem' }, mucOn)).dapAn, 2);
});
kt('Ra câu nhớ lại: không cần phương án; câu tính phải có lời giải, không lộ lời giải', () => {
  hangTra.push({ cauHoi: 'Vì sao?', laTinhToan: false });
  giong(ctx.lenhRaCauGemini(Object.assign({ cheDo: 'nho-lai' }, mucOn)), { cauHoi: 'Vì sao?', moHinh: 'gemini' });
  hangTra.push({ cauHoi: 'Tính', laTinhToan: true }, { cauHoi: 'Tính', laTinhToan: true, loiGiai: 'bí mật', ketQuaTinh: '6' });
  giong(ctx.lenhRaCauGemini(Object.assign({ cheDo: 'nho-lai' }, mucOn)), { cauHoi: 'Tính', moHinh: 'gemini' });
});

/* ---------- Góc hỏi ---------- */
const bc = { monTen: 'Vĩ mô', tieuDe: 'GDP là gì?', dapAnGoc: 'Tổng giá trị...' };
const hoi = (o) => Object.assign({ cauHoiNguoiDung: 'Lạm phát là gì?', boiCanh: bc }, o);
kt('Góc hỏi, không làm câu: một lần gọi, trả người trả lời và mức cần bàn', () => {
  hangTra.push({ xinDapAn: true, canBan: 'kho', traLoi: 'A' });
  giong(ctx.lenhHoiGemini(hoi()), { traLoi: 'A', loDapAn: false, nguoiTraLoi: 'gemini', canBan: 'kho' });
  assert.equal(daGoi.length, 1);
});
kt('Góc hỏi, đang làm câu: không lộ hoặc lộ một phần thì hiện, tốn hai lần gọi', () => {
  ['khong', 'mot-phan'].forEach((m) => {
    daGoi.length = 0; hangTra.push({ xinDapAn: false, canBan: 'khong', traLoi: 'B' }, { mucLo: m });
    assert.equal(ctx.lenhHoiGemini(hoi({ dangLamCau: true })).traLoi, 'B'); assert.equal(daGoi.length, 2);
  });
  assert.ok(daGoi[1].heThong.includes('# Kiểm tra lộ đáp án'));
});
kt('Góc hỏi: xin đáp án thì giữ lại ngay, không gọi lần hai; xác nhận xong mới trả', () => {
  hangTra.push({ xinDapAn: true, canBan: 'khong', traLoi: 'ĐÁP ÁN' });
  const r = ctx.lenhHoiGemini(hoi({ dangLamCau: true }));
  giong([r.canXacNhan, r.lyDo, r.traLoi === undefined], [true, 'xin-dap-an', true]);
  assert.ok(!JSON.stringify(r).includes('ĐÁP ÁN'));
  giong(ctx.lenhHoiGemini({ maXacNhan: r.maXacNhan }), { traLoi: 'ĐÁP ÁN', loDapAn: true, nguoiTraLoi: 'gemini', canBan: 'khong' });
  assert.throws(() => ctx.lenhHoiGemini({ maXacNhan: 'sai' }), nemMa('HET_HAN'));
});
kt('Góc hỏi: lộ phần lớn, kiểm tra hỏng, thiếu đáp án gốc đều cảnh báo', () => {
  hangTra.push({ xinDapAn: false, traLoi: 'C' }, { mucLo: 'phan-lon' });
  assert.equal(ctx.lenhHoiGemini(hoi({ dangLamCau: true })).lyDo, 'lo-dap-an');
  [500, 'hỏng', { mucLo: 'lạ' }].forEach((x) => {
    hangTra.push({ xinDapAn: false, traLoi: 'C' }, x);
    assert.equal(ctx.lenhHoiGemini(hoi({ dangLamCau: true })).lyDo, 'chua-kiem-tra-duoc');
  });
  hangTra.push({ xinDapAn: false, traLoi: 'C' });
  assert.equal(ctx.lenhHoiGemini(hoi({ dangLamCau: true, boiCanh: {} })).lyDo, 'chua-kiem-tra-duoc');
});
kt('Góc hỏi: xét lộ cộng dồn các câu đã cho xem', () => {
  hangTra.push({ xinDapAn: false, traLoi: 'C' }, { mucLo: 'khong' }, { xinDapAn: false, traLoi: 'C' }, { mucLo: 'khong' });
  ctx.lenhHoiGemini(hoi({ dangLamCau: true, traLoiDaXem: ['Ý ĐÃ XEM'], lichSuHoi: [{ vai: 'claude', noiDung: 'CŨ' }] }));
  assert.ok(daGoi[1].noiDung.includes('Ý ĐÃ XEM') && !daGoi[1].noiDung.includes('CŨ'));
  assert.ok(daGoi[0].noiDung.includes('Trợ lý: CŨ'));
  ctx.lenhHoiGemini(hoi({ dangLamCau: true, lichSuHoi: [{ vai: 'nguoi', noiDung: 'HỎI CŨ' }, { vai: 'gemini', noiDung: 'ĐÁP CŨ' }] }));
  assert.ok(daGoi[3].noiDung.includes('ĐÁP CŨ') && !daGoi[3].noiDung.includes('HỎI CŨ'));
});
kt('Chỉ định Gemini: không đề nghị bàn dù câu khó, luật lộ đáp án vẫn giữ', () => {
  hangTra.push({ xinDapAn: false, canBan: 'kho', traLoi: 'D' });
  assert.equal(ctx.lenhHoiGemini(hoi({ chiDinh: 'gemini' })).canBan, 'khong');
  hangTra.push({ xinDapAn: true, canBan: 'kho', traLoi: 'D' });
  assert.ok(ctx.lenhHoiGemini(hoi({ chiDinh: 'gemini', dangLamCau: true })).canXacNhan);
});
kt('Chỉ định Claude mà gửi nhầm lệnh: báo rõ, không để Gemini trả lời thay', () => {
  assert.throws(() => ctx.lenhHoiGemini(hoi({ chiDinh: 'claude' })), nemMa('SAI_LENH'));
  assert.throws(() => ctx.lenhHoiGemini(hoi({ chiDinh: 'ai đó' })), nemMa('THIEU_DU_LIEU'));
  assert.throws(() => ctx.lenhHoiGemini(hoi({ cauHoiNguoiDung: ' ' })), nemMa('THIEU_DU_LIEU'));
  assert.equal(daGoi.length, 0);
});
kt('Câu trả lời rất dài vẫn vừa bộ nhớ tạm; câu trống thì báo lỗi', () => {
  hangTra.push({ xinDapAn: true, traLoi: 'ế'.repeat(60000) });
  assert.ok(ctx.lenhHoiGemini(hoi({ dangLamCau: true })).canXacNhan);
  hangTra.push({ xinDapAn: false, traLoi: '' }); assert.throws(() => ctx.lenhHoiGemini(hoi()), nemMa('LOI_GEMINI'));
});

/* ---------- Mô hình dự phòng ---------- */
kt('Dự phòng: gợi ý và Góc hỏi chuyển mô hình khi mô hình nhanh hết lượt, quá tải; còn lượt thì không dùng', () => {
  hangTra.push(429, { goiY: 'Nghĩ tới giá.' }); assert.equal(ctx.lenhXinGoiY(cauTN).loai, 'gemini');
  hangTra.push(503, { xinDapAn: false, canBan: 'khong', traLoi: 'E' }); assert.equal(ctx.lenhHoiGemini(hoi()).traLoi, 'E');
  hangTra.push({ goiY: 'Nghĩ tới giá.' }); ctx.lenhXinGoiY(cauTN);
  giong(daGoi.map((g) => g.moHinh), ['nhanh', DU_PHONG, 'nhanh', DU_PHONG, 'nhanh']); assert.equal(daCho.length, 0);
});
kt('Dự phòng: gợi ý của mô hình dự phòng vẫn qua lớp chặn lộ', () => {
  hangTra.push(429, { goiY: 'GDP thực tế' }, 429, { goiY: 'Chọn phương án B' });
  assert.equal(ctx.lenhXinGoiY(cauTN).loai, 'chung');
});
kt('Dự phòng: không được xét lộ đáp án; đang làm câu mà mô hình nhanh hết lượt thì hỏi người học trước', () => {
  hangTra.push(429, { xinDapAn: false, canBan: 'khong', traLoi: 'F' }, 429);
  const r = ctx.lenhHoiGemini(hoi({ dangLamCau: true }));
  giong([r.canXacNhan, r.lyDo, r.traLoi === undefined], [true, 'chua-kiem-tra-duoc', true]);
  giong(daGoi.map((g) => g.moHinh), ['nhanh', DU_PHONG, 'nhanh']);
});
kt('Dự phòng: chấm và ra câu không dùng; hỏng hết thì báo lỗi', () => {
  hangTra.push(429, 429); assert.throws(() => ctx.lenhChamGemini(cauCham), nemMa('HET_LUOT'));
  assert.ok(!daGoi.some((g) => g.moHinh === DU_PHONG));
  hangTra.push(429, 429); assert.throws(() => ctx.lenhXinGoiY(cauTN), nemMa('HET_LUOT'));
});

/* ---------- Giải thích: ghi rõ khi chưa tra cứu nguồn ---------- */
const CAU = { monTen: 'TCDN', cauHoi: 'Hỏi', dapAn: 'Đáp' };
const DONG = '(Chưa tra cứu nguồn, viết theo kiến thức chung.)';
const soan = (chu) => { hangTra.push(chu); return ctx.lenhSoanGiaiThich(CAU); };
kt('Giải thích: không tra được nguồn thì bỏ nguồn Gemini tự ghi, thay bằng câu nói rõ, đúng cuối phần Mở rộng', () => {
  const dau = '## Câu hỏi\nHỏi\n\n## Đáp án\nĐáp\n\n## Mở rộng\nÝ một.\n\n- Ý hai.', cuoi = '## Lưu ý quan trọng\nNhớ kỹ.';
  ['\n\n**Nguồn tham khảo:**\n- Giáo trình X\n- Sách Y', '\n\nNguồn: Giáo trình X, NXB Y.', '\n\n### Tài liệu tham khảo\n1. Giáo trình X', '\n\n*Nguồn:* Giáo trình X', ''].forEach((n) => {
    giong(soan(dau + n + '\n\n' + cuoi).giaiThich, dau + '\n\n' + DONG + '\n\n' + cuoi);
    giong(soan(dau + n).giaiThich, dau + '\n\n' + DONG);
  });
});
kt('Giải thích: không cắt nhầm nội dung bài có chữ "nguồn"', () => {
  ['## Mở rộng\nNguồn: lợi nhuận giữ lại\n\nĐoạn giải thích sau đó.', '## Mở rộng\nNguồn vốn nội bộ gồm:\n- Lợi nhuận giữ lại', '## Mở rộng\nCác loại:\n- Nguồn: vốn vay'].forEach((s) => {
    giong(soan(s).giaiThich, s + '\n\n' + DONG);
  });
  giong(soan('## Đáp án\nNguồn: vốn vay').giaiThich, '## Đáp án\nNguồn: vốn vay\n\n' + DONG);
  const s = '## 4. **Mở rộng**\r\nÝ.\r\n\r\n### Chi tiết\r\nThêm.\r\n\r\nNguồn: Sách X'.normalize('NFD');
  giong(soan(s).giaiThich, '## 4. **Mở rộng**\nÝ.\n\n### Chi tiết\nThêm.\n\n' + DONG);
});
kt('Giải thích: tra được nguồn thì giữ nguyên bài và trả danh sách nguồn', () => {
  const r = soan({ coNguon: true, chu: '## Mở rộng\nÝ.' });
  giong([r.giaiThich, r.nguon], ['## Mở rộng\nÝ.', [{ tieuDe: 'Trang A', url: 'https://vi.du/a' }]]);
  assert.ok(daGoi[0].heThong.includes('không nêu tên sách'));
});
kt('Giải thích: không tra Google; mô hình nhanh soạn trước, rồi dự phòng, sau cùng mới mô hình sâu; dặn ghi số cần đối chiếu', () => {
  giong([soan('## Mở rộng\nÝ.').nguoiSoan, daGoi.length], ['gemini-nhanh', 1]); daGoi.length = 0;
  hangTra.push(429); assert.equal(soan('## Mở rộng\nÝ.').nguoiSoan, 'gemini-nhanh');
  giong(daGoi.map((g) => g.moHinh), ['nhanh', DU_PHONG]); daGoi.length = 0;
  hangTra.push(429, 429); const r = soan('## Mở rộng\nÝ.');
  giong(daGoi.map((g) => [g.moHinh, g.traGoogle]), [['nhanh', false], [DU_PHONG, false], ['sau', false]]);
  giong([r.nguoiSoan, r.giaiThich.includes(DONG)], ['gemini', true]);
  assert.ok(daGoi[0].heThong.includes('(cần đối chiếu)')); assert.ok(!/tổng hợp nhiều nguồn/.test(daGoi[0].heThong));
});

/* ---------- Nhật ký gọi Gemini ---------- */
const goiLenh = (lenh, duLieu, ma) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ maBiMat: ma || 'ma-gia', lenh, duLieu }) } }));
kt('Nhật ký: ghi từng lần gọi kèm lệnh, mã trả lời, số giây; mới nhất trước', () => {
  delete thuocTinh.NHAT_KY_GEMINI;
  hangTra.push(503, 503, diem());
  assert.ok(goiLenh('chamGemini', cauCham).ok);
  giong(goiLenh('nhatKyGemini').ketQua.cacLan, [['sau', 200], ['nhanh', 503], ['sau', 503]].map(([moHinh, ma]) => (
    { gio: '2026-12-12T00:00:00+07:00', lenh: 'chamGemini', moHinh, ma, giay: 12.3, lyDo: '' })));
});
kt('Nhật ký: mất mạng vẫn ghi với mã 0 và lỗi vẫn báo ra', () => {
  hangTra.push('MAT_MANG'); assert.equal(goiLenh('chamGemini', cauCham).ok, false);
  giong(goiLenh('nhatKyGemini').ketQua.cacLan[0].ma, 0);
});
kt('Nhật ký: không chứa câu hỏi, câu trả lời, khóa hay mã bí mật; cần mã bí mật mới đọc được', () => {
  hangTra.push(diem({ nhanXet: 'nhận xét riêng' }));
  goiLenh('chamGemini', Object.assign({}, cauCham, { cauHoi: 'câu hỏi riêng', traLoi: 'trả lời riêng' }));
  assert.ok(!/riêng|khoa-gia|ma-gia/.test(thuocTinh.NHAT_KY_GEMINI));
  giong(goiLenh('nhatKyGemini', null, 'sai').loi, 'SAI_MA');
});
const LOI_429 = { error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded, limit: 0. câu hỏi riêng khoa-gia', details: [
  { '@type': 'QuotaFailure', violations: [{ quotaMetric: 'google.com/so_lan_tra', quotaId: 'TraGoogle-FreeTier', quotaValue: '0', quotaDimensions: { project: 'du-an-rieng' } }] },
  { '@type': 'RetryInfo', retryDelay: '30s' }] } };
const lyDoCua = (than) => { hangTra.push({ maLoi: 429, than }, diem()); assert.ok(goiLenh('chamGemini', cauCham).ok); return goiLenh('nhatKyGemini').ketQua.cacLan[1].lyDo; };
kt('Nhật ký: lỗi thì ghi lý do ngắn, không chép câu thông báo hay tên dự án', () => {
  giong(lyDoCua(LOI_429), 'RESOURCE_EXHAUSTED; TraGoogle-FreeTier=0; cho 30s');
  assert.ok(!/riêng|rieng|khoa-gia/.test(thuocTinh.NHAT_KY_GEMINI));
  giong(goiLenh('nhatKyGemini').ketQua.cacLan[0].lyDo, '');
});
kt('Nhật ký: lỗi thiếu chi tiết thì ghi phần có; nội dung lạ thì để trống, lệnh vẫn chạy', () => {
  giong(lyDoCua({ error: { status: 'RESOURCE_EXHAUSTED', message: 'x, limit: 20, model: y' } }), 'RESOURCE_EXHAUSTED; limit=20');
  giong(lyDoCua({ error: { status: 'A', details: [{ reason: 'B' }, { violations: [{ quotaMetric: 'google.com/c' }] }] } }), 'A; B; c');
  giong(['<html>', 'null', { error: { details: [null] } }, {}, { error: { details: 'x' } }].map(lyDoCua), ['', '', '', '', '']);
});
kt('Nhật ký: nhiều lỗi dài thì bỏ bớt dòng cũ, vẫn vừa 9 KB và giữ dòng mới nhất', () => {
  const dai = { error: { status: 'S'.repeat(300), details: [{ reason: 'R'.repeat(300) }, { reason: 'T'.repeat(300) }] } };
  for (let i = 0; i < 70; i++) lyDoCua(dai);
  const ds = goiLenh('nhatKyGemini').ketQua.cacLan;
  assert.ok(ds.length > 30 && ds.length < 60, 'còn ' + ds.length); giong([ds[0].ma, ds[1].lyDo.length], [200, 200]);
});
kt('Nhật ký: đọc được dòng của phiên bản trước chưa có lý do', () => {
  thuocTinh.NHAT_KY_GEMINI = '[["g","l","m",429,100]]';
  giong(goiLenh('nhatKyGemini').ketQua.cacLan, [{ gio: 'g', lenh: 'l', moHinh: 'm', ma: 429, giay: 0.1, lyDo: '' }]);
});
kt('Nhật ký: giữ 60 lần gần nhất, tên mô hình dài vẫn vừa 9 KB', () => {
  thuocTinh.MO_HINH_SAU = 'mo-hinh-'.repeat(20);
  for (let i = 0; i < 70; i++) { hangTra.push(diem()); goiLenh('chamGemini', cauCham); }
  thuocTinh.MO_HINH_SAU = 'sau';
  assert.equal(goiLenh('nhatKyGemini').ketQua.cacLan.length, 60);
});
kt('Nhật ký hỏng hoặc không ghi được thì lệnh chính vẫn chạy', () => {
  thuocTinh.NHAT_KY_GEMINI = 'hỏng{'; giong(goiLenh('nhatKyGemini').ketQua, { cacLan: [] });
  hangTra.push(diem()); assert.ok(goiLenh('chamGemini', cauCham).ok); assert.equal(goiLenh('nhatKyGemini').ketQua.cacLan.length, 1);
  ghiHong = true; hangTra.push(diem()); assert.ok(goiLenh('chamGemini', cauCham).ok); ghiHong = false;
});

console.log('Đạt ' + dem + ' kiểm thử máy chủ Gemini');
