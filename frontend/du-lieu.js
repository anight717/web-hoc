/**
 * Web học — Lớp dữ liệu chung (SPEC.md mục 2, 3, 4). Claude giữ file này.
 * Giao diện (Gemini) chỉ GỌI các hàm trong WebHocDuLieu; không sửa, không tự tính luật học.
 *
 * Nạp sau config.js, thuat-toan.js, api.js:
 *   <script src="du-lieu.js"></script>
 *
 * Cách dùng:
 *   WebHocDuLieu.on('cap-nhat', function (d) { ...vẽ lại tab... });
 *   WebHocDuLieu.taiLai();                       // sau khi vào web
 *   WebHocDuLieu.danhSachMon();                  // đọc
 *   WebHocDuLieu.luuMon({ ten, ngayThi, ... });  // ghi → tự tải lại → phát 'cap-nhat'
 *
 * Sự kiện: 'dang-tai' (bool) · 'cap-nhat' (dữ liệu mới) · 'loi' (WebHocLoi)
 */
(function (goc) {
  'use strict';

  var D = null;          // dữ liệu tải từ máy chủ
  var dangTai = false;
  var nghe = {};

  /* ===================== Sự kiện ===================== */

  function on(ten, fn) {
    (nghe[ten] = nghe[ten] || []).push(fn);
    return function () { off(ten, fn); };
  }
  function off(ten, fn) {
    nghe[ten] = (nghe[ten] || []).filter(function (f) { return f !== fn; });
  }
  function phat(ten, giaTri) {
    (nghe[ten] || []).slice().forEach(function (fn) {
      try { fn(giaTri); } catch (e) { if (goc.console) console.error(e); }
    });
  }

  function TT() { return goc.ThuatToan; }
  function API() { return goc.WebHocAPI; }
  function homNay() { return TT().bayGio().ngay; }
  function canDuLieu() {
    if (!D) throw new Error('Chưa tải dữ liệu: gọi WebHocDuLieu.taiLai() trước.');
    return D;
  }
  function danhSach(loai) {
    var o = canDuLieu()[loai] || {};
    return Object.keys(o).map(function (id) { return Object.assign({ id: id }, o[id]); });
  }

  /* ===================== Tải và ghi ===================== */

  /** Tải toàn bộ dữ liệu từ máy chủ. Trả Promise dữ liệu. */
  function taiLai() {
    dangTai = true;
    phat('dang-tai', true);
    return API().taiDuLieu().then(function (d) {
      D = d;
      dangTai = false;
      phat('dang-tai', false);
      phat('cap-nhat', D);
      return D;
    }, function (loi) {
      dangTai = false;
      phat('dang-tai', false);
      phat('loi', loi);
      throw loi;
    });
  }

  /**
   * Ghi danh sách thao tác (WebHocAPI.ThaoTac) rồi tải lại.
   * Xung đột (XUNG_DOT): tải lại để có bản mới nhất, rồi ném lỗi cho giao diện hỏi người dùng.
   * Trả Promise { ketQua, canhBao }.
   */
  function luu(thaoTac) {
    return API().luuLuot(canDuLieu(), thaoTac).then(function (kq) {
      return taiLai().then(function () { return { ketQua: kq, canhBao: (kq && kq.canhBao) || [] }; });
    }, function (loi) {
      phat('loi', loi);
      if (loi && loi.ma === 'XUNG_DOT') return taiLai().then(function () { throw loi; });
      throw loi;
    });
  }

  /** Lưu kết quả một lượt Học/Ôn (cấu trúc như WebHocAPI.taoThaoTacLuot). */
  function luuKetQuaLuot(kq) {
    return luu(API().taoThaoTacLuot(canDuLieu(), kq));
  }

  /* ===================== Đọc: môn và lịch thi ===================== */

  function boDau(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }
  function maMon(ten) {
    return boDau(ten).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  /** Thông tin tổng hợp một môn. */
  function tomTatMon(mon) {
    var t = homNay();
    var cacMuc = danhSach('muc').filter(function (m) { return m.monId === mon.id; });
    var denHan = TT().danhSachDenHan(cacMuc, mon, t, (D.cauHinh || {}).nganSach);
    var cacR = cacMuc.map(function (m) { return TT().khaNangNho(m, t); }).filter(function (r) { return r !== null; });
    var cauHoc = danhSach('cauHoi').filter(function (c) { return c.monId === mon.id; });
    return Object.assign({}, mon, {
      demNguoc: TT().demNguocThi(mon),
      soNgayDenThi: TT().soNgayDenThi(mon, t),
      soMuc: cacMuc.length,
      soMucChac: cacMuc.filter(function (m) { return m.trangThai === 'chac' || m.trangThai === 'roi-vong'; }).length,
      soDenHan: denHan.homNay.length,
      phutDenHan: denHan.phut,
      soDoiSau: denHan.doiSau.length,
      soCauHoc: cauHoc.length,
      soCauChuaHoc: cauHoc.filter(function (c) { return !c.daHoc; }).length,
      uocConNho: cacR.length ? Math.round(cacR.reduce(function (a, b) { return a + b; }, 0) / cacR.length * 100) : null
    });
  }

  /** Mọi môn kèm tóm tắt; xếp theo ngày thi gần nhất, môn chưa có ngày thi xuống cuối. */
  function danhSachMon() {
    return danhSach('mon').map(tomTatMon).sort(function (a, b) {
      if (!a.ngayThi && !b.ngayThi) return a.ten.localeCompare(b.ten, 'vi');
      if (!a.ngayThi) return 1;
      if (!b.ngayThi) return -1;
      return (a.ngayThi + (a.gioThi || '')) < (b.ngayThi + (b.gioThi || '')) ? -1 : 1;
    });
  }

  function layMon(monId) {
    var m = canDuLieu().mon[monId];
    return m ? tomTatMon(Object.assign({ id: monId }, m)) : null;
  }

  /** Lịch thi cho tab Tổng quát: môn có ngày thi, chưa thi trước, đã thi sau. */
  function lichThi() {
    var ds = danhSachMon().filter(function (m) { return m.ngayThi; });
    return ds.filter(function (m) { return !m.demNguoc.daQua; })
      .concat(ds.filter(function (m) { return m.demNguoc.daQua; }));
  }

  /* ===================== Đọc: mục, câu Học, sổ lỗi ===================== */

  /** Mục ôn của một môn, kèm thongTin (mauHienTai, R, soNgayDenDuoi50, quaHan). */
  function cacMucCuaMon(monId) {
    var t = homNay();
    return danhSach('muc').filter(function (m) { return m.monId === monId; })
      .map(function (m) { return Object.assign(m, { thongTin: TT().thongTinMuc(m, t) }); });
  }

  /** Mục đến hạn hôm nay của một môn: { homNay, doiSau, phut } (đã xếp ưu tiên). */
  function denHanCuaMon(monId) {
    var mon = canDuLieu().mon[monId];
    return TT().danhSachDenHan(cacMucCuaMon(monId), mon && Object.assign({ id: monId }, mon),
      homNay(), (D.cauHinh || {}).nganSach);
  }

  /** Câu Học của một môn; chiChuaHoc = true để lấy câu chưa học xong. */
  function cauHocCuaMon(monId, chiChuaHoc) {
    return danhSach('cauHoi').filter(function (c) {
      return c.monId === monId && (!chiChuaHoc || !c.daHoc);
    });
  }

  /** Lỗi cần làm lại (đến ngày, chưa làm lại); monId không bắt buộc. "Chắc mà sai" lên đầu. */
  function loiCanLamLai(monId) {
    var t = homNay();
    return danhSach('soLoi').filter(function (l) {
      return !l.daLamLai && (!monId || l.monId === monId) && (!l.ngayLamLai || l.ngayLamLai <= t);
    }).sort(function (a, b) {
      if (!!a.uuTien !== !!b.uuTien) return a.uuTien ? -1 : 1;
      return (a.ngayLamLai || '') < (b.ngayLamLai || '') ? -1 : 1;
    });
  }

  /** Toàn bộ sổ lỗi (cả đã làm lại), mới nhất trước. */
  function soLoi(monId) {
    return danhSach('soLoi').filter(function (l) { return !monId || l.monId === monId; })
      .sort(function (a, b) { return (a.ngay || '') < (b.ngay || '') ? 1 : -1; });
  }

  /* ===================== Đọc: rep, nhịp, lịch ===================== */

  /** Giờ tập trung hôm nay so với trần. */
  function tapTrungHomNay() {
    var t = homNay();
    var phut = danhSach('rep').filter(function (r) { return r.ngay === t; })
      .reduce(function (s, r) { return s + (Number(r.phutHoc) || 0); }, 0);
    var tran = (canDuLieu().cauHinh || {}).tran || 240;
    return { phut: phut, tran: tran, conLai: Math.max(0, tran - phut), vuotTran: phut >= tran };
  }

  /** Rep đang mở (chưa đóng) hôm nay, hoặc null. */
  function repDangMo() {
    var t = homNay();
    return danhSach('rep').filter(function (r) { return r.ngay === t && r.pha !== 'xong'; })[0] || null;
  }

  /** Nhịp ôn N ngày gần nhất (mặc định 14), cũ trước: [{ ngay, luot, xanh, vang, do }]. */
  function nhipOn(soNgay) {
    var n = soNgay || 14, t = homNay(), kq = [];
    for (var i = n - 1; i >= 0; i--) {
      var ngay = TT().congNgay(t, -i);
      var x = (canDuLieu().ngay || {})[ngay] || {};
      kq.push({ ngay: ngay, luot: x.luot || 0, xanh: x.xanh || 0, vang: x.vang || 0, do: x.do || 0 });
    }
    return kq;
  }

  /** Lịch [Ôn] 7 ngày tới (như sẽ gửi lên Calendar). */
  function lichOn() {
    return TT().tinhLichMongMuon(canDuLieu());
  }

  function cauHinh() {
    return Object.assign({ nganSach: 60, tran: 240, gioNgung: '22:30', lop: {} }, canDuLieu().cauHinh || {});
  }

  /* ===================== Ghi: môn, cấu hình, câu Học ===================== */

  var HINH_THUC = ['Tự luận', 'Trắc nghiệm', 'Tính toán', 'Kết hợp'];

  /**
   * Thêm hoặc sửa môn. o = { id (khi sửa), ten, ngayThi, gioThi, hinhThuc }
   * Trả Promise { monId }.
   */
  function luuMon(o) {
    var ten = String(o.ten || '').trim();
    if (!ten) return Promise.reject(new Error('Chưa nhập tên môn.'));
    if (o.hinhThuc && HINH_THUC.indexOf(o.hinhThuc) < 0) return Promise.reject(new Error('Hình thức thi không hợp lệ.'));
    if (o.ngayThi && !/^\d{4}-\d{2}-\d{2}$/.test(o.ngayThi)) return Promise.reject(new Error('Ngày thi phải dạng YYYY-MM-DD.'));
    if (o.gioThi && !/^\d{2}:\d{2}$/.test(o.gioThi)) return Promise.reject(new Error('Giờ thi phải dạng HH:MM.'));

    var d = canDuLieu();
    var id = o.id || maMon(ten);
    var cu = d.mon[id];
    if (!o.id && cu) return Promise.reject(new Error('Đã có môn "' + cu.ten + '".'));
    var truong = { ten: ten, ngayThi: o.ngayThi || null, gioThi: o.gioThi || null, hinhThuc: o.hinhThuc || null };
    var tt = cu
      ? API().ThaoTac.update('mon/' + id, truong, cu._v || 0)
      : API().ThaoTac.set('mon/' + id, Object.assign(truong, { nguon: 'tu-them', skill: null, heSo: 1, heSoNgay: null, tiLeNho: null, taoLuc: homNay() }));
    return luu([tt]).then(function () { return { monId: id }; });
  }

  /**
   * Xóa môn VÀ toàn bộ mục ôn, câu Học, sổ lỗi của môn đó.
   * Chỉ gọi sau khi người dùng đã xác nhận trên giao diện (SPEC 5.3).
   */
  function xoaMon(monId) {
    var d = canDuLieu();
    if (!d.mon[monId]) return Promise.reject(new Error('Không có môn này.'));
    var tt = [API().ThaoTac.xoa('mon/' + monId)];
    ['muc', 'cauHoi', 'soLoi', 'kho'].forEach(function (loai) {
      Object.keys(d[loai] || {}).forEach(function (id) {
        if (d[loai][id].monId === monId) tt.push(API().ThaoTac.xoa(loai + '/' + id));
      });
    });
    return luu(tt);
  }

  /** Đếm những gì sẽ mất khi xóa môn (để giao diện hiện trong hộp xác nhận). */
  function demKhiXoaMon(monId) {
    var d = canDuLieu(), kq = {};
    ['muc', 'cauHoi', 'soLoi'].forEach(function (loai) {
      kq[loai] = Object.keys(d[loai] || {}).filter(function (id) { return d[loai][id].monId === monId; }).length;
    });
    return kq;
  }

  /** Sửa cấu hình. phan = { nganSach, tran, gioNgung, lop } (chỉ trường cần đổi). */
  function luuCauHinh(phan) {
    var p = Object.assign({}, phan || {});
    if (p.nganSach !== undefined && !(Number(p.nganSach) > 0)) return Promise.reject(new Error('Ngân sách phải lớn hơn 0.'));
    if (p.tran !== undefined && !(Number(p.tran) > 0)) return Promise.reject(new Error('Trần tập trung phải lớn hơn 0.'));
    if (p.gioNgung !== undefined && !/^\d{2}:\d{2}$/.test(p.gioNgung)) return Promise.reject(new Error('Giờ ngưng phải dạng HH:MM.'));
    if (p.nganSach !== undefined) p.nganSach = Number(p.nganSach);
    if (p.tran !== undefined) p.tran = Number(p.tran);
    return luu([API().ThaoTac.merge('cauHinh', p)]);
  }

  /**
   * Thêm câu Học (câu người dùng cung cấp, hỏi nguyên văn).
   * o = { monId, chuDe, nhom, thuTuNhom, cauHoi, luaChon: [..] (trắc nghiệm), dapAn (chỉ số 0.. hoặc chữ), giaiThich, nguonGoc, nguon }
   */
  function themCauHoc(o) {
    if (!o.monId || !canDuLieu().mon[o.monId]) return Promise.reject(new Error('Chưa chọn môn.'));
    var cau = String(o.cauHoi || '').trim();
    if (!cau) return Promise.reject(new Error('Chưa nhập câu hỏi.'));
    var luaChon = (o.luaChon || []).map(function (s) { return String(s).trim(); }).filter(Boolean);
    var dapAn = o.dapAn;
    if (luaChon.length) {
      dapAn = Number(dapAn);
      if (!(dapAn >= 0 && dapAn < luaChon.length)) return Promise.reject(new Error('Đáp án trắc nghiệm không hợp lệ.'));
    } else if (!String(dapAn || '').trim()) {
      return Promise.reject(new Error('Chưa nhập đáp án.'));
    }
    var id = o.monId + '-q-' + Math.random().toString(36).slice(2, 10);
    return luu([API().ThaoTac.set('cauHoi/' + id, {
      monId: o.monId, chuDe: String(o.chuDe || 'Chung').trim(), nhom: o.nhom || null, thuTuNhom: o.thuTuNhom || null,
      cauHoi: cau, luaChon: luaChon, dapAn: dapAn, giaiThich: o.giaiThich || '', boiCanh: o.boiCanh || null,
      nguonGoc: o.nguonGoc || null, nguon: o.nguon || 'tu-them', lanLam: [], soLam: 0, soDung: 0,
      lanCuoi: null, dungLanCuoi: null, taoLuc: homNay(), daHoc: false, ngayHoc: null, mucId: null
    })]).then(function () { return { cauHoiId: id }; });
  }

  /* ===================== Xuất ===================== */

  goc.WebHocDuLieu = {
    on: on, off: off,
    taiLai: taiLai, dangTai: function () { return dangTai; }, daTai: function () { return !!D; },
    duLieu: function () { return D; },
    luu: luu, luuKetQuaLuot: luuKetQuaLuot,

    danhSachMon: danhSachMon, layMon: layMon, lichThi: lichThi, HINH_THUC: HINH_THUC.slice(),
    cacMucCuaMon: cacMucCuaMon, denHanCuaMon: denHanCuaMon, cauHocCuaMon: cauHocCuaMon,
    loiCanLamLai: loiCanLamLai, soLoi: soLoi,
    tapTrungHomNay: tapTrungHomNay, repDangMo: repDangMo, nhipOn: nhipOn, lichOn: lichOn, cauHinh: cauHinh,

    luuMon: luuMon, xoaMon: xoaMon, demKhiXoaMon: demKhiXoaMon,
    luuCauHinh: luuCauHinh, themCauHoc: themCauHoc
  };
})(typeof window !== 'undefined' ? window : globalThis);
