/* Bộ kiểm thử T38: hai bên bàn chấm rồi áp vào màu và lịch (thuat-toan.js, du-lieu.js, goc-hoi.js), máy chủ giả, đồng hồ giả.
 * Chạy: node frontend/tests/cham-lai.test.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { mock } = require('node:test');
const BAT_DAU = Date.parse('2026-12-14T03:00:00Z'), GIO = 3600 * 1000;
mock.timers.enable({ apis: ['setTimeout', 'Date'], now: BAT_DAU });

const la = assert.deepStrictEqual;
const chep = (o) => JSON.parse(JSON.stringify(o));
const T = require('../thuat-toan.js');
const maNguon = ['api.js', 'du-lieu.js', 'goc-hoi.js'].map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const yen = async () => { for (let i = 0; i < 25; i++) await new Promise((r) => setImmediate(r)); };
const tua = async (giay) => { for (let i = 0; i < giay; i += 5) { mock.timers.tick(5000); await yen(); } };

/* ---------- Máy chủ giả: áp thao tác như DuLieu.gs, nhận lần bàn như BanLuan.gs ---------- */
function mayChu(S) {
  const m = { S, goi: [], ban: {}, thu: [], luotBan: 0, tat: {}, giu: {}, con: 20 };   // tat: lệnh báo lỗi; giu: lệnh trả lời chậm
  m.dem = (l) => m.goi.filter((g) => g.lenh === l).length;
  m.cuoi = (l) => m.goi.filter((g) => g.lenh === l).pop().duLieu;
  m.xong = (cau, o) => Object.values(m.ban).forEach((b) => Object.assign(b, { trangThai: 'xong', ketQua: { cau } }, o));
  const tra = (b) => Object.assign({ lyDo: null, ketQua: null, conCho: false, dungLai: [], conLai: { namGio: m.con, bayNgay: 130 } }, b);
  m.xuLy = (lenh, d) => {
    if (m.tat[lenh]) throw m.tat[lenh];
    if (lenh === 'taiDuLieu') return chep(m.S);
    if (lenh === 'luuLuot') {
      d.thaoTac.forEach((x) => {
        const [l, i] = x.duongDan.split('/');
        if (x.loai !== 'update') return;
        if (!m.S[l][i]) throw { loi: 'KHONG_TIM_THAY' };
        if ((m.S[l][i]._v || 0) !== x.vGoc) throw { loi: 'XUNG_DOT' };
      });
      d.thaoTac.forEach((x) => {
        const [l, i] = x.duongDan.split('/'), cu = m.S[l][i];
        if (x.loai === 'xoa') { delete m.S[l][i]; return; }
        m.S[l][i] = Object.assign({}, x.loai === 'set' ? {} : cu, chep(x.duLieu), { _v: ((cu && cu._v) || 0) + 1 });
      });
      return { banSua: ++m.S.banSua, canhBao: [] };
    }
    if (lenh === 'guiChamLai') { m.thu.push(d); return { id: 'thu-' + m.thu.length }; }
    if (lenh === 'xemBan') { assert.equal(d.loai, 'cham'); if (!m.ban[d.maBan]) throw { loi: 'HET_HAN' }; return tra(m.ban[d.maBan]); }
    if (lenh === 'moBan') {
      if (!m.ban[d.maBan]) {
        assert.ok(d.cau.length >= 1 && d.cau.length <= 5 && d.cau.every((c) => c.ma && c.cauHoi && c.traLoi), 'đề đúng dạng máy chủ nhận');
        assert.equal(new Set(d.cau.map((c) => c.ma)).size, d.cau.length, 'mã câu không trùng');
        if (m.con < d.cau.length) m.ban[d.maBan] = { trangThai: 'loi', lyDo: 'het-gioi-han' };
        else { m.luotBan += d.cau.length; m.con -= d.cau.length; m.ban[d.maBan] = { trangThai: 'dang-chay' }; }
      }
      return tra(m.ban[d.maBan]);
    }
    throw { loi: 'LOI_GEMINI' };
  };
  return m;
}

/** Một thiết bị: bộ nhớ và localStorage riêng, dùng chung máy chủ. */
function thietBi(may, bat) {
  const kho = { 'webhoc.maBiMat': '"ma"' };
  const w = {
    ThuatToan: T, WEBHOC_CONFIG: { mayChu: 'https://gia/exec', thoiGianCho: 1e9 }, crypto: globalThis.crypto,
    localStorage: { getItem: (k) => kho[k] ?? null, setItem: (k, v) => { kho[k] = v; }, removeItem: (k) => { delete kho[k]; } },
    fetch: async (u, o) => {
      const { lenh, duLieu } = JSON.parse(o.body);
      may.goi.push({ lenh, duLieu });
      await may.giu[lenh];
      let kq;
      try { kq = { ok: true, ketQua: may.xuLy(lenh, duLieu) }; } catch (e) {
        if (e === 'mat-mang') throw new TypeError('Failed to fetch');
        if (e instanceof Error) { console.error(e); process.exit(1); }
        kq = { ok: false, loi: e.loi, thongBao: e.loi };
      }
      return { text: async () => JSON.stringify(kq) };
    }
  };
  w.window = w;
  const nap = () => { maNguon.forEach((m) => new Function('window', 'localStorage', 'fetch', m)(w, w.localStorage, w.fetch)); if (bat !== false) w.WebHocGocHoi.batChamLai(); };
  nap();
  const tb = { kho, get DL() { return w.WebHocDuLieu; }, get G() { return w.WebHocGocHoi; }, get API() { return w.WebHocAPI; },
    mo: async () => { await w.WebHocDuLieu.taiLai(); await yen(); },
    dong: () => tb.G._xoaHet(),
    taiTrang: async () => { tb.dong(); nap(); await tb.mo(); } };
  return tb;
}

const HQ = T.congNgay('2026-12-14', -1);
function mucOn(o) {
  return Object.assign(T.mucMoi({ monId: 'on', tieuDe: 'Mục', dapAnGoc: 'đáp án', chuDe: 'C' }),
    { trangThai: 'dang-on', bac: 2, cap: 2, khoang: 3, heSo: 1.2, lanCuoi: T.congNgay('2026-12-14', -3), ngayOnKe: '2026-12-14', mau: 'xanh',
      soXanh: ['2026-12-08', '2026-12-11'], lichSu: [{ ngay: '2026-12-11', mau: 'xanh' }], _v: 1 }, o);
}
function duLieu(o) {
  const S = { phienBan: 1, banSua: 0, cauHinh: { nganSach: 60, tran: 240, gioNgung: '22:30', lop: {} },
    mon: { mon: { ten: 'Vĩ mô', hinhThuc: 'Tự luận', heSo: 1, _v: 1 }, on: { ten: 'Ôn thử', hinhThuc: 'Tự luận', heSo: 1, _v: 1 } },
    muc: {}, cauHoi: {}, kho: {}, soLoi: {}, ngay: {}, lich: {}, rep: {} };
  return Object.assign(S, o);
}
const cauHoc = (x) => ({ monId: 'mon', chuDe: 'C', cauHoi: x + ' là gì?', dapAn: 'Đáp án ' + x, daHoc: false, _v: 1 });
const loiMo = (o) => Object.assign({ monId: 'on', mucId: 'm1', ngay: HQ, cauHoi: 'câu cũ', saiGi: 'cũ', loaiLoi: 'thieu-y', ngayLamLai: HQ, daLamLai: false,
  soLanSai: 1, lanSai: [], lamLai: [], uuTien: false, tieuDe: 'Mục', cachDung: 'đáp án', _v: 1 }, o);

const bai = (p, o) => Object.assign({ phanTram: p, saiBanChat: false, dung: ['đ' + p], thieu: ['t' + p], sai: [], nhanXet: 'nx' + p }, o);
const cham = (p, o) => Object.assign(bai(p), { nguoiCham: 'gemini', nenChuyenClaude: true, lyDoChuyen: 'kho' }, o);
const nop = (p, o) => ({ traLoi: 'bài làm', chacChan: 'chac', giay: 60, cham: cham(p, o) });
const KHONG_GUI = { nenChuyenClaude: false };
const cauTN = (ma, p, o) => Object.assign({ ma, cach: 'thong-nhat', lech: '', claude: bai(p), gemini: bai(p) }, bai(p), o);
const cauLech = (ma, c, g) => ({ ma, cach: 'lech', lech: 'khác ý 2', phanTram: null, saiBanChat: null, claude: bai(c), gemini: bai(g) });

/** Làm một phần Ôn rồi đóng lượt. theoMuc: { <mucId>: [các lần nộp theo thứ tự được hỏi] }, hết lần nộp thì dừng sớm. */
async function lamOn(tb, theoMuc) {
  const O = tb.DL.batDauLuotOn('on', 'nho-lai');
  for (let c = await O.cauHienTai(); c; c = await O.cauHienTai()) {
    const n = theoMuc[c.muc.id].shift();
    if (!n) break;
    if (n.goiY) await O.xinGoiY().catch(() => {});
    O.traLoi(n);
    if (n.khongDongY) O.khongDongY(c.muc.id);
  }
  const r = await O.ketThucPhan(); O.sangPhanKe(); await yen();
  return r;
}
async function lamHoc(tb, theoCau) {
  const L = tb.DL.batDauLuotHoc('mon');
  for (let c = L.cauHienTai(); c; c = L.cauHienTai()) {
    const n = theoCau[c.cau.id].shift();
    if (!n) break;
    L.traLoi(n);
  }
  const r = await L.ketThuc(); await yen();
  return r;
}
async function dung(S, bat) { const m = mayChu(S), tb = thietBi(m, bat); await tb.mo(); return { m, tb }; }
const LICH = T.TRUONG_LICH;
const lay = (o, ds) => ds.reduce((r, k) => { r[k] = o[k] === undefined ? null : o[k]; return r; }, {});
const boV = (o) => { const c = chep(o); delete c._v; return c; };
const NGAY = '2026-12-14';

let soDat = 0;
async function kt(ten, fn) {
  mock.timers.setTime(BAT_DAU);
  try { await fn(); } catch (e) { console.log('✗ ' + ten); throw e; }
  soDat++; console.log('✓ ' + ten);
}

(async () => {
  await kt('Chưa bật: mọi câu gửi thư như trước, không ghi gì thêm vào dữ liệu, không gọi moBan', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, cauHoi: { cA: cauHoc('A') } }), false);
    await lamOn(tb, { m1: [nop(30), nop(90)] });
    await lamHoc(tb, { cA: [nop(60), nop(90)] });
    la([m.thu.map((x) => [x.lyDo, x.luot.loai, x.luot.lan]), m.dem('moBan'), m.dem('xemBan')],
      [[['kho', 'on', 1], ['kho', 'on', 2], ['kho', 'hoc', 1], ['kho', 'hoc', 2]], 0, 0]);
    assert.ok(!/choBan|ketQuaBan|baiCham/.test(JSON.stringify(m.S)), 'dữ liệu như cũ');
    la([m.thu[0].boiCanh, m.thu[0].cauHoi], [{ loai: 'on', mon: 'Ôn thử', dapAnGoc: 'đáp án', nguonGoc: null, traLoi: 'bài làm', phanTram: 30, saiBanChat: false, nguoiCham: 'gemini', tieuDe: 'Mục', cap: 2 }, 'Mục']);
    la(m.thu[2].boiCanh, { loai: 'hoc', mon: 'Vĩ mô', dapAnGoc: 'Đáp án A', nguonGoc: null, traLoi: 'bài làm', phanTram: 60, saiBanChat: false, nguoiCham: 'gemini', cauHoiId: 'cA' });
    la([tb.G.dsChamLai(), m.thu[2].cauHoi, m.thu[2].monId], [[], 'A là gì?', 'mon']);
  });

  await kt('Chọn câu: tối đa 5, đúng thứ tự ưu tiên, lần hỏi lại chỉ gửi khi đổi được kết quả, câu dư gửi thư', async () => {
    const lan = (o) => Object.assign({ traLoi: 'x', dung: false, kieu: 'hoi-lai' }, o);
    const luot = { loai: 'on', ds: { a: { lan: [lan({ kieu: 'chinh' }), lan({ kieu: 'cap1' })] }, b: { lan: [lan(), lan()] }, c: { lan: [lan()] }, d: { lan: [lan(), lan()] }, e: { lan: [lan()] }, f: { lan: [lan({ traLoi: ' ' })] } } };
    const c = (mucId, l, lyDo) => ({ mucId, lan: l, lyDo });
    const ds = [c('a', 1, 'het-luot-gemini'), c('a', 2, 'kho'), c('b', 1, 'kho'), c('b', 2, 'kho'), c('c', 1, 'sai-ban-chat'), c('d', 1, 'het-luot-gemini'), c('d', 2, 'khong-dong-y'), c('e', 1, 'kho'), c('f', 1, 'sai-ban-chat')];
    const r = T.chonCauBan(ds, luot), k = (x) => x.mucId + x.lan;
    la([r.gui.map(k), r.du.map(k)], [['d2', 'c1', 'a2', 'b1', 'e1'], ['f1', 'a1', 'd1']], 'b2 là hỏi lại thường: bỏ; f1 trống: thư');
    la([T.chonCauBan(ds, luot, 2).gui.map(k), T.chonCauBan(ds, luot, 0).gui.length, T.chonCauBan(ds, luot, 99).gui.length], [['d2', 'c1'], 0, 5]);
    const h = { loai: 'hoc', ds: { q: { lan: [lan(), lan({ dung: true })] }, r: { lan: [lan(), lan()] } } };
    const q = (cauHoiId, l) => ({ cauHoiId, lan: l, lyDo: 'kho' });
    la(T.chonCauBan([q('q', 1), q('q', 2), q('r', 1), q('r', 2)], h).gui.map((x) => x.cauHoiId + x.lan), ['q1', 'r1', 'r2'], 'lần hai đã đạt thì không gửi');
  });

  await kt('Gửi một lần cho cả phần, đủ đề và bài chấm Gemini; trong lúc chờ giữ điểm tạm', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn(), m2: mucOn({ tieuDe: 'Hai', nguonGoc: 'sgk' }) } }));
    await lamOn(tb, { m1: [nop(60), nop(90)], m2: [Object.assign(nop(90), { goiY: true }), nop(90)] });
    const yc = m.cuoi('moBan');
    la([m.dem('moBan'), m.thu.length, yc.loai, yc.monId, yc.cau.length, m.luotBan], [1, 0, 'cham', 'on', 2, 2]);
    const c1 = yc.cau.find((c) => c.mucId === 'm1'), c2 = yc.cau.find((c) => c.mucId === 'm2');
    la([c1.monTen, c1.loaiLuot, c1.cauHoi, c1.dapAnGoc, c1.cap, c1.dungGoiY, c1.traLoi, c1.baiGemini], ['Ôn thử', 'on', 'Mục', 'đáp án', 2, false, 'bài làm', bai(60)]);
    la([c2.nguonGoc, c2.dungGoiY], ['sgk', true]);
    la([m.S.muc.m1.mau, m.S.muc.m1.choBan.tam.mau, tb.G.dsChamLai().map((x) => x.trangThai)], ['vang', 'vang', ['dang-ban', 'dang-ban']]);
    await tua(60); assert.equal(m.dem('moBan'), 1, 'chỉ hỏi tiến độ, không gửi lại');
    tb.dong();
  });

  /* Đối chứng: áp kết quả bàn phải ra đúng như khi điểm đó được chấm ngay từ đầu. */
  async function doiChung(o) {
    const S = () => duLieu({ muc: { m1: mucOn(o.muc), m9: mucOn({ ngayOnKe: '2026-12-18', tgTB: 3000 }) }, soLoi: o.loi ? { l1: loiMo() } : {},
      ngay: { [NGAY]: { ngay: NGAY, luot: 4, xanh: 2, vang: 1, do: 1, _v: 1 } } });
    const phu = () => [nop(80, KHONG_GUI), nop(80, KHONG_GUI)];
    const lan = (p, sb) => Object.assign(nop(p, { saiBanChat: !!sb }), { goiY: o.goiY });
    mock.timers.setTime(BAT_DAU);
    const A = await dung(S()), B = await dung(S(), false);
    await lamOn(A.tb, { m1: [lan(o.tam, o.tamSai), ...phu()] });
    await lamOn(B.tb, { m1: [lan(o.that, o.thatSai), ...phu()] });
    const tam = A.m.S.muc.m1.mau;
    A.m.S.mon.on.heSo = 1.5; A.m.S.mon.on._v++; await A.tb.mo();   // hệ số môn đổi sau lượt: vẫn tính theo hệ số lúc làm
    mock.timers.tick(26 * GIO);   // kết quả về hôm sau: vẫn tính theo ngày đã làm
    A.m.xong([cauTN('c1', o.that, { saiBanChat: !!o.thatSai })]);
    await tua(70);
    const a = A.m.S.muc.m1, b = B.m.S.muc.m1, ten = JSON.stringify(o);
    la([a.choBan, a.ketQuaBan.mauCu, a.ketQuaBan.mauMoi], [null, tam, b.mau], ten);
    la(lay(a, LICH), lay(b, LICH), ten);
    la(boV(A.m.S.ngay[NGAY]), boV(B.m.S.ngay[NGAY]), ten);
    la(Object.keys(A.m.S.ngay), [NGAY]);
    const ls = (x) => { const c = chep(x.lichSu[x.lichSu.length - 1]); ['raLai', 'nguoiCham', 'choClaude'].forEach((k) => delete c[k]); return c; };
    la([a.lichSu.length, ls(a)], [b.lichSu.length, ls(b)], ten);
    // Sổ lỗi: cùng số dòng mở và đóng, cùng ngày làm lại, cùng "sai gì".
    const so = (m) => Object.values(m.S.soLoi).map((l) => (l.daLamLai ? 'dong' : [l.ngayLamLai, l.saiGi, l.loaiLoi, l.soLanSai, (l.lanSai || []).map((x) => [x.ngay, x.saiGi, x.loaiLoi, x.mau])]));
    const sa = so(A.m), sb = so(B.m);
    if (tam !== 'xanh' && b.mau === 'xanh' && !o.loi) la([sa, sb], [['dong'], []], 'lỗi tạm đã ghi thì đóng lại, không xóa dấu vết');
    else la(sa, sb, ten);
    return tam + '>' + b.mau;
  }

  await kt('Thống nhất: kết quả giống hệt như được chấm đúng ngay từ đầu (mọi cặp màu, có hoặc không lỗi đang mở, gợi ý)', async () => {
    const thay = new Set();
    for (const cap of [1, 2]) for (const loi of [false, true]) for (const goiY of [false, true]) {
      for (const tam of [30, 60, 90]) for (const that of [20, 35, 65, 95]) thay.add(await doiChung({ muc: { cap }, loi, goiY, tam, that }));
    }
    assert.equal(thay.size, 9, 'đủ 9 cặp màu: ' + [...thay]);
    await doiChung({ loi: true, tam: 90, that: 90, thatSai: true });
    await doiChung({ loi: false, tam: 90, tamSai: true, that: 92 });
    await doiChung({ muc: { bac: 5, cap: 2 }, tam: 60, that: 95 });
  });

  await kt('Cùng màu: chỉ đổi điểm và nhận xét, ngày ôn giữ nguyên dù số phút các ngày đã khác', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    await lamOn(tb, { m1: [nop(90)] });
    const cu = chep(m.S.muc.m1);
    for (let i = 0; i < 40; i++) m.S.muc['x' + i] = mucOn({ ngayOnKe: cu.ngayOnKe, tgTB: 600 });
    m.xong([cauTN('c1', 97)]); await tb.mo(); await tua(20);
    const moi = m.S.muc.m1, l = moi.lichSu[moi.lichSu.length - 1];
    la(lay(moi, LICH), lay(cu, LICH));
    la([l.phanTram, l.nguoiCham, l.choClaude, l.raLai.phanTramCu, l.raLai.nhanXet, l.raLai.apDung], [97, 'hai-ben', false, 90, 'nx97', true]);
    const d = tb.G.dsChamLai()[0];
    la([d.trangThai, d.doiMau, d.cau[0].cach, d.cau[0].phanTramCu, d.cau[0].phanTram], ['xong', false, 'thong-nhat', 90, 97]);
    la(boV(m.S.ngay[NGAY]), { ngay: NGAY, luot: 1, xanh: 1, vang: 0, do: 0 });
  });

  await kt('Cấp 3–4: Đỏ chưa hỏi câu Cấp 1 thì lùi về Cấp 2, khoảng 1 ngày; có câu Cấp 1 thì theo câu đó', async () => {
    let { m, tb } = await dung(duLieu({ muc: { m1: mucOn({ cap: 4, bac: 4 }) } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    m.xong([cauTN('c1', 20)]); await tua(20);
    la([m.S.muc.m1.mau, m.S.muc.m1.cap, m.S.muc.m1.bac, m.S.muc.m1.ngayOnKe], ['do', 2, 1, '2026-12-15']);
    for (const [diemC1, capTam, cap] of [[20, 2, 1], [90, 1, 2]]) {
      ({ m, tb } = await dung(duLieu({ muc: { m1: mucOn({ cap: 3, bac: 3 }) } })));
      await lamOn(tb, { m1: [nop(30), nop(diemC1 === 20 ? 90 : 20)] });
      la([m.cuoi('moBan').cau.map((c) => c.cap), m.S.muc.m1.cap], [[3, 1], capTam]);
      m.xong([cauTN('c1', 30), cauTN('c2', diemC1)]); await tua(20);
      la([m.S.muc.m1.mau, m.S.muc.m1.cap], ['do', cap], 'câu Cấp 1 chấm lại ' + diemC1);
      const hl = Object.values(m.S.soLoi)[0].hoiLai; la([hl.kieu, hl.phanTram, hl.mau], ['cap1', diemC1, diemC1 === 20 ? 'do' : 'xanh']);
    }
    ({ m, tb } = await dung(duLieu({ muc: { m1: mucOn({ cap: 3, bac: 3 }) } })));
    await lamOn(tb, { m1: [nop(30), nop(90, KHONG_GUI)] });
    m.xong([cauTN('c1', 90)]); await tua(20);
    la([m.S.muc.m1.mau, m.S.muc.m1.cap, m.S.muc.m1.bac], ['xanh', 4, 4]);
  });

  await kt('Đỏ ở Cấp 3 mà dừng trước câu Cấp 1: mục không lưu nên cũng không gửi bàn', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn({ cap: 3 }) } }));
    await lamOn(tb, { m1: [nop(30)] });
    la([m.dem('moBan'), m.thu.length, m.S.muc.m1.choBan], [0, 0, undefined]);
  });

  await kt('Vẫn lệch: giữ điểm tạm đến khi chọn; chọn bên nào áp đúng điểm bên đó; chọn lần hai bị từ chối', async () => {
    for (const [ben, mau] of [['claude', 'do'], ['gemini', 'vang']]) {
      const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
      await lamOn(tb, { m1: [nop(60), nop(90)] });
      const cu = lay(chep(m.S.muc.m1), LICH);
      m.xong([cauLech('c1', 30, 62)]); await tua(20);
      la(lay(m.S.muc.m1, LICH), cu);
      const d = tb.G.dsChamLai()[0], c = d.cau[0];
      la([d.trangThai, c.canChon, c.lech, c.claude.phanTram, c.gemini.nhanXet, c.phanTram, c.phanTramCu], ['cho-chon', true, 'khác ý 2', 30, 'nx62', null, 60]);
      const n = m.dem('xemBan'); await tua(120); assert.equal(m.dem('xemBan'), n, 'chờ chọn thì thôi hỏi máy chủ');
      await assert.rejects(tb.G.daXemChamLai(d.khoa), /chờ chọn/);
      await assert.rejects(tb.G.chonDiem(d.khoa, c.ma, 'ai-do'), /Claude hoặc Gemini/);
      await tb.taiTrang();
      await tb.G.chonDiem(d.khoa, c.ma, ben);
      const s = tb.G.dsChamLai()[0];
      la([m.S.muc.m1.mau, m.S.muc.m1.choBan, s.trangThai, s.cau.length, s.cau[0].chon, s.cau[0].nguoiCham, s.cau[0].canChon], [mau, null, 'xong', 1, ben, ben, false]);
      await assert.rejects(tb.G.chonDiem(d.khoa, c.ma, ben), /không còn chờ/);
      await tb.G.daXemChamLai(d.khoa);
      la([tb.G.dsChamLai(), m.S.muc.m1.ketQuaBan, m.S.muc.m1.lichSu.slice(-1)[0].raLai.chon], [[], null, ben]);
    }
  });

  await kt('Một mục hai câu: câu thống nhất áp ngay, câu lệch chờ chọn, chọn xong tính tiếp trên điểm mới', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn({ cap: 3, bac: 3 }) } }));
    await lamOn(tb, { m1: [nop(30), nop(90)] });
    m.xong([cauTN('c1', 35), cauLech('c2', 20, 90)]); await tua(20);
    la([m.S.muc.m1.mau, m.S.muc.m1.cap, m.S.muc.m1.choBan.cau.length, tb.G.dsChamLai()[0].trangThai], ['do', 2, 1, 'cho-chon']);
    await tb.G.chonDiem('muc/m1', 'c2', 'claude');
    const l = m.S.muc.m1.lichSu;
    la([m.S.muc.m1.cap, l.length, l[1].phanTram, l[1].raLai.phanTram, tb.G.dsChamLai()[0].cau.map((c) => c.phanTram)], [1, 2, 35, 35, [35, 20]]);
    la(boV(m.S.ngay[NGAY]), { ngay: NGAY, luot: 1, xanh: 0, vang: 0, do: 1 });
  });

  await kt('Chỉ Claude chấm được; kết quả lấy từ kho; câu không có kết quả thì gửi thư', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn(), m2: mucOn(), m3: mucOn() } }));
    await lamOn(tb, { m1: [{ traLoi: 'a', chacChan: 'chac', tuCham: { phanTram: 60 } }, nop(90)], m2: [nop(60), nop(90)], m3: [nop(60), nop(90)] });
    const yc = m.cuoi('moBan').cau, ma = (id) => yc.find((c) => c.mucId === id).ma;
    assert.equal(yc.find((c) => c.mucId === 'm1').baiGemini, null, 'tự chấm: để máy chủ nhờ Gemini chấm');
    m.xong([Object.assign({ ma: ma('m1'), cach: 'chi-claude', lech: '', claude: bai(90), gemini: null }, bai(90))], { dungLai: [Object.assign({ ma: ma('m2'), cach: 'dung-lai', dungLai: { id: 'k', taoLuc: 'x' } }, bai(91))] });
    await tua(20);
    const l = (id) => m.S.muc[id].lichSu.slice(-1)[0];
    la([m.S.muc.m1.mau, l('m1').nguoiCham, m.S.muc.m2.mau, l('m2').nguoiCham, m.S.muc.m3.mau, l('m3').choClaude], ['xanh', 'claude', 'xanh', 'hai-ben', 'vang', true]);
    la([m.thu.map((x) => [x.mucId, x.lyDo]), m.S.muc.m3.choBan], [[['m3', 'kho']], null]);
    la(boV(m.S.ngay[NGAY]), { ngay: NGAY, luot: 3, xanh: 2, vang: 1, do: 0 }, 'hai mục đổi màu cùng lúc: đếm đủ cả hai');
    la(tb.G.dsChamLai().map((x) => x.mucId + x.cau[0].cach).sort(), ['m1chi-claude', 'm2dung-lai', 'm3khong-co']);
  });

  await kt('Mục đã ôn lượt mới hơn: chỉ ghi nhận xét vào đúng lượt cũ, màu và lịch không đổi', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    await lamOn(tb, { m1: [nop(30), nop(90)] });
    mock.timers.tick(24 * GIO);
    m.S.muc.m1.lichSu.push({ ngay: '2026-12-15', mau: 'xanh', phanTram: 99 });
    Object.assign(m.S.muc.m1, { mau: 'xanh', ngayOnKe: '2026-12-20', lanCuoi: '2026-12-15' }); m.S.muc.m1._v++;
    const cu = lay(chep(m.S.muc.m1), LICH), so = chep(m.S.soLoi), ngay = chep(m.S.ngay);
    await tb.mo(); m.xong([cauTN('c1', 95)]); await tua(20);
    const ls = m.S.muc.m1.lichSu;
    la([lay(m.S.muc.m1, LICH), m.S.soLoi, m.S.ngay, m.S.muc.m1.choBan], [cu, so, ngay, null]);
    la([ls[1].raLai.phanTram, ls[1].raLai.apDung, ls[1].phanTram, ls[2].raLai, tb.G.dsChamLai()[0].coLuotMoi], [95, false, 30, undefined, true]);
  });

  await kt('Sổ lỗi: xuống từ Xanh thì mở lại lỗi lượt đó đã đóng; lỗi đóng bằng "Làm lại" thì giữ đóng', async () => {
    let { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, soLoi: { l1: loiMo() } }));
    await lamOn(tb, { m1: [nop(90)] });
    la([m.S.soLoi.l1.daLamLai, m.S.soLoi.l1.dongBoi], [true, 'on']);
    m.xong([cauTN('c1', 60)]); await tua(20);
    la([m.S.soLoi.l1.daLamLai, m.S.soLoi.l1.dongBoi, m.S.soLoi.l1.soLanSai, m.S.soLoi.l1.saiGi, Object.keys(m.S.soLoi).length], [false, null, 2, 't60', 1]);
    ({ m, tb } = await dung(duLieu({ muc: { m1: mucOn() } })));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    const id = Object.keys(m.S.soLoi)[0];
    Object.assign(m.S.soLoi[id], { daLamLai: true, dongBoi: 'lam-lai', dongLuc: NGAY });
    m.S.soLoi[id]._v++; const cu = chep(m.S.soLoi[id]);
    await tb.mo(); m.xong([cauTN('c1', 20)]); await tua(20);
    la([m.S.muc.m1.mau, m.S.soLoi], ['do', { [id]: cu }]);
  });

  await kt('Học: đã xong mà bị hạ thì giữ mục, đổi màu; chưa xong mà nâng đạt thì học xong, tạo mục theo lần làm đầu', async () => {
    let { m, tb } = await dung(duLieu({ cauHoi: { cA: cauHoc('A') } }));
    await lamHoc(tb, { cA: [nop(90)] });
    const id = m.S.cauHoi.cA.mucId;
    la([m.S.muc[id].mau, m.S.muc[id].choBan, m.S.cauHoi.cA.choBan.mucId], ['xanh', undefined, id]);
    m.xong([cauTN('c1', 40)]); await tua(20);
    let c = m.S.cauHoi.cA;
    const d = tb.G.dsChamLai()[0];
    la([m.S.muc[id].mau, m.S.muc[id].lichSu.length, c.daHoc, c.mucId, c.lanLam[0].phanTram, c.lanLam[0].dung, c.soDung, c.choBan], ['do', 1, true, id, 40, false, 0, null]);
    la([d.loai, d.mauCu, d.mauMoi, d.hocXong, d.tieuDe, boV(m.S.ngay[NGAY])], ['hoc', 'xanh', 'do', false, 'A là gì?', { ngay: NGAY, luot: 1, xanh: 0, vang: 0, do: 1 }]);
    la(Object.keys(m.S.soLoi), [], 'Học không ghi sổ lỗi');

    mock.timers.setTime(BAT_DAU);
    const B = await dung(duLieu({ cauHoi: { cA: cauHoc('A') } }), false);
    await lamHoc(B.tb, { cA: [nop(45), nop(80)] });
    ({ m, tb } = await dung(duLieu({ cauHoi: { cA: cauHoc('A') } })));
    await lamHoc(tb, { cA: [nop(40), nop(60)] });
    la([m.S.cauHoi.cA.daHoc, Object.keys(m.S.muc).length, m.cuoi('moBan').cau.map((x) => [x.loaiLuot, x.cap, x.dapAnGoc])], [false, 0, [['hoc', 1, 'Đáp án A'], ['hoc', 1, 'Đáp án A']]]);
    mock.timers.tick(26 * GIO);
    m.xong([cauTN('c1', 45), cauTN('c2', 80)]); await tua(20);
    c = m.S.cauHoi.cA; const mm = m.S.muc[c.mucId];
    la([c.daHoc, c.ngayHoc, c.soDung, c.dungLanCuoi, mm.mau, mm.ngayOnKe, mm.cauHoiId, mm.cap], [true, NGAY, 1, true, 'do', '2026-12-15', 'cA', 1]);
    la([tb.G.dsChamLai()[0].hocXong, boV(m.S.ngay[NGAY])], [true, { ngay: NGAY, luot: 1, xanh: 0, vang: 0, do: 1 }]);
    const ds = LICH.concat(['tieuDe', 'dapAnGoc', 'chuDe', 'monId', 'taoLuc', 'cauHoiId']);
    la(lay(mm, ds), lay(Object.values(B.m.S.muc)[0], ds), 'giống như chấm đúng ngay từ đầu');
  });

  await kt('Học: câu đã làm lại ở lượt sau, hoặc mục đã ôn, hoặc mục bị xóa: chỉ ghi nhận xét', async () => {
    for (const kieu of ['lam-lai', 'da-on', 'xoa']) {
      const { m, tb } = await dung(duLieu({ cauHoi: { cA: cauHoc('A') } }));
      await lamHoc(tb, { cA: [nop(90)] });
      const id = m.S.cauHoi.cA.mucId;
      if (kieu === 'lam-lai') { m.S.cauHoi.cA.lanLam.push({ dung: true }); m.S.cauHoi.cA._v++; }
      if (kieu === 'da-on') { m.S.muc[id].lichSu.push({ ngay: '2026-12-15', mau: 'xanh' }); m.S.muc[id]._v++; }
      if (kieu === 'xoa') delete m.S.muc[id];
      const cu = chep(m.S.muc);
      await tb.mo(); m.xong([cauTN('c1', 20)]); await tua(20);
      la([m.S.muc, m.S.cauHoi.cA.choBan, m.S.cauHoi.cA.lanLam[0].phanTram, m.S.cauHoi.cA.lanLam[0].raLai.phanTram, tb.G.dsChamLai()[0].coLuotMoi], [cu, null, 90, 20, true], kieu);
    }
  });

  await kt('Mục đang trong lượt làm dở: chờ xong lượt mới áp; mục khác vẫn áp ngay', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn(), m2: mucOn() } }));
    await lamOn(tb, { m1: [nop(60), nop(90)], m2: [nop(60), nop(90)] });
    const yc = m.cuoi('moBan').cau;
    mock.timers.tick(24 * GIO); await yen();
    m.S.muc.m1.ngayOnKe = NGAY; m.S.muc.m1._v++; await tb.mo();
    const O = tb.DL.batDauLuotOn('on', 'nho-lai'); const c = await O.cauHienTai(); assert.equal(c.muc.id, 'm1');
    m.xong(yc.map((x) => cauTN(x.ma, 95))); await tua(30);
    la([m.S.muc.m1.mau, !!m.S.muc.m1.choBan, m.S.muc.m2.mau, m.S.muc.m2.choBan], ['vang', true, 'xanh', null]);
    assert.equal(O.traLoi(nop(70, KHONG_GUI)).mau, 'vang');
    await tua(70); assert.ok(m.S.muc.m1.choBan, 'trả lời xong câu nhưng chưa xong lượt: vẫn chờ');
    O.huy(); await yen();
    la([m.S.muc.m1.mau, m.S.muc.m1.choBan], ['xanh', null], 'bỏ lượt dở thì áp ngay');
  });

  await kt('Đang "Làm lại" lỗi của mục: chờ trả lời xong mới áp, để lỗi không bị đóng giữa chừng', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    const R = tb.DL.batDauLamLai(Object.keys(m.S.soLoi)[0]); await R.cauHienTai();
    m.xong([cauTN('c1', 95)]); await tua(30); assert.ok(m.S.muc.m1.choBan);
    const r = await R.traLoi(nop(60)); await yen(); await tua(70);
    const l = Object.values(m.S.soLoi)[0];
    la([r.dong, m.S.muc.m1.mau, m.S.muc.m1.choBan, l.daLamLai, l.dongBoi, l.lamLai.length], [false, 'xanh', null, true, 'hai-ben', 1]);
  });

  await kt('Trả lời chậm: moBan chưa xong thì không gửi lần hai; thư chưa gửi xong thì chưa xóa thông tin chờ; bấm chọn hai lần chỉ áp một', async () => {
    const cham_ = () => { let mo; const p = new Promise((r) => { mo = r; }); return { p, mo }; };
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    let g = cham_(); m.giu.moBan = g.p;
    await lamOn(tb, { m1: [nop(60), nop(90)] }); await tua(60);
    assert.equal(m.dem('moBan'), 1);
    delete m.giu.moBan; g.mo(); await yen();
    g = cham_(); m.giu.guiChamLai = g.p; m.tat.guiChamLai = 'mat-mang';
    m.xong(null, { trangThai: 'loi', ketQua: null }); await tua(10); await tb.mo(); await yen();
    assert.ok(m.S.muc.m1.choBan, 'dữ liệu tải lại giữa lúc gửi thư'); g.mo(); await yen();
    la([!!m.S.muc.m1.choBan, m.thu.length], [true, 0], 'thư hỏng: vẫn còn để thử lại');
    tb.dong();
    const B = await dung(duLieu({ muc: { m1: mucOn() } })); await lamOn(B.tb, { m1: [nop(60), nop(90)] });
    B.m.xong([cauLech('c1', 95, 60)]); await tua(20);
    const a = B.tb.G.chonDiem('muc/m1', 'c1', 'claude'); await assert.rejects(B.tb.G.chonDiem('muc/m1', 'c1', 'gemini'), /Đang lưu/); await a;
    la([B.m.S.muc.m1.mau, B.tb.G.dsChamLai()[0].cau[0].chon], ['xanh', 'claude']);
  });

  await kt('Số lượt còn lại biết từ lâu thì coi như chưa biết: vẫn gửi bàn', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    m.con = 0; await lamOn(tb, { m1: [nop(60), nop(90)] }); la([m.dem('moBan'), m.thu.length], [1, 1]);
    mock.timers.tick(24 * GIO); m.con = 20; Object.assign(m.S.muc.m1, { ngayOnKe: NGAY, _v: 50 }); await tb.mo();
    await lamOn(tb, { m1: [nop(60), nop(90)] }); la([m.dem('moBan'), m.thu.length], [2, 1]);
  });

  await kt('Hai thiết bị cùng nhận một kết quả: chỉ áp một lần, chỉ mở một lần bàn', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    const hai = thietBi(m); await hai.mo();
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    await hai.mo(); await tua(20);
    la([Object.keys(m.ban).length, m.luotBan], [1, 1]);
    m.xong([cauTN('c1', 95)]); await tua(130);
    la([m.S.muc.m1.mau, m.S.muc.m1.bac, m.S.muc.m1.heSo, m.S.muc.m1.lichSu.length], ['xanh', 3, 1.3, 2]);
    la(boV(m.S.ngay[NGAY]), { ngay: NGAY, luot: 1, xanh: 1, vang: 0, do: 0 });
    la([tb, hai].map((x) => x.G.dsChamLai().map((y) => y.trangThai)), [['xong'], ['xong']]);
    la([tb, hai].map((x) => x.API.coLuotChoGui()), [false, false]);
  });

  await kt('Đóng web rồi mở lại sau hai ngày ở máy khác: vẫn nhận và áp đúng, theo ngày đã làm', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    tb.dong(); mock.timers.tick(50 * GIO);
    m.xong([cauTN('c1', 95)]);
    const khac = thietBi(m); await khac.mo(); await tua(10);
    la([m.S.muc.m1.mau, m.S.muc.m1.lanCuoi, m.dem('moBan'), m.thu.length], ['xanh', NGAY, 1, 0]);
  });

  await kt('Máy chủ chưa nhận đề: gửi lại cùng mã khi còn trong hạn; quá hạn thì gửi thư, không trừ lượt lần hai', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    m.tat.moBan = 'mat-mang';
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    delete m.tat.moBan; await tb.taiTrang();
    la([Object.keys(m.ban).length, m.luotBan], [1, 1]);
    assert.equal(new Set(m.goi.filter((g) => g.lenh === 'moBan').map((g) => g.duLieu.maBan)).size, 1);
    m.ban = {}; tb.dong(); mock.timers.tick(6 * GIO); await tb.taiTrang();
    la([m.luotBan, m.thu.length, m.S.muc.m1.mau, m.S.muc.m1.choBan, tb.G.dsChamLai()[0].cau[0].cach], [1, 1, 'vang', null, 'khong-co']);
  });

  await kt('Hết giới hạn, bàn lỗi: giữ điểm tạm, mỗi câu đúng một thư; biết còn mấy lượt thì chỉ gửi chừng đó câu', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn(), m2: mucOn(), m3: mucOn() } }));
    const ba = () => ({ m1: [nop(60), nop(90)], m2: [nop(60), nop(90)], m3: [nop(60), nop(90)] });
    m.con = 2;
    await lamOn(tb, ba()); await tua(70);
    la([m.thu.length, new Set(m.thu.map((x) => x.mucId)).size, Object.values(m.S.muc).map((x) => [x.mau, x.choBan])], [3, 3, [['vang', null], ['vang', null], ['vang', null]]]);
    Object.values(m.S.muc).forEach((x) => { x.ngayOnKe = NGAY; x.lanCuoi = HQ; x._v++; }); m.thu.length = 0; await tb.mo();
    await lamOn(tb, ba());
    la([m.cuoi('moBan').cau.length, m.thu.length, m.luotBan], [2, 1, 2], 'còn 2 lượt: gửi 2, câu thứ ba thành thư');
    m.ban[m.cuoi('moBan').maBan] = { trangThai: 'loi', lyDo: 'tu-choi' };
    await tua(20); assert.equal(m.thu.length, 3);
  });

  await kt('Gửi thư lỗi thì không mất câu: giữ chờ rồi thử lại; lưu hỏng thì không gửi thư trùng', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    m.tat.guiChamLai = 'mat-mang'; m.xong(null, { trangThai: 'loi', ketQua: null }); await tua(20);
    la([!!m.S.muc.m1.choBan, m.thu.length], [true, 0]);
    delete m.tat.guiChamLai; m.tat.luuLuot = 'mat-mang'; await tua(60); assert.equal(m.thu.length, 1);
    delete m.tat.luuLuot; await tua(70);
    la([m.thu.length, m.S.muc.m1.choBan], [1, null]);
  });

  await kt('Áp kết quả không đụng lượt học đang chờ gửi trong trình duyệt, và chờ lượt đó gửi xong', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, cauHoi: { cA: cauHoc('A') } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    m.tat.luuLuot = 'mat-mang';
    const L = tb.DL.batDauLuotHoc('mon'); L.cauHienTai(); L.traLoi(nop(90, KHONG_GUI));
    await assert.rejects(L.ketThuc()); const cho = tb.kho['webhoc.choGui']; assert.ok(cho);
    delete m.tat.luuLuot; m.xong([cauTN('c1', 95)]); await tua(70);
    la([tb.kho['webhoc.choGui'] === cho, m.S.muc.m1.mau], [true, 'vang']);
    await tb.API.guiLaiLuotCho(); L.huy(); await tb.mo(); await tua(70);
    la([m.S.muc.m1.mau, Object.keys(m.S.muc).length, boV(m.S.ngay[NGAY])], ['xanh', 2, { ngay: NGAY, luot: 2, xanh: 2, vang: 0, do: 0 }]);
  });

  await kt('Máy khác vừa ghi thêm lượt: áp kết quả và chọn điểm vẫn đếm đúng số lượt trong ngày', async () => {
    for (const chon of [false, true]) {
      const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, cauHoi: { cA: cauHoc('A') } }));
      await lamOn(tb, { m1: [nop(60), nop(90)] });
      if (chon) { m.xong([cauLech('c1', 95, 60)]); await tua(20); }
      const khac = thietBi(m, false); await khac.mo();
      await lamHoc(khac, { cA: [nop(90, KHONG_GUI)] });
      if (chon) await tb.G.chonDiem('muc/m1', 'c1', 'claude'); else { m.xong([cauTN('c1', 95)]); await tua(80); }
      la([m.S.muc.m1.mau, boV(m.S.ngay[NGAY])], ['xanh', { ngay: NGAY, luot: 2, xanh: 2, vang: 0, do: 0 }]);
      tb.dong();
    }
  });

  await kt('Kết thúc lượt đúng lúc đang ghi kết quả bàn: số đếm trong ngày không bị ghi đè', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, cauHoi: { cA: cauHoc('A') } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    const L = tb.DL.batDauLuotHoc('mon'); L.cauHienTai(); L.traLoi(nop(90, KHONG_GUI));
    m.xong([cauLech('c1', 95, 60)]); await tua(20);
    const a = tb.G.chonDiem('muc/m1', 'c1', 'claude'), b = L.ketThuc();
    await Promise.all([a, b]); await yen();
    la(boV(m.S.ngay[NGAY]), { ngay: NGAY, luot: 2, xanh: 2, vang: 0, do: 0 });
  });

  await kt('Nội dung mục sửa giữa chừng được giữ; mục bị xóa thì thôi; "Không đồng ý điểm" được gửi', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn(), m2: mucOn() } }));
    await lamOn(tb, { m1: [Object.assign(nop(60, KHONG_GUI), { khongDongY: true }), nop(90, KHONG_GUI)], m2: [nop(60), nop(90)] });
    const yc = m.cuoi('moBan').cau; la(yc.map((c) => c.mucId).sort(), ['m1', 'm2']);
    assert.equal(m.S.muc.m1.choBan.cau[0].lyDo, 'khong-dong-y');
    Object.assign(m.S.muc.m1, { tieuDe: 'Tên mới', dapAnGoc: 'đáp án mới', giaiThich: { giaiThich: 'x' } }); m.S.muc.m1._v++; delete m.S.muc.m2;
    await tb.mo(); m.xong(yc.map((x) => cauTN(x.ma, 95))); await tua(20);
    la([m.S.muc.m1.mau, m.S.muc.m1.tieuDe, m.S.muc.m1.dapAnGoc, m.S.muc.m1.giaiThich.giaiThich, Object.keys(m.S.muc)], ['xanh', 'Tên mới', 'đáp án mới', 'x', ['m1']]);
  });

  await kt('Áp ngầm không phát "đang tải" hay "lỗi", không đặt lại câu đang làm; lịch [Ôn] gửi theo ngày mới', async () => {
    const { m, tb } = await dung(duLieu({ muc: { m1: mucOn() }, cauHoi: { cA: cauHoc('A') } }));
    await lamOn(tb, { m1: [nop(60), nop(90)] });
    const L = tb.DL.batDauLuotHoc('mon'); L.cauHienTai(); const ma = tb.DL.cauDangLam().ma, sk = [];
    ['dang-tai', 'loi', 'cap-nhat', 'cau-dang-lam'].forEach((x) => tb.DL.on(x, () => sk.push(x)));
    const lich = () => JSON.stringify(m.cuoi('luuLuot').lichMongMuon), cu = lich();
    m.xong([cauTN('c1', 20)]); await tua(20);
    la([sk, tb.DL.cauDangLam().ma, m.S.muc.m1.mau], [['cap-nhat'], ma, 'do']);
    assert.notEqual(lich(), cu); assert.equal(lich(), JSON.stringify(T.tinhLichMongMuon(m.S)), 'lịch tính từ dữ liệu sau khi áp');
  });

  console.log('\nĐạt ' + soDat + ' kiểm thử chấm lại.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
