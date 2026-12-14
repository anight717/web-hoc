// Kiểm thử nhập tài liệu từ kho 02 và file tải lên, qua khay chờ (SPEC 3.3, 3.5, 3.6): lớp dữ liệu gọi thẳng code máy chủ; chỉ Drive và Gemini là giả.
// Chạy: node frontend/tests/nhap-lieu.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), crypto = require('crypto');

/* ---------- Drive giả ---------- */
const tep = {}, thuMuc = {};
let khoaGiu = false, ghi02 = 0, soId = 0;
const it = (a) => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
const F = (id, ten, cha) => { thuMuc[id] = { id, ten, cha }; };
const T = (id, ten, cha, mime, nd, co) => { tep[id] = { id, ten, cha, mime, nd, co, sua: 1765700000000 }; };
const trong02 = (id) => { for (let f = thuMuc[id]; f; f = thuMuc[f.cha]) if (f.id === 'g02') return true; return false; };
const coDau = (b) => Array.from(b, (x) => (x > 127 ? x - 256 : x));      // Apps Script trả byte có dấu
const byteCua = (t) => (Buffer.isBuffer(t.nd) ? t.nd : Buffer.from(typeof t.nd === 'string' ? t.nd : JSON.stringify(t.nd)));
function dF(f) {
  return { getId: () => f.id, getName: () => f.ten, getLastUpdated: () => new Date(), isTrashed: () => !!f.rac,
    createFolder: (ten) => { assert.ok(khoaGiu, 'Tạo thư mục ngoài khóa'); const id = 'tm' + (++soId); F(id, ten, f.id); return dF(thuMuc[id]); },
    getFilesByName: (n) => it(Object.values(tep).filter((x) => x.cha === f.id && x.ten === n).map(dT)),
    getParents: () => it(f.cha ? [dF(thuMuc[f.cha])] : []),
    getFolders: () => it(Object.values(thuMuc).filter((x) => x.cha === f.id).map(dF)),
    getFoldersByName: (n) => it(Object.values(thuMuc).filter((x) => x.cha === f.id && x.ten === n).map(dF)),
    getFiles: () => it(Object.values(tep).filter((x) => x.cha === f.id).map(dT)),
    createFile: (ten, s) => { assert.ok(khoaGiu, 'Tạo file ngoài khóa'); const id = 'moi' + (++soId);
      if (typeof ten === 'object') T(id, ten._ten, f.id, ten._mime, ten._b); else T(id, ten, f.id, 'application/json', s);
      return dT(tep[id]); } };
}
function dT(t) {
  const bl = { getDataAsString: () => (Buffer.isBuffer(t.nd) ? t.nd.toString('utf8') : t.nd), getBytes: () => coDau(byteCua(t)), setContentType: () => bl, _ruot: t.nd };
  return { getId: () => t.id, getName: () => t.ten, getMimeType: () => t.mime, getSize: () => t.co || byteCua(t).length, getLastUpdated: () => new Date(t.sua),
    isTrashed: () => !!t.rac, setTrashed: (x) => { assert.ok(khoaGiu, 'Bỏ file ngoài khóa'); assert.ok(!trong02(t.cha), 'Không được bỏ file trong 02'); t.rac = x; },
    getDescription: () => t.moTa || null, setDescription: (x) => { assert.ok(!trong02(t.cha)); t.moTa = x; },
    getParents: () => it([dF(thuMuc[t.cha])]), getBlob: () => bl,
    setContent: (s) => { assert.ok(khoaGiu, 'Ghi file ngoài khóa'); if (trong02(t.cha)) ghi02++; t.nd = s; } };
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
    computeDigest: (a, s) => coDau(crypto.createHash('sha256').update(typeof s === 'string' ? Buffer.from(s, 'utf8') : Buffer.from(s)).digest()),
    base64Decode: (s) => { if (/[^A-Za-z0-9+/=]/.test(s)) throw new Error('Could not decode string.'); return coDau(Buffer.from(s, 'base64')); },
    base64Encode: (b) => Buffer.from(b).toString('base64'),
    newBlob: (b, mime, ten) => ({ _b: Buffer.from(b), _mime: mime, _ten: ten, getDataAsString: (bang) => Buffer.from(b).toString(bang === 'ISO-8859-1' ? 'latin1' : 'utf8') }),
    unzip: (b) => { if (typeof b._ruot !== 'object') throw new Error('Invalid argument'); return Object.keys(b._ruot).map((k) => ({ getName: () => k, getDataAsString: () => b._ruot[k] })); } },
  UrlFetchApp: { fetch(url, o) {
    assert.ok(!khoaGiu, 'Gọi ra ngoài khi đang giữ khóa');
    const than = JSON.parse(o.payload);
    daGoi.push({ moHinh: url.split('/models/')[1].split(':')[0], heThong: than.systemInstruction.parts[0].text, noiDung: than.contents[0].parts.map((p) => p.text || '').join(''), kem: than.contents[0].parts.map((p) => p.inlineData).filter(Boolean)[0] || null, json: !!than.generationConfig.responseMimeType });
    assert.ok(hangTra.length, 'Gọi Gemini nhiều hơn dự kiến');
    if (khiGoi) khiGoi();
    let t = hangTra.shift();
    if (typeof t === 'function') t = t();
    if (typeof t === 'number') return { getResponseCode: () => t, getContentText: () => 'loi' };
    if (t === 'TU_CHOI') return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ finishReason: 'RECITATION' }] }) };
    if (t.chep !== undefined) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ finishReason: t.dung || 'STOP', content: { parts: [{ text: t.chep }] } }] }) };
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
let matMang = null, daLenh = [];    // matMang: tên lệnh: máy chủ chạy xong nhưng trả lời không về tới web
global.window = global;
global.localStorage = { getItem: (k) => khoTrinhDuyet[k] ?? null, setItem: (k, v) => { khoTrinhDuyet[k] = v; }, removeItem: (k) => { delete khoTrinhDuyet[k]; } };
global.ThuatToan = require('../thuat-toan.js');
global.WEBHOC_CONFIG = { mayChu: 'https://may-chu-gia/exec', thoiGianCho: 5000 };
global.fetch = async (url, o) => {
  const s = ctx.doPost({ postData: { contents: o.body } }), lenh = JSON.parse(o.body).lenh;
  daLenh.push(lenh);
  if (matMang === lenh) { matMang = null; throw new Error('mất mạng'); }
  return { text: async () => s };
};
['api.js', 'du-lieu.js'].forEach((f) => (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')));
const DL = global.WebHocDuLieu, K = DL.khay, API = global.WebHocAPI;
API.datMaBiMat('ma');

const CH = ['Định nghĩa của việc nghiên cứu hành vi khách hàng', 'Các yếu tố về văn hóa ảnh hưởng thế nào về hành vi mua của người tiêu dùng ?', 'Các yếu tố xã hội', 'Các yếu tố cá nhân'];
function datLai() {
  Object.keys(tep).forEach((k) => delete tep[k]); Object.keys(thuMuc).forEach((k) => delete thuMuc[k]);
  daLenh = []; delete thuocTinh.ID_FILE_KHAY; hangTra = []; daGoi = []; khiGoi = null; matMang = null; ghi02 = 0;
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
    assert.deepStrictEqual(['cau', 's1', 'kho', 'anh1', 'pdf'].map((x) => l(x).cachDoc), ['tach', 'tach', 'soan-san', 'tach', 'tach']);
    assert.deepStrictEqual([l('cau').canChep, l('anh1').canChep, l('pdf').canChep], [false, true, true]);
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
    T('cu', 'cu.doc', 'hv', 'application/msword', 'x'); await assert.rejects(K.tachFile('cu', HV), ma('KHONG_DOC_DUOC')); await assert.rejects(K.tachFile('cau', 'la'), ma('KHONG_TIM_THAY'));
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

  /* ---------- Ảnh, PDF: chép chữ rồi tách (SPEC 3.6) ---------- */
  // Gemini giả chép đúng các trang được hỏi. trang: { số: chữ }, tong: số trang báo về, bo: trang không trả.
  const chepGia = (trang, tong, bo = []) => () => {
    const hoi = daGoi[daGoi.length - 1].noiDung, m = /từ (\d+) đến (\d+)/.exec(hoi) || /đúng trang (\d+)()/.exec(hoi), tu = m ? +m[1] : 1, den = m ? +(m[2] || m[1]) : 1;
    let s = 'TONG_TRANG: ' + tong;
    for (let n = tu; n <= Math.min(den, tong); n++) if (!bo.includes(n)) s += '\n===TRANG ' + n + '===\n' + (trang[n] || '');
    return { chep: s };
  };
  const tachGia = () => { const ds = daGoi[daGoi.length - 1].noiDung.split('\n').map((x) => /^(\d+)\| (.*)/.exec(x)).filter(Boolean), cuoi = +ds[ds.length - 1][1];
    const hoi = ds.filter((x) => /^Câu /.test(x[2])).map((x) => +x[1]);
    return { cau: hoi.map((d, i) => C({ dong: d, cauHoi: ds.find((x) => +x[1] === d)[2], dapAnDong: (hoi[i + 1] || cuoi + 1) - 1 > d ? [d + 1, (hoi[i + 1] || cuoi + 1) - 1] : null })) }; };
  const chuDaDoc = () => Object.values(tep).filter((t) => thuMuc[t.cha].ten === 'Chữ đọc từ ảnh' && !t.rac);

  await kt('PDF trong 02: chép từng nhóm 5 trang rồi tách; lời giải chạy qua trang không dính dòng tên trang; lần sau không chép lại', async () => {
    const tr = { 1: 'Câu 1. Văn hóa là gì', 2: 'Giải một.\nCâu 2. Gia đình là gì\nGiải hai.', 7: 'Câu 3. Cá tính là gì\n[hình]\nGiải [không rõ] ba.' };
    hangTra.push(chepGia(tr, 7), chepGia(tr, 7), tachGia);
    const tien = [], r = await K.tachFile('pdf', HV, (a, b, v) => tien.push([a, b, v.buoc, v.donVi]));
    assert.deepStrictEqual([r.them, r.loi, r.trang, r.tam], [3, null, { tu: 1, den: 7, tongTrang: 7, hong: [] }, false]);
    assert.deepStrictEqual(tien.slice(0, 2), [[5, 7, 'chep', 'trang'], [7, 7, 'chep', 'trang']]); assert.deepStrictEqual(tien[2].slice(2), ['tach', 'dòng']);
    assert.deepStrictEqual([daGoi[0].moHinh, daGoi[0].kem.mimeType, daGoi[0].json, daGoi[2].kem, daGoi[2].json], ['gemini-3.5-flash-lite', 'application/pdf', false, null, true]);
    const ds = K.danhSach(HV);
    assert.deepStrictEqual(ds.map((c) => c.dapAn), ['Giải một.', 'Giải hai.', '[hình]\nGiải [không rõ] ba.']);
    assert.deepStrictEqual(ds.map((c) => /\(trang (\d+)\), so lại với bản gốc/.exec(c.canDoiChieu[0])[1]), ['1', '2', '7']);
    assert.deepStrictEqual(ds.map((c) => c.canDoiChieu.length), [1, 1, 3]); assert.equal(ds[0].nguonNhap.loai, 'thu-vien-02');
    hangTra.push(tachGia); assert.equal((await K.tachFile('pdf', HV)).boTrung, 3); assert.equal(daGoi.length, 4);
    tep.pdf.nd = 'nội dung khác hẳn'; hangTra.push(chepGia(tr, 1), tachGia); await K.tachFile('pdf', HV); assert.equal(daGoi.length, 6, 'file gốc đổi thì chép lại');
  });

  await kt('PDF: trang Gemini bỏ sót được thử riêng một lần; vẫn hỏng thì báo số trang và làm tiếp được', async () => {
    const tr = { 1: 'Câu 1. Một', 2: 'Câu 2. Hai', 3: 'Câu 3. Ba' };
    hangTra.push(chepGia(tr, 3, [2, 3]), chepGia(tr, 3), chepGia(tr, 3, [3]), tachGia);
    const r = await K.tachFile('pdf', HV);
    assert.ok(/đúng trang 2 /.test(daGoi[1].noiDung) && /đúng trang 3 /.test(daGoi[2].noiDung));
    assert.deepStrictEqual([r.them, r.loi.ma, r.trang.hong], [2, 'TRANG_HONG', [3]]); assert.ok(/trang 3,/.test(r.loi.thongBao));
    hangTra.push(chepGia(tr, 3), tachGia);
    const r2 = await K.tachFile('pdf', HV, null, r.dongDo); assert.deepStrictEqual([r2.them, r2.boTrung, r2.loi], [1, 2, null]);
  });

  await kt('PDF: nhiều trang hỏng cùng lúc, thử lại thì thử đủ mọi trang hỏng', async () => {
    const tr = { 1: 'Câu 1. Một', 2: 'Câu 2. Hai', 3: 'Câu 3. Ba' };
    hangTra.push(chepGia(tr, 3, [2, 3]), chepGia(tr, 3, [2]), chepGia(tr, 3, [3]), tachGia);
    const r = await K.tachFile('pdf', HV); assert.deepStrictEqual(r.trang.hong, [2, 3]);
    hangTra.push(chepGia(tr, 3), chepGia(tr, 3), tachGia); assert.equal((await K.tachFile('pdf', HV, null, r.dongDo)).them, 2);
    // Bấm tách lại từ đầu cũng thử lại trang từng hỏng, không cần chỗ dừng cũ.
    T('p3', 'd.pdf', 'hv', 'application/pdf', '%PDF'); const t3 = { 1: 'Câu 7. Bảy', 2: 'Câu 8. Tám' };
    hangTra.push(chepGia(t3, 2, [2]), chepGia(t3, 2, [2]), tachGia); await K.tachFile('p3', HV);
    hangTra.push(chepGia(t3, 2), tachGia); const r3 = await K.tachFile('p3', HV); assert.deepStrictEqual([r3.them, r3.boTrung, r3.loi], [1, 1, null]);
  });

  await kt('PDF: câu trả lời bị cắt giữa chừng thì chép lại trang cuối; chép nhầm trang giống hệt thì không nhận', async () => {
    const dai = 'Câu 1. ' + 'nội dung rất dài của trang một '.repeat(5);
    hangTra.push({ chep: 'TONG_TRANG: 3\n===TRANG 1===\n' + dai + '\n===TRANG 2===\nCâu 2. Bị cắ', dung: 'MAX_TOKENS' }, { chep: 'TONG_TRANG: 3\n===TRANG 2===\nCâu 2. Bị cắt rồi đủ' },
      { chep: 'TONG_TRANG: 3\n===TRANG 3===\n' + dai }, tachGia);
    const r = await K.tachFile('pdf', HV);
    assert.deepStrictEqual([K.danhSach(HV).map((c) => c.cauHoi)[1], r.trang.hong], ['Bị cắt rồi đủ', [3]]);
  });

  await kt('PDF: Gemini từ chối một trang không chặn trang khác; từ chối hết thì báo và lần sau thử lại được', async () => {
    hangTra.push(chepGia({ 1: 'Câu 1. Một' }, 2, [2]), 'TU_CHOI', tachGia); assert.deepStrictEqual((await K.tachFile('pdf', HV)).trang.hong, [2]);
    T('pdf2', 'c.pdf', 'hv', 'application/pdf', '%PDF'); for (let i = 0; i < 6; i++) hangTra.push('TU_CHOI');
    const r = await K.tachFile('pdf2', HV); assert.deepStrictEqual([r.them, r.loi.ma], [0, 'KHONG_DOC_DUOC']);
    hangTra.push(chepGia({ 1: 'Câu 9. Chín' }, 1), tachGia); assert.equal((await K.tachFile('pdf2', HV, null, r.dongDo)).them, 1);
  });

  await kt('PDF hỏng hoặc có mật khẩu, hết lượt ngay từ đầu: báo lỗi, không ghi gì', async () => {
    hangTra.push(400); await assert.rejects(K.tachFile('pdf', HV), (e) => e.ma === 'KHONG_DOC_DUOC');
    hangTra.push(429); await assert.rejects(K.tachFile('pdf', HV), (e) => e.ma === 'HET_LUOT'); assert.equal(chuDaDoc().length, 0);
    hangTra.push({ chep: '===TRANG 1===\nCâu 1. Một' }); await assert.rejects(K.tachFile('pdf', HV), (e) => e.ma === 'LOI_GEMINI' && /số trang/.test(e.thongBao));
  });

  await kt('PDF: Gemini báo thiếu trang thì đếm thẳng trong file; không bỏ im trang nào', async () => {
    tep.pdf.nd = '%PDF 1 0 obj << /Type /Pages /Count 3 >> endobj ' + [4, 5, 6].map((n) => n + ' 0 obj << /Type /Page >> endobj').join(' ') + ' 6 0 obj << /Type/Page /X 1 >> endobj';
    hangTra.push(chepGia({ 1: 'Câu 1. Một', 2: 'Câu 2. Hai' }, 2), chepGia({ 3: 'Câu 3. Ba' }, 3), tachGia);
    const r = await K.tachFile('pdf', HV); assert.deepStrictEqual([r.them, r.trang.tongTrang, r.trang.hong], [3, 3, []]);
  });

  await kt('PDF dài: đọc từng đợt 50 trang, câu vắt qua hai đợt được tách lại trọn; hết lượt giữa chừng làm tiếp được', async () => {
    const tr = {}; for (let n = 1; n <= 60; n++) tr[n] = n === 51 ? 'Đoạn hai của câu 50.' : 'Câu ' + n + '. Chủ đề số ' + n + '\nGiải ' + n + '.';
    for (let i = 0; i < 7; i++) hangTra.push(chepGia(tr, 60)); hangTra.push(429);
    const r = await K.tachFile('pdf', HV); assert.deepStrictEqual([r.them, r.loi.ma], [0, 'HET_LUOT']);
    for (let i = 0; i < 3; i++) hangTra.push(chepGia(tr, 60)); hangTra.push(tachGia);
    const r2 = await K.tachFile('pdf', HV, null, r.dongDo);
    assert.deepStrictEqual([r2.them, r2.loi.ma, r2.trang.den, r2.trang.tongTrang], [49, 'CON_TRANG', 50, 60]);
    hangTra.push(chepGia(tr, 60), chepGia(tr, 60), tachGia);
    const r3 = await K.tachFile('pdf', HV, null, r2.dongDo); assert.deepStrictEqual([r3.them, r3.boTrung, r3.loi, r3.trang.den], [10, 0, null, 60]);
    assert.equal(theo(K.danhSach(HV), 'Chủ đề số 50').dapAn, 'Giải 50.\nĐoạn hai của câu 50.');
  });

  await kt('PDF: chọn khoảng trang thì chỉ đọc khoảng đó, nhắc câu cuối có thể bị cắt; khoảng sai thì từ chối', async () => {
    const tr = { 3: 'Câu 3. Ba', 4: 'Câu 4. Bốn' };
    hangTra.push(chepGia(tr, 9), tachGia);
    const r = await K.tachFile('pdf', HV, null, 0, { tuTrang: 3, denTrang: 4 });
    assert.deepStrictEqual([r.them, r.loi, r.trang], [2, null, { tu: 3, den: 4, tongTrang: 9, hong: [] }]);
    assert.deepStrictEqual(K.danhSach(HV).map((c) => c.canDoiChieu.some((x) => /cắt ở trang 4/.test(x))), [false, true]);
    for (const k of [{ tuTrang: 5, denTrang: 4 }, { tuTrang: 20, denTrang: 21 }]) await assert.rejects(K.tachFile('pdf', HV, null, 0, k), (e) => e.ma === 'THIEU_DU_LIEU');
    await assert.rejects(K.tachFile('pdf', HV, null, 0, { tuTrang: 1, denTrang: 60 }), (e) => e.ma === 'QUA_DAI');
  });

  await kt('Ảnh trắc nghiệm: đáp án khoanh trên giấy bị nhắc có thể là bài làm, chữ đánh dấu không lọt vào lựa chọn', async () => {
    hangTra.push({ chep: 'TONG_TRANG: 1\n===TRANG 1===\nCâu 1. Chọn màu\nA. Đỏ\nB. Xanh [được đánh dấu]' },
      { cau: [C({ dong: 2, cauHoi: 'Câu 1. Chọn màu', luaChon: ['A. Đỏ', 'B. Xanh [được đánh dấu]'], dapAn: 1, trichDapAn: 'B. Xanh [được đánh dấu]' })] });
    await K.tachFile('anh1', HV); const c = K.danhSach(HV)[0];
    assert.equal(daGoi[0].kem.mimeType, 'image/png'); assert.deepStrictEqual([c.luaChon, c.dapAn, c.canDoiChieu.length], [['Đỏ', 'Xanh'], 1, 2]); assert.ok(/có thể là bài làm/.test(c.canDoiChieu[1]));
    T('trang', 'trang.png', 'hv', 'image/png', 'x'); hangTra.push({ chep: 'TONG_TRANG: 1\n===TRANG 1===\n' }); await assert.rejects(K.tachFile('trang', HV).then((r) => { if (r.loi) throw r.loi; }), (e) => e.ma === 'KHONG_CO_CHU');
  });

  await kt('Tìm đáp án dùng cả bản chép của PDF trong 02, ghi đúng trang và báo PDF đọc dở', async () => {
    hangTra.push(chepGia({ 1: 'Nhóm tham khảo gồm bạn bè' }, 8), { cau: [] }); await K.tachFile('pdf', HV, null, 0, { tuTrang: 1, denTrang: 2 });
    await tach4(); const c = theo(K.danhSach(HV), 'xã hội');
    hangTra.push(() => { const ma = /\[(T\d+)\] b\.pdf · Trang 1/.exec(daGoi[daGoi.length - 1].noiDung)[1]; return { cau: [{ ma: 'C1', timThay: true, dapAn: 'Bạn bè', trich: [{ doan: ma, cau: 'Nhóm tham khảo gồm bạn bè' }] }] }; });
    const r = await K.timDapAn([c.id]); assert.deepStrictEqual(r.fileKhongDoc, ['b.pdf (mới đọc 2/8 trang)']);
    assert.deepStrictEqual(theo(K.danhSach(HV), 'xã hội').trich[0], { tenFile: 'b.pdf', phan: 'Trang 1', cau: 'Nhóm tham khảo gồm bạn bè' });
  });

  /* ---------- Tải file lên (SPEC 3.6) ---------- */
  const TL = (ten, nd, type) => new File([nd], ten, { type: type || '' }), mdCau = 'Câu 1. Một\nGiải một.';
  const trong = (ten) => Object.values(tep).filter((t) => thuMuc[t.cha].ten === ten && !t.rac);
  K._datThuNhoAnh(async (f) => ({ bytes: new Uint8Array(Buffer.concat([Buffer.from([255, 216, 255]), Buffer.from(f.name)])), rong: 1200, cao: 1600 }));

  await kt('Tải lên, lưu vào 02: vào đúng thư mục môn, tách luôn; cùng nội dung thì dùng lại, khác nội dung thì thêm (2)', async () => {
    hangTra.push(tachGia); const tien = [];
    const r = await K.taiLen({ monId: HV, cach: '02', taiLieu: [{ files: [TL('đề.md', mdCau)] }] }, (t) => tien.push(t.buoc));
    assert.deepStrictEqual([r.ketQua[0].them, r.ketQua[0].ten, r.ketQua[0].daCo, r.ketQua[0].tam, r.chuaLam], [1, 'đề.md', false, false, []]); assert.deepStrictEqual(tien, ['chuan-bi', 'tai-len', 'tach']);
    const t = tep[r.ketQua[0].fileId]; assert.deepStrictEqual([t.cha, t.mime, t.nd.toString()], ['hv', 'text/markdown', mdCau]);
    const r2 = await K.taiLen({ monId: HV, cach: '02', chiLuu: true, taiLieu: [{ files: [TL('tên khác.md', mdCau)] }, { files: [TL('ĐỀ.md', 'khác')] }] });
    assert.deepStrictEqual(r2.ketQua.map((x) => [x.fileId === t.id, x.daCo, x.ten]), [[true, true, 'đề.md'], [false, false, 'ĐỀ (2).md']]); assert.equal(daGoi.length, 1, 'chỉ lưu thì không gọi Gemini');
  });

  await kt('Tải lên: thư mục môn chưa có thì tạo; khác dấu, hoa thường vẫn nhận ra', async () => {
    const d = JSON.parse(tep.dl.nd); d.mon['kinh-te-vi-mo'] = { ten: 'Kinh tế vĩ mô', _v: 1 }; tep.dl.nd = JSON.stringify(d); await DL.taiLai();
    const len = () => K.taiLen({ monId: 'kinh-te-vi-mo', cach: '02', chiLuu: true, taiLieu: [{ files: [TL('a.txt', 'x' + Math.random())] }] });
    await len(); const tm = Object.values(thuMuc).filter((f) => f.cha === 'g02' && f.ten === 'Kinh tế vĩ mô'); assert.equal(tm.length, 1);
    tm[0].ten = 'KINH TẾ VĨ MÔ'; const r = await len(); assert.equal(tep[r.ketQua[0].fileId].cha, tm[0].id); assert.equal(Object.values(thuMuc).filter((f) => f.cha === 'g02').length, 3);
  });

  await kt('Chỉ nhập vào web: câu ghi nguồn "tai-len", file tạm và bản chép vào thùng rác; tải lại không sinh câu thứ hai', async () => {
    const len = () => K.taiLen({ monId: HV, cach: 'tam', taiLieu: [{ ten: 'Đề giữa kỳ', files: [TL('1.jpg', 'a'), TL('2.png', 'b')] }] });
    hangTra.push(chepGia({ 1: 'Câu 1. Một', 2: 'Giải một.' }, 2), tachGia);
    const r = (await len()).ketQua[0]; assert.deepStrictEqual([r.ten, r.them, r.loi, r.tam], ['Đề giữa kỳ.pdf', 1, null, false]);
    const t = tep[r.fileId]; assert.ok(t.rac); assert.equal(thuMuc[t.cha].ten, 'Tải lên tạm'); assert.equal(chuDaDoc().length, 0); assert.ok(daGoi[0].kem.mimeType === 'application/pdf');
    const c = K.danhSach(HV)[0]; assert.deepStrictEqual([c.nguonNhap.loai, c.nguonNhap.tenFile, c.thuMuc, c.dapAn], ['tai-len', 'Đề giữa kỳ.pdf', null, 'Giải một.']);
    await K.sua(c.id, { cauHoi: 'Một đã sửa', dapAn: 'khác' });
    hangTra.push(chepGia({ 1: 'Câu 1. Một', 2: 'Giải một.' }, 2), tachGia); const r2 = (await len()).ketQua[0]; assert.deepStrictEqual([r2.them, r2.boTrung], [0, 1]);
    // Câu từ file tạm không có thư mục: tìm đáp án vẫn vào đúng thư mục môn trong 02.
    await K.sua(c.id, { dapAn: '' }); hangTra.push({ cau: [{ ma: 'C1', timThay: false }] }); assert.deepStrictEqual((await K.timDapAn([c.id])).khongThay, [c.id]); assert.ok(daGoi[daGoi.length - 1].noiDung.includes('Chương 2.pptx'));
  });

  await kt('Chỉ nhập vào web: hỏng giữa chừng thì giữ file tạm để làm tiếp; bỏ dở quá 7 ngày thì tự dọn; chỉ dọn trong chỗ tạm', async () => {
    const tr = {}; for (let n = 1; n <= 8; n++) tr[n] = 'Câu ' + n + '. Chủ đề số ' + n;
    hangTra.push(chepGia(tr, 8), 429);
    const len = (nd) => K.taiLen({ monId: HV, cach: 'tam', taiLieu: [{ files: [TL('x.pdf', '%PDF-1.4 ' + nd)] }, { files: [TL('y.md', mdCau)] }] });
    const r = await len('a'), k = r.ketQua[0]; assert.deepStrictEqual([r.ketQua.length, k.loi.ma, r.chuaLam], [1, 'HET_LUOT', [2]]); assert.ok(!tep[k.fileId].rac);
    hangTra.push(chepGia(tr, 8), tachGia); assert.deepStrictEqual((({ them, tam }) => [them, tam])(await K.tachFile(k.fileId, HV, null, k.dongDo)), [8, false]); assert.ok(tep[k.fileId].rac);
    await assert.rejects(K.tachFile(k.fileId, HV), (e) => e.ma === 'KHONG_TIM_THAY');
    hangTra.push(429); const b = (await len('b')).ketQua[0]; assert.ok(b.fileId && b.dongDo && !tep[b.fileId].rac);
    tep[b.fileId].sua = Date.now() - 8 * 86400000; hangTra.push(tachGia); await K.taiLen({ monId: HV, cach: 'tam', taiLieu: [{ files: [TL('y.md', mdCau)] }] }); assert.ok(tep[b.fileId].rac);
    for (const id of ['cau', 'dl', 'bimat']) await assert.rejects(K.boTam(id), (e) => e.ma === 'NGOAI_THU_VIEN');
  });

  await kt('Tải lên mất mạng sau khi máy chủ đã lưu: tải lại dùng đúng file đó, không có bản thứ hai', async () => {
    matMang = 'khayTaiLen'; const len = () => K.taiLen({ monId: HV, cach: '02', taiLieu: [{ files: [TL('đề.md', mdCau)] }, { files: [TL('z.md', 'z')] }] });
    const r = await len(); assert.deepStrictEqual([r.ketQua[0].loi.ma, r.ketQua[0].fileId, r.chuaLam], ['MAT_KET_NOI', null, [2]]);
    hangTra.push(tachGia, { cau: [] }); const r2 = await len(); assert.deepStrictEqual([r2.ketQua[0].daCo, r2.ketQua[0].them], [true, 1]); assert.equal(Object.values(tep).filter((t) => t.ten.startsWith('đề')).length, 1);
  });

  await kt('Tải lên: một tài liệu hỏng không chặn tài liệu sau; máy chủ tự kiểm, không tin tên file', async () => {
    hangTra.push(tachGia);
    const r = await K.taiLen({ monId: HV, cach: '02', taiLieu: [{ files: [TL('giả.pdf', 'không phải pdf')] }, { files: [TL('cũ.doc', 'x')] }, { files: [TL('a.jpg', 'a'), TL('b.pdf', '%PDF')] }, { files: [TL('utf16.txt', Buffer.from('chữ', 'utf16le'))] }, { files: [TL('đề.md', mdCau)] }] });
    assert.deepStrictEqual(r.ketQua.map((x) => x.loi && x.loi.ma), ['SAI_DINH_DANG', 'SAI_DINH_DANG', 'SAI_DINH_DANG', 'SAI_DINH_DANG', null]); assert.equal(daLenh.filter((l) => l === 'khayTaiLen').length, 3);
    const g = (o) => API.khayTaiLen(Object.assign({ monId: HV, cach: '02', ten: 'a.md', noiDung: 'eA==' }, o)), ma = (m) => (e) => e.ma === m;
    await assert.rejects(g({ ten: 'a.exe' }), ma('SAI_DINH_DANG')); await assert.rejects(g({ ten: 'constructor' }), ma('SAI_DINH_DANG')); await assert.rejects(g({ cach: 'x' }), ma('THIEU_DU_LIEU'));
    await assert.rejects(g({ monId: 'la' }), ma('KHONG_TIM_THAY')); await assert.rejects(g({ noiDung: '***' }), ma('SAI_DINH_DANG')); await assert.rejects(g({ noiDung: 'A'.repeat(21 * 1024 * 1024) }), ma('QUA_DAI'));
    assert.equal((await g({ ten: '../..\\Khác/a\n.md' })).ten, 'Khác a .md'); assert.equal((await g({ ten: 'x'.repeat(300) + '.MD', noiDung: 'eHk=' })).ten.length, 120);
  });

  await kt('Xem trước file: nhận đúng loại, lý do từng file không nhận, tối đa 20 file, bỏ file ẩn; chưa gửi gì', async () => {
    const nang = { name: 'to.pdf', size: 16 * 1024 * 1024 }, x = K.xemFile([TL('.DS_Store', 'x'), TL('a.HEIC', 'x'), TL('b.pdf', 'x'), TL('c.docx', 'x'), TL('d.json', 'x'), TL('e.ppt', 'x'), TL('f.mp4', 'x'), TL('g.txt', ''), nang, { name: 'to.md', size: 3e6 }, TL('image', 'x', 'image/jpeg')]);
    assert.deepStrictEqual(x.map((o) => [o.loai, !!o.loi]), [['anh', false], ['pdf', false], ['van-ban', false], ['soan-san', false], [null, true], [null, true], ['van-ban', true], ['pdf', true], ['van-ban', true], ['anh', false]]);
    assert.ok(/\.pptx hoặc PDF/.test(x[4].loi) && /15 MB.*Drive/.test(x[7].loi) && /2 MB/.test(x[8].loi));
    assert.equal(K.xemFile(Array.from({ length: 22 }, (_, i) => TL(i + '.jpg', 'x'))).filter((o) => o.loi).length, 2); assert.equal(daLenh.filter((l) => l === 'khayTaiLen').length, 0);
  });

  await kt('Gộp ảnh thành PDF: đúng số trang, bảng vị trí trỏ đúng từng phần, giữ nguyên dữ liệu ảnh', async () => {
    await K.taiLen({ monId: HV, cach: '02', chiLuu: true, taiLieu: [{ files: ['a.jpg', 'b.jpg', 'c.jpg'].map((n) => TL(n, n)) }] });
    const t = trong('Hành vi khách hàng').filter((x) => /^Ảnh chụp .*\.pdf$/.test(x.ten))[0], s = t.nd.toString('latin1');
    const bang = +/startxref\n(\d+)/.exec(s)[1]; assert.equal(s.slice(bang, bang + 4), 'xref');
    const vt = s.slice(bang).match(/\d{10} 00000 n/g).map((v) => +v.slice(0, 10)); assert.equal(vt.length, 11); vt.forEach((v, i) => assert.ok(s.slice(v).startsWith((i + 1) + ' 0 obj')));
    assert.equal(ctx.demTrangPdf_(coDau(t.nd)), 3); ['a.jpg', 'b.jpg', 'c.jpg'].reduce((truoc, n) => { const i = s.indexOf('\xff\xd8\xff' + n); assert.ok(i > truoc); return i; }, 0);
  });

  console.log('Đạt ' + dem + ' kiểm thử nhập tài liệu');
})().catch((e) => { console.error(e); process.exit(1); });
