// Kiểm thử nhập tài liệu từ kho 02 qua khay chờ (SPEC 3.3, 3.5): lớp dữ liệu gọi thẳng code máy chủ; chỉ Drive và Gemini là giả.
// Chạy: node frontend/tests/nhap-lieu.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), crypto = require('crypto');

/* ---------- Drive giả ---------- */
const tep = {}, thuMuc = {};
let khoaGiu = false, ghi02 = 0, soId = 0;
const it = (a) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
const F = (id, ten, cha) => { thuMuc[id] = { id, ten, cha }; };
const T = (id, ten, cha, mime, nd, co) => { tep[id] = { id, ten, cha, mime, nd, co }; };
function dF(f) {
  return { getId: () => f.id, getName: () => f.ten, getLastUpdated: () => new Date(),
    getParents: () => it(f.cha ? [dF(thuMuc[f.cha])] : []),
    getFolders: () => it(Object.values(thuMuc).filter((x) => x.cha === f.id).map(dF)),
    getFoldersByName: (n) => it(Object.values(thuMuc).filter((x) => x.cha === f.id && x.ten === n).map(dF)),
    getFiles: () => it(Object.values(tep).filter((x) => x.cha === f.id).map(dT)),
    createFile: (ten, s) => { assert.ok(khoaGiu, 'Tạo file ngoài khóa'); const id = 'moi' + (++soId); T(id, ten, f.id, 'application/json', s); return dT(tep[id]); } };
}
function dT(t) {
  const bl = { getDataAsString: () => t.nd, setContentType: () => bl, _ruot: t.nd };
  return { getId: () => t.id, getName: () => t.ten, getMimeType: () => t.mime, getSize: () => t.co || 100, getLastUpdated: () => new Date(),
    getParents: () => it([dF(thuMuc[t.cha])]), getBlob: () => bl,
    setContent: (s) => { assert.ok(khoaGiu, 'Ghi file ngoài khóa'); if (t.cha !== 'd01') ghi02++; t.nd = s; } };
}
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const w = (ds) => ({ 'word/document.xml': '<w:body>' + ds.map((x) => '<w:p><w:pPr><w:tabs/></w:pPr><w:r><w:t xml:space="preserve">' + x + '</w:t></w:r></w:p>').join('') + '</w:body>' });
const slide = (ds) => '<p:sld>' + ds.map((x) => '<a:p><a:r><a:t>' + x + '</a:t></a:r></a:p>').join('') + '<a:p><a:fld type="slidenum"><a:t>9</a:t></a:fld></a:p></p:sld>';

/* ---------- Gemini giả ---------- */
let hangTra = [], daGoi = [], khiGoi = null;
const thuocTinh = { GEMINI_API_KEY: 'gia', MO_HINH_SAU: 'sau', MO_HINH_NHANH: 'nhanh', MA_BI_MAT: 'ma', ID_FILE_DU_LIEU: 'dl', ID_FILE_HOP_THU: 'thu' };
const ctx = {
  console: { log() {}, error() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => thuocTinh[k] || null, setProperty: (k, v) => { thuocTinh[k] = v; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => { assert.ok(!khoaGiu, 'Khóa lồng khóa'); khoaGiu = true; return true; }, releaseLock: () => { khoaGiu = false; } }) },
  Utilities: { sleep() {}, getUuid: () => crypto.randomUUID(), formatDate: () => '2026-12-14T00:00:00+07:00', DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    // Apps Script trả byte có dấu (-128..127).
    computeDigest: (a, s) => Array.from(crypto.createHash('sha256').update(s, 'utf8').digest()).map((b) => (b > 127 ? b - 256 : b)),
    unzip: (b) => { if (typeof b._ruot !== 'object') throw new Error('Invalid argument'); return Object.keys(b._ruot).map((k) => ({ getName: () => k, getDataAsString: () => b._ruot[k] })); } },
  UrlFetchApp: { fetch(url, o) {
    assert.ok(!khoaGiu, 'Gọi ra ngoài khi đang giữ khóa');
    const than = JSON.parse(o.payload);
    daGoi.push({ moHinh: url.split('/models/')[1].split(':')[0], heThong: than.systemInstruction.parts[0].text, noiDung: than.contents[0].parts[0].text });
    assert.ok(hangTra.length, 'Gọi Gemini nhiều hơn dự kiến');
    if (khiGoi) khiGoi();
    let t = hangTra.shift();
    if (typeof t === 'function') t = t();
    if (typeof t === 'number') return { getResponseCode: () => t, getContentText: () => 'loi' };
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(t) }] } }] }) };
  } },
  DriveApp: { getFileById: (id) => { assert.ok(tep[id], 'Không có file ' + id); return dT(tep[id]); }, getFolderById: (id) => dF(thuMuc[id]) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: (s) => ({ setMimeType: () => s }) }, ScriptApp: {}
};
vm.createContext(ctx);
const thuMucGs = path.join(__dirname, '..', '..', 'apps-script');
// Nạp ngược thứ tự tên để bắt lỗi phụ thuộc thứ tự nạp file.
fs.readdirSync(thuMucGs).filter((f) => f.endsWith('.gs')).reverse().forEach((f) => vm.runInContext(fs.readFileSync(path.join(thuMucGs, f), 'utf8'), ctx, { filename: f }));
vm.runInContext('sinhSheet_ = function () {}; dongBoLichOn_ = function () {};', ctx);

/* ---------- Trình duyệt giả, nối thẳng vào doPost ---------- */
const khoTrinhDuyet = {};
let matMang = null;    // tên lệnh: máy chủ chạy xong nhưng trả lời không về tới web
global.window = global;
global.localStorage = { getItem: (k) => khoTrinhDuyet[k] ?? null, setItem: (k, v) => { khoTrinhDuyet[k] = v; }, removeItem: (k) => { delete khoTrinhDuyet[k]; } };
global.ThuatToan = require('../thuat-toan.js');
global.WEBHOC_CONFIG = { mayChu: 'https://may-chu-gia/exec', thoiGianCho: 5000 };
global.fetch = async (url, o) => {
  const s = ctx.doPost({ postData: { contents: o.body } }), lenh = JSON.parse(o.body).lenh;
  if (matMang === lenh) { matMang = null; throw new Error('mất mạng'); }
  return { text: async () => s };
};
['api.js', 'du-lieu.js'].forEach((f) => (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
const DL = global.WebHocDuLieu, K = DL.khay, API = global.WebHocAPI;
API.datMaBiMat('ma');

const CH = ['Định nghĩa của việc nghiên cứu hành vi khách hàng', 'Các yếu tố về văn hóa ảnh hưởng thế nào về hành vi mua của người tiêu dùng ?', 'Các yếu tố xã hội', 'Các yếu tố cá nhân'];
function datLai() {
  Object.keys(tep).forEach((k) => delete tep[k]); Object.keys(thuMuc).forEach((k) => delete thuMuc[k]);
  delete thuocTinh.ID_FILE_KHAY; hangTra = []; daGoi = []; khiGoi = null; matMang = null; ghi02 = 0;
  F('web', 'Web học', null); F('d01', '01 Dữ liệu', 'web'); F('g02', '02 Tài liệu gốc', 'web'); F('hv', 'Hành vi khách hàng', 'g02'); F('anh', 'Anh chuyên ngành', 'g02'); F('ngoai', 'Khác', 'web');
  T('dl', 'webhoc-data.json', 'd01', 'application/json', JSON.stringify({ phienBan: 1, banSua: 0, cauHinh: {}, muc: {}, soLoi: {}, ngay: {}, lich: {}, rep: {}, kho: {},
    mon: { 'hanh-vi-khach-hang': { ten: 'Hành vi khách hàng', hinhThuc: 'Tự luận', _v: 1 }, 'anh-chuyen-nganh': { ten: 'Anh chuyên ngành', _v: 1 } },
    cauHoi: { c1: { monId: 'hanh-vi-khach-hang', cauHoi: 'Định nghĩa của việc nghiên cứu hành vi khách hàng', luaChon: [], dapAn: 'Có sẵn', lanLam: [{}], _v: 4 },
      c2: { monId: 'hanh-vi-khach-hang', cauHoi: 'Các yếu tố văn hóa ảnh hưởng thế nào đến hành vi mua của người tiêu dùng', luaChon: [], dapAn: 'Có sẵn 2', _v: 1 } } }));
  T('thu', 'hop-thu-claude.json', 'd01', 'application/json', '{}');
  T('cau', 'Câu hỏi.docx', 'hv', DOCX, w(['Câu hỏi ôn tập'].concat(CH)));
  T('s1', 'Chương 2.pptx', 'hv', PPTX, {
    'ppt/presentation.xml': '<p:sldIdLst><p:sldId id="256" r:id="rId3"/><p:sldId id="257" r:id="rId2"/></p:sldIdLst>',
    'ppt/_rels/presentation.xml.rels': '<Relationship Id="rId2" Type="x" Target="slides/slide1.xml"/><Relationship Target="slides/slide2.xml" Id="rId3"/>',
    'ppt/slides/slide1.xml': slide(['Yếu tố xã hội', 'Nhóm tham khảo &amp; gia đình', 'Vai trò và địa vị, chiếm 1,5%']), 'ppt/slides/slide2.xml': slide(['Chương 2'])
  });
  T('anh1', 'a.png', 'hv', 'image/png', ''); T('pdf', 'b.pdf', 'hv', 'application/pdf', ''); T('bimat', 'x.txt', 'ngoai', 'text/plain', 'x');
  T('kho', 'kho.json', 'anh', 'application/json', JSON.stringify({ doanDoc: [{ id: 'd1', boiCanh: 'Đoạn đọc' }], kho: [
    { id: 'q1', kieu: 'matching', thuTu: 1, nhom: 'U10', chuDe: 'Unit 10', cauHoi: 'bond', luaChon: [], dapAn: 'a certificate of debt', giaiThich: 'Trái phiếu', nguonCQ: 'de-thi' },
    { id: 'q2', kieu: 'tu-vung', thuTu: 2, nhom: 'U10 V', chuDe: 'Unit 10', cauHoi: '**bond**', luaChon: [], dapAn: 'nghĩa khác', giaiThich: '', nguonCQ: 'topic' },
    { id: 'q3', kieu: 'trac-nghiem', thuTu: 3, nhom: 'Bài 1', chuDe: 'Unit 10', cauHoi: 'Which?', luaChon: ['A', 'B', 'C', 'D'], dapAn: 0, giaiThich: 'vì A', nguonCQ: 'on-thi', boiCanhId: 'd1' },
    { id: 'q4', kieu: 'dich', thuTu: 4, nhom: 'Dịch', chuDe: 'Unit 16', cauHoi: 'Forex trading is', luaChon: [], dapAn: null, giaiThich: 'Chưa có đáp án gốc', huong: 'Anh → Việt', nguonCQ: 'de-thi' },
    { id: 'q5', kieu: 'trac-nghiem', thuTu: 5, nhom: 'Bài 1', chuDe: 'Unit 10', cauHoi: 'Hỏng?', luaChon: ['A', 'B'], dapAn: 7, nguonCQ: 'on-thi', boiCanhId: 'd9' }
  ] }));
}
const web = () => JSON.parse(tep.dl.nd).cauHoi;
const C = (o) => Object.assign({ cauHoi: '', luaChon: [], dapAn: null, trichDapAn: '', giaiThich: '', chuDe: '', doan: null }, o);
const HV = 'hanh-vi-khach-hang', ANH = 'anh-chuyen-nganh';
const theo = (ds, chu) => ds.filter((c) => c.cauHoi.includes(chu))[0];
const tach4 = () => { hangTra.push({ doan: [], cau: CH.map((x, i) => C({ cauHoi: (i + 1) + '. ' + x })) }); return K.tachFile('cau', HV); };

let dem = 0;
async function kt(ten, fn) {
  datLai(); await DL.taiLai(); await K.tai();
  await fn();
  assert.equal(hangTra.length, 0, ten + ': còn câu trả lời giả chưa dùng');
  assert.ok(!khoaGiu, 'Khóa chưa nhả'); assert.equal(ghi02, 0, ten + ': đã ghi vào thư mục 02'); assert.ok(!K.dangChay(), 'Cờ đang chạy chưa tắt');
  dem++; console.log('✓ ' + ten);
}

(async () => {
  await kt('Đọc Word và PowerPoint: đúng thứ tự trình chiếu, giải mã ký tự, bỏ số trang tự động', async () => {
    assert.equal((await API.thuVienDocFile('cau')).noiDung, ['Câu hỏi ôn tập'].concat(CH).join('\n'));
    assert.equal((await API.thuVienDocFile('s1')).noiDung, '[Slide 1]\nChương 2\n\n[Slide 2]\nYếu tố xã hội\nNhóm tham khảo & gia đình\nVai trò và địa vị, chiếm 1,5%');
    tep.cau.nd = 'hỏng'; await assert.rejects(API.thuVienDocFile('cau'), (e) => e.ma === 'KHONG_DOC_DUOC');
    assert.equal(daGoi.length, 0);
  });

  await kt('Thư viện: cách đọc từng loại file, môn gợi ý, số câu trong khay và đã nhập', async () => {
    await K.tachFile('kho', ANH); await K.duyet([theo(K.danhSach(), 'Which').id]);
    const m = (await K.thuVien()).mucs, l = (id) => m.filter((x) => x.id === id)[0];
    assert.deepStrictEqual(['cau', 's1', 'kho', 'anh1', 'pdf'].map((x) => l(x).cachDoc), ['tach', 'tach', 'soan-san', 'chua-doc', 'chua-doc']);
    assert.deepStrictEqual([l('cau').monGoiY, l('hv').monGoiY, l('kho').soTrongKhay, l('kho').soDaNhap], [HV, HV, 4, 1]);
  });

  await kt('File soạn sẵn: không gọi Gemini, giữ đáp án, đoạn đọc, nhóm; cùng từ khác nghĩa vẫn giữ cả hai', async () => {
    const r = await K.tachFile('kho', ANH);
    assert.deepStrictEqual([r.them, r.boTrung, daGoi.length], [5, 0, 0]);
    const ds = K.danhSach(ANH);
    assert.deepStrictEqual(ds.map((c) => c.cauHoi), ['bond', 'bond', 'Which?', 'Dịch Anh → Việt: Forex trading is', 'Hỏng?']);
    assert.deepStrictEqual(ds.map((c) => c.trangThai), ['san-sang', 'san-sang', 'san-sang', 'thieu', 'thieu']);
    assert.deepStrictEqual([ds[2].dapAn, ds[2].boiCanh, ds[2].nhom, ds[3].giaiThich, ds[4].canDoiChieu.length], [0, 'Đoạn đọc', 'Bài 1', '', 2]);
    assert.deepStrictEqual((({ them, boTrung }) => [them, boTrung])(await K.tachFile('kho', ANH)), [0, 5]);
  });

  await kt('Tách file Word: bỏ câu đã có trên web, nhắc câu gần giống, dùng mô hình dự phòng', async () => {
    const r = await tach4();
    assert.deepStrictEqual([r.them, r.boTrung, r.loi], [3, 1, null]);
    assert.equal(daGoi[0].moHinh, 'gemini-3.5-flash-lite'); assert.ok(daGoi[0].noiDung.includes(CH[3]));
    const ds = K.danhSach(HV);
    assert.deepStrictEqual(ds.map((c) => c.cauHoi), CH.slice(1));
    assert.deepStrictEqual(ds.map((c) => c.cauGiong && c.cauGiong.id), ['c2', null, null]);
    assert.ok(ds.every((c) => c.trangThai === 'thieu' && !c.canDoiChieu.length));
    assert.equal(Object.keys(web()).length, 2, 'chưa duyệt thì chưa vào Học');
  });

  await kt('Tách: Gemini bịa câu, bịa đáp án thì bị ghi chú hoặc bỏ; đáp án có thật thì giữ', async () => {
    T('md', 'de.md', 'hv', 'text/markdown', 'Lãi suất tăng thì sao?\nĐáp án: Đầu tư giảm 1,5 lần\n1) Chọn câu đúng\nA. Đỏ\nB. Xanh\nĐáp án 1: B');
    hangTra.push({ cau: [C({ cauHoi: 'Lãi suất tăng thì sao?', dapAn: '- Đầu tư giảm 1,5 lần' }), C({ cauHoi: 'Câu tự nghĩ ra?', dapAn: 'Bịa hoàn toàn nội dung này' }),
      C({ cauHoi: 'Chọn câu đúng', luaChon: ['A. Đỏ', 'B. Xanh'], dapAn: 1, trichDapAn: 'Đáp án 1: B' }), C({ cauHoi: 'Đáp án', luaChon: ['Đỏ', 'Xanh'], dapAn: 0, trichDapAn: 'Đáp án 9: A' }),
      C({ cauHoi: 'Đầu tư giảm', dapAn: 'Đầu tư giảm 15 lần' })] });
    await K.tachFile('md', HV);
    const ds = K.danhSach(HV);
    assert.deepStrictEqual(ds.map((c) => c.dapAn), ['- Đầu tư giảm 1,5 lần', null, 1, null, null]);
    assert.deepStrictEqual(ds.map((c) => c.canDoiChieu.length), [0, 2, 0, 1, 1]);
    assert.deepStrictEqual([ds[2].luaChon, ds[0].nguonDapAn, ds[1].nguonDapAn], [['Đỏ', 'Xanh'], 'file', null]);
  });

  await kt('Lời giải theo số dòng: máy chủ cắt nguyên văn, bỏ dòng nguồn, không lấn câu sau, số dòng sai thì không lấy', async () => {
    T('gi', 'giai.docx', 'hv', DOCX, w(['Nội dung', 'Câu 1. Văn hóa', 'Câu 2. Gia đình', 'Câu 1. Văn hóa', 'Nguồn: Chương 2, slide 4–19', 'Đoạn một.', 'Đoạn hai.', 'Câu 2. Gia đình', 'Lời giải hai.', 'Câu 3. Cá tính', 'Lời giải ba.']));
    hangTra.push({ cau: [C({ dong: 4, cauHoi: 'Câu 1. Văn hóa', dapAnDong: [5, 8], nguonDong: 5 }), C({ dong: 6, cauHoi: 'Gia đình', dapAnDong: [9, 9] }), C({ dong: 10, cauHoi: 'Cá tính', dapAnDong: [11, 40] })] });
    await K.tachFile('gi', HV); const ds = K.danhSach(HV);
    assert.ok(daGoi[0].noiDung.includes('4| Câu 1. Văn hóa'));
    assert.deepStrictEqual(ds.map((c) => [c.cauHoi, c.dapAn, c.nguonGoc, c.canDoiChieu.length]), [['Văn hóa', 'Đoạn một.\nĐoạn hai.', 'Nguồn: Chương 2, slide 4–19', 1], ['Gia đình', 'Lời giải hai.', null, 0], ['Cá tính', null, null, 1]]);
  });

  await kt('File có mục lục: Gemini ghi dòng ở mục lục, lời giải ở thân bài thì vẫn ghép đúng và lấy tên câu đầy đủ', async () => {
    T('ml', 'ml.docx', 'hv', DOCX, w(['Nội dung', 'Câu 1. Yếu tố văn hóa', 'Câu 2. Đánh giá / lựa chọn', 'Câu 3. Sau mua', 'Câu 1. Yếu tố văn hóa ảnh hưởng thế nào?', 'Nguồn: slide 1', 'Giải một a, yếu tố văn hóa.', 'Giải một b.',
      'Câu 2. Đánh giá và lựa chọn', 'Nguồn: slide 2', 'Giải hai.', 'Câu 3. Sau mua', 'Giải ba.']));
    hangTra.push({ cau: [C({ dong: 2, cauHoi: 'Yếu tố văn hóa', dapAnDong: [7, 8], nguonDong: 6 }), C({ dong: 3, cauHoi: 'Đánh giá / lựa chọn', dapAnDong: [10, 11], nguonDong: 10 }),
      C({ dong: 4, cauHoi: 'Sau mua' }), C({ dong: 12, cauHoi: 'Sau mua', dapAnDong: [13, 13] })] });
    const r = await K.tachFile('ml', HV);
    assert.deepStrictEqual(K.danhSach(HV).map((c) => [c.cauHoi, c.dapAn, c.nguonGoc, c.canDoiChieu]), [['Yếu tố văn hóa ảnh hưởng thế nào?', 'Giải một a, yếu tố văn hóa.\nGiải một b.', 'Nguồn: slide 1', []],
      ['Đánh giá và lựa chọn', 'Giải hai.', 'Nguồn: slide 2', []], ['Sau mua', 'Giải ba.', null, []]]);
    assert.equal(r.boTrung, 0);
    // Lời giải không liên quan tới câu hỏi thì không được ghép bừa.
    hangTra.push({ cau: [C({ dong: 1, cauHoi: 'Nội dung', dapAnDong: [13, 13] })] }); T('ml2', 'ml2.docx', 'hv', DOCX, tep.ml.nd);
    await K.tachFile('ml2', HV); const la = K.danhSach(HV).filter((c) => c.nguonNhap.fileId === 'ml2'); assert.deepStrictEqual(la.map((c) => [c.cauHoi, c.canDoiChieu.length]), [['Nội dung', 1]], 'câu ghép lạ phải giữ tên gốc và được nhắc');
  });

  await kt('File dài: câu ở chỗ cắt được tách lại trọn ở phần sau; lỗi giữa chừng giữ phần đã xong và làm tiếp được', async () => {
    const dong = []; for (let i = 0; i < 30; i++) dong.push('Câu ' + (i + 1) + '. Chủ đề số ' + i + ' là gì', ('Ý một của ' + i + ' ').repeat(40), ('Ý hai của ' + i + ' ').repeat(40));
    T('dai', 'dai.txt', 'hv', 'text/plain', dong.join('\r\n'));
    // Gemini giả làm đúng: báo mọi câu thấy trong phần được gửi, câu cuối chỉ thấy tới đâu báo tới đó.
    const lam = () => { const ds = daGoi[daGoi.length - 1].noiDung.split('\n').map((x) => /^(\d+)\| (.*)/.exec(x)).filter(Boolean); const cuoi = Number(ds[ds.length - 1][1]);
      return { cau: ds.filter((x) => /^Câu /.test(x[2])).map((x) => C({ dong: Number(x[1]), cauHoi: x[2], dapAnDong: [Number(x[1]) + 1, Math.min(Number(x[1]) + 2, cuoi)] })) }; };
    hangTra.push(lam, 429, 429);
    const tien = [], r = await K.tachFile('dai', HV, (a, b) => tien.push([a, b]));
    assert.equal(r.loi.ma, 'HET_LUOT'); assert.equal(tien.length, 1); assert.equal(tien[0][1], 90); assert.equal(tien[0][0], r.dongDo); assert.equal(r.them, r.dongDo / 3);
    hangTra.push(lam);
    const r2 = await K.tachFile('dai', HV, (a, b) => tien.push([a, b]), r.dongDo);
    assert.deepStrictEqual([r.them + r2.them, r2.boTrung, r2.loi, tien[tien.length - 1]], [30, 0, null, [90, 90]]);
    K.danhSach(HV).forEach((c, i) => assert.equal(c.dapAn, dong[i * 3 + 1].trim() + '\n' + dong[i * 3 + 2].trim(), 'câu ' + (i + 1) + ' phải đủ lời giải'));
  });

  await kt('File dài: phần không có câu nào hoặc một câu dài hơn một phần thì vẫn đi tiếp tới hết', async () => {
    T('bg', 'bg.txt', 'hv', 'text/plain', Array.from({ length: 400 }, (_, i) => 'Bài giảng dòng ' + i + ' ' + 'chữ '.repeat(25)).join('\n'));
    const tien = [], so = () => { hangTra.push({ cau: [] }); }; for (let i = 0; i < 3; i++) so();
    assert.equal((await K.tachFile('bg', HV, (a) => tien.push(a))).them, 0); assert.ok(tien[0] < tien[1] && tien[2] === 400);
    T('to', 'to.txt', 'hv', 'text/plain', ['Câu 1. Rất dài'].concat(Array.from({ length: 250 }, (_, i) => 'ý ' + i + ' ' + 'chữ '.repeat(25))).join('\n'));
    hangTra.push({ cau: [C({ dong: 1, cauHoi: 'Rất dài', dapAnDong: [2, 150] })] }, { cau: [] });
    await K.tachFile('to', HV); const c = theo(K.danhSach(HV), 'Rất dài'); assert.ok(c.canDoiChieu.some((x) => /bị cắt/.test(x)));
  });

    await kt('Tìm đáp án: chỉ nhận câu trích có thật trong slide, sửa mã đoạn ghi nhầm, ghi tên file và số slide', async () => {
    await tach4(); const ds = K.danhSach(HV); daGoi = [];
    hangTra.push({ cau: [{ ma: 'C1', timThay: true, dapAn: 'Bịa', trich: [{ doan: 'T1', cau: 'Câu này không có trong slide' }] },
      { ma: 'C2', timThay: true, dapAn: ['- Nhóm tham khảo', '- Gia đình'], trich: [{ doan: 'T1', cau: '- Nhóm tham khảo & gia đình' }, { doan: 'T2', cau: 'Vai trò và địa vị, chiếm 15%' }] },
      { ma: 'C3', timThay: false, dapAn: null, trich: [] }] });
    const r = await K.timDapAn(ds.map((c) => c.id));
    assert.deepStrictEqual([r.timThay, r.khongThay, r.fileKhongDoc, r.loi], [[ds[1].id], [ds[0].id, ds[2].id], ['b.pdf'], null]);
    assert.equal(daGoi[0].moHinh, 'sau'); assert.ok(daGoi[0].noiDung.includes('Chương 2.pptx · Slide 2')); assert.ok(!daGoi[0].noiDung.includes('certificate of debt'), 'không gửi tài liệu môn khác');
    const c = theo(K.danhSach(HV), 'xã hội');
    assert.deepStrictEqual([c.trangThai, c.nguonDapAn, c.dapAn], ['san-sang', 'kho-02', '- Nhóm tham khảo\n- Gia đình']);
    assert.deepStrictEqual(c.trich, [{ tenFile: 'Chương 2.pptx', phan: 'Slide 2', cau: '- Nhóm tham khảo & gia đình' }]);
    assert.equal(theo(K.danhSach(HV), 'cá nhân').trangThai, 'khong-thay');
  });

  await kt('Tìm đáp án: quá 8 câu thì chia lượt; hết lượt giữa chừng giữ phần đã tìm và báo câu còn lại', async () => {
    T('n', 'n.txt', 'hv', 'text/plain', Array.from({ length: 10 }, (_, i) => 'Chủ đề riêng ' + i).join('\n'));
    hangTra.push({ cau: Array.from({ length: 10 }, (_, i) => C({ cauHoi: 'Chủ đề riêng ' + i })) }); await K.tachFile('n', HV);
    hangTra.push({ cau: [{ ma: 'C1', timThay: true, dapAn: 'x', trich: [{ doan: 'T1', cau: 'Chủ đề riêng 0' }] }] }, 429, 429);
    const r = await K.timDapAn(K.danhSach().map((c) => c.id));
    assert.deepStrictEqual([r.timThay.length, r.khongThay.length, r.conLai.length, r.loi.ma], [1, 7, 2, 'HET_LUOT']);
  });

  await kt('Tìm đáp án: người dùng vừa tự nhập trong lúc chờ thì giữ bản của người dùng', async () => {
    await tach4(); const c = K.danhSach(HV)[1];
    khiGoi = () => { khiGoi = null; ctx.lenhKhaySua({ id: c.id, vGoc: c._v, truong: { dapAn: 'Của tôi' } }); };
    hangTra.push({ cau: [{ ma: 'C1', timThay: true, dapAn: 'Của Gemini', trich: [{ doan: 'T2', cau: 'Nhóm tham khảo & gia đình' }] }] });
    const r = await K.timDapAn([c.id]);
    assert.deepStrictEqual([r.timThay, theo(K.danhSach(HV), 'xã hội').dapAn, theo(K.danhSach(HV), 'xã hội').nguonDapAn], [[], 'Của tôi', 'ban']);
  });

  await kt('Mất mạng sau khi máy chủ đã ghi: khay vẫn hiện câu, làm lại không sinh câu thứ hai', async () => {
    matMang = 'khayTachCau'; await assert.rejects(K.tachFile('kho', ANH), (e) => e.ma === 'MAT_KET_NOI');
    assert.equal(K.danhSach(ANH).length, 5); assert.equal((await K.tachFile('kho', ANH)).them, 0);
    matMang = 'khayBo'; const id = theo(K.danhSach(ANH), 'Which').id, r = await K.duyet([id]);
    assert.equal(r.cauHoiIds.length, 1); assert.equal(K.danhSach(ANH).length, 4);
  });

  await kt('Duyệt: vào Học đủ trường, câu thiếu đáp án ở lại khay và không chặn câu khác', async () => {
    await K.tachFile('kho', ANH);
    const r = await K.duyet(K.danhSach(ANH).map((c) => c.id));
    assert.deepStrictEqual([r.cauHoiIds.length, r.daCo, r.loi.map((l) => l.thongBao)], [3, [], ['Chưa nhập đáp án.', 'Chưa chọn đáp án đúng.']]);
    assert.equal(K.danhSach(ANH).length, 2); assert.equal(DL.cauHocCuaMon(ANH, true).length, 3);
    const c = web()[r.cauHoiIds[2]];
    assert.deepStrictEqual([c.dapAn, c.boiCanh, c.nhom, c.thuTuNhom, c.nguon, c.nguonDapAn, c.nguonNhap.maCau, c.nguonNhap.fileId, !!c.nguonNhap.nhapLuc, c.daHoc], [0, 'Đoạn đọc', 'Bài 1', 3, 'on-thi', 'file', 'q3', 'kho', true, false]);
    assert.equal(web().c1.lanLam.length, 1, 'câu cũ giữ nguyên');
  });

  await kt('Mất mạng sau khi máy chủ đã lưu câu vào Học: duyệt lại báo đúng câu mới và câu đã có sẵn', async () => {
    await K.tachFile('kho', ANH);
    const a = theo(K.danhSach(ANH), 'Which').id, b = theo(K.danhSach(ANH), 'bond').id;
    matMang = 'luuLuot'; await assert.rejects(K.duyet([a]), (e) => e.ma === 'MAT_KET_NOI');
    const truoc = Object.keys(web()).length, r = await K.duyet([a, b]);
    assert.deepStrictEqual([r.cauHoiIds.length, r.daCo, r.loi], [1, [a], []]);
    assert.equal(Object.keys(web()).length, truoc + 1); assert.equal(K.danhSach(ANH).length, 3);
  });

  await kt('Duyệt lại câu đã học ở máy khác không xóa tiến độ; xóa câu Học rồi thì nhập lại được', async () => {
    await K.tachFile('kho', ANH); const id = theo(K.danhSach(ANH), 'Which').id, khayCu = tep[thuocTinh.ID_FILE_KHAY].nd;
    const cauId = (await K.duyet([id])).cauHoiIds[0];
    const d = JSON.parse(tep.dl.nd); d.cauHoi[cauId].lanLam = [{ lan: 1 }]; tep.dl.nd = JSON.stringify(d); tep[thuocTinh.ID_FILE_KHAY].nd = khayCu;
    assert.deepStrictEqual((await K.duyet([id])).cauHoiIds, []); assert.equal(web()[cauId].lanLam.length, 1);
    assert.equal((await K.tachFile('kho', ANH)).them, 0);
    await DL.xoaCauHoc(cauId); assert.equal((await K.tachFile('kho', ANH)).them, 1);
  });

  await kt('Sửa trong khay: lưu đáp án của mình, cho để trống, chặn câu hỏng, báo xung đột; sửa đáp án thì bỏ đoạn trích', async () => {
    await tach4(); const c = K.danhSach(HV)[1];
    hangTra.push({ cau: [{ ma: 'C1', timThay: true, dapAn: 'G', trich: [{ doan: 'T2', cau: 'Nhóm tham khảo & gia đình' }] }] }); await K.timDapAn([c.id]);
    await K.sua(c.id, { chuDe: 'Chương 2' }); let m = theo(K.danhSach(HV), 'xã hội');
    assert.deepStrictEqual([m.chuDe, m.nguonDapAn, m.trich.length], ['Chương 2', 'kho-02', 1]);
    await K.sua(c.id, { dapAn: 'Của tôi' }); m = theo(K.danhSach(HV), 'xã hội');
    assert.deepStrictEqual([m.dapAn, m.nguonDapAn, m.trich, m.nguonGoc], ['Của tôi', 'ban', [], null]);
    await K.sua(c.id, { dapAn: '' }); assert.equal(theo(K.danhSach(HV), 'xã hội').trangThai, 'thieu');
    await K.sua(c.id, { luaChon: ['', 'X', 'Y'], dapAn: 2 }); m = theo(K.danhSach(HV), 'xã hội'); assert.deepStrictEqual([m.luaChon, m.dapAn], [['X', 'Y'], 1]);
    await assert.rejects(K.sua(c.id, { cauHoi: ' ' }), /Chưa nhập câu hỏi/);
    ctx.lenhKhaySua({ id: c.id, vGoc: m._v, truong: { chuDe: 'Máy khác' } });
    await assert.rejects(K.sua(c.id, { chuDe: 'Máy này' }), (e) => e.ma === 'XUNG_DOT'); assert.equal(theo(K.danhSach(HV), 'xã hội').chuDe, 'Máy khác');
  });

  await kt('Sửa câu trong khay hoặc trên web rồi tách lại file: giữ bản đã sửa, không thêm câu gốc', async () => {
    await K.tachFile('kho', ANH); const ds = K.danhSach(ANH); assert.ok(ds.every((c) => /^k[0-9a-f]{14}$/.test(c.id)));
    const cauId = (await K.duyet([ds[0].id])).cauHoiIds[0];
    await DL.suaCauHoc(cauId, { chuDe: 'x', cauHoi: 'bond (sửa trên web)', luaChon: [], dapAn: 'khác' }); await K.sua(ds[1].id, { cauHoi: 'bond (sửa trong khay)', dapAn: 'khác nữa' });
    assert.equal((await K.tachFile('kho', ANH)).them, 0); assert.equal(K.danhSach(ANH)[0].cauHoi, 'bond (sửa trong khay)'); assert.equal(web()[cauId].nguonNhap.maCau, 'q1');
  });

  await kt('Bỏ khỏi khay không đụng câu Học; tách lại thì có lại', async () => {
    await K.tachFile('kho', ANH); await K.bo([K.danhSach(ANH)[0].id]);
    assert.deepStrictEqual([K.danhSach(ANH).length, Object.keys(web()).length], [4, 2]); assert.equal((await K.tachFile('kho', ANH)).them, 1);
  });

  await kt('Từ chối: file ngoài 02, loại chưa đọc, .json lạ, môn không có, chạy hai việc cùng lúc', async () => {
    const ma = (m) => (e) => e.ma === m;
    await assert.rejects(K.tachFile('bimat', HV), ma('NGOAI_THU_VIEN')); await assert.rejects(K.tachFile('dl', HV), ma('NGOAI_THU_VIEN'));
    await assert.rejects(K.tachFile('pdf', HV), ma('KHONG_DOC_DUOC')); await assert.rejects(K.tachFile('cau', 'la'), ma('KHONG_TIM_THAY'));
    T('la', 'la.json', 'hv', 'application/json', '{"units":[]}'); await assert.rejects(K.tachFile('la', HV), ma('SAI_DINH_DANG'));
    T('anhslide', 'anh.pptx', 'hv', PPTX, { 'ppt/slides/slide1.xml': slide([]) }); await assert.rejects(K.tachFile('anhslide', HV), ma('KHONG_CO_CHU'));
    const a = K.tachFile('kho', ANH); await assert.rejects(K.tachFile('kho', ANH), /Đang xử lý/); await a;
  });

  await kt('Tài liệu quá dài: chọn đoạn liên quan, câu nào cũng có phần, không vượt giới hạn', async () => {
    const doan = Array.from({ length: 400 }, (_, i) => ({ tenFile: 'f', phan: null, chu: (i === 390 ? 'giai đoạn sau mua sắm ' : i === 5 ? 'nhóm tham khảo chính ' : 'nội dung khác ') + 'z'.repeat(900) }));
    const r = ctx.chonDoan_(doan, ['Giai đoạn sau mua', 'Nhóm tham khảo']);
    assert.deepStrictEqual(Array.from(r, (d) => doan.indexOf(d)), [5, 390]);
    const day = ctx.chonDoan_(doan.map((d) => ({ chu: 'giai đoạn ' + d.chu })), ['Giai đoạn sau mua', 'Nhóm tham khảo']);
    assert.ok(day.reduce((s, d) => s + d.chu.length, 0) <= 160000 && day.length > 100); assert.ok(day.some((d) => d.chu.includes('nhóm tham khảo')));
  });

  console.log('Đạt ' + dem + ' kiểm thử nhập tài liệu');
})().catch((e) => { console.error(e); process.exit(1); });
