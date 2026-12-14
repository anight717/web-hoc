/* Bộ kiểm thử Góc hỏi (goc-hoi.js và phần "câu đang làm" của du-lieu.js), máy chủ giả, đồng hồ giả — chạy: node frontend/tests/goc-hoi.test.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { mock } = require('node:test');
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.parse('2026-12-14T03:00:00Z') });

const kho = {};
global.window = global;
global.localStorage = { getItem: (k) => kho[k] ?? null, setItem: (k, v) => { kho[k] = v; }, removeItem: (k) => { delete kho[k]; } };
global.ThuatToan = require('../thuat-toan.js');
global.WEBHOC_CONFIG = { mayChu: 'https://may-chu-gia/exec', thoiGianCho: 120000 };
const nap = (f) => (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const T = global.ThuatToan, t0 = T.bayGio().ngay;
let DL, G, mauDoi, S;

// Máy chủ giả: mỗi lệnh một hàm trong `tra`, trả ketQua, ném { loi } hoặc 'mat-mang', hoặc trả Promise để giữ lại.
const goi = [], tra = {};
const dem = (lenh) => goi.filter((g) => g.lenh === lenh).length;
const cuoi = (lenh) => goi.filter((g) => g.lenh === lenh).pop().duLieu;
global.fetch = async (url, o) => {
  const { lenh, duLieu } = JSON.parse(o.body);
  goi.push({ lenh, duLieu });
  const chu = (kq) => ({ text: async () => JSON.stringify(kq) });
  if (lenh === 'taiDuLieu') return chu({ ok: true, ketQua: JSON.parse(JSON.stringify(S)) });
  if (lenh === 'luuLuot') {
    duLieu.thaoTac.forEach((x) => {
      const [l, i] = x.duongDan.split('/');
      if (x.duongDan !== 'cauHinh') S[l][i] = Object.assign({}, x.loai === 'set' ? {} : S[l][i], x.duLieu, { _v: ((S[l][i] || {})._v || 0) + 1 });
    });
    return chu({ ok: true, ketQua: { banSua: ++S.banSua, canhBao: [] } });
  }
  if (!tra[lenh]) return chu({ ok: false, loi: 'LOI_GEMINI', thongBao: 'Hết lượt' });
  try { return chu({ ok: true, ketQua: await tra[lenh](duLieu) }); } catch (e) {
    if (e === 'mat-mang') throw new TypeError('Failed to fetch');
    if (e instanceof Error) throw e;
    return chu({ ok: false, loi: e.loi, thongBao: e.thongBao || e.loi });
  }
};

const yen = async () => { for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r)); };
const tua = async (giay) => { for (let i = 0; i < giay; i += 5) { mock.timers.tick(5000); await yen(); } };
const giu = () => { let mo, hong; const p = new Promise((r, j) => { mo = r; hong = j; }); return { p, mo, hong }; };
/** Như tải lại trang: bộ nhớ mất hết, chỉ còn localStorage. */
async function taiTrang() {
  nap('api.js'); nap('du-lieu.js'); nap('goc-hoi.js');
  DL = global.WebHocDuLieu; G = global.WebHocGocHoi; mauDoi = [];
  DL.on('doi-mau-cau', (x) => mauDoi.push(x.mau));
  await DL.taiLai(); await yen();
}
async function lamMoi() {
  Object.keys(kho).forEach((k) => delete kho[k]);
  Object.keys(tra).forEach((k) => delete tra[k]);
  goi.length = 0;
  const hq = T.congNgay(t0, -1);
  const muc = (o) => Object.assign(T.mucMoi({ monId: 'on', tieuDe: o.tieuDe, dapAnGoc: 'đáp án mục', chuDe: 'C' }),
    { trangThai: 'dang-on', bac: 1, khoang: 1, lanCuoi: hq, ngayOnKe: t0, mau: 'xanh', lichSu: [], _v: 1 });
  S = { phienBan: 1, banSua: 0, cauHinh: { nganSach: 60, tran: 240, gioNgung: '22:30', lop: {} },
    mon: { mon: { ten: 'Vĩ mô', hinhThuc: 'Tự luận', heSo: 1, _v: 1 }, on: { ten: 'Ôn thử', hinhThuc: 'Tự luận', heSo: 1, _v: 1 } },
    muc: { m1: muc({ tieuDe: 'Mục 1' }), m2: muc({ tieuDe: 'Mục 2' }) },
    cauHoi: {}, kho: {}, soLoi: { l1: { monId: 'on', mucId: 'm1', ngay: hq, cauHoi: 'cũ', ngayLamLai: t0, daLamLai: false, _v: 1 } }, ngay: {}, lich: {}, rep: {} };
  ['A', 'B', 'C'].forEach((x) => { S.cauHoi['c' + x] = { monId: 'mon', chuDe: 'C', cauHoi: x + ' là gì?', dapAn: 'Đáp án ' + x, daHoc: false, _v: 1 }; });
  kho['webhoc.maBiMat'] = '"ma"';
  await taiTrang();
}
const cuoiTin = () => G.tin().slice(-1)[0];
const DIEM = { phanTram: 95, saiBanChat: false, nguoiCham: 'gemini' };
const DUNG = { traLoi: 'x', chacChan: 'chac', cham: DIEM };
const thuong = (chu) => () => ({ traLoi: chu || 'trả lời', loDapAn: false, nguoiTraLoi: 'gemini', canBan: 'khong' });
const LO = { canXacNhan: true, maXacNhan: 'x1', thongBao: 'Câu này sẽ lộ đáp án', lyDo: 'lo-dap-an' };
const ban = (o) => Object.assign({ loai: 'hoi', che: 'ban', trangThai: 'dang-chay', lyDo: null, thongBao: '', ketQua: null, canXacNhan: false, conCho: false, conLai: { namGio: 19, bayNgay: 129 } }, o);
const haiBen = (chu) => ({ traLoi: chu || 'đã bàn', nguoiTraLoi: 'hai-ben', thongNhat: true, diemLech: [], tranhLuan: { claude: {}, gemini: {} }, loDapAn: false });
const banXong = (chu) => () => ban({ trangThai: 'xong', ketQua: haiBen(chu) });
const chuaPB = { traLoi: 'câu Gemini', nguoiTraLoi: 'gemini', thongNhat: null, diemLech: [], tranhLuan: null, nhan: 'chua-phan-bien' };
const la = assert.deepStrictEqual;

let soDat = 0;
async function kt(ten, fn) {
  await lamMoi();
  try { await fn(); } catch (e) { console.log('✗ ' + ten); throw e; }
  soDat++; console.log('✓ ' + ten);
}

(async () => {
  await kt('Câu đang làm: chỉ tính khi đã hiện; trả lời xong là hết, dù câu kế đã đứng đầu hàng', async () => {
    const L = DL.batDauLuotHoc('mon');
    assert.equal(DL.cauDangLam(), null, 'chưa hiện câu nào');
    const c = L.cauHienTai(), d = DL.cauDangLam();
    la([d.tieuDe, d.loai, d.seHaVang], [c.cau.cauHoi, 'hoc', true]);
    assert.ok(!JSON.stringify(d).includes('Đáp án'), 'không đưa đáp án ra giao diện');
    L.cauHienTai(); assert.equal(DL.cauDangLam().ma, d.ma, 'gọi lại giữ nguyên mã');
    const r = L.traLoi(DUNG);
    assert.equal(r.conCau, true); assert.equal(DL.cauDangLam(), null, 'màn kết quả: không đang làm câu nào');
    assert.equal(L.tienDo().conLai, 2);
    L.cauHienTai(); assert.notEqual(DL.cauDangLam().ma, d.ma);
    L.huy(); assert.equal(DL.cauDangLam(), null);
    global.WebHocAPI.luuBanTam({ loai: 'on', monId: 'mon', hang: [{}] });
    assert.equal(DL.cauDangLam(), null, 'lượt tạm của trang thử không làm hỏng');
  });

  await kt('Hỏi khi đang làm câu: có câu trả lời mới hạ Vàng; lỗi thì không; gửi đúng bối cảnh', async () => {
    const L = DL.batDauLuotHoc('mon'), c = L.cauHienTai();
    assert.equal(G.xemTruoc('abc').seHaVang, true);
    G.hoi('thử'); await yen();
    la([cuoiTin().trangThai, cuoiTin().luaChon, DL.cauDangLam().seHaVang], ['loi', ['thu-lai', 'claude', 'gui-thu', 'de-sau'], true]);
    const g = giu(); tra.hoiGemini = () => g.p;
    G.hoi('GDP là gì?'); await yen();
    la(mauDoi, [], 'chưa trả lời thì chưa hạ');
    const gui = cuoi('hoiGemini');
    la([gui.dangLamCau, gui.boiCanh.tieuDe, gui.boiCanh.dapAnGoc, gui.boiCanh.monTen, gui.traLoiDaXem], [true, c.cau.cauHoi, c.cau.dapAn, 'Vĩ mô', []]);
    assert.throws(() => G.hoi('câu nữa'), /chưa trả lời xong/);
    g.mo(thuong('một')()); await yen();
    la([cuoiTin().traLoi, mauDoi, DL.cauDangLam().seHaVang], ['một', ['vang'], false]);
    tra.hoiGemini = thuong('hai'); G.hoi('hỏi tiếp'); await yen();
    la(cuoi('hoiGemini').traLoiDaXem, ['một'], 'xét lộ cộng dồn');
    la(cuoi('hoiGemini').lichSuHoi.map((x) => [x.vai, x.noiDung]), [['nguoi-hoc', 'GDP là gì?'], ['gemini', 'một']]);
    la(mauDoi, ['vang'], 'không hạ hai lần');
    L.traLoi(DUNG); await L.ketThuc();
    const m = Object.values(S.muc).find((x) => x.tieuDe === c.cau.cauHoi);
    assert.equal(m.mau, 'vang', 'đúng 95% nhưng đã dùng Góc hỏi → Vàng');
  });

  await kt('Trả lời câu xong rồi Góc hỏi mới đáp: không đổi màu câu nào, kể cả câu kế', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    const g = giu(); tra.hoiGemini = () => g.p;
    G.hoi('GDP?'); await yen();
    L.traLoi(DUNG); L.cauHienTai();
    g.mo(thuong()()); await yen();
    la([cuoiTin().trangThai, mauDoi, DL.cauDangLam().seHaVang], ['xong', [], true]);
  });

  await kt('Đang chờ chấm: câu trả lời tới lúc đó không hạ màu; chấm lỗi phải làm tiếp thì mới hạ', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    tra.hoiGemini = thuong();
    let g = giu(); tra.chamGemini = () => g.p;
    let cham = L.chamTuLuan('x'); await yen();
    assert.equal(DL.cauDangLam().dangCham, true);
    G.hoi('GDP?'); await yen();
    la([cuoiTin().trangThai, mauDoi], ['xong', []]);
    g.mo(DIEM); L.traLoi({ traLoi: 'x', chacChan: 'chac', cham: await cham });
    await tua(5); la(mauDoi, []);
    L.cauHienTai(); g = giu();
    cham = L.chamTuLuan('y').catch(() => null); await yen();
    G.hoi('CPI?'); await yen(); la(mauDoi, []);
    g.hong({ loi: 'LOI_GEMINI' }); await cham; await yen();
    la(mauDoi, ['vang']);
  });

  await kt('Đồng ý nhận Đỏ: ghi Đỏ, hiện đáp án gốc, đóng câu, rồi lấy câu trả lời; bấm đúp không ghi hai lần', async () => {
    const L = DL.batDauLuotHoc('mon'), c = L.cauHienTai();
    tra.hoiGemini = (d) => d.maXacNhan ? { traLoi: 'có đáp án', loDapAn: true, nguoiTraLoi: 'gemini', canBan: 'khong' } : LO;
    const { id } = G.hoi('đáp án?'); await yen();
    la([cuoiTin().trangThai, cuoiTin().canNhanDo, cuoiTin().traLoi, mauDoi], ['cho-xac-nhan', true, null, []]);
    const [a, b] = await Promise.all([G.dongYDo(id, 'đang gõ'), G.dongYDo(id)]); await yen();
    la([a.ketQua.dapAn, a.ketQua.hoiLai, b.ketQua], [c.cau.dapAn, true, null]);
    la([cuoiTin().trangThai, cuoiTin().traLoi, mauDoi, cuoi('hoiGemini')], ['xong', 'có đáp án', ['do'], { maXacNhan: 'x1' }]);
    assert.throws(() => L.traLoi(DUNG), /đã đóng/, 'không ghi nhầm sang câu kế');
    assert.throws(() => L.xemDapAn(''), /đã đóng/);
    assert.equal(L.tienDo().daLam, 1);
    // Tới lần hỏi lại: Góc hỏi không đổi màu lần đầu.
    let k; while ((k = L.cauHienTai()).lan === 1) L.traLoi(DUNG);
    assert.equal(k.cau.id, c.cau.id);
    assert.equal(G.xemTruoc('a').seHaVang, false);
    mauDoi.length = 0; tra.hoiGemini = thuong(); G.hoi('giải thích?'); await yen();
    la([cuoiTin().trangThai, mauDoi], ['xong', []]);
  });

  await kt('Xem sau: không đổi màu, trả lời xong tự hiện; quá hạn 10 phút thì hỏi lại như câu hỏi tự do', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    tra.hoiGemini = (d) => d.dangLamCau ? LO : thuong(d.maXacNhan ? 'đã giữ' : 'hỏi lại')();
    G.hoi('đáp án?'); await yen(); G.xemSau(cuoiTin().id);
    assert.equal(cuoiTin().trangThai, 'cho-lam-xong');
    L.traLoi(DUNG); await yen();
    la([cuoiTin().traLoi, mauDoi], ['đã giữ', []]);
    L.cauHienTai(); G.hoi('đáp án nữa?'); await yen(); G.xemSau(cuoiTin().id);
    await tua(700);
    L.traLoi(DUNG); await yen();
    la([cuoiTin().traLoi, mauDoi, cuoi('hoiGemini').dangLamCau], ['hỏi lại', [], false]);
    // Máy chủ báo hết hạn sớm hơn
    L.cauHienTai(); G.hoi('lần ba?'); await yen(); G.xemSau(cuoiTin().id);
    tra.hoiGemini = (d) => { if (d.maXacNhan) throw { loi: 'HET_HAN' }; return thuong('hỏi lại 2')(); };
    L.traLoi(DUNG); await yen();
    assert.equal(cuoiTin().traLoi, 'hỏi lại 2');
  });

  await kt('Lượt Ôn và "Làm lại": hạ Vàng, nhận Đỏ; hai câu cùng dở thì tính câu hiện sau', async () => {
    tra.hoiGemini = thuong();
    const O = DL.batDauLuotOn('on', 'nho-lai'), c = await O.cauHienTai();
    assert.equal(DL.cauDangLam().mucId, c.muc.id);
    G.hoi('?'); await yen(); la(mauDoi, ['vang']);
    assert.equal(O.traLoi(DUNG).mau, 'vang');
    const c2 = await O.cauHienTai();
    mock.timers.tick(1000);
    const LL = DL.batDauLamLai('l1'); await LL.cauHienTai();
    assert.equal(DL.cauDangLam().loai, 'lam-lai');
    mauDoi.length = 0;
    tra.hoiGemini = (d) => d.maXacNhan ? thuong('lộ')() : LO;
    G.hoi('đáp án?'); await yen();
    const r = await G.dongYDo(cuoiTin().id); await yen();
    la([r.ketQua.mau, r.ketQua.dapAn, S.soLoi.l1.daLamLai, mauDoi, cuoiTin().traLoi], ['do', 'đáp án mục', false, ['do'], 'lộ']);
    assert.equal(DL.cauDangLam().mucId, c2.muc.id, 'quay về câu Ôn còn dở');
    G.hoi('đáp án?'); await yen();
    assert.equal((await G.dongYDo(cuoiTin().id)).ketQua.mau, 'do');
    const LL2 = DL.batDauLamLai('l1'); await LL2.cauHienTai();
    tra.hoiGemini = thuong(); G.hoi('?'); await yen();
    assert.equal((await LL2.traLoi({ traLoi: 'x', cham: DIEM })).mau, 'vang');
  });

  await kt('"Làm lại": bấm đúp nhận Đỏ khi đang lưu thì chưa mở câu trả lời; lưu lỗi thì câu vẫn còn làm được', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    L.traLoi({ traLoi: 'x', chacChan: 'chac', cham: { phanTram: 40, saiBanChat: false } });
    assert.equal(G.coTheHoiViSaoSai(), true);
    const LL = DL.batDauLamLai('l1'); await LL.cauHienTai();
    assert.equal(G.coTheHoiViSaoSai(), false, 'sang câu "Làm lại" thì hết màn kết quả cũ');
    tra.hoiGemini = (d) => d.maXacNhan ? thuong('lộ')() : LO;
    G.hoi('đáp án?'); await yen();
    const { id } = cuoiTin(), tai = global.fetch, g = giu();
    global.fetch = (u, o) => JSON.parse(o.body).lenh === 'luuLuot' ? g.p : tai(u, o);
    const a = G.dongYDo(id); await yen();
    la((await G.dongYDo(id)).ketQua, null); await yen();
    la([cuoiTin().trangThai, cuoiTin().traLoi], ['cho-xac-nhan', null]);
    g.hong(new TypeError('Failed to fetch')); await assert.rejects(a); await yen();
    la([cuoiTin().trangThai, DL.cauDangLam().loai, mauDoi], ['cho-xac-nhan', 'lam-lai', []]);
    global.fetch = tai; global.WebHocAPI.boLuotCho();
    assert.equal((await G.dongYDo(id)).ketQua.mau, 'do'); await yen();
    assert.equal(cuoiTin().traLoi, 'lộ');
  });

  await kt('"Chưa hiểu vì sao sai" theo mã câu: làm câu khác ở tab kia thì tab này không hỏi nhầm', async () => {
    tra.moBan = () => ban(); tra.xemBan = banXong('ba phần');
    const SAI = { phanTram: 40, saiBanChat: false };
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    const maHoc = DL.cauDangLam().ma;
    L.traLoi({ traLoi: 'x', chacChan: 'chac', cham: SAI });
    la([G.coTheHoiViSaoSai(maHoc), G.coTheHoiViSaoSai('khác'), G.coTheHoiViSaoSai(null), G.coTheHoiViSaoSai()], [true, false, false, true]);
    const LL = DL.batDauLamLai('l1'); await LL.cauHienTai();
    const maLL = DL.cauDangLam().ma;
    await LL.traLoi({ traLoi: 'y', cham: SAI });
    la([G.coTheHoiViSaoSai(maHoc), G.coTheHoiViSaoSai(maLL)], [false, true]);
    assert.throws(() => G.hoiViSaoSai(maHoc), /Chỉ dùng/); await yen();
    la([dem('moBan'), G.tin().length], [0, 0], 'không tốn lần bàn');
    G.hoiViSaoSai(maLL); await tua(5);
    la([dem('moBan'), cuoi('moBan').baiSai.traLoi, cuoiTin().mucId], [1, 'y', 'm1']);
  });

  await kt('Tải lại trang: lượt dở vẫn tính và vẫn nhận Đỏ được; "Làm lại" thì không', async () => {
    let L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    const ma = DL.cauDangLam().ma;
    tra.hoiGemini = (d) => d.maXacNhan ? thuong('lộ')() : LO;
    G.hoi('đáp án?'); await yen();
    await taiTrang();
    assert.equal(DL.cauDangLam().ma, ma);
    assert.equal((await G.dongYDo(cuoiTin().id)).ketQua.hoiLai, true); await yen();
    la([cuoiTin().traLoi, DL.cauDangLam()], ['lộ', null]);
    L = DL.tiepTucLuotHoc(); assert.equal(L.tienDo().daLam, 1);
    L.huy();
    const LL = DL.batDauLamLai('l1'); await LL.cauHienTai(); assert.ok(DL.cauDangLam());
    G.hoi('đáp án?'); await yen(); G.xemSau(cuoiTin().id);
    await taiTrang(); assert.equal(DL.cauDangLam(), null); assert.equal(cuoiTin().traLoi, 'lộ', 'hết đang làm thì tự hiện');
    const g = giu(); tra.hoiGemini = () => g.p; G.hoi('dở'); await yen();
    await taiTrang(); la([cuoiTin().trangThai, cuoiTin().luaChon[0]], ['loi', 'thu-lai']);
    tra.hoiGemini = thuong('ok'); G.chonTiep(cuoiTin().id, 'thu-lai'); await yen(); assert.equal(cuoiTin().traLoi, 'ok');
  });

  await kt('Lệnh gõ, ưu tiên người trả lời, không tự đổi người', async () => {
    tra.hoiGemini = thuong(); tra.moBan = () => { throw { loi: 'QUA_DAI', thongBao: 'hỏng' }; };
    const n = (chu, o) => G.xemTruoc(chu, o).nguoi;
    la([n('Claude là gì?'), n('Claude trả lời câu hỏi: AD là gì'), n('gemini  trả lời câu hỏi : x'), n('x', { hoiKy: true }), n('Phiên này học gì?'), n('x', { chiDinh: 'claude' })],
      ['tu-chon', 'claude', 'gemini', 'ca-hai', 'tu-chon', 'claude']);
    assert.equal(n('CLAUDE TRẢ LỜI CÂU HỎI: AD'.normalize('NFD')), 'claude', 'chữ hoa, dấu tổ hợp');
    la(G.hoi('Phiên này Claude phụ trách.'), { phien: 'claude' });
    la([G.tin().length, G.phien(), n('x'), n('Gemini trả lời câu hỏi: x'), n('x', { hoiKy: true })], [0, 'claude', 'claude', 'gemini', 'ca-hai']);
    await taiTrang(); assert.equal(G.phien(), 'claude', 'giữ sau khi tải lại trang');
    G.hoi('AD là gì?'); await yen();
    la([cuoi('moBan').chiDinh, cuoiTin().trangThai, cuoiTin().luaChon, dem('hoiGemini')], ['claude', 'loi', ['thu-lai', 'gemini', 'gui-thu', 'de-sau'], 0]);
    G.chonTiep(cuoiTin().id, 'gemini'); await yen();
    la([cuoiTin().traLoi, cuoi('hoiGemini').chiDinh], ['trả lời', 'gemini']);
    G.hoi('Claude trả lời câu hỏi:   AD là gì?'); await yen(); assert.equal(cuoi('moBan').cauHoiNguoiDung, 'AD là gì?');
    tra.guiClaude = () => ({ id: 'thu-9' });
    G.chonTiep(cuoiTin().id, 'gui-thu'); await yen();
    la([cuoiTin().trangThai, cuoiTin().thuId, cuoi('guiClaude').boiCanh.traoDoi.length], ['da-gui-thu', 'thu-9', 2]);
    G.hoi('Phiên này tự chọn'); assert.equal(G.phien(), null);
    G.datPhien('gemini'); G.cuocMoi(); la([G.phien(), G.tin()], [null, []]);
    assert.throws(() => G.hoi('Gemini trả lời câu hỏi:  '), /Chưa có câu hỏi/);
  });

  await kt('Câu khó tự chuyển sang bàn; moBan chưa xong thì HET_HAN là chờ; xong thì hiện bản đã bàn và hạ Vàng', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    tra.hoiGemini = () => ({ traLoi: 'nháp', loDapAn: false, nguoiTraLoi: 'gemini', canBan: 'kho' });
    const g = giu(); tra.moBan = () => g.p; tra.xemBan = () => { throw { loi: 'HET_HAN' }; };
    G.hoi('khó?'); await tua(20);
    la([cuoiTin().trangThai, cuoiTin().traLoi, dem('moBan'), mauDoi], ['dang-ban', null, 1, []]);
    g.mo(ban()); await yen();
    tra.xemBan = banXong(); await tua(5);
    la([cuoiTin().traLoi, cuoiTin().nguoiTraLoi, cuoiTin().thongNhat, mauDoi, G.conLaiBan().namGio], ['đã bàn', 'hai-ben', true, ['vang'], 19]);
    const n = dem('xemBan'); await tua(30); assert.equal(dem('xemBan'), n, 'xong thì thôi hỏi');
    // Máy chủ xét là xin đáp án trước khi mở bàn: đưa câu Gemini đã qua kiểm tra lộ, không bắt nhận Đỏ.
    tra.moBan = () => ({ canXacNhan: true, chuaMo: true, thongBao: 'lộ', lyDo: 'chua-kiem-tra-duoc' });
    G.hoi('khó 2?'); await yen();
    la([cuoiTin().trangThai, cuoiTin().traLoi, cuoiTin().nhan], ['xong', 'nháp', 'chua-phan-bien']);
  });

  await kt('Quá 3 phút: đưa câu Gemini kèm nhãn, vẫn chờ; Claude xong muộn thì báo có bản mới', async () => {
    tra.moBan = () => ban();
    let kq = ban({ trangThai: 'tre', lyDo: 'tre', thongBao: 'Claude chưa xong.', conCho: true, ketQua: chuaPB });
    tra.xemBan = () => kq;
    const { id } = G.hoi('x', { hoiKy: true }); await tua(5);
    la([cuoiTin().traLoi, cuoiTin().nhan, cuoiTin().conCho, cuoiTin().coBanMoi], ['câu Gemini', 'chua-phan-bien', true, false]);
    await taiTrang(); assert.equal(cuoiTin().conCho, true);
    kq = banXong('bản muộn')(); await tua(5);
    la([cuoiTin().traLoi, cuoiTin().coBanMoi], ['câu Gemini', true]);
    G.xemBanMoi(id); la([cuoiTin().traLoi, cuoiTin().nhan, cuoiTin().coBanMoi], ['bản muộn', null, false]);
    assert.equal(dem('moBan'), 1);
  });

  await kt('Bàn xong mà lộ đáp án: hỏi trước; câu đã làm xong thì tự mở; chưa mở bàn (xin đáp án) cũng giữ được', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    tra.moBan = (d) => d.dangLamCau ? { canXacNhan: true, chuaMo: true, thongBao: 'lộ', lyDo: 'xin-dap-an' } : ban();
    tra.xemBan = banXong('giải');
    G.hoi('giải hộ', { hoiKy: true }); await yen();
    assert.equal(cuoiTin().trangThai, 'cho-xac-nhan'); await tua(10); assert.equal(dem('xemBan'), 0, 'chưa mở thì không hỏi tiến độ');
    G.xemSau(cuoiTin().id); L.traLoi(DUNG); await tua(5);
    la([cuoiTin().traLoi, dem('moBan'), mauDoi], ['giải', 2, []]);
    // Bàn xong, câu trả lời lộ
    L.cauHienTai(); tra.moBan = () => ban();
    tra.xemBan = (d) => d.dongYLo ? banXong('lộ hết')() : ban({ trangThai: 'xong', canXacNhan: true, thongBao: 'lộ' });
    G.hoi('khó', { hoiKy: true }); await tua(5);
    la([cuoiTin().trangThai, cuoiTin().canNhanDo], ['cho-xac-nhan', true]);
    await G.dongYDo(cuoiTin().id); await yen(); la([cuoiTin().traLoi, mauDoi], ['lộ hết', ['do']]);
    // Trả lời bài xong trong lúc bàn: máy chủ vẫn tưởng đang làm, web tự mở
    mauDoi.length = 0; L.cauHienTai(); G.hoi('khó 2', { hoiKy: true }); await yen();
    L.traLoi(DUNG); await tua(5);
    la([cuoiTin().traLoi, mauDoi], ['lộ hết', []]);
  });

  await kt('Mất kết nối khi bàn: hỏi tiếp bằng mã cũ; máy chủ chưa nhận thì gửi lại đúng mã đó một lần', async () => {
    tra.moBan = () => { throw 'mat-mang'; }; tra.xemBan = () => { throw 'mat-mang'; };
    G.hoi('x', { hoiKy: true }); await tua(30);
    la([cuoiTin().trangThai, dem('moBan')], ['dang-ban', 1]);
    const ma = cuoi('moBan').maBan;
    tra.xemBan = banXong(); await tua(5);
    la([cuoiTin().traLoi, cuoi('xemBan').maBan], ['đã bàn', ma]);
    // Máy chủ chưa nhận
    tra.xemBan = () => { throw { loi: 'HET_HAN' }; };
    G.hoi('y', { hoiKy: true }); await yen(); const ma2 = cuoi('moBan').maBan; assert.notEqual(ma2, ma);
    await tua(30);
    la([cuoiTin().trangThai, dem('moBan'), cuoi('moBan').maBan], ['loi', 3, ma2]);
    // Mạng đứt hẳn: dừng sau hạn phiếu, không hỏi mãi
    tra.xemBan = () => { throw 'mat-mang'; }; G.hoi('mãi', { hoiKy: true }); await tua(17 * 60);
    assert.equal(cuoiTin().trangThai, 'loi'); const x = dem('xemBan'); await tua(60); assert.equal(dem('xemBan'), x);
    // Tải lại trang sau 7 giờ: không gửi lại, tránh mở lần bàn mới
    tra.moBan = () => ban(); tra.xemBan = () => ban(); G.hoi('z', { hoiKy: true }); await yen();
    const n = dem('moBan'); tra.xemBan = () => { throw { loi: 'HET_HAN' }; };
    const luuCu = JSON.parse(kho['webhoc.gocHoi']); luuCu.tin.slice(-1)[0].moLuc -= 7 * 3600e3; luuCu.tin.slice(-1)[0].hetCho -= 7 * 3600e3;
    G.boQua(cuoiTin().id); kho['webhoc.gocHoi'] = JSON.stringify(luuCu);
    await taiTrang();
    la([cuoiTin().trangThai, dem('moBan')], ['loi', n]);
  });

  await kt('Hết giới hạn bàn: có câu Gemini thì đưa kèm nhãn; chỉ định Claude thì để người dùng chọn, không có "thử lại"', async () => {
    tra.hoiGemini = () => ({ traLoi: 'nháp', loDapAn: false, nguoiTraLoi: 'gemini', canBan: 'moi' });
    tra.moBan = (d) => ban({ che: d.chiDinh ? 'mot-minh' : 'ban', trangThai: 'loi', lyDo: 'het-gioi-han', thongBao: 'Hết lượt bàn' });
    G.hoi('mới?'); await yen();
    la([cuoiTin().traLoi, cuoiTin().nhan, cuoiTin().thongBao], ['nháp', 'chua-phan-bien', 'Hết lượt bàn']);
    G.hoi('Claude trả lời câu hỏi: x'); await yen();
    la([cuoiTin().trangThai, cuoiTin().luaChon], ['loi', ['gemini', 'gui-thu', 'de-sau']]);
    G.chonTiep(cuoiTin().id, 'de-sau'); la([cuoiTin().trangThai, cuoiTin().luaChon], ['de-sau', ['gemini', 'gui-thu']]);
    await taiTrang(); G.chonTiep(cuoiTin().id, 'gemini'); await yen(); assert.equal(cuoiTin().traLoi, 'nháp');
  });

  await kt('"Chưa hiểu vì sao sai": chỉ sau khi chấm tự luận chưa trọn điểm, một lần bàn cho một câu', async () => {
    const L = DL.batDauLuotHoc('mon'), c = L.cauHienTai();
    assert.equal(G.coTheHoiViSaoSai(), false); assert.throws(() => G.hoiViSaoSai(), /Chỉ dùng/);
    const cham = { phanTram: 50, saiBanChat: false, thieu: ['ý 2'], nhanXet: 'thiếu', nguoiCham: 'gemini' };
    L.traLoi({ traLoi: 'bài làm', chacChan: 'chac', cham });
    assert.equal(G.coTheHoiViSaoSai(), true);
    tra.moBan = () => ban(); tra.xemBan = banXong('ba phần');
    const a = G.hoiViSaoSai(), b = G.hoiViSaoSai(); await tua(5);
    const g = cuoi('moBan');
    la([a.id, dem('moBan'), g.baiSai, g.dangLamCau, g.boiCanh.tieuDe], [b.id, 1, { traLoi: 'bài làm', cham }, false, c.cau.cauHoi]);
    assert.equal(G.hoiViSaoSai().id, a.id); assert.equal(cuoiTin().traLoi, 'ba phần');
    L.cauHienTai(); assert.equal(G.coTheHoiViSaoSai(), false, 'sang câu mới thì hết');
    L.traLoi({ traLoi: 'x', chacChan: 'chac', cham: { phanTram: 100, saiBanChat: false } }); assert.equal(G.coTheHoiViSaoSai(), false);
    L.cauHienTai(); L.xemDapAn(''); assert.equal(G.coTheHoiViSaoSai(), false);
  });

  const tuKho = (chu) => () => ban({ trangThai: 'xong', ketQua: Object.assign(haiBen(chu), { tranhLuan: null, dungLai: { id: 'kho-1', taoLuc: '2026-12-13T10:00:00+07:00' } }) });
  await kt('"Bàn lại từ đầu": câu hỏi mới, báo máy chủ bỏ qua kho, giữ câu cũ, không đưa câu trả lời cũ; bấm đúp chỉ một lần bàn', async () => {
    tra.hoiGemini = thuong('mở đầu'); G.hoi('chào'); await yen();
    tra.moBan = () => ban(); tra.xemBan = banXong('bản cũ'); G.hoi('AD là gì?', { hoiKy: true }); await tua(5);
    la([cuoiTin().coTheBanLai, cuoi('moBan').banLai, cuoi('moBan').thayKhoId], [false, undefined, undefined], 'câu vừa bàn thì không có nút');
    tra.moBan = tuKho('bản cũ'); const L = DL.batDauLuotHoc('mon'), c = L.cauHienTai(); L.traLoi(DUNG);   // hỏi ở màn kết quả: có bối cảnh câu vừa làm
    const cu = G.hoi('AD nghĩa là gì?', { hoiKy: true }).id; await yen();
    la([cuoiTin().dungLai.id, cuoiTin().coTheBanLai], ['kho-1', true]);
    await taiTrang(); assert.equal(cuoiTin().coTheBanLai, true, 'tải lại trang vẫn bàn lại được');
    tra.moBan = () => ban(); tra.xemBan = () => ban();
    const n = dem('moBan'), a = G.banLai(cu), b = G.banLai(cu); await yen();
    const g = cuoi('moBan');
    la([a.id, dem('moBan') - n], [b.id, 1]); assert.notEqual(a.id, cu);
    la([g.banLai, g.thayKhoId, g.cauHoiNguoiDung, g.monId, g.boiCanh.tieuDe, g.boiCanh.dapAnGoc, g.dangLamCau, g.chiDinh], [true, 'kho-1', 'AD nghĩa là gì?', 'mon', c.cau.cauHoi, c.cau.dapAn, false, undefined]);
    la(g.lichSuHoi.map((x) => x.noiDung), ['chào', 'mở đầu'], 'bỏ cặp đã mang câu trả lời cũ');
    const xem = () => [G.tin().find((x) => x.id === cu), cuoiTin()];
    la([xem()[0].traLoi, xem()[0].coTheBanLai, xem()[1].trangThai, xem()[1].banLaiTu], ['bản cũ', false, 'dang-ban', cu]);
    await taiTrang(); tra.xemBan = banXong('bản mới'); await tua(5);
    la([xem()[0].traLoi, xem()[0].coTheBanLai, xem()[1].traLoi, xem()[1].dungLai, xem()[1].coTheBanLai], ['bản cũ', false, 'bản mới', null, false]);
    assert.equal(G.banLai(cu).id, a.id, 'đã bàn lại rồi thì trả lại đúng lần đó'); assert.equal(dem('moBan') - n, 1);
  });

  await kt('"Bàn lại từ đầu": đang làm dở câu thì không cho; lần bàn lại lỗi thì thử lại hoặc bấm lại được, vẫn bỏ qua kho', async () => {
    tra.hoiGemini = thuong(); G.hoi('thường'); await yen();
    la(cuoiTin().coTheBanLai, false); assert.throws(() => G.banLai(cuoiTin().id), /lấy từ kho/); assert.throws(() => G.banLai('không có'), /Không còn/);
    tra.moBan = tuKho('bản cũ'); const cu = G.hoi('AD?', { hoiKy: true }).id; await yen();
    const co = () => G.tin().find((x) => x.id === cu).coTheBanLai, n = dem('moBan');
    let soDoi = 0; G.on('doi', () => soDoi++);
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    assert.equal(co(), false); assert.ok(soDoi > 0, 'giao diện được báo để ẩn nút');
    assert.throws(() => G.banLai(cu), /Đang làm dở/); await yen();
    la([dem('moBan') - n, DL.cauDangLam().seHaVang, mauDoi], [0, true, []]);
    L.traLoi(DUNG); assert.equal(co(), true);
    tra.moBan = () => { throw { loi: 'QUA_DAI', thongBao: 'hỏng' }; };
    const moi = G.banLai(cu).id; await yen();
    la([cuoiTin().trangThai, co()], ['loi', true]);
    tra.moBan = () => ban({ lyDo: 'het-gioi-han', thongBao: 'Hết lượt bàn', trangThai: 'xong', ketQua: chuaPB }); G.chonTiep(moi, 'thu-lai'); await yen();
    la([cuoi('moBan').banLai, cuoi('moBan').thayKhoId, cuoiTin().nhan, co()], [true, 'kho-1', 'chua-phan-bien', true], 'chỉ có câu Gemini thì vẫn bàn lại được');
    // Đang bàn lại mà sang làm câu khác: kết quả tới sau không đổi màu câu đó
    tra.moBan = () => ban(); tra.xemBan = banXong('bản mới'); G.banLai(cu); await yen();
    L.cauHienTai(); await tua(5); la([cuoiTin().traLoi, mauDoi], ['bản mới', []]);
  });

  await kt('Hỏi hoặc gửi thư kèm mục, câu cụ thể: gửi đúng môn và nội dung mục; đang làm câu thì câu đó vẫn được ưu tiên', async () => {
    tra.hoiGemini = thuong(); tra.guiClaude = () => ({ id: 't' });
    const gui = (l) => { const g = cuoi(l), b = l === 'guiClaude' ? g.boiCanh.cauDangXem : g.boiCanh; return [g.monId, g.mucId, b.tieuDe, b.dapAnGoc, b.monTen]; };
    G.hoi('?', { mucId: 'm1' }); await yen();
    la(gui('hoiGemini'), ['on', 'm1', 'Mục 1', 'đáp án mục', 'Ôn thử']); la([cuoiTin().tieuDe, cuoiTin().monId], ['Mục 1', 'on']);
    G.hoi('?', { cauHoiId: 'cA' }); await yen(); la(gui('hoiGemini'), ['mon', null, 'A là gì?', 'Đáp án A', 'Vĩ mô']);
    await G.guiClaude('thư', { mucId: 'm2' }); la(gui('guiClaude'), ['on', 'm2', 'Mục 2', 'đáp án mục', 'Ôn thử']);
    await G.guiClaude('thư', { cauHoiId: 'cB' }); la([gui('guiClaude')[2], cuoi('guiClaude').boiCanh.cauHoiId], ['B là gì?', 'cB']);
    G.hoi('?', { mucId: 'không có' }); await yen(); la([cuoi('hoiGemini').mucId, cuoi('hoiGemini').boiCanh], [null, {}]);
    const L = DL.batDauLuotHoc('mon'), c = L.cauHienTai(); G.hoi('?', { mucId: 'm1' }); await yen();
    la([cuoi('hoiGemini').boiCanh.tieuDe, cuoi('hoiGemini').dangLamCau, mauDoi], [c.cau.cauHoi, true, ['vang']]);
  });

  await kt('Cuộc mới, bỏ qua, đăng xuất: câu trả lời tới sau không hiện lại; vẫn nhớ câu đã xem để xét lộ', async () => {
    const L = DL.batDauLuotHoc('mon'); L.cauHienTai();
    tra.hoiGemini = thuong('lộ một phần'); G.hoi('a'); await yen();
    G.cuocMoi(); assert.equal(G.tin().length, 0);
    tra.hoiGemini = thuong('b'); G.hoi('b'); await yen();
    la([cuoi('hoiGemini').traLoiDaXem, cuoi('hoiGemini').lichSuHoi], [['lộ một phần'], []]);
    L.traLoi(DUNG); L.cauHienTai(); mauDoi.length = 0;
    let g = giu(); tra.hoiGemini = () => g.p; G.hoi('c'); await yen(); G.boQua(cuoiTin().id);
    g.mo(thuong()()); await yen(); la([cuoiTin().trangThai, cuoiTin().traLoi, mauDoi], ['bo', null, []]);
    g = giu(); G.hoi('d'); await yen();
    global.WebHocAPI.xoaMaBiMat(); g.mo(thuong()()); await yen();
    la([G.tin(), kho['webhoc.gocHoi']], [[], undefined]);
  });

  await kt('Giữ tối đa 50 câu hỏi; trình duyệt hết chỗ thì bỏ bớt câu cũ, không lỗi', async () => {
    let n = 0; tra.hoiGemini = () => thuong('tl' + (++n))();
    for (let i = 0; i < 53; i++) { G.hoi('câu ' + i); await yen(); }
    la([G.tin().length, G.tin()[0].hoi, JSON.parse(kho['webhoc.gocHoi']).tin.length], [50, 'câu 3', 50]);
    assert.equal(cuoi('hoiGemini').lichSuHoi.length, 10);
    const goc = global.localStorage.setItem;
    global.localStorage.setItem = (k, v) => { if (v.length > 6000) throw new Error('QuotaExceeded'); kho[k] = v; };
    G.hoi('câu cuối'); await yen(); global.localStorage.setItem = goc;
    assert.equal(cuoiTin().traLoi, 'tl54'); assert.ok(G.tin().length < 50);
  });

  await kt('Hộp thư: đếm thư mới, thư về mục đang làm thì ẩn tới khi trả lời xong, đánh dấu đã xem', async () => {
    const thu = (id, o) => Object.assign({ id, loai: 'hoi', monId: 'on', mucId: null, cauHoi: id, trangThai: 'da-tra-loi', traLoi: 'đáp ' + id, daXem: false }, o);
    tra.docHopThu = () => ({ thu: [thu('t1', { mucId: 'm1' }), thu('t2', { boiCanh: { cauHoiId: 'cA' } }), thu('t3', { trangThai: 'cho', traLoi: null }), thu('t4', { daXem: true })] });
    tra.danhDauDaXem = (d) => ({ id: d.id });
    assert.equal(G.thu(), null); await G.taiThu();
    la([G.thu().map((x) => x.id), G.soThuMoi()], [['t4', 't3', 't2', 't1'], 2]);
    const O = DL.batDauLuotOn('on', 'nho-lai'); let c = await O.cauHienTai();
    if (c.muc.id !== 'm1') { O.traLoi(DUNG); c = await O.cauHienTai(); }
    const t1 = () => G.thu().find((x) => x.id === 't1');
    la([t1().biAn, t1().traLoi], [true, null]); await assert.rejects(G.danhDauDaXem('t1'), /đang làm/);
    O.traLoi(DUNG);
    la([t1().biAn, t1().traLoi], [false, 'đáp t1']);
    await G.danhDauDaXem('t1'); assert.equal(G.soThuMoi(), 1);
    O.huy(); const L = DL.batDauLuotHoc('mon'); let k = L.cauHienTai();
    while (k.cau.id !== 'cA') { L.traLoi(DUNG); k = L.cauHienTai(); }
    assert.equal(G.thu().find((x) => x.id === 't2').biAn, true, 'câu Học chưa có mục ôn vẫn ẩn đúng');
    tra.guiClaude = () => ({ id: 'thu-1' }); await G.guiClaude('nhờ Claude');
    la([cuoi('guiClaude').cauHoi, cuoi('guiClaude').boiCanh.cauHoiId], ['nhờ Claude', 'cA']);
  });

  console.log('\nĐạt ' + soDat + ' kiểm thử Góc hỏi.');
})().catch((e) => { console.error(e); process.exit(1); });
