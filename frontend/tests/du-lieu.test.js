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
  else if (yc.lenh === 'raCauGemini') { raCauDaGoi.push(yc.duLieu); kq = global.raCauGia ? { ok: true, ketQua: global.raCauGia(yc.duLieu) } : { ok: false, loi: 'LOI_GEMINI', thongBao: 'Hết lượt' }; }
  else if (yc.lenh === 'xinGoiY') kq = { ok: true, ketQua: { goiY: 'Nghĩ tới tổng chi tiêu', loai: 'gemini' } };
  else if (yc.lenh === 'chamGemini') kq = global.chamGia ? { ok: true, ketQua: global.chamGia(yc.duLieu) } : { ok: false, loi: 'LOI_GEMINI', thongBao: 'Hết lượt' };
  else if (yc.lenh === 'guiChamLai') { thuChamLai.push(yc.duLieu); kq = { ok: true, ketQua: { id: 'thu-1' } }; }
  else if (yc.lenh === 'soanGiaiThich') kq = { ok: true, ketQua: { giaiThich: '## Câu hỏi\n...', nguon: [], nguoiSoan: 'gemini', soanLuc: 'x' } };
  return { text: async () => JSON.stringify(kq) };
};
const thuChamLai = [];
const raCauDaGoi = [];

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
    await assert.rejects(DL.themCauHoc({ monId: 'lich-su-dang', cauHoi: 'Q?', luaChon: ['A', 'B'], dapAn: 3 }), /không hợp lệ/);
    await assert.rejects(DL.themCauHoc({ monId: 'lich-su-dang', cauHoi: 'Q?', luaChon: ['A'], dapAn: 0 }), /ít nhất 2/);
    // Lựa chọn trống ở giữa: đáp án vẫn trỏ đúng chữ đã chọn.
    const r = await DL.themCauHoc({ monId: 'lich-su-dang', cauHoi: 'Q trống?', luaChon: ['A', '', 'C', 'D'], dapAn: 2 });
    assert.deepEqual([S.cauHoi[r.cauHoiId].luaChon, S.cauHoi[r.cauHoiId].dapAn], [['A', 'C', 'D'], 1]);
    await assert.rejects(DL.themCauHoc({ monId: 'lich-su-dang', cauHoi: 'Q?', luaChon: ['A', '', 'C'], dapAn: 1 }), /lựa chọn trống/);
    delete S.cauHoi[r.cauHoiId]; await DL.taiLai();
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

  await kt('Nhập nhiều câu: cụm đọc hiểu tự đánh số thứ tự; một câu lỗi thì không thêm câu nào', async () => {
    await DL.luuMon({ ten: 'Học thử', hinhThuc: 'Kết hợp' });
    const truoc = Object.keys(S.cauHoi).length;
    await assert.rejects(DL.themNhieuCauHoc([
      { monId: 'hoc-thu', cauHoi: 'A?', dapAn: 'a' }, { monId: 'hoc-thu', cauHoi: 'B?', dapAn: 'b' }, { monId: 'hoc-thu', cauHoi: '', dapAn: 'c' }
    ]), /Câu 3: Chưa nhập câu hỏi/);
    assert.equal(Object.keys(S.cauHoi).length, truoc);
    const doan = 'Đoạn văn chung';
    const r = await DL.themNhieuCauHoc([1, 2, 3].map((i) => ({ monId: 'hoc-thu', chuDe: 'Đọc hiểu', nhom: 'doc-1', boiCanh: doan, cauHoi: 'R' + i + '?', luaChon: ['x', 'y', 'z'], dapAn: 0 })));
    assert.equal(r.cauHoiIds.length, 3);
    assert.deepEqual(r.cauHoiIds.map((id) => S.cauHoi[id].thuTuNhom), [1, 2, 3]);
    assert.deepEqual(DL.cacNhom('hoc-thu'), [{ nhom: 'doc-1', soCau: 3, boiCanh: doan }]);
    assert.deepEqual(DL.cacChuDe('hoc-thu'), ['Đọc hiểu']);
  });

  await kt('Lượt Học đầy đủ: đúng ngay, sai rồi hỏi lại, bỏ có gợi ý nhỏ, gợi ý → tối đa Vàng, chuyển Claude', async () => {
    await DL.themNhieuCauHoc([
      { monId: 'hoc-thu', chuDe: 'C1', cauHoi: 'TL1: AD là gì?', dapAn: 'Tổng cầu' },
      { monId: 'hoc-thu', chuDe: 'C1', cauHoi: 'TL2: GDP là gì?', dapAn: 'Tổng sản phẩm quốc nội' },
      { monId: 'hoc-thu', chuDe: 'C1', cauHoi: 'TL3: CPI là gì?', dapAn: 'Chỉ số giá tiêu dùng' }
    ]);
    const L = DL.batDauLuotHoc('hoc-thu');
    assert.equal(L.tienDo().tong, 6);
    assert.throws(() => DL.batDauLuotHoc('hoc-thu'), /lượt làm dở/);
    assert.deepEqual(DL.luotDangDo().daLam, 0);
    const ket = {};
    let c;
    while ((c = L.cauHienTai()) && c.lan === 1) {
      const q = c.cau.cauHoi;
      if (q === 'R1?') ket.r1 = L.traLoi({ chon: 0, chacChan: 'chac', giay: 20 });
      else if (q === 'R2?') ket.r2 = L.traLoi({ chon: 2, chacChan: 'khong-chac' });
      else if (q === 'R3?') ket.r3 = L.traLoi({ chon: 0, chacChan: 'chac' });
      else if (q.startsWith('TL1')) {
        assert.equal(await L.xinGoiY(), 'Nghĩ tới tổng chi tiêu');
        global.chamGia = (d) => { assert.equal(d.dungGoiY, true); return { phanTram: 90, saiBanChat: false, nguoiCham: 'gemini', nenChuyenClaude: false }; };
        ket.tl1 = L.traLoi({ traLoi: 'tổng cầu', chacChan: 'chac', cham: await L.chamTuLuan('tổng cầu') });
      } else if (q.startsWith('TL2')) ket.tl2 = L.xemDapAn('', null);
      else if (q.startsWith('TL3')) {
        global.chamGia = () => ({ phanTram: 75, saiBanChat: false, nguoiCham: 'gemini', nenChuyenClaude: true, lyDoChuyen: 'kho' });
        ket.tl3 = L.traLoi({ traLoi: 'giá tiêu dùng', chacChan: 'khong-chac', cham: await L.chamTuLuan('giá tiêu dùng') });
      }
    }
    assert.deepEqual([ket.r1.dung, ket.r2.dung, ket.r2.hoiLai, ket.tl1.dung, ket.tl2.hoiLai, ket.tl3.dung], [true, false, true, true, true, true]);
    assert.equal(ket.r2.dapAn, 'x');
    // Hỏi lại đúng một lần: R2 (sai) và TL2 (bỏ → có gợi ý nhỏ), theo thứ tự đã sai.
    const hoiLai = [];
    while ((c = L.cauHienTai())) {
      hoiLai.push([c.cau.cauHoi.slice(0, 3), c.laHoiLai, c.goiYNho]);
      if (c.laTracNghiem) L.traLoi({ chon: 0, chacChan: 'chac' });
      else L.traLoi({ traLoi: 'sai hẳn', tuCham: { phanTram: 10, saiBanChat: false } });
    }
    assert.deepEqual(hoiLai.sort(), [['R2?', true, false], ['TL2', true, true]]);
    const kq = await L.ketThuc();
    assert.deepEqual([kq.soCauXong, kq.soMucMoi], [5, 5]);
    const theoCau = (q) => Object.values(S.cauHoi).find((x) => x.cauHoi.startsWith(q));
    const mauCua = (q) => S.muc[theoCau(q).mucId].mau;
    assert.deepEqual(['R1', 'R2', 'TL1', 'TL3'].map(mauCua), ['xanh', 'do', 'vang', 'vang']);
    assert.deepEqual([theoCau('TL2').daHoc, theoCau('TL2').mucId, theoCau('TL2').lanLam.length, theoCau('R2').soLam, theoCau('R2').soDung], [false, null, 2, 2, 1]);
    assert.equal(S.muc[theoCau('R1').mucId].ngayOnKe, T.congNgay(t, 1));
    assert.equal(S.muc[theoCau('R1').mucId].lichSu[0].hinhThuc, 'hoc');
    assert.equal(Object.values(S.soLoi).filter((l) => l.monId === 'hoc-thu').length, 0, 'Học không ghi sổ lỗi');
    // TL3 nhờ Claude (khó); TL2 lần 2 tự chấm vì Gemini hết lượt → cũng gửi Claude.
    assert.deepEqual(thuChamLai.map((x) => x.lyDo).sort(), ['het-luot-gemini', 'kho']);
    assert.equal(DL.luotDangDo(), null);
  });

  await kt('Dừng sớm: lưu câu đã làm, câu sai chưa hỏi lại giữ chưa học xong, câu chưa làm không đổi', async () => {
    await DL.themNhieuCauHoc([1, 2, 3].map((i) => ({ monId: 'hoc-thu', chuDe: 'C2', cauHoi: 'D' + i + '?', luaChon: ['a', 'b'], dapAn: 1 })));
    const L = DL.batDauLuotHoc('hoc-thu');
    const tl2 = L.cauHienTai();
    assert.ok(tl2.cau.cauHoi.startsWith('TL2'), 'câu học dở đi trước');
    L.traLoi({ traLoi: 'Tổng sản phẩm quốc nội', tuCham: { phanTram: 100, saiBanChat: false } });
    const c2 = L.cauHienTai(); L.traLoi({ chon: 0, chacChan: 'chac' });
    // Mở lại trang: tiếp tục đúng chỗ.
    const L2 = DL.tiepTucLuotHoc();
    assert.deepEqual(L2.tienDo(), { daLam: 2, tong: 4, xong: 1, conLai: 3 });
    const kq = await L2.ketThuc();
    assert.equal(kq.soCauXong, 1);
    const cau2 = S.cauHoi[c2.cau.id];
    assert.deepEqual([cau2.daHoc, cau2.soLam, cau2.mucId], [false, 1, null]);
    const chuaLam = Object.values(S.cauHoi).filter((x) => x.cauHoi[0] === 'D' && x.soLam === 0);
    assert.equal(chuaLam.length, 2);
  });

  await kt('Sửa câu đã học: mục ôn đổi nội dung, giữ màu và lịch; giải thích AI soạn một lần rồi dùng lại', async () => {
    const [id, cau] = Object.entries(S.cauHoi).find(([, x]) => x.cauHoi === 'R1?');
    const g1 = await DL.giaiThichChiTiet(id);
    const soLenh = lenhDaGoi.length;
    const g2 = await DL.giaiThichChiTiet(id);
    assert.equal(g2.giaiThich, g1.giaiThich); assert.equal(lenhDaGoi.length, soLenh, 'không gọi lại máy chủ');
    const mucTruoc = JSON.parse(JSON.stringify(S.muc[cau.mucId]));
    await DL.suaCauHoc(id, { chuDe: 'Đọc hiểu', nhom: 'doc-1', thuTuNhom: 1, boiCanh: 'Đoạn văn chung', cauHoi: 'R1 (sửa)?', luaChon: ['x', 'y', 'z'], dapAn: 1 });
    const muc = S.muc[cau.mucId];
    assert.deepEqual([muc.tieuDe, muc.dapAnGoc, muc.mau, muc.ngayOnKe, muc.cap], ['R1 (sửa)?', 'y', mucTruoc.mau, mucTruoc.ngayOnKe, mucTruoc.cap]);
    assert.equal(S.cauHoi[id].giaiThichAI, null);
  });

  await kt('Xóa câu đã học: đếm trước, xóa kèm mục ôn và sổ lỗi của mục', async () => {
    const [id, cau] = Object.entries(S.cauHoi).find(([, x]) => x.cauHoi === 'R1 (sửa)?');
    S.soLoi['lx'] = { monId: 'hoc-thu', mucId: cau.mucId, ngay: t };
    await DL.taiLai();
    assert.deepEqual(DL.demKhiXoaCauHoc(id), { muc: 1, soLoi: 1 });
    await DL.xoaCauHoc(id);
    assert.equal(S.cauHoi[id], undefined); assert.equal(S.muc[cau.mucId], undefined); assert.equal(S.soLoi['lx'], undefined);
  });

  await kt('Lượt Ôn: chia phần theo chủ đề, Cấp 1 câu gốc, Cấp 2+ Gemini, dự phòng câu gốc, hỏi lại, sổ lỗi kèm hỏi lại', async () => {
    const hq = T.congNgay(t, -1);
    const muc = (o) => Object.assign(T.mucMoi({ monId: 'on-thu', tieuDe: o.tieuDe, dapAnGoc: o.dapAnGoc || 'đáp án', chuDe: o.chuDe }),
      { trangThai: 'dang-on', bac: 1, khoang: 1, lanCuoi: hq, ngayOnKe: t, mau: 'xanh', lichSu: [{ ngay: hq, cauHoi: 'câu cũ ' + o.tieuDe }] }, o.them || {});
    S.mon['on-thu'] = { ten: 'Ôn thử', hinhThuc: 'Tự luận', heSo: 1, _v: 1 };
    S.cauHoi['on-thu-q-goc'] = { monId: 'on-thu', chuDe: 'C1', cauHoi: 'Câu gốc TN?', luaChon: ['p', 'q'], dapAn: 1, daHoc: true, mucId: 'on-thu-m-a', boiCanh: 'Đoạn đọc chung', _v: 1 };
    S.muc['on-thu-m-a'] = muc({ tieuDe: 'Câu gốc TN?', dapAnGoc: 'q', chuDe: 'C1', them: { cauHoiId: 'on-thu-q-goc' } });       // cấp 1 → câu gốc
    S.muc['on-thu-m-b'] = muc({ tieuDe: 'Mục B', chuDe: 'C1', them: { cap: 2, bac: 2 } });                                        // cấp 2 → Gemini
    S.muc['on-thu-m-c'] = muc({ tieuDe: 'Mục C', chuDe: 'C2', them: { mau: 'do' } });                                            // phần C2 có Đỏ → trước
    S.muc['on-thu-m-d'] = muc({ tieuDe: 'Mục D', chuDe: 'C2', them: { cap: 3, bac: 3, khoaNhoLai: true } });                       // cấp 3, không được TN
    await DL.taiLai();
    assert.deepEqual(DL.demOnHomNay('on-thu').nhoLai, 4);
    assert.equal(DL.demOnHomNay('on-thu').tracNghiem, 3, 'mục D (khóa nhớ lại, cấp 3) không được ôn trắc nghiệm');

    const L = DL.batDauLuotOn('on-thu', 'nho-lai');
    assert.deepEqual([L.tienDo().chuDe, L.tienDo().tongPhan], ['C2', 2]);
    global.raCauGia = (d) => ({ cauHoi: 'Gemini hỏi ' + d.tieuDe + ' cấp ' + d.cap });
    global.chamGia = () => ({ phanTram: 20, saiBanChat: false, nguoiCham: 'gemini', nenChuyenClaude: false });
    const daHoi = [];
    let c;
    while ((c = await L.cauHienTai())) {
      daHoi.push([c.muc.tieuDe, c.kieu, c.cau.cap, c.cau.nguon]);
      if (c.muc.tieuDe === 'Mục D' && c.kieu === 'chinh') L.traLoi({ traLoi: 'sai', chacChan: 'chac', cham: await L.chamTuLuan('sai') });
      else L.traLoi({ traLoi: 'đúng', tuCham: { phanTram: 90, saiBanChat: false } });
    }
    assert.deepEqual(daHoi.sort(), [['Mục C', 'chinh', 1, 'cau-goc'], ['Mục D', 'cap1', 1, 'cau-goc'], ['Mục D', 'chinh', 3, 'gemini']].sort());
    assert.equal(raCauDaGoi[raCauDaGoi.length - 1].cauTruoc, 'câu cũ Mục D', 'Gemini nhận câu lượt trước để không lặp');
    const p1 = await L.ketThucPhan();
    assert.deepEqual([p1.soMuc, p1.do, p1.xanh, p1.soLoi, p1.conPhan, p1.phanKe.chuDe], [2, 1, 1, 1, true, 'C1']);
    assert.equal(S.muc['on-thu-m-d'].cap, 2, 'Đỏ cấp 3 + câu Cấp 1 Xanh → cấp 2');
    const loiD = Object.values(S.soLoi).find((l) => l.mucId === 'on-thu-m-d');
    assert.deepEqual([loiD.hoiLai.kieu, loiD.hoiLai.mau, loiD.uuTien], ['cap1', 'xanh', true]);

    // Gemini rà chéo 11/12: lưu xong phần mà tải lại trang → không lưu trùng, tự sang phần kế.
    const banSuaTruoc = S.banSua;
    const lapLai = await L.ketThucPhan();
    assert.equal(lapLai.daLuuTruoc, true); assert.equal(S.banSua, banSuaTruoc, 'không ghi lần hai');
    // Phần 2 — mở lại trang (chưa bấm "Phần kế"), Gemini lỗi → câu gốc dự phòng
    global.raCauGia = null;
    const L2 = DL.tiepTucLuotOn();
    assert.equal(L2.tienDo().chuDe, 'C1', 'tự sang phần kế');
    const ds2 = [];
    while ((c = await L2.cauHienTai())) {
      ds2.push([c.muc.tieuDe, c.kieu, c.cau.nguon]);
      assert.equal(c.boiCanh, c.muc.tieuDe === 'Câu gốc TN?' ? 'Đoạn đọc chung' : null, 'T28: trả đoạn đọc chung của câu gốc');
      if (c.kieu === 'chinh' && c.muc.tieuDe === 'Mục B') L2.xemDapAn('', null);
      else if (c.kieu === 'hoi-lai') {
        // T28: đáp án gốc để tự chấm chỉ mở sau khi Gemini chấm lỗi ở đúng câu này
        assert.throws(() => L2.dapAnGocChoTuCham(), /Gemini chưa chấm/);
        global.chamGia = null;
        await assert.rejects(L2.chamTuLuan('được'));
        assert.deepEqual(L2.dapAnGocChoTuCham(), { dapAnGoc: 'đáp án', nguonGoc: null });
        L2.traLoi({ traLoi: 'được', tuCham: { phanTram: 88, saiBanChat: false } });
      }
      else L2.traLoi({ traLoi: 'được', tuCham: { phanTram: 88, saiBanChat: false } });
    }
    assert.deepEqual(ds2.sort(), [['Câu gốc TN?', 'chinh', 'cau-goc'], ['Mục B', 'chinh', 'cau-goc-du-phong'], ['Mục B', 'hoi-lai', 'cau-goc-du-phong']].sort());
    const p2 = await L2.ketThucPhan();
    assert.equal(p2.conPhan, false);
    assert.equal(L2.sangPhanKe(), false);
    assert.equal(DL.luotDangDo(), null);
    assert.equal(S.muc['on-thu-m-b'].mau, 'do');
    const loiB = Object.values(S.soLoi).find((l) => l.mucId === 'on-thu-m-b');
    assert.deepEqual([loiB.hoiLai.kieu, loiB.hoiLai.mau], ['hoi-lai', 'xanh']);
    assert.equal(S.ngay[t].luot >= 4, true);
  });

  await kt('Lượt Ôn trắc nghiệm: câu gốc có phương án dùng luôn; không có thì Gemini soạn 4 phương án; chấm theo Chắc', async () => {
    // đặt lại để 2 mục đến hạn và được trắc nghiệm
    for (const id of ['on-thu-m-a', 'on-thu-m-b']) S.muc[id] = Object.assign({}, S.muc[id], { ngayOnKe: t, lanCuoi: T.congNgay(t, -2), cap: 1, khoaNhoLai: false, luotTN: 0, mau: 'xanh', bac: 1, khoang: 1, _v: S.muc[id]._v });
    S.muc['on-thu-m-c'].ngayOnKe = T.congNgay(t, 5); S.muc['on-thu-m-d'].ngayOnKe = T.congNgay(t, 5);
    await DL.taiLai();
    global.raCauGia = (d) => { assert.equal(d.cheDo, 'trac-nghiem'); return { cauHoi: 'TN Gemini ' + d.tieuDe, luaChon: ['1', '2', '3', '4'], dapAn: 2 }; };
    const L = DL.batDauLuotOn('on-thu', 'trac-nghiem');
    const thay = {};
    let c;
    while ((c = await L.cauHienTai())) {
      thay[c.muc.tieuDe] = [c.cau.tracNghiem, c.cau.luaChon, c.cau.nguon];
      const r = c.muc.tieuDe === 'Câu gốc TN?' ? L.traLoi({ chon: 1, chacChan: 'chac' }) : L.traLoi({ chon: 2, chacChan: 'khong-chac' });
      if (c.muc.tieuDe === 'Câu gốc TN?') assert.deepEqual([r.mau, r.dapAn], ['xanh', 'q']);
      else assert.deepEqual([r.mau, r.dapAn], ['vang', '3']);
    }
    assert.deepEqual(thay['Câu gốc TN?'], [true, ['p', 'q'], 'cau-goc']);
    assert.deepEqual(thay['Mục B'], [true, ['1', '2', '3', '4'], 'gemini']);
    await L.ketThucPhan(); L.sangPhanKe();
    assert.equal(S.muc['on-thu-m-a'].luotTN, 1);
    assert.equal(S.muc['on-thu-m-a'].lichSu.slice(-1)[0].hinhThuc, 'trac-nghiem');
  });

  await kt('Sổ lỗi (T32): tự điền sai gì / loại lỗi, gộp vào lỗi đang mở, làm lại không đổi mục, đóng khi Xanh', async () => {
    const hq = T.congNgay(t, -1);
    const datDenHan = (them) => { S.muc['loi-thu-m'] = Object.assign({}, S.muc['loi-thu-m'], { ngayOnKe: t, lanCuoi: hq, cap: 2, bac: 2, khoang: 1, mau: 'vang' }, them || {}); };
    S.mon['loi-thu'] = { ten: 'Lỗi thử', hinhThuc: 'Tự luận', heSo: 1, _v: 1 };
    S.cauHoi['loi-thu-c'] = { monId: 'loi-thu', chuDe: 'L', cauHoi: 'Câu gốc lỗi?', luaChon: [], dapAn: 'đáp', daHoc: true, mucId: 'loi-thu-m', boiCanh: 'Đoạn chung', _v: 1 };
    S.muc['loi-thu-m'] = Object.assign(T.mucMoi({ monId: 'loi-thu', tieuDe: 'Câu gốc lỗi?', dapAnGoc: 'đáp', chuDe: 'L', nguonGoc: 'Trích' }),
      { cauHoiId: 'loi-thu-c', trangThai: 'dang-on', lichSu: [{ ngay: hq, cauHoi: 'Câu gốc lỗi?' }], _v: 1 });
    datDenHan();
    await DL.taiLai();
    const choLoi = () => Object.entries(S.soLoi).filter(([, l]) => l.mucId === 'loi-thu-m');

    // Lượt 1: Gemini chấm 30% có ý sai/thiếu → Đỏ; hỏi lại tự chấm
    global.raCauGia = (d) => ({ cauHoi: 'Gemini cấp ' + d.cap + ' #' + raCauDaGoi.length });
    global.chamGia = () => ({ phanTram: 30, saiBanChat: false, nguoiCham: 'gemini', sai: ['Nhầm A với B'], thieu: ['Thiếu C'] });
    let L = DL.batDauLuotOn('loi-thu', 'nho-lai'), c;
    while ((c = await L.cauHienTai())) {
      if (c.kieu === 'chinh') L.traLoi({ traLoi: 'sai', chacChan: 'khong-chac', cham: await L.chamTuLuan('sai') });
      else L.traLoi({ traLoi: 'đúng', tuCham: { phanTram: 90, saiBanChat: false } });
    }
    let p = await L.ketThucPhan(); L.sangPhanKe();
    assert.deepEqual([p.soLoi, p.soLoiDong], [1, 0]);
    let ds = choLoi();
    assert.equal(ds.length, 1);
    const [loiId, l1] = ds[0];
    assert.deepEqual([l1.saiGi, l1.loaiLoi, l1.soLanSai, l1.lanSai.length, l1.uuTien, l1.hoiLai.mau], ['Nhầm A với B; Thiếu C', 'thieu-y', 1, 0, false, 'xanh']);

    // Lượt 2: xem đáp án (Chắc) → gộp vào lỗi đang mở, không tạo dòng mới
    datDenHan(); await DL.taiLai();
    L = DL.batDauLuotOn('loi-thu', 'nho-lai');
    while ((c = await L.cauHienTai())) {
      if (c.kieu === 'chinh') L.xemDapAn('', 'chac'); else L.traLoi({ traLoi: 'đúng', tuCham: { phanTram: 90, saiBanChat: false } });
    }
    p = await L.ketThucPhan(); L.sangPhanKe();
    assert.deepEqual([p.soLoi, p.soLoiDong], [1, 0]);
    ds = choLoi();
    assert.equal(ds.length, 1, 'một lỗi mở mỗi mục');
    const l2 = S.soLoi[loiId];
    assert.deepEqual([l2.soLanSai, l2.lanSai.length, l2.saiGi, l2.loaiLoi, l2.uuTien, l2.ngayLamLai], [2, 1, 'Xem đáp án', 'quen', true, T.congNgay(t, 1)]);

    // Đọc cho tab Sổ lỗi
    const so = DL.soLoiCuaMon('loi-thu');
    assert.deepEqual([so.dangMo.length, so.daDong.length, so.dangMo[0].tenMon, so.dangMo[0].canLamLai, so.dangMo[0].coMuc], [1, 0, 'Lỗi thử', false, true]);
    assert.deepEqual(DL.demLoi('loi-thu'), { dangMo: 1, canLamLai: 0, uuTien: 1, daDong: 0 });

    // Làm lại 1: Gemini soạn khác câu đã sai; xin gợi ý → tối đa Vàng → giữ mở, dời +2 ngày; mục không đổi
    const mucTruoc = JSON.stringify(S.muc['loi-thu-m']);
    const cauSaiCuoi = l2.lanSai[0].cauHoi;
    let LL = DL.batDauLamLai(loiId);
    let cl = await LL.cauHienTai();
    // Mục Đỏ ở cấp 2 đã về cấp 1; làm lại vẫn để Gemini soạn câu khác (không dùng câu gốc đã sai)
    assert.deepEqual([cl.cau.nguon, cl.cau.cap, cl.boiCanh, cl.loi.soLanSai], ['gemini', 1, 'Đoạn chung', 2]);
    assert.equal(raCauDaGoi[raCauDaGoi.length - 1].cauTruoc, cauSaiCuoi, 'Gemini nhận câu đã sai để hỏi khác');
    assert.equal(typeof (await LL.xinGoiY()), 'string');
    global.chamGia = () => ({ phanTram: 95, saiBanChat: false, nguoiCham: 'gemini' });
    let r = await LL.traLoi({ traLoi: 'đủ', cham: await LL.chamTuLuan('đủ') });
    assert.deepEqual([r.mau, r.dong, r.ngayLamLai, r.dapAn], ['vang', false, T.congNgay(t, 2), 'đáp']);
    assert.equal(JSON.stringify(S.muc['loi-thu-m']), mucTruoc, 'làm lại không đổi mục ôn');
    assert.deepEqual([S.soLoi[loiId].daLamLai, S.soLoi[loiId].lamLai.length, S.soLoi[loiId].lamLai[0].dungGoiY], [false, 1, true]);
    assert.equal((await LL.traLoi({ traLoi: 'lần 2', cham: { phanTram: 99 } })).mau, 'vang', 'không ghi hai lần');
    assert.equal(S.soLoi[loiId].lamLai.length, 1);

    // Làm lại 2: Gemini lỗi → câu gốc; chấm lỗi → tự chấm 90 → Xanh → đóng
    global.raCauGia = null; global.chamGia = null;
    LL = DL.batDauLamLai(loiId);
    cl = await LL.cauHienTai();
    assert.deepEqual([cl.cau.nguon, cl.cau.cauHoi], ['cau-goc-du-phong', 'Câu gốc lỗi?']);
    assert.equal(raCauDaGoi[raCauDaGoi.length - 1].cauTruoc, S.soLoi[loiId].lamLai[0].cauHoi, 'đề xuất Gemini T17: gửi câu của lần làm lại gần nhất');
    assert.throws(() => LL.dapAnGocChoTuCham(), /Gemini chưa chấm/);
    await assert.rejects(LL.chamTuLuan('được'));
    assert.deepEqual(LL.dapAnGocChoTuCham(), { dapAnGoc: 'đáp', nguonGoc: 'Trích' });
    r = await LL.traLoi({ traLoi: 'được', tuCham: { phanTram: 90, saiBanChat: false } });
    assert.deepEqual([r.mau, r.dong], ['xanh', true]);
    assert.deepEqual([S.soLoi[loiId].daLamLai, S.soLoi[loiId].dongBoi, S.soLoi[loiId].dongLuc], [true, 'lam-lai', t]);
    assert.equal(JSON.stringify(S.muc['loi-thu-m']), mucTruoc);
    assert.throws(() => DL.batDauLamLai(loiId), /đã đóng/);
    // Gemini rà chéo T32: lỗi kiểm tra đầu hàm trả Promise.reject, không ném đồng bộ
    S.soLoi['loi-thu-tam'] = { mucId: 'loi-thu-m', monId: 'loi-thu', ngay: hq, ngayLamLai: t, daLamLai: false, _v: 1 };
    await DL.taiLai();
    const LX = DL.batDauLamLai('loi-thu-tam');
    const chuaSoan = LX.traLoi({ traLoi: 'x', tuCham: { phanTram: 90 } });
    assert.ok(chuaSoan instanceof Promise); await assert.rejects(chuaSoan, /chưa được soạn/);
    await LX.cauHienTai();
    delete S.soLoi['loi-thu-tam']; await DL.taiLai();
    const daXoa = LX.xemDapAn('');
    assert.ok(daXoa instanceof Promise); await assert.rejects(daXoa, /đã bị xóa/);
    await assert.rejects(LX.cauHienTai(), /đã bị xóa/);
    assert.deepEqual(DL.demLoi('loi-thu'), { dangMo: 0, canLamLai: 0, uuTien: 0, daDong: 1 });

    // Lượt Ôn Xanh lần đầu → đóng lỗi mở của mục (dongBoi "on")
    S.soLoi['loi-thu-mo'] = { mucId: 'loi-thu-m', monId: 'loi-thu', ngay: hq, ngayLamLai: t, daLamLai: false, _v: 1 };
    datDenHan(); await DL.taiLai();
    global.chamGia = () => ({ phanTram: 92, saiBanChat: false, nguoiCham: 'gemini' });
    global.raCauGia = (d) => ({ cauHoi: 'Gemini cấp ' + d.cap });
    L = DL.batDauLuotOn('loi-thu', 'nho-lai');
    while ((c = await L.cauHienTai())) L.traLoi({ traLoi: 'đủ', chacChan: 'chac', cham: await L.chamTuLuan('đủ') });
    p = await L.ketThucPhan(); L.sangPhanKe();
    assert.deepEqual([p.soLoi, p.soLoiDong, S.soLoi['loi-thu-mo'].daLamLai, S.soLoi['loi-thu-mo'].dongBoi], [0, 1, true, 'on']);
    assert.equal(choLoi().length, 2, 'lỗi đã đóng vẫn giữ trong sổ');
  });

  await kt('Giải thích chi tiết mục ôn: soạn một lần rồi dùng lại', async () => {
    const g1 = await DL.giaiThichChiTietMuc('on-thu-m-c');
    const n = lenhDaGoi.length;
    const g2 = await DL.giaiThichChiTietMuc('on-thu-m-c');
    assert.equal(g1.giaiThich, g2.giaiThich); assert.equal(lenhDaGoi.length, n);
    assert.ok(S.muc['on-thu-m-c'].giaiThich.giaiThich);
  });

  console.log('\nĐạt ' + dem + ' kiểm thử. Lệnh đã gọi máy chủ: ' + lenhDaGoi.length);
})().catch((e) => { console.error(e); process.exit(1); });
