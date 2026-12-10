/* Bộ kiểm thử du-lieu.js với máy chủ giả trong bộ nhớ — chạy: node frontend/tests/du-lieu.test.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const kho = {};
global.window = global;
global.localStorage = { getItem: (k) => kho[k] ?? null, setItem: (k, v) => { kho[k] = v; }, removeItem: (k) => { delete kho[k]; } };
global.ThuatToan = require('../thuat-toan.js');
const nap = (f) => eval(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
global.WEBHOC_CONFIG = { mayChu: 'https://may-chu-gia/exec', thoiGianCho: 5000 };
nap('api.js'); nap('du-lieu.js');
const API = global.WebHocAPI, DL = global.WebHocDuLieu, T = global.ThuatToan;
API.datMaBiMat('ma');

// Máy chủ giả: áp thao tác giống DuLieu.gs (kiểm tra _v khi update).
let S = { phienBan: 1, banSua: 0, cauHinh: { nganSach: 60, tran: 240, gioNgung: '22:30', lop: {} },
  mon: {}, muc: {}, cauHoi: {}, kho: {}, soLoi: {}, ngay: {}, lich: {}, rep: {} };
const lenhDaGoi = [];
global.fetch = async (url, o) => {
  const yc = JSON.parse(o.body); lenhDaGoi.push(yc.lenh);
  let kq;
  if (yc.lenh === 'taiDuLieu') kq = { ok: true, ketQua: JSON.parse(JSON.stringify(S)) };
  else if (yc.lenh === 'luuLuot') {
    const xd = yc.duLieu.thaoTac.filter((t) => t.loai === 'update').map((t) => {
      const [l, i] = t.duongDan.split('/'); return ((S[l][i] || {})._v || 0) !== t.vGoc ? t.duongDan : null; }).filter(Boolean);
    if (xd.length) kq = { ok: false, loi: 'XUNG_DOT', thongBao: 'x', kem: xd };
    else {
      yc.duLieu.thaoTac.forEach((t) => {
        if (t.duongDan === 'cauHinh') { S.cauHinh = Object.assign({}, S.cauHinh, t.duLieu); return; }
        const [l, i] = t.duongDan.split(/\/(.*)/);
        if (t.loai === 'xoa') { delete S[l][i]; return; }
        const cu = S[l][i]; const moi = Object.assign({}, t.loai === 'set' ? {} : cu, t.duLieu); moi._v = ((cu && cu._v) || 0) + 1; S[l][i] = moi;
      });
      S.banSua++; kq = { ok: true, ketQua: { banSua: S.banSua, canhBao: [] } };
    }
  }
  return { text: async () => JSON.stringify(kq) };
};

let dem = 0;
async function kt(ten, fn) { await fn(); dem++; console.log('✓ ' + ten); }

(async () => {
  let soLanCapNhat = 0; DL.on('cap-nhat', () => soLanCapNhat++);
  const t = T.bayGio().ngay;

  await kt('Tải dữ liệu và phát cap-nhat', async () => {
    await DL.taiLai(); assert.ok(DL.daTai()); assert.equal(soLanCapNhat, 1);
  });

  await kt('Thêm môn: mã môn bỏ dấu, có ngày giờ thi, trùng tên bị chặn', async () => {
    const r = await DL.luuMon({ ten: 'Kinh tế vĩ mô', ngayThi: T.congNgay(t, 10), gioThi: '07:30', hinhThuc: 'Tự luận' });
    assert.equal(r.monId, 'kinh-te-vi-mo');
    assert.equal(DL.layMon('kinh-te-vi-mo').soNgayDenThi, 10);
    await assert.rejects(DL.luuMon({ ten: 'Kinh tế vĩ mô' }), /Đã có môn/);
    await assert.rejects(DL.luuMon({ ten: 'X', hinhThuc: 'Vấn đáp' }), /Hình thức/);
  });

  await kt('Sửa môn dùng update có phiên bản', async () => {
    await DL.luuMon({ id: 'kinh-te-vi-mo', ten: 'Kinh tế vĩ mô', ngayThi: T.congNgay(t, 5), gioThi: '07:30', hinhThuc: 'Tự luận' });
    assert.equal(S.mon['kinh-te-vi-mo']._v, 2);
  });

  await kt('Lịch thi xếp môn gần thi trước, môn không có ngày thi không nằm trong lịch', async () => {
    await DL.luuMon({ ten: 'Lịch sử Đảng', ngayThi: T.congNgay(t, 3), hinhThuc: 'Trắc nghiệm' });
    await DL.luuMon({ ten: 'Tự chọn' });
    assert.deepEqual(DL.lichThi().map((m) => m.id), ['lich-su-dang', 'kinh-te-vi-mo']);
    assert.equal(DL.danhSachMon().slice(-1)[0].id, 'tu-chon');
  });

  await kt('Thêm câu Học trắc nghiệm và tự luận; kiểm tra đáp án', async () => {
    await DL.themCauHoc({ monId: 'lich-su-dang', chuDe: 'Chương 1', cauHoi: 'Q1?', luaChon: ['A', 'B'], dapAn: 1 });
    await DL.themCauHoc({ monId: 'kinh-te-vi-mo', cauHoi: 'AD là gì?', dapAn: 'Tổng cầu' });
    await assert.rejects(DL.themCauHoc({ monId: 'lich-su-dang', cauHoi: 'Q?', luaChon: ['A'], dapAn: 3 }), /không hợp lệ/);
    assert.equal(DL.cauHocCuaMon('lich-su-dang', true).length, 1);
    assert.equal(DL.layMon('kinh-te-vi-mo').soCauChuaHoc, 1);
  });

  await kt('Lưu kết quả lượt Học → có mục ôn, thống kê ngày, sổ lỗi rỗng', async () => {
    const cau = DL.cauHocCuaMon('kinh-te-vi-mo')[0];
    const ctx = T.boiCanhLuot(DL.duLieu(), 'kinh-te-vi-mo', null);
    const muc = T.taoMucTuCauHoc(cau, { phanTram: 90 }, DL.duLieu().mon['kinh-te-vi-mo'], ctx, '20:00');
    await DL.luuKetQuaLuot({ monId: 'kinh-te-vi-mo', cacMuc: [{ id: 'kt-1', muc, laMoi: true }],
      cacCauHoi: [{ id: cau.id, cauHoi: Object.assign({}, cau, { daHoc: true, mucId: 'kt-1' }) }] });
    assert.equal(DL.cacMucCuaMon('kinh-te-vi-mo')[0].thongTin.mauHienTai, 'xanh');
    assert.equal(DL.nhipOn(14).slice(-1)[0].luot, 1);
    assert.equal(DL.layMon('kinh-te-vi-mo').soCauChuaHoc, 0);
  });

  await kt('Đến hạn theo môn và lỗi cần làm lại', async () => {
    S.muc['kt-1'].ngayOnKe = t; S.muc['kt-1'].lanCuoi = T.congNgay(t, -1);
    S.soLoi['l1'] = { monId: 'kinh-te-vi-mo', tieuDe: 'A', ngay: t, ngayLamLai: t, daLamLai: false, uuTien: false };
    S.soLoi['l2'] = { monId: 'kinh-te-vi-mo', tieuDe: 'B', ngay: t, ngayLamLai: t, daLamLai: false, uuTien: true };
    await DL.taiLai();
    assert.equal(DL.denHanCuaMon('kinh-te-vi-mo').homNay.length, 1);
    assert.equal(DL.layMon('kinh-te-vi-mo').soDenHan, 1);
    assert.deepEqual(DL.loiCanLamLai().map((l) => l.id), ['l2', 'l1']);
  });

  await kt('Xung đột: tải lại rồi ném XUNG_DOT', async () => {
    S.mon['tu-chon']._v = 99;
    await assert.rejects(DL.luuMon({ id: 'tu-chon', ten: 'Tự chọn 2' }), (e) => e.ma === 'XUNG_DOT');
    assert.equal(DL.duLieu().mon['tu-chon']._v, 99);
  });

  await kt('Cấu hình: kiểm tra giá trị, gộp trường', async () => {
    await assert.rejects(DL.luuCauHinh({ gioNgung: '22h' }), /HH:MM/);
    await DL.luuCauHinh({ nganSach: '45' });
    assert.deepEqual([DL.cauHinh().nganSach, DL.cauHinh().tran], [45, 240]);
  });

  await kt('Tập trung hôm nay và rep đang mở', async () => {
    S.rep['r1'] = { ngay: t, phutHoc: 50, pha: 'xong' }; S.rep['r2'] = { ngay: t, pha: 'hoc' };
    await DL.taiLai();
    assert.deepEqual(DL.tapTrungHomNay(), { phut: 50, tran: 240, conLai: 190, vuotTran: false });
    assert.equal(DL.repDangMo().id, 'r2');
  });

  await kt('Xóa môn: đếm trước, xóa kèm mục, câu Học, sổ lỗi', async () => {
    assert.deepEqual(DL.demKhiXoaMon('kinh-te-vi-mo'), { muc: 1, cauHoi: 1, soLoi: 2 });
    await DL.xoaMon('kinh-te-vi-mo');
    assert.equal(S.mon['kinh-te-vi-mo'], undefined);
    assert.equal(Object.keys(S.muc).length + Object.keys(S.soLoi).length, 0);
    assert.equal(Object.keys(S.cauHoi).length, 1);
  });

  console.log('\nĐạt ' + dem + ' kiểm thử. Lệnh đã gọi máy chủ: ' + lenhDaGoi.length);
})().catch((e) => { console.error(e); process.exit(1); });
