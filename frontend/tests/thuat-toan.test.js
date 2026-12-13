/* Bộ kiểm thử thuat-toan.js — chạy: node frontend/tests/thuat-toan.test.js */
const assert = require('assert');
const T = require('../thuat-toan.js');
let dem = 0;
function kt(ten, fn) { fn(); dem++; console.log('✓ ' + ten); }

const t = '2026-12-20';
const monTL = { ten: 'Kinh tế', hinhThuc: 'Tự luận', heSo: 1 };
const monTN = { ten: 'LSĐ', hinhThuc: 'Trắc nghiệm', heSo: 1 };
const ctx = { t, phutTheoNgay: {}, nganSach: 60 };
const luot = (o) => Object.assign({ hinhThuc: 'nho-lai', chacChan: 'chac', gio: '20:15' }, o);

kt('4.1 màu từ kết quả', () => {
  assert.equal(T.mauTuKetQua({ phanTram: 90 }), 'xanh');
  assert.equal(T.mauTuKetQua({ phanTram: 90, dungGoiY: true }), 'vang');
  assert.equal(T.mauTuKetQua({ phanTram: 95, saiBanChat: true }), 'do');
  assert.equal(T.mauTuKetQua({ phanTram: 60 }), 'vang');
  assert.equal(T.mauTuKetQua({ phanTram: 40 }), 'do');
  assert.equal(T.mauTuKetQua({ phanTram: 100, xemDapAn: true }), 'do');
  assert.equal(T.mauTracNghiem(true, 'doan'), 'vang');
});

kt('4.2 lượt đầu Xanh: bậc 1, khoảng 1, giữ cấp 1, hệ số không đổi', () => {
  const r = T.capNhatSauLuot(T.mucMoi({ monId: 'kt' }), monTL, luot({ mau: 'xanh' }), ctx).muc;
  assert.deepStrictEqual([r.bac, r.khoang, r.cap, r.heSo, r.ngayOnKe, r.trangThai], [1, 1, 1, 1, '2026-12-21', 'dang-on']);
  assert.deepStrictEqual(r.soXanh, [t]);
  assert.equal(r.lichSu[0].loai, 'moi');
});

kt('4.2 lượt sau Xanh chắc: bậc 2, hệ số 1,1, khoảng round(3×1,1)=3, lên cấp 2', () => {
  const m = T.mucMoi({ bac: 1, cap: 1, lanCuoi: '2026-12-19', soXanh: ['2026-12-19'], trangThai: 'dang-on' });
  const r = T.capNhatSauLuot(m, monTL, luot({ mau: 'xanh' }), ctx).muc;
  assert.deepStrictEqual([r.bac, r.heSo, r.khoang, r.cap], [2, 1.1, 3, 2]);
});

kt('4.2 Vàng: giữ bậc và cấp, hệ số −0,1, khoảng 3 (không có ngày thi)', () => {
  const m = T.mucMoi({ bac: 3, cap: 2, heSo: 1, lanCuoi: '2026-12-10', trangThai: 'dang-on' });
  const r = T.capNhatSauLuot(m, monTL, luot({ mau: 'vang', chacChan: 'khong-chac' }), ctx);
  assert.deepStrictEqual([r.muc.bac, r.muc.cap, r.muc.heSo, r.muc.khoang], [3, 2, 0.9, 3]);
  assert.equal(r.loi.ngayLamLai, '2026-12-22');
});

kt('4.2 Đỏ ở Cấp 3 cần câu Cấp 1 trước; Cấp 1 Vàng → về Cấp 2', () => {
  const m = T.mucMoi({ bac: 4, cap: 3, heSo: 1.2, lanCuoi: '2026-12-10', trangThai: 'dang-on' });
  assert.deepStrictEqual(T.capNhatSauLuot(m, monTL, luot({ mau: 'do' }), ctx), { canHoiCap1: true });
  const r = T.capNhatSauLuot(m, monTL, luot({ mau: 'do', mauCap1: 'vang' }), ctx);
  assert.deepStrictEqual([r.muc.bac, r.muc.cap, r.muc.heSo, r.muc.khoang, r.muc.khoaNhoLai], [1, 2, 1, 1, true]);
  assert.equal(r.loi.uuTien, true);
  assert.equal(r.loi.ngayLamLai, '2026-12-21');
});

kt('4.3 Trắc nghiệm ở môn tự luận, Xanh: giữ bậc/cấp/hệ số, không tính soXanh', () => {
  const m = T.mucMoi({ bac: 2, cap: 2, heSo: 1, lanCuoi: '2026-12-17', soXanh: ['2026-12-17'], trangThai: 'dang-on' });
  const r = T.capNhatSauLuot(m, monTL, luot({ hinhThuc: 'trac-nghiem', mau: 'xanh' }), ctx).muc;
  assert.deepStrictEqual([r.bac, r.cap, r.heSo, r.khoang, r.soXanh.length, r.luotTN], [2, 2, 1, 3, 1, 1]);
});

kt('4.4 đủ 3 ngày Xanh → chắc', () => {
  const m = T.mucMoi({ bac: 2, cap: 2, lanCuoi: '2026-12-17', soXanh: ['2026-12-10', '2026-12-14'], trangThai: 'dang-on' });
  assert.equal(T.capNhatSauLuot(m, monTL, luot({ mau: 'xanh' }), ctx).muc.trangThai, 'chac');
});

kt('4.4 Xanh ở bậc 5 cấp 4 → rời vòng, ôn lại sau 30 ngày', () => {
  const m = T.mucMoi({ bac: 5, cap: 4, lanCuoi: '2026-11-20', soXanh: ['a', 'b', 'c'], trangThai: 'chac' });
  const r = T.capNhatSauLuot(m, monTL, luot({ mau: 'xanh' }), ctx).muc;
  assert.deepStrictEqual([r.trangThai, r.ngayOnKe], ['roi-vong', '2027-01-19']);
});

kt('4.4 neo ngày thi: không vượt ngày trước thi; bậc thang nén khi còn ≤ 7 ngày', () => {
  const mon = Object.assign({}, monTL, { ngayThi: '2026-12-23' });
  const m = T.mucMoi({ bac: 3, cap: 2, lanCuoi: '2026-12-13', trangThai: 'dang-on' });
  const r = T.capNhatSauLuot(m, mon, luot({ mau: 'xanh' }), ctx).muc;
  assert.equal(r.ngayOnKe, '2026-12-22');
});

kt('4.4 cân tải: Xanh rơi vào ngày đầy thì dời sớm 1 ngày', () => {
  const m = T.mucMoi({ bac: 1, cap: 1, lanCuoi: '2026-12-19', trangThai: 'dang-on' });
  const c = { t, nganSach: 60, phutTheoNgay: { '2026-12-23': 59 } };
  assert.equal(T.capNhatSauLuot(m, monTL, luot({ mau: 'xanh' }), c).muc.ngayOnKe, '2026-12-22');
});

kt('4.11–4.12 Học: câu sai lần đầu thành mục Đỏ, khoảng 1 ngày; tự luận 70% vẫn tính học xong', () => {
  assert.equal(T.cauHocDung({ phanTram: 70 }), true);
  assert.equal(T.cauHocDung({ phanTram: 90, saiBanChat: true }), false);
  const cau = { id: 'kt-q-1', monId: 'kt', chuDe: 'A', cauHoi: 'Q?', dapAn: 'Đáp', nguon: 'de-thi' };
  const m = T.taoMucTuCauHoc(cau, { tracNghiem: false, phanTram: 60 }, monTL, ctx, '21:00');
  assert.deepStrictEqual([m.mau, m.cap, m.ngayOnKe, m.cauHoiId, m.lichSu[0].hinhThuc], ['vang', 1, '2026-12-21', 'kt-q-1', 'hoc']);
});

kt('4.5 được ôn trắc nghiệm', () => {
  const m = T.mucMoi({ bac: 2, cap: 2, lanCuoi: '2026-12-17', trangThai: 'dang-on', luotTN: 1,
    lichSu: [{ phanTram: 90 }, { phanTram: 90 }, { phanTram: 90 }] });
  assert.equal(T.duocOnTracNghiem(m, monTL, t), true);
  assert.equal(T.duocOnTracNghiem(Object.assign({}, m, { luotTN: 3 }), monTL, t), false);
  assert.equal(T.duocOnTracNghiem(Object.assign({}, m, { cap: 3 }), monTN, t), false);
  assert.equal(T.duocOnTracNghiem(Object.assign({}, m, { khoaNhoLai: true }), monTN, t), false);
});

kt('4.7 đường quên: khoảng 7 → Vàng từ ngày 12, dưới 50% sau 90 ngày', () => {
  const m = { mau: 'xanh', khoang: 7, lanCuoi: '2026-12-01' };
  assert.equal(T.mauHienTai(m, '2026-12-12'), 'xanh');
  assert.equal(T.mauHienTai(m, '2026-12-13'), 'vang');
  assert.equal(T.soNgayDenDuoi50(m, '2026-12-01'), 90);
  assert.equal(T.mauHienTai(m, T.congNgay('2026-12-01', 90)), 'do');
  assert.equal(T.mauHienTai({ mau: 'do', khoang: 7, lanCuoi: '2026-12-01' }, '2026-12-02'), 'do');
});

kt('4.6 đến hạn và thứ tự ưu tiên', () => {
  const ds = [
    T.mucMoi({ id: 'x', mau: 'xanh', khoang: 3, lanCuoi: '2026-12-17', ngayOnKe: t, trangThai: 'dang-on' }),
    T.mucMoi({ id: 'd', mau: 'do', khoang: 1, lanCuoi: '2026-12-19', ngayOnKe: t, trangThai: 'dang-on' }),
    T.mucMoi({ id: 'm', trangThai: 'moi' }),
    T.mucMoi({ id: 'h', mau: 'xanh', khoang: 1, lanCuoi: t, ngayOnKe: t, trangThai: 'dang-on' })
  ];
  assert.deepStrictEqual(T.danhSachDenHan(ds, monTL, t, 60).homNay.map((m) => m.id), ['d', 'x']);
  const monThi = Object.assign({}, monTL, { ngayThi: '2026-12-21' });
  const xa = T.mucMoi({ mau: 'xanh', khoang: 30, lanCuoi: '2026-12-10', ngayOnKe: '2027-01-09', trangThai: 'dang-on' });
  assert.equal(T.denHanHomNay(xa, monThi, t), true);
});

kt('4.8 hệ số môn', () => {
  const ls = Array.from({ length: 10 }, () => ({ loai: 'on', ngay: '2026-12-15', mau: 'xanh' }));
  assert.deepStrictEqual(T.capNhatHeSoMon({ heSo: 1 }, [{ lichSu: ls }], t), { heSo: 1.1, heSoNgay: t, tiLeNho: 100 });
  assert.equal(T.capNhatHeSoMon({ heSo: 1, heSoNgay: t }, [{ lichSu: ls }], t), null);
});

kt('4.13 xáo theo nhóm, giữ thứ tự trong cụm', () => {
  const cau = [
    { id: 1, nhom: 'R1', thuTuNhom: 2 }, { id: 2, nhom: 'R1', thuTuNhom: 1 },
    { id: 3, chuDe: 'A' }, { id: 4, nhom: 'R2', thuTuNhom: 1 }, { id: 5, chuDe: 'A' }
  ];
  const kq = T.xepTheoNhom(cau, () => 0.3).map((c) => c.id);
  const viTri = (id) => kq.indexOf(id);
  assert.equal(viTri(1) - viTri(2), 1);
  assert.equal(Math.abs(viTri(3) - viTri(5)), 1);
  assert.equal(kq.length, 5);
});

kt('7 lịch [Ôn]: mỗi môn một sự kiện, tránh giờ lớp, sau 22:30 sang ngày sau sau ca cuối', () => {
  const duLieu = {
    cauHinh: { nganSach: 60, gioNgung: '22:30', lop: { '1': [['07:00', '11:30'], ['13:00', '17:00']], '7': [] } },
    mon: { a: { ten: 'A' }, b: { ten: 'B' } },
    muc: {
      a1: T.mucMoi({ monId: 'a', tieuDe: 'A1', ngayOnKe: '2026-12-21', gioHen: '10:20', cap: 1, trangThai: 'dang-on', lanCuoi: '2026-12-18' }),
      b1: T.mucMoi({ monId: 'b', tieuDe: 'B1', ngayOnKe: '2026-12-21', gioHen: '10:40', cap: 1, trangThai: 'dang-on', lanCuoi: '2026-12-18' }),
      a2: T.mucMoi({ monId: 'a', tieuDe: 'A2', ngayOnKe: '2026-12-22', gioHen: '22:25', cap: 1, trangThai: 'dang-on', lanCuoi: '2026-12-18' })
    }
  };
  // 2026-12-20 12:00 giờ VN (Chủ Nhật)
  const ds = T.tinhLichMongMuon(duLieu, Date.UTC(2026, 11, 20, 5, 0));
  const theoKhoa = Object.fromEntries(ds.map((x) => [x.khoa, x]));
  assert.ok(theoKhoa['a_2026-12-21_1130'], 'A dời ra sau ca sáng thứ Hai');
  assert.ok(theoKhoa['b_2026-12-21_1145'], 'B là sự kiện riêng, trùng giờ A nên thành phiên 2 sau 5 phút nghỉ');
  assert.equal(theoKhoa['a_2026-12-21_1130'].phut, 10);
  assert.equal(theoKhoa['a_2026-12-21_1130'].tieuDe, '[Ôn] A · Phiên 1 · 1 mục');
  assert.equal(theoKhoa['b_2026-12-21_1145'].phien, 2);
  assert.ok(theoKhoa['a_2026-12-22_2200'], 'A2 22:00 + 10 phút vẫn trước 22:30');
});

kt('7 lịch [Ôn]: kết thúc sau 22:30 thì sang ngày sau', () => {
  const duLieu = {
    cauHinh: { gioNgung: '22:30', lop: { '2': [['07:00', '11:30']] } },
    mon: { a: { ten: 'A' } },
    muc: { x: T.mucMoi({ monId: 'a', tieuDe: 'X', ngayOnKe: '2026-12-21', gioHen: '22:40', tgTB: 1500, trangThai: 'dang-on', lanCuoi: '2026-12-18' }) }
  };
  const ds = T.tinhLichMongMuon(duLieu, Date.UTC(2026, 11, 20, 5, 0));
  assert.equal(ds[0].khoa, 'a_2026-12-22_1130');
});

kt('Đếm ngược thi', () => {
  const d = T.demNguocThi({ ngayThi: '2026-12-21', gioThi: '07:30' }, Date.UTC(2026, 11, 20, 0, 0));
  assert.deepStrictEqual(d, { ngay: 1, gio: 0, phut: 30, daQua: false });
});

kt('Lượt đầu không đổi hệ số với mọi màu', () => {
  const r = T.capNhatSauLuot(T.mucMoi({ monId: 'kt' }), monTL, luot({ mau: 'do' }), ctx).muc;
  assert.deepStrictEqual([r.heSo, r.bac, r.cap, r.khoang], [1, 1, 1, 1]);
});

// ---- Lịch [Ôn] trùng giờ: chia phiên (luật người dùng 10/12/2026) ----
const NOW = Date.UTC(2026, 11, 20, 5, 0); // 20/12 12:00 VN
function mucOn(monId, tieuDe, o) {
  return T.mucMoi(Object.assign({ monId, tieuDe, ngayOnKe: '2026-12-21', gioHen: '20:00', cap: 1, trangThai: 'dang-on', lanCuoi: '2026-12-18', khoang: 3 }, o));
}
function lichNgay(duLieu, ngay) { return T.tinhLichMongMuon(duLieu, NOW).filter((x) => x.ngay === ngay); }

kt('7 phiên: môn còn ≤ 3 ngày đến thi vào phiên 1 dù thuộc tốt hơn', () => {
  const duLieu = { cauHinh: {}, mon: { a: { ten: 'A' }, b: { ten: 'B', ngayThi: '2026-12-24' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'do' }), b1: mucOn('b', 'B1', { mau: 'xanh' }) } };
  const ds = lichNgay(duLieu, '2026-12-21');
  assert.deepStrictEqual(ds.map((x) => [x.monId, x.gio, x.phien]), [['b', '20:00', 1], ['a', '20:15', 2]]);
});

kt('7 phiên: cả hai môn ≤ 3 ngày đến thi thì môn thi sớm hơn trước', () => {
  const duLieu = { cauHinh: {}, mon: { a: { ten: 'A', ngayThi: '2026-12-23' }, b: { ten: 'B', ngayThi: '2026-12-24' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'xanh' }), b1: mucOn('b', 'B1', { mau: 'do' }) } };
  assert.deepStrictEqual(lichNgay(duLieu, '2026-12-21').map((x) => x.monId), ['a', 'b']);
});

kt('7 phiên: không môn nào sát thi → màu yếu nhất trước (Đỏ trước Vàng)', () => {
  const duLieu = { cauHinh: {}, mon: { a: { ten: 'A' }, b: { ten: 'B' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'vang' }), b1: mucOn('b', 'B1', { mau: 'xanh' }), b2: mucOn('b', 'B2', { mau: 'do' }) } };
  assert.deepStrictEqual(lichNgay(duLieu, '2026-12-21').map((x) => [x.monId, x.phien]), [['b', 1], ['a', 2]]);
});

kt('7 phiên: cùng màu → % nhớ trung bình thấp hơn trước', () => {
  const duLieu = { cauHinh: {}, mon: { a: { ten: 'A' }, b: { ten: 'B' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'vang', khoang: 30 }), b1: mucOn('b', 'B1', { mau: 'vang', khoang: 1, lanCuoi: '2026-12-19' }) } };
  assert.deepStrictEqual(lichNgay(duLieu, '2026-12-21').map((x) => x.monId), ['b', 'a']);
});

kt('7 phiên: chồng giờ một phần vẫn tính là trùng; không chồng thì giữ nguyên điểm tới hạn', () => {
  const muc = { b1: mucOn('b', 'B1', { mau: 'do', gioHen: '20:00' }), c1: mucOn('c', 'C1', { mau: 'do', gioHen: '15:00' }) };
  for (let i = 0; i < 9; i++) muc['a' + i] = mucOn('a', 'A' + i, { mau: 'vang', cap: 4, gioHen: '19:00' });
  const duLieu = { cauHinh: {}, mon: { a: { ten: 'A' }, b: { ten: 'B' }, c: { ten: 'C' } }, muc };
  // A 19:00–20:10 (9 mục Cấp 4), B 20:00 → chồng 10 phút nên chia phiên; C 15:00 không chồng, giữ nguyên
  const ds = lichNgay(duLieu, '2026-12-21');
  assert.deepStrictEqual(ds.map((x) => [x.monId, x.gio, x.phut, x.phien]),
    [['c', '15:00', 10, null], ['b', '19:00', 10, 1], ['a', '19:15', 70, 2]]);
});

kt('7 phiên: phiên sau vượt 22:30 thì sang hôm sau (phương án B), phiên 1 thành đơn', () => {
  const duLieu = { cauHinh: { gioNgung: '22:20', lop: { '2': [['07:00', '11:30']] } }, mon: { a: { ten: 'A' }, b: { ten: 'B' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'do', gioHen: '22:00' }), b1: mucOn('b', 'B1', { mau: 'xanh', gioHen: '22:00' }) } };
  const ds = T.tinhLichMongMuon(duLieu, NOW);
  assert.deepStrictEqual(ds.map((x) => [x.monId, x.ngay, x.gio, x.phien]),
    [['a', '2026-12-21', '22:00', null], ['b', '2026-12-22', '11:30', null]]);
});

kt('7 phiên: gianCachPhien trong cấu hình đổi được khoảng nghỉ giữa hai phiên', () => {
  const duLieu = { cauHinh: { gianCachPhien: 10 }, mon: { a: { ten: 'A' }, b: { ten: 'B' } },
    muc: { a1: mucOn('a', 'A1', { mau: 'do' }), b1: mucOn('b', 'B1', { mau: 'xanh' }) } };
  assert.deepStrictEqual(lichNgay(duLieu, '2026-12-21').map((x) => x.gio), ['20:00', '20:20']);
});

// ---- Lượt Học (4.11 – 4.13) ----
kt('4.1 câu Học dùng gợi ý: đúng vẫn tối đa Vàng', () => {
  assert.equal(T.mauLanDauCauHoc({ tracNghiem: true, dung: true, dungGoiY: true }), 'vang');
  assert.equal(T.mauLanDauCauHoc({ phanTram: 95, dungGoiY: true }), 'vang');
  assert.equal(T.mauLanDauCauHoc({ phanTram: 60, dungGoiY: true }), 'vang');
  assert.equal(T.mauLanDauCauHoc({ phanTram: 30, dungGoiY: true }), 'do');
});

const cauH = (id, o) => Object.assign({ id, chuDe: 'C', lanLam: [], daHoc: false }, o);
const coDinh = () => 0; // xáo cố định để kiểm thử

kt('4.12 chọn câu: chỉ câu chưa học xong, câu học dở trước', () => {
  const ds = [cauH('a'), cauH('b', { lanLam: [{}] }), cauH('c', { daHoc: true }), cauH('d')];
  const kq = T.chonCauLuotHoc(ds, coDinh).map((c) => c.id);
  assert.equal(kq[0], 'b'); assert.ok(!kq.includes('c')); assert.equal(kq.length, 3);
});

kt('4.13 chọn câu: nhóm đi trọn, giữ thứ tự trong nhóm; nhóm có câu dở thì cả nhóm đi trước', () => {
  const ds = [cauH('x'), cauH('g3', { nhom: 'g', thuTuNhom: 3 }), cauH('g1', { nhom: 'g', thuTuNhom: 1, lanLam: [{}] }), cauH('g2', { nhom: 'g', thuTuNhom: 2 })];
  assert.deepStrictEqual(T.chonCauLuotHoc(ds, coDinh).map((c) => c.id), ['g1', 'g2', 'g3', 'x']);
});

kt('4.12 chọn câu: tối đa 15; nhóm không vừa thì dừng trước nhóm; câu lẻ được cắt', () => {
  const le = Array.from({ length: 12 }, (_, i) => cauH('l' + i, { chuDe: 'A' }));
  const nhom = Array.from({ length: 5 }, (_, i) => cauH('n' + i, { nhom: 'n', thuTuNhom: i + 1, chuDe: 'B' }));
  // Câu lẻ trước (12), nhóm 5 không vừa → dừng ở 12.
  let kq = T.chonCauLuotHoc(le.concat(nhom), () => 0.99);
  assert.equal(kq.length, 12); assert.ok(kq.every((c) => c.id[0] === 'l'));
  // Nhóm trước (5), rồi câu lẻ được cắt cho đủ 15.
  kq = T.chonCauLuotHoc(nhom.concat(le), () => 0.99);
  assert.equal(kq.length, 15); assert.deepStrictEqual(kq.slice(0, 5).map((c) => c.id), ['n0', 'n1', 'n2', 'n3', 'n4']);
  // Nhóm đầu tiên dài hơn 15 vẫn lấy trọn.
  const dai = Array.from({ length: 18 }, (_, i) => cauH('d' + i, { nhom: 'd', thuTuNhom: i + 1 }));
  assert.equal(T.chonCauLuotHoc(dai.concat(le), () => 0.99).length, 18);
});

kt('4.11 lượt Học: sai lần đầu → hỏi lại một lần ở cuối; bỏ → hỏi lại có gợi ý nhỏ; lần hai không hỏi nữa', () => {
  const q1 = cauH('q1', { luaChon: ['a', 'b'], dapAn: 1 }), q2 = cauH('q2', { dapAn: 'x' }), q3 = cauH('q3', { dapAn: 'y' });
  const L = T.taoLuotHoc('m', [q1, q2, q3], NOW);
  assert.deepStrictEqual(T.ghiTraLoiHoc(L, q1, { chon: 0 }), { dung: false, xong: false, hoiLai: true, boQua: false });
  assert.deepStrictEqual(T.ghiTraLoiHoc(L, q2, { xemDapAn: true, traLoi: '' }).boQua, true);
  assert.equal(T.ghiTraLoiHoc(L, q3, { traLoi: 'y', phanTram: 70 }).dung, true);
  assert.deepStrictEqual(L.hangDoi, [{ id: 'q1', lan: 2, goiYNho: false }, { id: 'q2', lan: 2, goiYNho: true }]);
  assert.throws(() => T.ghiTraLoiHoc(L, q2, { traLoi: 'x' }), /không khớp/);
  assert.equal(T.ghiTraLoiHoc(L, q1, { chon: 0 }).hoiLai, false);
  T.ghiTraLoiHoc(L, q2, { traLoi: 'x', phanTram: 90 });
  assert.equal(T.cauKeLuotHoc(L), null);
  // Tự luận 69% chưa tính đúng; sai bản chất không tính đúng dù % cao.
  const L2 = T.taoLuotHoc('m', [q2, q3], NOW);
  assert.equal(T.ghiTraLoiHoc(L2, q2, { traLoi: 'x', phanTram: 69 }).dung, false);
  assert.equal(T.ghiTraLoiHoc(L2, q3, { traLoi: 'y', phanTram: 95, saiBanChat: true }).dung, false);
});

kt('4.12 kết thúc lượt Học: màu theo lần đầu, mục mới Cấp 1 khoảng 1 ngày, câu chưa xong không sinh mục', () => {
  const duLieu = { cauHinh: { nganSach: 60 }, mon: { m: { ten: 'M' } }, muc: {},
    cauHoi: { q1: { monId: 'm', cauHoi: 'Q1', luaChon: ['a', 'b'], dapAn: 1, lanLam: [], soLam: 0, soDung: 0 },
      q2: { monId: 'm', cauHoi: 'Q2', dapAn: 'x', lanLam: [], soLam: 0, soDung: 0 },
      q3: { monId: 'm', cauHoi: 'Q3', dapAn: 'y', lanLam: [], soLam: 0, soDung: 0 } } };
  const ds = ['q1', 'q2', 'q3'].map((id) => Object.assign({ id }, duLieu.cauHoi[id]));
  const L = T.taoLuotHoc('m', ds, NOW);
  T.ghiTraLoiHoc(L, ds[0], { chon: 0 }); // sai
  T.ghiTraLoiHoc(L, ds[1], { traLoi: 'x', phanTram: 60, saiBanChat: false, choClaude: true, lyDoClaude: 'kho' }); // sai (<70)
  T.ghiTraLoiHoc(L, ds[2], { traLoi: 'y', phanTram: 88 });
  T.ghiTraLoiHoc(L, ds[0], { chon: 1 }); // đúng lần 2
  let n = 0;
  const kq = T.ketThucLuotHoc(L, duLieu, NOW, () => 'muc' + (++n));
  const theo = Object.fromEntries(kq.cacCauHoi.map((x) => [x.id, x.cauHoi]));
  assert.deepStrictEqual([theo.q1.daHoc, theo.q2.daHoc, theo.q3.daHoc], [true, false, true]);
  const mau = Object.fromEntries(kq.cacMuc.map((x) => [x.muc.tieuDe, x.muc]));
  assert.deepStrictEqual([mau.Q1.mau, mau.Q3.mau, mau.Q1.cap, mau.Q1.khoang, mau.Q1.gioHen], ['do', 'xanh', 1, 1, '12:00']);
  assert.equal(mau.Q1.dapAnGoc, 'b');
  assert.deepStrictEqual(kq.chamLai, [{ cauHoiId: 'q2', mucId: null, lan: 1, lyDo: 'kho' }]);
  assert.equal(theo.q1.soLam, 2); assert.equal(theo.q1.soDung, 1);
});

// ---- Lượt Ôn (T27) ----
const T0 = '2026-12-20';
const NOW_ON = Date.UTC(2026, 11, 20, 13, 0); // 20/12 20:00 VN
const mucOnT = (id, o) => Object.assign({ id, monId: 'm', chuDe: 'A', tieuDe: 'Mục ' + id, dapAnGoc: 'đáp án ' + id, cap: 1, bac: 1, khoang: 1, heSo: 1,
  mau: 'xanh', ngayOnKe: T0, lanCuoi: '2026-12-19', soXanh: [], trangThai: 'dang-on', luotTN: 0, khoaNhoLai: false, lichSu: [] }, o);

kt('Ôn · chia phần theo chủ đề; phần có Đỏ lên trước; chủ đề > 15 mục tách tiếp, nhóm đi trọn', () => {
  const ds = [mucOnT('a1', { chuDe: 'A' }), mucOnT('b1', { chuDe: 'B', mau: 'do' }), mucOnT('a2', { chuDe: 'A' })];
  assert.deepStrictEqual(T.chiaPhanOn(ds, T0).map((p) => [p.chuDe, p.ids]), [['B', ['b1']], ['A', ['a1', 'a2']]]);
  const nhieu = Array.from({ length: 14 }, (_, i) => mucOnT('x' + i, { chuDe: 'C' }))
    .concat([1, 2, 3].map((i) => mucOnT('g' + i, { chuDe: 'C', nhom: 'g', thuTuNhom: i })));
  const p = T.chiaPhanOn(nhieu, T0);
  assert.deepStrictEqual(p.map((x) => x.ids.length), [14, 3]);
  assert.deepStrictEqual(p[1].ids, ['g1', 'g2', 'g3']);
  // Gemini rà chéo 11/12: mục lẻ Xanh không được vượt lên trước nhóm Vàng đứng giữa.
  const xen = [mucOnT('do1', { mau: 'do' }), mucOnT('v2', { nhom: 'n', thuTuNhom: 2, mau: 'vang' }),
    mucOnT('v1', { nhom: 'n', thuTuNhom: 1, mau: 'vang' }), mucOnT('xa', { mau: 'xanh' })];
  assert.deepStrictEqual(T.chiaPhanOn(xen, T0)[0].ids, ['do1', 'v1', 'v2', 'xa']);
});

kt('Ôn · sai lần đầu → hỏi lại một lần ở cuối; Đỏ Cấp 3–4 → hỏi NGAY câu Cấp 1 (thay hỏi lại)', () => {
  const m1 = mucOnT('m1'), m2 = mucOnT('m2', { cap: 3, bac: 3 }), m3 = mucOnT('m3');
  const L = T.taoLuotOn('m', 'nho-lai', [{ chuDe: 'A', ids: ['m1', 'm2', 'm3'] }], 0, NOW_ON);
  assert.equal(T.capCauOn(m2, 'chinh'), 3); assert.equal(T.capCauOn(m2, 'cap1'), 1);
  assert.deepStrictEqual(T.ghiTraLoiOn(L, m1, { traLoi: 'x', phanTram: 60 }), { mau: 'vang', hoiLai: true, hoiCap1: false, boQua: false });
  assert.deepStrictEqual(T.ghiTraLoiOn(L, m2, { traLoi: 'y', phanTram: 20 }), { mau: 'do', hoiLai: false, hoiCap1: true, boQua: false });
  assert.deepStrictEqual(L.hangDoi.map((h) => h.id + ':' + h.kieu), ['m2:cap1', 'm3:chinh', 'm1:hoi-lai']);
  assert.equal(T.ghiTraLoiOn(L, m2, { traLoi: 'y', phanTram: 90 }).hoiLai, false, 'câu Cấp 1 không hỏi thêm');
  assert.equal(T.ghiTraLoiOn(L, m3, { xemDapAn: true, traLoi: '' }).boQua, true);
  assert.deepStrictEqual(L.hangDoi.map((h) => [h.id, h.kieu, h.goiYNho]), [['m1', 'hoi-lai', false], ['m3', 'hoi-lai', true]]);
});

kt('Ôn · trắc nghiệm: đúng + Chắc = Xanh; đúng + Không chắc = Vàng; gợi ý → tối đa Vàng', () => {
  const a = mucOnT('a'), b = mucOnT('b'), c = mucOnT('c');
  const L = T.taoLuotOn('m', 'trac-nghiem', [{ chuDe: 'A', ids: ['a', 'b', 'c'] }], 0, NOW_ON);
  assert.equal(T.ghiTraLoiOn(L, a, { tracNghiem: true, dung: true, chon: 1, chacChan: 'chac' }).mau, 'xanh');
  assert.equal(T.ghiTraLoiOn(L, b, { tracNghiem: true, dung: true, chon: 1, chacChan: 'khong-chac' }).mau, 'vang');
  L.ds.c.dungGoiY = true;
  assert.equal(T.ghiTraLoiOn(L, c, { tracNghiem: true, dung: true, chon: 1, chacChan: 'chac' }).mau, 'vang');
});

kt('Ôn · kết thúc phần: cập nhật mục, Cấp 1 quyết cấp, sổ lỗi một dòng kèm kết quả hỏi lại, mục chưa xong không đổi', () => {
  const duLieu = { cauHinh: { nganSach: 60 }, mon: { m: { ten: 'M' } },
    muc: { m1: mucOnT('m1'), m2: mucOnT('m2', { cap: 3, bac: 3 }), m3: mucOnT('m3', { cap: 4, bac: 4 }), m4: mucOnT('m4') } };
  ['m1', 'm2', 'm3', 'm4'].forEach((k) => delete duLieu.muc[k].id);
  const g = (id) => Object.assign({ id }, duLieu.muc[id]);
  const L = T.taoLuotOn('m', 'nho-lai', [{ chuDe: 'A', ids: ['m1', 'm2', 'm3', 'm4'] }], 0, NOW_ON);
  T.ghiTraLoiOn(L, g('m1'), { traLoi: 'x', phanTram: 30, cauHoi: 'Q1' });           // Đỏ → hỏi lại cuối
  T.ghiTraLoiOn(L, g('m2'), { traLoi: 'y', phanTram: 10, cauHoi: 'Q2' });           // Đỏ cấp 3 → Cấp 1 ngay
  T.ghiTraLoiOn(L, g('m2'), { traLoi: 'y', phanTram: 95, cauHoi: 'Q2-c1' });        // Cấp 1 Xanh → cấp 2
  T.ghiTraLoiOn(L, g('m3'), { traLoi: 'z', phanTram: 10 });                         // Đỏ cấp 4 → Cấp 1 (dừng trước khi làm)
  // dừng sớm: m3 chưa trả lời câu Cấp 1, m4 chưa làm, m1 chưa hỏi lại
  const kq = T.ketThucLuotOn(L, duLieu, NOW_ON);
  const theo = Object.fromEntries(kq.cacMuc.map((x) => [x.id, x.muc]));
  assert.deepStrictEqual(Object.keys(theo).sort(), ['m1', 'm2']);
  assert.deepStrictEqual(kq.boQua, ['m3']);
  assert.deepStrictEqual([theo.m1.mau, theo.m1.bac, theo.m1.khoang], ['do', 1, 1]);
  assert.deepStrictEqual([theo.m2.mau, theo.m2.cap, theo.m2.lichSu[0].hinhThuc], ['do', 2, 'nho-lai']);
  assert.equal(kq.cacLoi.length, 2);
  assert.equal(kq.cacLoi.find((l) => l.mucId === 'm2').hoiLai.kieu, 'cap1');
  assert.equal(kq.cacLoi.find((l) => l.mucId === 'm1').hoiLai, undefined);
  // Hỏi lại xong: ghi vào cùng dòng lỗi
  const L2 = T.taoLuotOn('m', 'nho-lai', [{ chuDe: 'A', ids: ['m4'] }], 0, NOW_ON);
  T.ghiTraLoiOn(L2, g('m4'), { traLoi: 'x', phanTram: 60, cauHoi: 'Q4' });
  T.ghiTraLoiOn(L2, g('m4'), { traLoi: 'x', phanTram: 90, cauHoi: 'Q4' });
  const kq2 = T.ketThucLuotOn(L2, duLieu, NOW_ON);
  assert.equal(kq2.cacMuc[0].muc.mau, 'vang', 'màu theo lần đầu');
  assert.deepStrictEqual([kq2.cacLoi.length, kq2.cacLoi[0].hoiLai.mau, kq2.cacLoi[0].hoiLai.kieu], [1, 'xanh', 'hoi-lai']);
});

kt('4.10 Sổ lỗi · tự điền "sai gì" và tự gán loại lỗi', () => {
  assert.equal(T.saiGiTuKetQua({ nguoiCham: 'gemini', sai: ['Nhầm GDP với GNP'], thieu: ['Thiếu khấu hao', ' '] }), 'Nhầm GDP với GNP; Thiếu khấu hao');
  assert.equal(T.saiGiTuKetQua({ nguoiCham: 'tu-cham', sai: ['x'] }), '', 'tự chấm để trống');
  assert.equal(T.saiGiTuKetQua({ tracNghiem: true, chuLuaChon: 'Lãi suất' }), 'Chọn: Lãi suất');
  assert.equal(T.saiGiTuKetQua({ xemDapAn: true, tracNghiem: true }), 'Xem đáp án');
  assert.equal(T.loaiLoiTuKetQua({ saiBanChat: true, xemDapAn: true }), 'sai-ban-chat', 'sai bản chất ưu tiên nhất');
  assert.equal(T.loaiLoiTuKetQua({ xemDapAn: true, traLoi: 'có gõ' }), 'quen');
  assert.equal(T.loaiLoiTuKetQua({ traLoi: '  ' }), 'quen', 'bỏ trống');
  assert.equal(T.loaiLoiTuKetQua({ tracNghiem: true, traLoi: 2, dung: false }), 'nham-lan');
  assert.equal(T.loaiLoiTuKetQua({ tracNghiem: true, traLoi: null }), 'quen');
  assert.equal(T.loaiLoiTuKetQua({ traLoi: 'thiếu', dung: false }), 'thieu-y');
  // ghiTraLoiOn lưu sẵn vào lần trả lời
  const L = T.taoLuotOn('m', 'nho-lai', [{ chuDe: 'A', ids: ['s1'] }], 0, NOW_ON);
  T.ghiTraLoiOn(L, mucOnT('s1'), { traLoi: 'abc', phanTram: 40, nguoiCham: 'gemini', sai: ['Ý sai'], thieu: ['Ý thiếu'] });
  assert.deepStrictEqual([L.ds.s1.lan[0].saiGi, L.ds.s1.lan[0].loaiLoi], ['Ý sai; Ý thiếu', 'thieu-y']);
});

kt('4.10 Sổ lỗi · một lỗi mở mỗi mục: sai tiếp thì gộp; Ôn Xanh lần đầu thì đóng mọi lỗi mở', () => {
  const duLieu = { cauHinh: { nganSach: 60 }, mon: { m: { ten: 'M' } }, muc: { p: mucOnT('p'), q: mucOnT('q'), r: mucOnT('r') },
    soLoi: {
      lp: { mucId: 'p', monId: 'm', ngay: '2026-12-01', cauHoi: 'Q cũ', saiGi: 'cũ', uuTien: true, ngayLamLai: '2026-12-02', daLamLai: false, soLanSai: 1, lanSai: [], lamLai: [], _v: 3 },
      lq1: { mucId: 'q', monId: 'm', ngay: '2026-12-01', daLamLai: false, _v: 1 },
      lq2: { mucId: 'q', monId: 'm', ngay: '2026-12-05', daLamLai: false, _v: 2 },
      lqDong: { mucId: 'q', monId: 'm', ngay: '2026-11-01', daLamLai: true, dongBoi: 'on', _v: 1 } } };
  ['p', 'q', 'r'].forEach((k) => delete duLieu.muc[k].id);
  const g = (id) => Object.assign({ id }, duLieu.muc[id]);
  const L = T.taoLuotOn('m', 'nho-lai', [{ chuDe: 'A', ids: ['p', 'q', 'r'] }], 0, NOW_ON);
  T.ghiTraLoiOn(L, g('p'), { traLoi: 'x', phanTram: 60, cauHoi: 'Q mới', chacChan: 'khong-chac', nguoiCham: 'gemini', sai: ['Sai mới'] });  // Vàng
  T.ghiTraLoiOn(L, g('q'), { traLoi: 'y', phanTram: 95, cauHoi: 'Qq' });                       // Xanh
  T.ghiTraLoiOn(L, g('r'), { traLoi: 'z', phanTram: 10, cauHoi: 'Qr', chacChan: 'chac' });     // Đỏ, chưa có lỗi
  const kq = T.ketThucLuotOn(L, duLieu, NOW_ON);
  const ngay = T.bayGio(NOW_ON).ngay;
  // p: gộp vào lỗi mở, không tạo dòng mới
  const gp = kq.capNhatLoi.find((x) => x.id === 'lp');
  assert.deepStrictEqual([gp.dong, gp.vGoc, gp.loi.soLanSai, gp.loi.lanSai.length, gp.loi.lanSai[0].cauHoi, gp.loi.cauHoi],
    [false, 3, 2, 1, 'Q mới', 'Q cũ'], 'dòng chính giữ lần đầu, lần sai thêm vào lanSai');
  assert.deepStrictEqual([gp.loi.saiGi, gp.loi.uuTien, gp.loi.ngayLamLai, gp.loi.lanSai[0].mau], ['Sai mới', true, T.congNgay(ngay, 2), 'vang']);
  assert.equal(gp.loi._v, undefined);
  // q: Xanh → đóng cả hai lỗi mở, không đụng lỗi đã đóng
  const dongQ = kq.capNhatLoi.filter((x) => x.dong).map((x) => x.id).sort();
  assert.deepStrictEqual(dongQ, ['lq1', 'lq2']);
  assert.deepStrictEqual(kq.capNhatLoi.filter((x) => x.dong).map((x) => [x.loi.daLamLai, x.loi.dongBoi, x.loi.dongLuc]),
    [[true, 'on', ngay], [true, 'on', ngay]]);
  // r: dòng mới
  assert.deepStrictEqual(kq.cacLoi.map((l) => [l.mucId, l.soLanSai, l.lanSai.length, l.loaiLoi, l.uuTien]), [['r', 1, 0, 'thieu-y', true]]);
});

kt('4.10 Sổ lỗi · làm lại: Xanh đóng lỗi; không Xanh giữ mở, dời ngày; gợi ý tối đa Vàng; lỗi đã đóng thì báo lỗi', () => {
  const ngay = T.bayGio(NOW_ON).ngay;
  const loi = { mucId: 'p', ngayLamLai: '2026-12-01', daLamLai: false, lamLai: [], _v: 4, id: 'lp' };
  const a = T.ketQuaLamLai(loi, { cauHoi: 'Q khác', traLoi: 'đủ ý', phanTram: 90, nguoiCham: 'gemini' }, NOW_ON);
  assert.deepStrictEqual([a.mau, a.dong, a.loi.daLamLai, a.loi.dongBoi, a.loi.dongLuc, a.loi.lamLai.length, a.loi._v, a.loi.id],
    ['xanh', true, true, 'lam-lai', ngay, 1, undefined, undefined]);
  const b = T.ketQuaLamLai(loi, { cauHoi: 'Q', traLoi: 'đủ ý', phanTram: 90, dungGoiY: true }, NOW_ON);
  assert.deepStrictEqual([b.mau, b.dong, b.loi.daLamLai, b.loi.ngayLamLai, b.loi.lamLai[0].nguoiCham], ['vang', false, false, T.congNgay(ngay, 2), 'tu-cham']);
  const c = T.ketQuaLamLai(loi, { cauHoi: 'Q', traLoi: '', xemDapAn: true }, NOW_ON);
  assert.deepStrictEqual([c.mau, c.loi.ngayLamLai, c.loi.lamLai[0].phanTram], ['do', T.congNgay(ngay, 1), null]);
  assert.throws(() => T.ketQuaLamLai(a.loi, { phanTram: 90 }, NOW_ON), /đã đóng/);
});

kt('4.15 Rep · gợi ý độ dài theo trạng thái, rút theo trần, Cạn và hết trần không mở', () => {
  assert.deepStrictEqual(T.goiYDoDaiRep('cao', 240), { moDuoc: true, lyDo: null, doDai: 60, min: 60, max: 60, rutNgan: false, loiKhuyen: null });
  assert.deepStrictEqual([T.goiYDoDaiRep('binh-thuong', 240).doDai, T.goiYDoDaiRep('binh-thuong', 240).max], [45, 50]);
  assert.deepStrictEqual([T.goiYDoDaiRep('yeu', 240).doDai, T.goiYDoDaiRep('yeu', 240).max], [25, 25]);
  const rut = T.goiYDoDaiRep('cao', 30);
  assert.deepStrictEqual([rut.moDuoc, rut.doDai, rut.min, rut.max, rut.rutNgan], [true, 30, 30, 30, true]);
  assert.deepStrictEqual([T.goiYDoDaiRep('yeu', 9).moDuoc, T.goiYDoDaiRep('yeu', 9).lyDo], [false, 'het-tran']);
  assert.deepStrictEqual([T.goiYDoDaiRep('can', 240).moDuoc, T.goiYDoDaiRep('can', 240).lyDo], [false, 'can']);
  assert.equal(T.kiemDoDaiRep('binh-thuong', 50, 240), 50);
  assert.equal(T.kiemDoDaiRep('binh-thuong', undefined, 240), 45);
  assert.throws(() => T.kiemDoDaiRep('binh-thuong', 55, 240), /từ 45 đến 50/);
  assert.throws(() => T.kiemDoDaiRep('cao', 90, 240), /từ 60 đến 60/, 'không xếp sẵn rep 90');
  assert.throws(() => T.goiYDoDaiRep('met', 240), /không hợp lệ/);
});

kt('4.15 Rep · nghỉ: Cao > 75 phút nghỉ dài; Yếu thứ 4, 8 liên tiếp nghỉ dài', () => {
  assert.deepStrictEqual(T.goiYNghiRep('cao', 60, 0), { phut: 25, min: 20, max: 30, dai: false });
  assert.deepStrictEqual(T.goiYNghiRep('cao', 80, 0), { phut: 35, min: 30, max: 45, dai: true });
  assert.deepStrictEqual(T.goiYNghiRep('binh-thuong', 50, 0), { phut: 10, min: 10, max: 15, dai: false });
  assert.equal(T.goiYNghiRep('yeu', 25, 3).phut, 5);
  assert.deepStrictEqual(T.goiYNghiRep('yeu', 25, 4), { phut: 20, min: 15, max: 25, dai: true });
  assert.equal(T.goiYNghiRep('yeu', 25, 8).dai, true);
  const ds = [{ trangThai: 'yeu' }, { trangThai: 'cao' }, { trangThai: 'yeu' }, { trangThai: 'yeu' }];
  assert.equal(T.soRepYeuLienTiep(ds), 2);
});

kt('4.15 Rep · cùng việc, nhắc dở 3 rep, phút học/vượt, điều kiện gia hạn', () => {
  assert.equal(T.khoaViecRep({ monId: 'kt' }), 'mon:kt');
  assert.equal(T.khoaViecRep({ viecKhac: ' Viết  Bài nghiên cứu ' }), T.khoaViecRep({ viecKhac: 'viet bai NGHIEN cuu' }));
  const r = (dat) => ({ soMucTieu: 8, dat });
  assert.equal(T.nhacDo3Rep([r(5), r(7), r(2)]), true);
  assert.equal(T.nhacDo3Rep([r(5), r(8), r(2), r(1)]), false, 'một rep đạt đủ thì không nhắc');
  assert.equal(T.nhacDo3Rep([r(5), r(7)]), false);
  const b = Date.UTC(2026, 11, 20, 1, 0);
  const rep = { batDau: b, ketThucDuKien: b + 60 * 60000, trangThai: 'cao', pha: 'hoc', giaHan: false };
  assert.deepStrictEqual(T.tinhPhutRep(rep, b + 72 * 60000 + 20000), { phutHoc: 72, phutVuot: 12 });
  assert.deepStrictEqual(T.tinhPhutRep(rep, b + 30 * 60000), { phutHoc: 30, phutVuot: 0 });
  assert.equal(T.coTheGiaHanRep(rep, b + 49 * 60000), false);
  assert.equal(T.coTheGiaHanRep(rep, b + 50 * 60000), true);
  assert.equal(T.coTheGiaHanRep(rep, b + 60 * 60000), false, 'hết giờ thì không gia hạn');
  assert.equal(T.coTheGiaHanRep(Object.assign({}, rep, { giaHan: true }), b + 55 * 60000), false, 'một lần');
  assert.equal(T.coTheGiaHanRep(Object.assign({}, rep, { trangThai: 'binh-thuong' }), b + 55 * 60000), false, 'chỉ Cao');
});

console.log('\nĐạt ' + dem + ' kiểm thử.');
