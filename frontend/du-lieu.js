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
 * Sự kiện: 'dang-tai' (bool) · 'cap-nhat' (dữ liệu mới) · 'loi' (WebHocLoi) · 'khay' (khay chờ vừa đổi, SPEC 3.5)
 *   'cau-dang-lam' (cauDangLam() mới, hoặc null) · 'doi-mau-cau' ({ ma, loai, mau: 'vang'|'do', ketQua }): Góc hỏi vừa hạ màu
 *   câu đang làm (SPEC 6.2). mau 'do' thì câu đã đóng, ketQua giống kết quả của xemDapAn; tab đang mở câu đó phải vẽ lại.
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
    dangLuu++;
    function xong() { dangLuu--; }
    var hua = API().luuLuot(canDuLieu(), thaoTac).then(function (kq) {
      return taiLai().then(function () { return { ketQua: kq, canhBao: (kq && kq.canhBao) || [] }; });
    }, function (loi) {
      phat('loi', loi);
      if (loi && loi.ma === 'XUNG_DOT') return taiLai().then(function () { throw loi; });
      throw loi;
    });
    hua.then(xong, xong);
    return hua;
  }

  /** Lưu kết quả một lượt Học/Ôn (cấu trúc như WebHocAPI.taoThaoTacLuot). */
  function luuKetQuaLuot(kq) {
    function ghi() { return luu(API().taoThaoTacLuot(canDuLieu(), kq)); }
    // Kết quả bàn đang ghi dở: chờ xong để số đếm trong ngày không bị ghi đè.
    return dangApBan ? dangApBan.then(ghi, ghi) : ghi();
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

  /** Đồng hồ (mili giây). Chỉ bộ kiểm thử được đặt lại qua _datDongHo. */
  var dongHo = function () { return Date.now(); };

  /** Giờ tập trung hôm nay so với trần (chỉ tính rep đã đóng). */
  function tapTrungHomNay() {
    var t = TT().bayGio(dongHo()).ngay;
    var phut = danhSach('rep').filter(function (r) { return r.ngay === t; })
      .reduce(function (s, r) { return s + (Number(r.phutHoc) || 0); }, 0);
    var tran = (canDuLieu().cauHinh || {}).tran || 240;
    return { phut: phut, tran: tran, conLai: Math.max(0, tran - phut), vuotTran: phut >= tran };
  }

  /** Rep chưa xong (đang học, vượt giờ hoặc đang nghỉ) — mới nhất, kể cả của ngày trước — hoặc null. */
  function repDangMo() {
    return danhSach('rep').filter(function (r) { return r.pha !== 'xong'; })
      .sort(function (a, b) { return (b.batDau || 0) - (a.batDau || 0); })[0] || null;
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

  /* ===================== Câu Học: thêm, sửa, xóa ===================== */

  function sinhId(tienTo, loai) {
    return tienTo + '-' + loai + '-' + Math.random().toString(36).slice(2, 10);
  }

  /**
   * Kiểm tra và chuẩn hóa một câu Học. Trả { cau } hoặc { loi }.
   * o = { monId, chuDe, nhom, thuTuNhom, cauHoi, luaChon: [..] (trắc nghiệm, ≥ 2), dapAn (trắc nghiệm: chỉ số 0..;
   *       tự luận: chữ), giaiThich, boiCanh (đoạn đọc chung của nhóm), nguonGoc, nguon }
   */
  function chuanHoaCauHoc(o) {
    if (!o || !o.monId || !canDuLieu().mon[o.monId]) return { loi: 'Chưa chọn môn.' };
    var cau = String(o.cauHoi || '').trim();
    if (!cau) return { loi: 'Chưa nhập câu hỏi.' };
    // Lựa chọn trống bị bỏ; chỉ số đáp án tính theo danh sách GỐC rồi đổi sang danh sách đã bỏ ô trống.
    var goc = (o.luaChon || []).map(function (x) { return String(x === null || x === undefined ? '' : x).trim(); });
    var luaChon = goc.filter(Boolean);
    var dapAn = o.dapAn;
    if (luaChon.length === 1) return { loi: 'Trắc nghiệm cần ít nhất 2 lựa chọn.' };
    if (luaChon.length) {
      if (dapAn === '' || dapAn === null || dapAn === undefined) return { loi: 'Chưa chọn đáp án đúng.' };
      dapAn = Number(dapAn);
      if (!(dapAn >= 0 && dapAn < goc.length && Math.floor(dapAn) === dapAn)) return { loi: 'Đáp án trắc nghiệm không hợp lệ.' };
      if (!goc[dapAn]) return { loi: 'Đáp án đúng đang là một lựa chọn trống.' };
      dapAn = goc.slice(0, dapAn).filter(Boolean).length;
    } else {
      dapAn = String(dapAn || '').trim();
      if (!dapAn) return { loi: 'Chưa nhập đáp án.' };
    }
    var nhom = o.nhom ? String(o.nhom).trim() : null;
    var thuTu = o.thuTuNhom === undefined || o.thuTuNhom === null || o.thuTuNhom === '' ? null : Number(o.thuTuNhom);
    if (thuTu !== null && !(thuTu >= 0)) return { loi: 'Thứ tự trong nhóm phải là số.' };
    return { cau: {
      monId: o.monId, chuDe: String(o.chuDe || '').trim() || 'Chung', nhom: nhom || null, thuTuNhom: thuTu,
      cauHoi: cau, luaChon: luaChon, dapAn: dapAn, giaiThich: String(o.giaiThich || '').trim(),
      boiCanh: o.boiCanh ? String(o.boiCanh).trim() : null, nguonGoc: o.nguonGoc ? String(o.nguonGoc).trim() : null,
      nguon: o.nguon || 'tu-them'
    } };
  }

  function cauHocMoi(c) {
    return Object.assign(c, {
      lanLam: [], soLam: 0, soDung: 0, lanCuoi: null, dungLanCuoi: null, taoLuc: homNay(),
      daHoc: false, ngayHoc: null, mucId: null, giaiThichAI: null
    });
  }

  /** Thêm một câu Học. Trả Promise { cauHoiId }. */
  function themCauHoc(o) {
    var r = chuanHoaCauHoc(o);
    if (r.loi) return Promise.reject(new Error(r.loi));
    var id = sinhId(o.monId, 'q');
    return luu([API().ThaoTac.set('cauHoi/' + id, cauHocMoi(r.cau))]).then(function () { return { cauHoiId: id }; });
  }

  /**
   * Thêm nhiều câu Học một lần (một lần ghi). Câu cùng nhom mà chưa có thuTuNhom được đánh số theo thứ tự nhập.
   * Câu nào lỗi thì không thêm câu nào, báo lỗi kèm số thứ tự câu (từ 1). Trả Promise { cauHoiIds }.
   */
  function themNhieuCauHoc(ds) {
    if (!Array.isArray(ds) || !ds.length) return Promise.reject(new Error('Chưa có câu nào.'));
    var demNhom = {}, tt = [], ids = [];
    for (var i = 0; i < ds.length; i++) {
      var o = Object.assign({}, ds[i]);
      if (o.nhom && (o.thuTuNhom === undefined || o.thuTuNhom === null || o.thuTuNhom === '')) {
        demNhom[o.nhom] = (demNhom[o.nhom] || 0) + 1;
        o.thuTuNhom = demNhom[o.nhom];
      }
      var r = chuanHoaCauHoc(o);
      if (r.loi) return Promise.reject(new Error('Câu ' + (i + 1) + ': ' + r.loi));
      var id = sinhId(o.monId, 'q');
      ids.push(id);
      tt.push(API().ThaoTac.set('cauHoi/' + id, cauHocMoi(r.cau)));
    }
    return luu(tt).then(function () { return { cauHoiIds: ids }; });
  }

  /* ===================== Thư viện 02 và khay chờ (3.3, 3.5) ===================== */

  var KH = null;             // câu trong khay, theo thứ tự file nguồn; null khi chưa tải
  var dangNhap = false;      // đang tách file hoặc tìm đáp án: mỗi lúc một việc
  var CAU_MOI_LUOT_TIM = 8;  // khớp KHAY.cauMoiLuot trên máy chủ

  /** Mã câu Học của một câu trong khay: cố định, nên duyệt hai lần vẫn chỉ có một câu. */
  function idCauTuKhay(c) { return c.monId + '-q-' + c.id; }

  function taiKhay() {
    return API().khayDoc().then(function (r) { KH = r.cau; phat('khay', KH.length); return KH; });
  }

  function coDapAn(c) { return c.dapAn !== null && c.dapAn !== undefined && String(c.dapAn).trim() !== ''; }

  /**
   * Câu đang chờ duyệt, đã bỏ câu vừa vào Học. monId không bắt buộc. Trả mảng câu trong khay, kèm:
   *   trangThai: "san-sang" (có đáp án) · "thieu" (chưa tìm) · "khong-thay" (đã tìm trong kho, không thấy)
   *   cauGiong: { id, cauHoi } câu gần giống đã có trên web, hoặc null.
   */
  function dsKhay(monId) {
    var web = canDuLieu().cauHoi || {};
    return (KH || []).filter(function (c) { return (!monId || c.monId === monId) && !web[idCauTuKhay(c)]; }).map(function (c) {
      var g = c.giong && web[c.giong];
      return Object.assign({}, c, {
        trangThai: coDapAn(c) ? 'san-sang' : (c.timDapAn === 'khong-thay' ? 'khong-thay' : 'thieu'),
        cauGiong: g ? { id: c.giong, cauHoi: g.cauHoi } : null
      });
    });
  }

  /**
   * Cây thư mục 02 để duyệt. Trả Promise { mucs, cat }; mỗi file thêm:
   *   cachDoc: "soan-san" (.json, không tốn lượt Gemini) · "tach" (Gemini tách câu) · "chua-doc" (loại file khác)
   *   canChep: ảnh hoặc PDF, Gemini chép chữ từng trang rồi mới tách (SPEC 3.6)
   *   soDaNhap, soTrongKhay; monGoiY: môn trên web trùng tên thư mục môn, hoặc null.
   */
  function thuVien() {
    return Promise.all([API().thuVienLietKe(), KH ? KH : taiKhay()]).then(function (r) {
      var web = canDuLieu().cauHoi || {}, daNhap = {}, trongKhay = {};
      Object.keys(web).forEach(function (id) {
        var n = web[id].nguonNhap;
        if (n && n.fileId) daNhap[n.fileId] = (daNhap[n.fileId] || 0) + 1;
      });
      dsKhay().forEach(function (c) { trongKhay[c.nguonNhap.fileId] = (trongKhay[c.nguonNhap.fileId] || 0) + 1; });
      return { cat: r[0].cat, mucs: r[0].mucs.map(function (m) {
        var mon = maMon(m.duongDan[0] || m.ten), them = { monGoiY: canDuLieu().mon[mon] ? mon : null };
        if (m.loai === 'file') {
          them.cachDoc = /\.json$/i.test(m.ten) ? 'soan-san'
            : /\.(docx|pptx|pdf|md|markdown|txt|csv|tsv)$/i.test(m.ten) || /^text\/|^image\/(jpeg|png|webp|heic|heif)$|google-apps\.(document|presentation)$/.test(m.mimeType || '') ? 'tach' : 'chua-doc';
          them.canChep = them.cachDoc === 'tach' && (/\.pdf$/i.test(m.ten) || /^image\//.test(m.mimeType || ''));
          them.soDaNhap = daNhap[m.id] || 0;
          them.soTrongKhay = trongKhay[m.id] || 0;
        }
        return Object.assign({}, m, them);
      }) };
    });
  }

  /** Một việc dài mỗi lúc. Xong hay lỗi đều tải lại khay, vì máy chủ có thể đã ghi trước khi mất mạng. */
  function chayNhap(viec) {
    if (dangNhap) return Promise.reject(new Error('Đang xử lý một file khác, chờ xong đã.'));
    dangNhap = true;
    function xong() { dangNhap = false; }
    var hua = Promise.resolve().then(viec).then(function (kq) {
      return taiKhay().then(function () { return kq; }, function () { return kq; });
    }, function (loi) {
      function nem() { throw loi; }
      return taiKhay().then(nem, nem);
    });
    hua.then(xong, xong);
    return hua;
  }

  /* ----- Tách câu từ một file (3.5, 3.6) ----- */

  var TRANG_MOI_LAN = 50;    // khớp KHAY.trangMoiLan trên máy chủ

  function loiNhap(ma, thongBao) { var e = new Error(thongBao); e.ma = ma; e.thongBao = thongBao; return e; }

  /**
   * Đưa câu hỏi của một file vào khay. File dài làm từng phần; ảnh và PDF thì chép chữ trước, tối đa 50 trang mỗi lần.
   * tienDo(daXong, tong, { buoc: "chep" | "tach", donVi: "trang" | "dòng" }) không bắt buộc.
   * khoang: { tuTrang, denTrang } cho PDF, không bắt buộc; bỏ trống thì đọc từ trang 1.
   * Trả Promise { them, boTrung, loi, dongDo, trang, tam }:
   *   loi: lỗi ở giữa chừng, các phần đã xong vẫn giữ. Hai mã không phải lỗi máy: "CON_TRANG" (file còn trang chưa đọc), "TRANG_HONG" (có trang không chép được).
   *   dongDo: chỗ dừng. Giao diện không đọc bên trong, chỉ gọi lại với tuDong = dongDo để làm tiếp.
   *   trang: null | { tu, den, tongTrang, hong: [số trang] }. tam: file tạm còn giữ trên máy chủ (gọi boTam khi không đọc tiếp).
   */
  function tachFile(fileId, monId, tienDo, tuDong, khoang) {
    return chayNhap(function () { return tachMotFile(fileId, monId, tienDo, tuDong, khoang); });
  }

  function tachMotFile(fileId, monId, tienDo, tuDong, khoang) {
    var kq = { them: 0, boTrung: 0, loi: null, dongDo: null, trang: null, tam: false }, coXong = false, daChep = false, laTrang = !!(tuDong && typeof tuDong === 'object');
    var d = tuDong && typeof tuDong === 'object' ? tuDong : { dong: tuDong || 0, tuTrang: (khoang || {}).tuTrang || 1, denTrang: (khoang || {}).denTrang || null };
    var pham = { tuTrang: d.tuTrang, denTrang: d.denTrang, noiTiep: !d.denTrang }, thuLai = !!d.thuLai, moiBam = !tuDong;   // moiBam: bấm tách từ đầu thì thử lại cả các trang từng chép hỏng
    function dung(loi, dong) {
      if (!coXong) throw loi;
      kq.loi = loi; kq.dongDo = !laTrang ? dong : { dong: dong, tuTrang: pham.tuTrang, denTrang: pham.denTrang, thuLai: thuLai };
      return kq;
    }
    function chep() {
      return API().khayChepChu({ fileId: fileId, tuTrang: pham.tuTrang, denTrang: pham.denTrang, thuLai: thuLai }).then(function (r) {
        coXong = laTrang = true; thuLai = false;
        if (tienDo) tienDo(r.daXong, r.tong, { buoc: 'chep', donVi: 'trang' });
        if (!r.xong) return chep();
        daChep = true;
        return tach(0);
      }, function (loi) { return dung(loi, 0); });
    }
    function tach(tu) {
      return API().khayTachCau({ fileId: fileId, monId: monId, tu: tu, tuTrang: pham.tuTrang, denTrang: pham.denTrang, noiTiep: pham.noiTiep, thuLai: moiBam && !daChep && !tu }).then(function (r) {
        coXong = true;
        kq.them += r.them; kq.boTrung += r.boTrung; kq.tam = !!r.tam;
        if (r.trang) laTrang = true;
        if (tienDo) tienDo(r.tiep === null ? r.tongDong : r.tiep, r.tongDong, { buoc: 'tach', donVi: 'dòng' });
        return r.tiep === null ? xong(r.trang) : tach(r.tiep);
      }, function (loi) {
        if (loi && loi.ma === 'CAN_CHEP_CHU' && !daChep) { thuLai = thuLai || moiBam; return chep(); }
        return dung(loi, tu);
      });
    }
    function xong(t) {
      if (t) {
        kq.trang = { tu: t.tu, den: t.den, tongTrang: t.tongTrang, hong: t.hong };
        var baoHong = t.hong.length ? 'Không chép được chữ ở trang ' + t.hong.join(', ') + ', xem bản gốc để nhập tay câu ở các trang này. ' : '';
        if (t.tiep && pham.noiTiep) {
          kq.loi = loiNhap('CON_TRANG', baoHong + 'Mới đọc trang ' + t.tu + '–' + t.den + ' trong ' + t.tongTrang + ' trang của file.');
          kq.dongDo = { dong: 0, tuTrang: t.tiep, denTrang: null };
        } else if (baoHong) {
          kq.loi = loiNhap('TRANG_HONG', baoHong.trim());
          kq.dongDo = { dong: 0, tuTrang: t.tu, denTrang: t.den, thuLai: true };
        }
        if (kq.loi || t.tiep) return kq;
      }
      if (!kq.tam) return kq;
      // Đã lấy hết câu: dọn file tạm. Không dọn được thì máy chủ tự dọn sau 7 ngày.
      return API().khayXoaTam(fileId).then(function () { kq.tam = false; return kq; }, function () { return kq; });
    }
    return thuLai ? chep() : tach(d.dong || 0);
  }

  /** Người dùng không đọc tiếp file tạm nữa: chuyển nó vào thùng rác Drive. */
  function boTam(fileId) { return API().khayXoaTam(fileId); }

  /* ----- Tải file từ máy (3.6) ----- */

  var MB = 1024 * 1024, TAI_LEN_TOI_DA = 15 * MB, CHU_TOI_DA = 2 * MB, ANH_GOC_TOI_DA = 60 * MB, FILE_MOI_LAN = 20;
  var ANH_CANH_NGAN = 1800, ANH_DIEN_TICH = 12e6, ANH_CHAT_LUONG = 0.8;

  /**
   * Xem trước các file người dùng chọn, không gửi gì. files: FileList hoặc mảng File.
   * Trả [{ file, ten, loai: "anh" | "pdf" | "van-ban" | "soan-san" | null, kichThuoc, loi: null | chữ }]. File ẩn của máy (tên bắt đầu bằng dấu chấm) bị bỏ qua.
   */
  function xemFile(files) {
    var dem = 0;
    return Array.prototype.filter.call(files || [], function (f) { return f && f.name && f.name.charAt(0) !== '.'; }).map(function (f) {
      var duoi = (/\.([a-z0-9]+)$/i.exec(f.name) || ['', ''])[1].toLowerCase(), loi = null;
      var loai = /^(jpe?g|png|webp|heic|heif)$/.test(duoi) || (!duoi && /^image\//.test(f.type || '')) ? 'anh' : duoi === 'pdf' ? 'pdf'
        : duoi === 'json' ? 'soan-san' : /^(docx|pptx|txt|md|csv|tsv)$/.test(duoi) ? 'van-ban' : null;
      var nho = duoi === 'json' || /^(txt|md|csv|tsv)$/.test(duoi), toiDa = loai === 'anh' ? ANH_GOC_TOI_DA : nho ? CHU_TOI_DA : TAI_LEN_TOI_DA;
      if (duoi === 'doc' || duoi === 'ppt') loi = 'Loại .' + duoi + ' đời cũ chưa đọc được. Lưu lại thành .' + duoi + 'x hoặc PDF.';
      else if (!loai) loi = 'Web không nhận loại file này.';
      else if (!f.size) loi = 'File trống.';
      else if (f.size > toiDa) loi = 'File lớn hơn ' + toiDa / MB + ' MB.' + (loai === 'anh' || nho ? '' : ' Bỏ vào thư mục 02 bằng ứng dụng Drive.');
      else if (++dem > FILE_MOI_LAN) loi = 'Mỗi lần tối đa ' + FILE_MOI_LAN + ' file.';
      return { file: f, ten: f.name, loai: loai, kichThuoc: f.size, loi: loi };
    });
  }

  /** Ảnh → JPG đúng chiều, đủ nét để đọc chữ. Trả Promise { bytes, rong, cao }. */
  function thuNhoAnhThat(file) {
    return new Promise(function (duoc, hong) {
      var url = URL.createObjectURL(file), anh = new Image();
      function loi() { URL.revokeObjectURL(url); hong(loiNhap('ANH_HONG', 'Trình duyệt không mở được ảnh "' + file.name + '". Lưu lại thành JPG rồi thử lại.')); }
      anh.onerror = loi;
      anh.onload = function () {
        var w = anh.naturalWidth, h = anh.naturalHeight;
        if (!w || !h) return loi();
        var tiLe = Math.min(1, ANH_CANH_NGAN / Math.min(w, h), Math.sqrt(ANH_DIEN_TICH / (w * h)));
        var khung = document.createElement('canvas');
        khung.width = Math.max(1, Math.round(w * tiLe)); khung.height = Math.max(1, Math.round(h * tiLe));
        var but = khung.getContext('2d');
        but.fillStyle = '#fff'; but.fillRect(0, 0, khung.width, khung.height);   // JPG không có nền trong suốt
        but.drawImage(anh, 0, 0, khung.width, khung.height);
        URL.revokeObjectURL(url);
        khung.toBlob(function (b) {
          if (!b) return loi();
          var rong = khung.width, cao = khung.height;
          khung.width = khung.height = 0;   // Safari giữ bộ nhớ của khung cũ, nhiều ảnh thì hết chỗ
          b.arrayBuffer().then(function (x) { duoc({ bytes: new Uint8Array(x), rong: rong, cao: cao }); }, hong);
        }, 'image/jpeg', ANH_CHAT_LUONG);
      };
      anh.src = url;
    });
  }
  var thuNhoAnh = thuNhoAnhThat;

  /** Gộp các ảnh JPG thành một PDF, mỗi ảnh một trang rộng bằng khổ A4. */
  function gopAnhPdf(cacAnh) {
    var phan = [], dai = 0, viTri = [];
    function ghi(x) { var b = typeof x === 'string' ? Uint8Array.from(x, function (c) { return c.charCodeAt(0); }) : x; phan.push(b); dai += b.length; }
    function doi(so, chu) { viTri[so] = dai; ghi(so + ' 0 obj\n' + chu); }
    ghi('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
    doi(1, '<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    doi(2, '<< /Type /Pages /Count ' + cacAnh.length + ' /Kids [' + cacAnh.map(function (_, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>\nendobj\n');
    cacAnh.forEach(function (a, i) {
      var so = 3 + i * 3, w = 595, h = Math.round(595 * a.cao / a.rong), ve = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /A Do Q';
      doi(so, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /A ' + (so + 2) + ' 0 R >> >> /Contents ' + (so + 1) + ' 0 R >>\nendobj\n');
      doi(so + 1, '<< /Length ' + ve.length + ' >>\nstream\n' + ve + '\nendstream\nendobj\n');
      doi(so + 2, '<< /Type /XObject /Subtype /Image /Width ' + a.rong + ' /Height ' + a.cao + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + a.bytes.length + ' >>\nstream\n');
      ghi(a.bytes); ghi('\nendstream\nendobj\n');
    });
    var bang = dai, tong = 3 + cacAnh.length * 3;
    ghi('xref\n0 ' + tong + '\n0000000000 65535 f \n');
    for (var n = 1; n < tong; n++) ghi(('0000000000' + viTri[n]).slice(-10) + ' 00000 n \n');
    ghi('trailer\n<< /Size ' + tong + ' /Root 1 0 R >>\nstartxref\n' + bang + '\n%%EOF\n');
    var kq = new Uint8Array(dai), o = 0;
    phan.forEach(function (b) { kq.set(b, o); o += b.length; });
    return kq;
  }

  function maHoa64(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(s);
  }

  /** Một tài liệu { ten, files } → Promise { ten, bytes }. Nhiều file chỉ được là ảnh; mỗi ảnh một trang theo đúng thứ tự. */
  function dongGoi(tl) {
    var xem = xemFile(tl.files), hong = xem.filter(function (x) { return x.loi; })[0];
    if (!xem.length) return Promise.reject(loiNhap('THIEU_DU_LIEU', 'Chưa chọn file nào.'));
    if (hong) return Promise.reject(loiNhap('SAI_DINH_DANG', hong.ten + ': ' + hong.loi));
    var laAnh = xem[0].loai === 'anh';
    if (xem.length > 1 && xem.some(function (x) { return x.loai !== 'anh'; })) return Promise.reject(loiNhap('SAI_DINH_DANG', 'Chỉ gộp được các ảnh thành một tài liệu.'));
    var ten = String(tl.ten || '').trim() || (xem.length > 1 ? 'Ảnh chụp ' + homNay() : xem[0].ten);
    function voiDuoi(duoi) { return ten.replace(/\.(jpe?g|png|webp|heic|heif|pdf|docx|pptx|txt|md|csv|tsv|json)$/i, '') + '.' + duoi; }
    if (!laAnh) {
      return xem[0].file.arrayBuffer().then(function (b) { return { ten: voiDuoi(/\.([a-z0-9]+)$/i.exec(xem[0].ten)[1].toLowerCase()), bytes: new Uint8Array(b) }; },
        function () { throw loiNhap('KHONG_DOC_DUOC', 'Không đọc được file "' + xem[0].ten + '" trên máy. Nếu file nằm trên iCloud, tải về máy rồi thử lại.'); });
    }
    var anh = [];
    // Lần lượt từng ảnh, để iPad không phải giữ nhiều ảnh gốc trong bộ nhớ cùng lúc.
    return xem.reduce(function (truoc, x) {
      return truoc.then(function () { return thuNhoAnh(x.file); }).then(function (a) { anh.push(a); });
    }, Promise.resolve()).then(function () {
      return anh.length === 1 ? { ten: voiDuoi('jpg'), bytes: anh[0].bytes } : { ten: voiDuoi('pdf'), bytes: gopAnhPdf(anh) };
    });
  }

  /** Lỗi khiến các tài liệu sau cũng hỏng theo: dừng cả lượt. */
  var LOI_DUNG_HET = ['HET_LUOT', 'MAT_KET_NOI', 'SAI_MA', 'CHUA_CAU_HINH', 'KHAY_DAY', 'KHONG_THAY_THU_MUC', 'THIEU_CAI_DAT'];

  /**
   * Tải các tài liệu lên rồi lấy câu hỏi vào khay, lần lượt từng tài liệu. Một tài liệu hỏng không chặn tài liệu khác.
   * o: { monId, cach: "02" (lưu vào thư mục 02) | "tam" (chỉ nhập vào web), chiLuu (chỉ lưu vào 02, chưa tách câu),
   *      taiLieu: [{ ten (không bắt buộc), files: [File] (nhiều ảnh = nhiều trang), tuTrang, denTrang }] }
   * tienDo({ so (từ 1), tongSo, ten, buoc: "chuan-bi" | "tai-len" | "chep" | "tach", daXong, tong, donVi }) không bắt buộc.
   * Trả Promise { ketQua: [{ so, ten, fileId, daCo, them, boTrung, loi, dongDo, trang, tam }], chuaLam: [số thứ tự tài liệu chưa làm] }.
   *   fileId null: chưa tải lên được, gọi lại taiLen. Có fileId và loi: gọi tachFile(fileId, monId, tienDo, dongDo) để làm tiếp.
   *   daCo: máy chủ đã có file cùng nội dung nên dùng lại, không tạo bản thứ hai.
   */
  function taiLen(o, tienDo) {
    o = o || {};
    var ds = o.taiLieu || [];
    if (!canDuLieu().mon[o.monId]) return Promise.reject(loiNhap('THIEU_DU_LIEU', 'Chưa chọn môn.'));
    if (!ds.length) return Promise.reject(loiNhap('THIEU_DU_LIEU', 'Chưa chọn file nào.'));
    if (o.chiLuu && o.cach !== '02') return Promise.reject(loiNhap('THIEU_DU_LIEU', 'Chỉ lưu thì phải lưu vào thư mục 02.'));
    return chayNhap(function () {
      var kq = { ketQua: [], chuaLam: [] };
      function lam(i) {
        if (i >= ds.length) return kq;
        var r = { so: i + 1, ten: ds[i].ten || (ds[i].files && ds[i].files[0] || {}).name || '', fileId: null, daCo: false, them: 0, boTrung: 0, loi: null, dongDo: null, trang: null, tam: false };
        kq.ketQua.push(r);
        function bao(buoc, them) { if (tienDo) tienDo(Object.assign({ so: i + 1, tongSo: ds.length, ten: r.ten, buoc: buoc }, them)); }
        bao('chuan-bi');
        return dongGoi(ds[i]).then(function (goi) {
          r.ten = goi.ten;
          if (goi.bytes.length > TAI_LEN_TOI_DA) throw loiNhap('QUA_DAI', 'Các ảnh gộp lại lớn hơn 15 MB. Chia thành nhiều tài liệu ít ảnh hơn.');
          bao('tai-len');
          return API().khayTaiLen({ monId: o.monId, cach: o.cach, ten: goi.ten, noiDung: maHoa64(goi.bytes) });
        }).then(function (t) {
          r.fileId = t.fileId; r.ten = t.ten; r.daCo = t.daCo; r.tam = t.tam;
          if (o.chiLuu) return;
          return tachMotFile(t.fileId, o.monId, function (daXong, tong, v) { bao(v.buoc, { daXong: daXong, tong: tong, donVi: v.donVi }); }, 0, ds[i]).then(function (k) { Object.assign(r, k); });
        }).catch(function (loi) {
          r.loi = loi;
          if (r.fileId) r.dongDo = { dong: 0, tuTrang: ds[i].tuTrang || 1, denTrang: ds[i].denTrang || null };
        }).then(function () {
          if (r.loi && LOI_DUNG_HET.indexOf(r.loi.ma) >= 0) {
            for (var n = i + 1; n < ds.length; n++) kq.chuaLam.push(n + 1);
            return kq;
          }
          return lam(i + 1);
        });
      }
      return Promise.resolve(lam(0));
    });
  }

  /**
   * Tìm đáp án trong tài liệu cùng môn cho các câu chưa có đáp án (tối đa 8 câu một lượt Gemini).
   * Lỗi giữa chừng: giữ phần đã tìm, trả loi và conLai (mã câu chưa tìm).
   * Trả Promise { timThay, khongThay, conLai, fileKhongDoc, loi }. tienDo(daXong, tong) không bắt buộc.
   */
  function timDapAnKhay(ids, tienDo) {
    return chayNhap(function () {
      var can = dsKhay().filter(function (c) { return ids.indexOf(c.id) >= 0 && !coDapAn(c); });
      if (!can.length) throw new Error('Các câu đã chọn đều có đáp án.');
      var nhom = {}, luot = [];
      can.forEach(function (c) { var k = c.monId + '|' + (c.thuMuc || ''); (nhom[k] = nhom[k] || []).push(c.id); });
      Object.keys(nhom).forEach(function (k) {
        for (var i = 0; i < nhom[k].length; i += CAU_MOI_LUOT_TIM) luot.push(nhom[k].slice(i, i + CAU_MOI_LUOT_TIM));
      });
      var kq = { timThay: [], khongThay: [], conLai: [], fileKhongDoc: [], loi: null }, daXong = 0;
      function buoc(i) {
        if (i >= luot.length) return kq;
        return API().khayTimDapAn(luot[i]).then(function (r) {
          kq.timThay = kq.timThay.concat(r.timThay); kq.khongThay = kq.khongThay.concat(r.khongThay);
          r.fileKhongDoc.forEach(function (t) { if (kq.fileKhongDoc.indexOf(t) < 0) kq.fileKhongDoc.push(t); });
          daXong += luot[i].length;
          if (tienDo) tienDo(daXong, can.length);
          return buoc(i + 1);
        }, function (loi) {
          if (!i) throw loi;
          kq.loi = loi; kq.conLai = [].concat.apply([], luot.slice(i));
          return kq;
        });
      }
      return buoc(0);
    });
  }

  /** Sửa một câu trong khay: truong = { chuDe, cauHoi, luaChon, dapAn, giaiThich } (chỉ trường cần đổi). Đáp án được để trống. */
  function suaKhay(id, truong) {
    var c = (KH || []).filter(function (x) { return x.id === id; })[0];
    if (!c) return Promise.reject(new Error('Câu này không còn trong khay.'));
    var moi = Object.assign({}, c, truong);
    var trong = !coDapAn(moi);
    // Đáp án trống vẫn cho lưu: kiểm phần còn lại bằng một đáp án tạm.
    var r = chuanHoaCauHoc(trong ? Object.assign({}, moi, { dapAn: (moi.luaChon || []).length ? (moi.luaChon || []).map(function (x) { return !!String(x || '').trim(); }).indexOf(true) : '-' }) : moi);
    if (r.loi) return Promise.reject(new Error(r.loi));
    return API().khaySua(id, {
      chuDe: String(moi.chuDe || '').trim(), cauHoi: r.cau.cauHoi, luaChon: r.cau.luaChon, dapAn: trong ? null : r.cau.dapAn, giaiThich: r.cau.giaiThich
    }, c._v || 0).then(function () { return taiKhay(); }, function (loi) {
      function nem() { throw loi; }
      return loi && (loi.ma === 'XUNG_DOT' || loi.ma === 'KHONG_TIM_THAY') ? taiKhay().then(nem, nem) : nem();
    });
  }

  /** Bỏ câu khỏi khay (giao diện hỏi lại trước). Không đụng câu Học; tách lại file thì câu có lại trong khay. */
  function boKhay(ids) {
    return API().khayBo(ids).then(function (r) { return taiKhay().then(function () { return r; }); });
  }

  /**
   * Người dùng duyệt: đưa câu từ khay vào kho Học. Câu chưa có đáp án thì ở lại khay, không chặn câu khác.
   * Trả Promise { cauHoiIds, daCo, loi: [{ id, cauHoi, thongBao }] }; daCo: id câu khay đã có sẵn trong Học từ trước, chỉ gỡ khỏi khay.
   */
  function duyetKhay(ids) {
    if (!ids || !ids.length) return Promise.reject(new Error('Chưa chọn câu nào.'));
    // Đọc bản mới nhất trước: câu có thể vừa được duyệt, đã học hoặc vừa sửa ở máy khác.
    return Promise.all([taiLai(), taiKhay()]).then(function () {
      var web = canDuLieu().cauHoi || {}, tt = [], vao = [], daCo = [], goKhay = [], loi = [];
      KH.filter(function (c) { return ids.indexOf(c.id) >= 0; }).forEach(function (c) {
        var id = idCauTuKhay(c);
        if (web[id]) { daCo.push(c.id); goKhay.push(c.id); return; }
        var r = chuanHoaCauHoc(Object.assign({}, c, { nguon: c.nguonCau || 'tu-them' }));
        if (r.loi) { loi.push({ id: c.id, cauHoi: c.cauHoi, thongBao: r.loi }); return; }
        r.cau.nguonNhap = Object.assign({}, c.nguonNhap, { nhapLuc: new Date().toISOString() });
        r.cau.nguonDapAn = c.nguonDapAn || null;
        tt.push(API().ThaoTac.set('cauHoi/' + id, cauHocMoi(r.cau)));
        vao.push(id); goKhay.push(c.id);
      });
      var kq = { cauHoiIds: vao, daCo: daCo, loi: loi };
      return (tt.length ? luu(tt) : Promise.resolve()).then(function () {
        if (!goKhay.length) return kq;
        // Câu đã vào Học rồi: dọn khay hỏng thì dsKhay vẫn giấu câu đó, không báo lỗi.
        return boKhay(goKhay).then(function () { return kq; }, function () { phat('khay', KH.length); return kq; });
      });
    });
  }

  function noiDungDoi(cu, moi) {
    return cu.cauHoi !== moi.cauHoi || JSON.stringify(cu.dapAn) !== JSON.stringify(moi.dapAn) ||
      JSON.stringify(cu.luaChon || []) !== JSON.stringify(moi.luaChon) || (cu.nguonGoc || null) !== moi.nguonGoc ||
      (cu.giaiThich || '') !== moi.giaiThich;
  }

  /**
   * Sửa câu Học. Câu đã sinh mục ôn thì mục ôn đổi nội dung theo, GIỮ nguyên màu, cấp, lịch.
   * Nội dung đổi thì giải thích chi tiết đã soạn (giaiThichAI, giaiThich của mục) bị xóa để soạn lại.
   */
  function suaCauHoc(id, o) {
    var d = canDuLieu(), cu = d.cauHoi[id];
    if (!cu) return Promise.reject(new Error('Không có câu này.'));
    var r = chuanHoaCauHoc(Object.assign({}, o, { monId: cu.monId }));
    if (r.loi) return Promise.reject(new Error(r.loi));
    var doi = noiDungDoi(cu, r.cau);
    var truong = Object.assign({}, r.cau);
    delete truong.nguon;
    if (doi) truong.giaiThichAI = null;
    var tt = [API().ThaoTac.update('cauHoi/' + id, truong, cu._v || 0)];
    var muc = cu.mucId && d.muc[cu.mucId];
    if (muc) {
      var c = Object.assign({ id: id }, cu, r.cau);
      var dapAn = TT().dapAnCauHoc(c);
      var sua = {
        chuDe: c.chuDe, nhom: c.nhom, thuTuNhom: c.thuTuNhom, tieuDe: c.cauHoi,
        dapAnGoc: String(dapAn) + (c.giaiThich ? '\n\n' + c.giaiThich : ''), nguonGoc: c.nguonGoc
      };
      if (doi) sua.giaiThich = null;
      tt.push(API().ThaoTac.update('muc/' + cu.mucId, sua, muc._v || 0));
    }
    return luu(tt);
  }

  /** Đếm những gì mất theo khi xóa câu Học (cho hộp xác nhận): { muc: 0|1, soLoi }. */
  function demKhiXoaCauHoc(id) {
    var d = canDuLieu(), cu = d.cauHoi[id];
    if (!cu) return { muc: 0, soLoi: 0 };
    var mucId = cu.mucId && d.muc[cu.mucId] ? cu.mucId : null;
    var soLoi = Object.keys(d.soLoi || {}).filter(function (k) {
      var l = d.soLoi[k];
      return l.cauHoiId === id || (mucId && l.mucId === mucId);
    }).length;
    return { muc: mucId ? 1 : 0, soLoi: soLoi };
  }

  /**
   * Xóa câu Học, KÈM mục ôn đã sinh từ câu đó và các dòng sổ lỗi của mục.
   * Chỉ gọi sau khi người dùng đã xác nhận (hộp xác nhận hiện số từ demKhiXoaCauHoc).
   */
  function xoaCauHoc(id) {
    var d = canDuLieu(), cu = d.cauHoi[id];
    if (!cu) return Promise.reject(new Error('Không có câu này.'));
    var mucId = cu.mucId && d.muc[cu.mucId] ? cu.mucId : null;
    var tt = [API().ThaoTac.xoa('cauHoi/' + id)];
    if (mucId) tt.push(API().ThaoTac.xoa('muc/' + mucId));
    Object.keys(d.soLoi || {}).forEach(function (k) {
      var l = d.soLoi[k];
      if (l.cauHoiId === id || (mucId && l.mucId === mucId)) tt.push(API().ThaoTac.xoa('soLoi/' + k));
    });
    return luu(tt);
  }

  /** Danh sách chủ đề đã có của một môn (từ câu Học và mục ôn), xếp theo chữ cái. */
  function cacChuDe(monId) {
    var tap = {};
    danhSach('cauHoi').concat(danhSach('muc')).forEach(function (x) {
      if (x.monId === monId && x.chuDe) tap[x.chuDe] = true;
    });
    return Object.keys(tap).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
  }

  /** Danh sách nhóm đã có của một môn: [{ nhom, soCau, boiCanh }]. */
  function cacNhom(monId) {
    var tap = {};
    danhSach('cauHoi').forEach(function (c) {
      if (c.monId !== monId || !c.nhom) return;
      if (!tap[c.nhom]) tap[c.nhom] = { nhom: c.nhom, soCau: 0, boiCanh: null };
      tap[c.nhom].soCau++;
      if (!tap[c.nhom].boiCanh && c.boiCanh) tap[c.nhom].boiCanh = c.boiCanh;
    });
    return Object.keys(tap).sort().map(function (k) { return tap[k]; });
  }

  /* ===================== Lượt Học (4.11 – 4.13) ===================== */

  function laTiengAnhChuyenNganh(mon) {
    return !!mon && (mon.skill === 'ngon-ngu-anh' || /tieng-anh-chuyen-nganh/.test(maMon(mon.ten || '')));
  }

  /** Đoạn đọc chung của một câu Học: của chính câu, không có thì lấy của câu khác trong cùng cụm. */
  function doanDocCuaCau(cau) {
    if (!cau) return null;
    if (cau.boiCanh) return cau.boiCanh;
    if (!cau.nhom) return null;
    var ds = canDuLieu().cauHoi, cung = Object.keys(ds).map(function (k) { return ds[k]; })
      .filter(function (c) { return c.monId === cau.monId && c.nhom === cau.nhom && c.boiCanh; })[0];
    return cung ? cung.boiCanh : null;
  }

  /** Đoạn đọc chung của một mục ôn (qua câu Học gốc, hoặc của chính mục). */
  function doanDocCuaMuc(muc) { return doanDocCuaCau(cauGocCuaMuc(muc)) || muc.boiCanh || null; }

  /**
   * Chấm qua máy chủ. Bài luận chưa có thang điểm (khongCham, SPEC 6.3): không có điểm để ghi nên từ chối Promise
   * với mã KHONG_CHAM; giao diện mở phần tự chấm sẵn có, kèm nhận xét của Gemini trong thongBao.
   */
  function chamQuaMayChu(yc) {
    return API().chamGemini(yc).then(function (r) {
      if (!r.khongCham) return r;
      var phan = ['Đây là bài luận chưa có thang điểm nên Gemini chỉ nhận xét, bạn tự chọn mức.'];
      if (r.nhanXet) phan.push('Nhận xét: ' + r.nhanXet);
      if (r.thieu && r.thieu.length) phan.push('Thiếu: ' + r.thieu.join('; ') + '.');
      if (r.sai && r.sai.length) phan.push('Sai: ' + r.sai.join('; ') + '.');
      throw new goc.WebHocLoi('KHONG_CHAM', phan.join('\n'), r);
    });
  }

  /** Gợi ý ngắn không lộ đáp án (máy chủ gọi Gemini, có lớp chặn); lỗi mạng thì gợi ý chung tại chỗ. goiYNho: khi hỏi lại câu đã bỏ. */
  function layGoiY(cau, goiYNho) {
    var mon = canDuLieu().mon[cau.monId] || {};
    var dapAn = String(TT().dapAnCauHoc(cau));
    var tracNghiem = !!(cau.luaChon && cau.luaChon.length);
    return API().xinGoiY({
      monTen: mon.ten, cap: cau.cap || 1, cauHoi: cau.cauHoi, dapAnGoc: dapAn,
      luaChon: tracNghiem ? cau.luaChon : null, boiCanh: cau.boiCanh || null, goiYNho: !!goiYNho
    })
      .then(function (r) { return r.goiY; }, function () {
        // Cùng luật với goiYChung_ ở máy chủ: trắc nghiệm và đáp án bằng số thì không cho ký tự nào của đáp án.
        if (tracNghiem) return 'Tìm điểm khác nhau giữa các phương án, rồi đối chiếu từng điểm với đúng điều đề hỏi.';
        var tu = dapAn.trim().split(/\s+/);
        if (/\d/.test(tu[0])) return 'Xác định đại lượng hoặc dữ kiện đề hỏi, rồi tìm thứ cần biết trước để ra được nó.';
        return 'Đáp án có ' + tu.length + ' từ, bắt đầu bằng chữ "' + dapAn.trim().charAt(0) + '".';
      });
  }

  /* ===================== Câu đang làm, cho Góc hỏi (SPEC 6.2) ===================== */

  var luotMo = null;       // { luot, dk }: bộ điều khiển Học/Ôn đang mở
  var lamLaiMo = null;     // nguồn câu của lần "Làm lại" đang mở
  var vuaXong = null;      // câu vừa trả lời, dùng ở màn kết quả
  var dangNop = null;      // { ma, choVang }: bài đã nộp, đang chờ chấm

  function baoCauDangLam() { phat('cau-dang-lam', cauDangLam()); }

  /** Đánh dấu câu đầu hàng đợi là đã hiện. Gọi lại với cùng câu thì giữ nguyên mã. buoc: lần (Học) hoặc kiểu (Ôn). */
  function danhDauHien(luot, id, buoc) {
    var h = luot.dangHien;
    if (h && h.id === id && h.buoc === buoc) return false;
    var luc = Date.now();
    luot.dangHien = { id: id, buoc: buoc, luc: luc, ma: [luot.loai, id, buoc, luc].join('|') };
    vuaXong = null;
    return true;
  }
  /** Chỉ nhận trả lời cho đúng câu đang hiện: câu đã đóng từ Góc hỏi thì không được ghi nhầm sang câu kế. */
  function canDangHien(luot, dau, buoc) {
    var h = luot.dangHien;
    if (!dau || !h || h.id !== dau.id || h.buoc !== buoc) throw new Error('Câu này đã đóng. Hãy sang câu kế.');
  }
  function dongCauHien(luot) {
    if (dangNop && luot.dangHien && dangNop.ma === luot.dangHien.ma) dangNop = null;
    luot.dangHien = null;
  }

  /** Bọc lời gọi chấm: trong lúc chờ chấm, Góc hỏi trả lời thì chưa hạ màu; chấm hỏng (làm tiếp) thì mới hạ. */
  function theoDoiNop(ma, hua) {
    var n = dangNop = { ma: ma, choVang: false };
    function xong() {
      if (dangNop !== n) return;
      dangNop = null;
      if (n.choVang) haVang(ma);
    }
    // Chấm xong: giao diện gọi traLoi ngay sau đó, nên đợi qua lượt này mới coi là chưa ghi.
    return hua.then(function (r) { setTimeout(xong, 0); return r; }, function (e) { xong(); throw e; });
  }

  /** Lượt Học/Ôn đang dở: bản đang mở, hoặc bản tạm sau khi tải lại trang. */
  function luotHienCo() {
    var tam = API().docBanTam();
    // Trang thử lưu lượt theo kiểu khác (không có hangDoi), dùng chung khóa trong trình duyệt.
    if (!D || !tam || !Array.isArray(tam.hangDoi) || !tam.ds || !D.mon[tam.monId]) return null;
    var l = luotMo && luotMo.luot;
    if (l && l.loai === tam.loai && l.monId === tam.monId && l.ngay === tam.ngay && l.gio === tam.gio && l.soPhan === tam.soPhan) return luotMo;
    return { luot: tam, dk: null };
  }

  function taoBoiCanh(monId, chuDe, tieuDe, dapAnGoc, luaChon, doanDoc) {
    return { monTen: (canDuLieu().mon[monId] || {}).ten || null, chuDe: chuDe || null, tieuDe: tieuDe,
      dapAnGoc: dapAnGoc === null || dapAnGoc === undefined ? null : String(dapAnGoc), luaChon: luaChon && luaChon.length ? luaChon : null, doanDoc: doanDoc || null };
  }
  function boiCanhCauHoc(cau) {
    return taoBoiCanh(cau.monId, cau.chuDe, cau.cauHoi, TT().dapAnCauHoc(cau), cau.luaChon, doanDocCuaCau(cau));
  }
  function boiCanhMuc(muc, c) {
    return taoBoiCanh(muc.monId, muc.chuDe, c ? c.cauHoi : muc.tieuDe, c && c.tracNghiem ? c.luaChon[c.dapAn] : muc.dapAnGoc, c && c.luaChon, doanDocCuaMuc(muc));
  }

  function cauTuLuot() {
    var mo = luotHienCo(), luot = mo && mo.luot, h = luot && luot.dangHien, dau = luot && luot.hangDoi[0];
    if (!h || luot.daLuu || !dau || dau.id !== h.id) return null;
    var x = luot.ds[h.id], d = canDuLieu();
    var o = { ma: h.ma, luc: h.luc, loai: luot.loai, monId: luot.monId, _nguon: {
      haVang: function () { x.dungGoiY = true; API().luuBanTam(luot); },
      xemDapAn: function (chu) {
        var dk = mo.dk || (luot.loai === 'hoc' ? boDieuKhien(luot) : boDieuKhienOn(luot));
        return dk.xemDapAn(chu || '', null);
      }
    } };
    if (luot.loai === 'hoc') {
      if (!d.cauHoi[h.id] || dau.lan !== h.buoc) return null;
      var cau = Object.assign({ id: h.id }, d.cauHoi[h.id]);
      return Object.assign(o, { cauHoiId: h.id, mucId: cau.mucId || null, lanDau: h.buoc === 1, daVang: !!x.dungGoiY, boiCanh: boiCanhCauHoc(cau) });
    }
    var muc = mucGoc(h.id), c = x.cau[h.buoc];
    if (!muc || !c || dau.kieu !== h.buoc) return null;
    return Object.assign(o, { cauHoiId: muc.cauHoiId || null, mucId: h.id, lanDau: h.buoc === 'chinh' && !x.lan.length, daVang: !!x.dungGoiY, boiCanh: boiCanhMuc(muc, c) });
  }

  /** Câu đang làm kèm đáp án gốc và cách hạ màu: chỉ goc-hoi.js dùng. Hai câu cùng dở thì lấy câu hiện ra sau cùng. */
  function cauDangLamDayDu() {
    if (!D) return null;
    var a = cauTuLuot(), b = lamLaiMo && lamLaiMo();
    return a && b ? (b.luc >= a.luc ? b : a) : a || b || null;
  }

  /**
   * Câu đã hiện mà chưa trả lời: { ma, loai ("hoc"·"on"·"lam-lai"), tieuDe, monId, mucId, cauHoiId,
   * seHaVang (hỏi lúc này thì câu bị hạ tối đa Vàng), dangCham } hoặc null. Không có đáp án trong kết quả.
   */
  function cauDangLam() {
    var c = cauDangLamDayDu();
    return c && { ma: c.ma, loai: c.loai, tieuDe: c.boiCanh.tieuDe, monId: c.monId, mucId: c.mucId, cauHoiId: c.cauHoiId,
      seHaVang: c.lanDau && !c.daVang, dangCham: !!(dangNop && dangNop.ma === c.ma) };
  }

  /** Góc hỏi đã trả lời khi đang làm câu ma: lần đầu thì tối đa Vàng. Câu đã xong thì không làm gì. */
  function haVang(ma) {
    var c = cauDangLamDayDu();
    if (!c || c.ma !== ma || !c.lanDau || c.daVang) return false;
    if (dangNop && dangNop.ma === ma) { dangNop.choVang = true; return false; }
    c._nguon.haVang();
    phat('doi-mau-cau', { ma: ma, loai: c.loai, mau: 'vang', ketQua: null });
    baoCauDangLam();
    return true;
  }

  /** Người dùng đồng ý nhận Đỏ: như nút "Xem đáp án". Promise kết quả xemDapAn; null nếu câu đã xong từ trước. */
  function nhanDo(ma, traLoiDangGo) {
    var c = cauDangLamDayDu();
    if (!c || c.ma !== ma) return Promise.resolve(null);
    if (dangNop && dangNop.ma === ma) return Promise.reject(new goc.WebHocLoi('DANG_CHAM', 'Câu này đang được chấm, chấm xong sẽ xem được.'));
    var hua;
    try { hua = Promise.resolve(c._nguon.xemDapAn(traLoiDangGo)); } catch (e) { hua = Promise.reject(e); }
    return hua.then(function (kq) {
      phat('doi-mau-cau', { ma: ma, loai: c.loai, mau: 'do', ketQua: kq });
      return kq;
    });
  }

  /** Ghi lại câu vừa trả lời để hỏi tiếp ở màn kết quả. o: { traLoi, cham, tuCham }; không có khi xem đáp án. */
  function nhoVuaXong(c, o) {
    var chu = o && !c.boiCanh.luaChon ? String(o.traLoi || '').trim() : '';
    var cham = o && (o.cham || o.tuCham) || null;
    vuaXong = { ma: c.ma, loai: c.loai, monId: c.monId, mucId: c.mucId, cauHoiId: c.cauHoiId, boiCanh: c.boiCanh, traLoi: chu, cham: cham,
      coTheHoiViSaoSai: !!(chu && cham && (cham.saiBanChat || !(Number(cham.phanTram) >= 100))) };
  }

  /**
   * Bộ điều khiển một lượt Học. Giao diện chỉ hiển thị và gọi các hàm dưới đây; mọi luật nằm ở đây
   * và trong ThuatToan. Trạng thái được lưu bản tạm sau mỗi câu để mở lại trang vẫn làm tiếp.
   */
  function boDieuKhien(luot) {
    function cauGoc(id) {
      var c = canDuLieu().cauHoi[id];
      return c ? Object.assign({ id: id }, c) : null;
    }
    // Bỏ khỏi hàng đợi những câu đã bị xóa trong lúc học.
    function donHangDoi() {
      while (luot.hangDoi.length && !cauGoc(luot.hangDoi[0].id)) luot.hangDoi.shift();
    }
    function luuTam() { API().luuBanTam(luot); }
    function conCau() { donHangDoi(); return luot.hangDoi.length > 0; }
    /** Câu vừa ghi xong: không còn là câu đang làm. Câu kế chỉ tính khi giao diện gọi cauHienTai(). */
    function dongCau(dangLam, o) {
      dongCauHien(luot); luuTam();
      if (dangLam) nhoVuaXong(dangLam, o);
      baoCauDangLam();
    }
    function ketLuot() { API().xoaBanTam(); dongCauHien(luot); vuaXong = null; baoCauDangLam(); }
    var dangKetThuc = false;

    var dk = {
      monId: luot.monId,
      /** Câu đang hỏi: { cau, lan (1|2), laHoiLai, goiYNho (cần hiện gợi ý nhỏ), laTracNghiem, thuTu, tong, daXinGoiY } hoặc null khi hết. */
      cauHienTai: function () {
        donHangDoi();
        var dau = TT().cauKeLuotHoc(luot);
        if (!dau) return null;
        var cau = cauGoc(dau.id);
        if (danhDauHien(luot, dau.id, dau.lan)) { luuTam(); baoCauDangLam(); }
        var daLam = Object.keys(luot.ds).filter(function (k) { return luot.ds[k].lan.length; }).length;
        return {
          cau: cau, lan: dau.lan, laHoiLai: dau.lan === 2, goiYNho: !!dau.goiYNho,
          laTracNghiem: !!(cau.luaChon && cau.luaChon.length), thuTu: Math.min(daLam + 1, luot.tong), tong: luot.tong,
          daXinGoiY: !!luot.ds[dau.id].dungGoiY
        };
      },
      /** Nút "Xin gợi ý" ở lần làm đầu: lượt này tối đa Vàng. Trả Promise chuỗi gợi ý. */
      xinGoiY: function () {
        var dau = TT().cauKeLuotHoc(luot);
        if (!dau) return Promise.reject(new Error('Không có câu đang hỏi.'));
        if (dau.lan === 1) { luot.ds[dau.id].dungGoiY = true; luuTam(); }
        var cauG = cauGoc(dau.id);
        return layGoiY(Object.assign({}, cauG, { boiCanh: doanDocCuaCau(cauG) }));
      },
      /** Gợi ý nhỏ tự hiện khi hỏi lại câu đã bỏ (không ảnh hưởng màu). Trả Promise chuỗi. */
      goiYNho: function () {
        var dau = TT().cauKeLuotHoc(luot);
        if (!dau) return Promise.resolve('');
        var cauG = cauGoc(dau.id);
        return layGoiY(Object.assign({}, cauG, { boiCanh: doanDocCuaCau(cauG) }), true);
      },
      /**
       * Chấm tự luận bằng Gemini qua máy chủ (chưa ghi gì). Trả Promise kết quả chấm
       * { phanTram, saiBanChat, nhanXet, dung, thieu, sai, nguoiCham, nenChuyenClaude, lyDoChuyen }.
       * Lỗi (hết lượt, mất mạng) hoặc bài luận chưa có thang điểm (mã KHONG_CHAM) → Promise bị từ chối;
       * giao diện cho người dùng tự chấm rồi gọi traLoi với tuCham.
       */
      chamTuLuan: function (traLoi) {
        var dau = TT().cauKeLuotHoc(luot), cau = cauGoc(dau.id), mon = canDuLieu().mon[cau.monId] || {};
        var x = luot.ds[dau.id];
        canDangHien(luot, dau, dau.lan);
        x.khongCham = null;
        return theoDoiNop(luot.dangHien.ma, chamQuaMayChu({
          loaiLuot: 'hoc', boiCanh: doanDocCuaCau(cau), monTen: mon.ten, cap: 1, cauHoi: cau.cauHoi, dapAnGoc: String(TT().dapAnCauHoc(cau)),
          nguonGoc: cau.nguonGoc, dungGoiY: dau.lan === 1 && !!luot.ds[dau.id].dungGoiY, traLoi: traLoi
        })).catch(function (loi) {
          if (loi && loi.ma === 'KHONG_CHAM') { x.khongCham = dau.lan; luuTam(); }
          throw loi;
        });
      },
      /**
       * Ghi câu trả lời của câu đang hỏi.
       *  Trắc nghiệm: { chon, chacChan, giay }
       *  Tự luận:     { traLoi, chacChan, giay, cham (kết quả chamTuLuan) } hoặc { traLoi, chacChan, giay, tuCham: { phanTram, saiBanChat } }
       * Trả { dung, hoiLai, dapAn, giaiThich, conCau }.
       */
      traLoi: function (o) {
        var dau = TT().cauKeLuotHoc(luot), cau = dau && cauGoc(dau.id);
        canDangHien(luot, dau, dau && dau.lan);
        var dangLam = cauTuLuot();
        var kq = { chon: o.chon, traLoi: o.traLoi, chacChan: o.chacChan, giay: o.giay };
        if (o.cham) {
          kq.phanTram = o.cham.phanTram; kq.saiBanChat = o.cham.saiBanChat; kq.nguoiCham = o.cham.nguoiCham || 'gemini';
          if (o.cham.nenChuyenClaude) { kq.choClaude = true; kq.lyDoClaude = o.cham.lyDoChuyen || 'kho'; }
        } else if (o.tuCham) {
          kq.phanTram = o.tuCham.phanTram; kq.saiBanChat = o.tuCham.saiBanChat; kq.nguoiCham = 'tu-cham';
          // Bài luận chưa có thang điểm: người dùng tự chọn mức, không gửi Claude chấm lại (SPEC 6.3).
          if (luot.ds[dau.id].khongCham !== dau.lan) { kq.choClaude = true; kq.lyDoClaude = 'het-luot-gemini'; }
        }
        var r = TT().ghiTraLoiHoc(luot, cau, kq);
        giuBaiCham(luot.ds[dau.id], o.cham);
        dongCau(dangLam, o);
        return { dung: r.dung, hoiLai: r.hoiLai, dapAn: TT().dapAnCauHoc(cau), giaiThich: cau.giaiThich || '', conCau: conCau() };
      },
      /** Nút "Xem đáp án": tính là sai (Đỏ ở lần đầu). traLoiDangGo: phần đã gõ (nếu có). */
      xemDapAn: function (traLoiDangGo, chacChan) {
        var dau = TT().cauKeLuotHoc(luot), cau = dau && cauGoc(dau.id);
        canDangHien(luot, dau, dau && dau.lan);
        var dangLam = cauTuLuot();
        var r = TT().ghiTraLoiHoc(luot, cau, { xemDapAn: true, traLoi: traLoiDangGo, chacChan: chacChan });
        dongCau(dangLam, null);
        return { dung: false, hoiLai: r.hoiLai, dapAn: TT().dapAnCauHoc(cau), giaiThich: cau.giaiThich || '', conCau: conCau() };
      },
      /** Nút "Không đồng ý điểm" cho câu vừa trả lời: chuyển Claude chấm lại (không đổi điểm tạm). */
      khongDongY: function (cauHoiId) {
        var x = luot.ds[cauHoiId], l = x && x.lan[x.lan.length - 1];
        if (!l || l.tracNghiem) return false;
        l.choClaude = true; l.lyDoClaude = 'khong-dong-y';
        luuTam();
        return true;
      },
      /** { daLam, tong, xong, conLai } */
      tienDo: function () {
        var daLam = 0, xong = 0;
        Object.keys(luot.ds).forEach(function (k) {
          var x = luot.ds[k];
          if (x.lan.length) daLam++;
          if (x.lan.some(function (l) { return l.dung; })) xong++;
        });
        return { daLam: daLam, tong: luot.tong, xong: xong, conLai: luot.hangDoi.length };
      },
      /**
       * Kết thúc lượt (hết câu hoặc dừng sớm): ghi phần đã làm, tạo mục ôn cho câu học xong,
       * gửi các câu cần Claude chấm lại vào hộp thư. Trả Promise { soCauXong, soMucMoi, canhBao }.
       */
      ketThuc: function () {
        if (dangKetThuc) return Promise.reject(new Error('Đang lưu lượt.'));
        var d = canDuLieu();
        var kq = TT().ketThucLuotHoc(luot, d, undefined, function (monId) { return sinhId(monId, 'm'); });
        if (!kq.cacCauHoi.length) { ketLuot(); return Promise.resolve({ soCauXong: 0, soMucMoi: 0, canhBao: [] }); }
        dangKetThuc = true;
        var thu = chuanBiBan(luot, kq);
        var tom = { soCauXong: kq.cacCauHoi.filter(function (x) { return x.cauHoi.daHoc; }).length, soMucMoi: kq.cacMuc.length };
        return luuKetQuaLuot(kq).then(function (r) {
          ketLuot();
          dangKetThuc = false;
          var canhBao = (r.canhBao || []).slice();
          var gui = thu.map(function (c) {
            return guiThuChamLai('hoc', c.cauHoiId, c.mucId, luot.ds[c.cauHoiId].lan[c.lan - 1], c.lan, c.lyDo)
              .catch(function () { canhBao.push('Chưa gửi được câu "' + (d.cauHoi[c.cauHoiId] || {}).cauHoi + '" cho Claude chấm lại.'); });
          });
          return Promise.all(gui).then(function () { return Object.assign(tom, { canhBao: canhBao }); });
        }, function (loi) { dangKetThuc = false; throw loi; });
      },
      /** Bỏ lượt, không lưu gì. */
      huy: function () { ketLuot(); }
    };
    luotMo = { luot: luot, dk: dk };
    return dk;
  }

  /** Bắt đầu lượt Học của một môn. Đang có lượt dở thì báo lỗi (giao diện hỏi tiếp tục hay bỏ). */
  function batDauLuotHoc(monId) {
    if (!canDuLieu().mon[monId]) throw new Error('Không có môn này.');
    if (luotDangDo()) throw new Error('Đang có một lượt làm dở. Hãy tiếp tục hoặc bỏ lượt đó trước.');
    var cacCau = TT().chonCauLuotHoc(cauHocCuaMon(monId, true));
    if (!cacCau.length) return null;
    var luot = TT().taoLuotHoc(monId, cacCau);
    API().luuBanTam(luot);
    return boDieuKhien(luot);
  }

  /** Lượt đang làm dở (từ bản tạm): { loai, monId, tenMon, ngay, daLam, tong } hoặc null. */
  function luotDangDo() {
    var luot = API().docBanTam();
    if (!luot || !luot.loai) return null;
    var mon = D && D.mon[luot.monId];
    var daLam = Object.keys(luot.ds || {}).filter(function (k) { return luot.ds[k].lan.length; }).length;
    return { loai: luot.loai, monId: luot.monId, tenMon: mon ? mon.ten : luot.monId, ngay: luot.ngay, daLam: daLam, tong: luot.tong,
      cheDo: luot.cheDo || null, soPhan: luot.cacPhan ? luot.soPhan + 1 : null, tongPhan: luot.cacPhan ? luot.cacPhan.length : null };
  }

  /** Mở lại lượt Học dở. Trả bộ điều khiển hoặc null. */
  function tiepTucLuotHoc() {
    var luot = API().docBanTam();
    if (!luot || luot.loai !== 'hoc' || !canDuLieu().mon[luot.monId]) return null;
    return boDieuKhien(luot);
  }

  /** Bỏ lượt dở (không lưu). */
  function boLuotDangDo() { API().xoaBanTam(); vuaXong = null; baoCauDangLam(); }

  /**
   * Giải thích chi tiết hai tầng (SPEC 6.4) cho câu Học: soạn lần đầu bằng Gemini, lưu vào giaiThichAI,
   * lần sau trả bản đã lưu. Giải thích người dùng nhập (giaiThich) giữ nguyên. Trả Promise { giaiThich, nguon, nguoiSoan }.
   */
  function giaiThichChiTiet(cauHoiId) {
    var d = canDuLieu(), cu = d.cauHoi[cauHoiId];
    if (!cu) return Promise.reject(new Error('Không có câu này.'));
    if (cu.giaiThichAI && cu.giaiThichAI.giaiThich) return Promise.resolve(cu.giaiThichAI);
    var mon = d.mon[cu.monId] || {};
    return API().soanGiaiThich({
      monTen: mon.ten, cauHoi: cu.cauHoi, dapAn: String(TT().dapAnCauHoc(Object.assign({}, cu))),
      nguonGoc: cu.nguonGoc, tiengAnhChuyenNganh: laTiengAnhChuyenNganh(mon)
    }).then(function (r) {
      var gt = { giaiThich: r.giaiThich, nguon: r.nguon || [], nguoiSoan: r.nguoiSoan || null, soanLuc: r.soanLuc || null };
      var moi = canDuLieu().cauHoi[cauHoiId];
      if (!moi) return gt;
      return luu([API().ThaoTac.update('cauHoi/' + cauHoiId, { giaiThichAI: gt }, moi._v || 0)])
        .then(function () { return gt; }, function () { return gt; });
    });
  }

  /* ===================== Lượt Ôn (T27 — người dùng chốt 11/12/2026) ===================== */

  var CHE_DO_ON = ['nho-lai', 'trac-nghiem'];

  function mucGoc(id) {
    var m = canDuLieu().muc[id];
    return m ? Object.assign({ id: id }, m) : null;
  }

  /** Câu Học gốc của một mục (nếu mục sinh từ câu Học và câu còn đó). */
  function cauGocCuaMuc(muc) {
    var c = muc.cauHoiId && canDuLieu().cauHoi[muc.cauHoiId];
    return c ? Object.assign({ id: muc.cauHoiId }, c) : null;
  }

  /** Câu Học đã hỏi gần nhất của mục (để Gemini không lặp nguyên văn). */
  function cauTruocCuaMuc(muc) {
    var ls = muc.lichSu || [];
    return ls.length ? ls[ls.length - 1].cauHoi || null : null;
  }

  /**
   * Soạn câu cho một mục (SPEC 6.5, người dùng chốt 11/12): Cấp 1 dùng câu gốc; Cấp 2–4 gọi Gemini.
   * Trắc nghiệm: câu gốc có sẵn phương án thì dùng; không có thì Gemini soạn 4 phương án.
   * Gemini lỗi: dùng câu gốc (nguon "cau-goc-du-phong"); trắc nghiệm mà câu gốc không có phương án thì hỏi nhớ lại.
   * Trả Promise { cauHoi, luaChon, dapAn (chỉ số, trắc nghiệm), tracNghiem, nguon, cap }.
   */
  function soanCauChoMuc(muc, kieu, cheDo) {
    var cap = TT().capCauOn(muc, kieu);
    var goc = cauGocCuaMuc(muc);
    var cauGoc = goc ? goc.cauHoi : muc.tieuDe;
    var coPhuongAn = !!(goc && goc.luaChon && goc.luaChon.length && typeof goc.dapAn === 'number');
    var mon = canDuLieu().mon[muc.monId] || {};
    function banGoc(nguon) {
      if (cheDo === 'trac-nghiem' && coPhuongAn) {
        return { cauHoi: cauGoc, luaChon: goc.luaChon.slice(), dapAn: goc.dapAn, tracNghiem: true, nguon: nguon, cap: cap };
      }
      return { cauHoi: cauGoc, luaChon: null, dapAn: null, tracNghiem: false, nguon: nguon, cap: cap };
    }
    if (cap === 1 && (cheDo !== 'trac-nghiem' || coPhuongAn)) return Promise.resolve(banGoc('cau-goc'));
    return API().raCauGemini({
      cheDo: cheDo, monTen: mon.ten, cap: cap, tieuDe: muc.tieuDe, dapAnGoc: muc.dapAnGoc,
      nguonGoc: muc.nguonGoc, boiCanh: doanDocCuaMuc(muc), cauTruoc: cauTruocCuaMuc(muc)
    }).then(function (r) {
      if (cheDo === 'trac-nghiem') {
        return { cauHoi: r.cauHoi, luaChon: r.luaChon, dapAn: r.dapAn, tracNghiem: true, nguon: 'gemini', cap: cap, giaiThichNgan: r.giaiThichNgan || '' };
      }
      return { cauHoi: r.cauHoi, luaChon: null, dapAn: null, tracNghiem: false, nguon: 'gemini', cap: cap };
    }, function () { return banGoc('cau-goc-du-phong'); });
  }

  function boDieuKhienOn(luot) {
    var dangKetThuc = false;
    function luuTam() { API().luuBanTam(luot); }
    function donHangDoi() {
      while (luot.hangDoi.length && !mucGoc(luot.hangDoi[0].id)) luot.hangDoi.shift();
    }
    function cauDaSoan() {
      var dau = TT().cauKeLuotOn(luot);
      if (!dau) throw new Error('Không có mục đang hỏi.');
      var c = luot.ds[dau.id].cau[dau.kieu];
      if (!c) throw new Error('Câu chưa được soạn — gọi cauHienTai() trước.');
      canDangHien(luot, dau, dau.kieu);
      return { dau: dau, cau: c, muc: mucGoc(dau.id) };
    }
    function dongCau(dangLam, o) {
      dongCauHien(luot); luuTam();
      if (dangLam) nhoVuaXong(dangLam, o);
      baoCauDangLam();
    }
    function ketLuot() { API().xoaBanTam(); dongCauHien(luot); vuaXong = null; baoCauDangLam(); }
    function dapAnHienThi(c, muc) {
      return c.tracNghiem ? c.luaChon[c.dapAn] : muc.dapAnGoc;
    }

    var dk = {
      monId: luot.monId, cheDo: luot.cheDo,
      /**
       * Câu đang hỏi. Trả Promise { muc, cau: { cauHoi, luaChon, tracNghiem, nguon, cap }, kieu ("chinh"·"hoi-lai"·"cap1"),
       * laHoiLai, laCauCap1, goiYNho, thuTu, tong, soPhan (từ 1), tongPhan, chuDe, daXinGoiY } hoặc null khi hết phần.
       * Đáp án KHÔNG có trong kết quả này (chỉ trả sau khi trả lời).
       */
      cauHienTai: function () {
        if (luot.daLuu) return Promise.resolve(null);
        donHangDoi();
        var dau = TT().cauKeLuotOn(luot);
        if (!dau) return Promise.resolve(null);
        var muc = mucGoc(dau.id), x = luot.ds[dau.id];
        var coSan = x.cau[dau.kieu];
        var hua = coSan ? Promise.resolve(coSan) : soanCauChoMuc(muc, dau.kieu, luot.cheDo).then(function (c) {
          x.cau[dau.kieu] = c; luuTam(); return c;
        });
        return hua.then(function (c) {
          // Soạn câu lâu: chỉ tính là đã hiện khi mục này vẫn đứng đầu và phần chưa kết thúc.
          if (!luot.daLuu && luot.hangDoi[0] === dau && API().docBanTam() && danhDauHien(luot, dau.id, dau.kieu)) { luuTam(); baoCauDangLam(); }
          var daLam = Object.keys(luot.ds).filter(function (k) { return luot.ds[k].lan.length; }).length;
          var goc = cauGocCuaMuc(muc);
          return {
            muc: { id: muc.id, tieuDe: muc.tieuDe, chuDe: muc.chuDe, nhom: muc.nhom, mauHienTai: TT().mauHienTai(muc, homNay()) },
            boiCanh: (goc && goc.boiCanh) || muc.boiCanh || null,
            cau: { cauHoi: c.cauHoi, luaChon: c.luaChon, tracNghiem: c.tracNghiem, nguon: c.nguon, cap: c.cap },
            kieu: dau.kieu, laHoiLai: dau.kieu === 'hoi-lai', laCauCap1: dau.kieu === 'cap1', goiYNho: !!dau.goiYNho,
            thuTu: Math.min(daLam + 1, luot.tong), tong: luot.tong, soPhan: luot.soPhan + 1, tongPhan: luot.cacPhan.length,
            chuDe: luot.chuDe, daXinGoiY: !!x.dungGoiY
          };
        });
      },
      /** "Xin gợi ý" ở câu chính lần đầu: mục này tối đa Vàng. Trả Promise chuỗi gợi ý. */
      xinGoiY: function () {
        var o = cauDaSoan();
        if (o.dau.kieu === 'chinh' && !luot.ds[o.dau.id].lan.length) { luot.ds[o.dau.id].dungGoiY = true; luuTam(); }
        return layGoiY({ boiCanh: doanDocCuaMuc(o.muc), monId: o.muc.monId, cap: o.cau.cap, cauHoi: o.cau.cauHoi, luaChon: o.cau.luaChon, dapAn: o.cau.tracNghiem ? o.cau.dapAn : o.muc.dapAnGoc });
      },
      /** Gợi ý nhỏ khi hỏi lại mục đã bỏ (không ảnh hưởng màu). */
      goiYNho: function () {
        var o = cauDaSoan();
        return layGoiY({ boiCanh: doanDocCuaMuc(o.muc), monId: o.muc.monId, cap: o.cau.cap, cauHoi: o.cau.cauHoi, luaChon: o.cau.luaChon, dapAn: o.cau.tracNghiem ? o.cau.dapAn : o.muc.dapAnGoc }, true);
      },
      /** Chấm nhớ lại bằng Gemini (chưa ghi). Lỗi → giao diện cho tự chấm rồi gọi traLoi({ tuCham }). */
      chamTuLuan: function (traLoi) {
        var o = cauDaSoan(), mon = canDuLieu().mon[o.muc.monId] || {};
        var x = luot.ds[o.dau.id];
        x.khongCham = null;
        return theoDoiNop(luot.dangHien.ma, chamQuaMayChu({
          loaiLuot: 'on', boiCanh: doanDocCuaMuc(o.muc), monTen: mon.ten, cap: o.cau.cap, cauHoi: o.cau.cauHoi, dapAnGoc: o.muc.dapAnGoc, nguonGoc: o.muc.nguonGoc,
          dungGoiY: o.dau.kieu === 'chinh' && !!x.dungGoiY, traLoi: traLoi
        })).catch(function (loi) {
          x.choTuCham = o.dau.kieu;
          if (loi && loi.ma === 'KHONG_CHAM') x.khongCham = o.dau.kieu;
          luuTam();
          throw loi;
        });
      },
      /**
       * Đáp án gốc để người dùng tự đối chiếu — CHỈ dùng sau khi chamTuLuan lỗi (Gemini chưa chấm được)
       * ở đúng câu đang hỏi. Trả { dapAnGoc, nguonGoc }. Gọi khi chưa được phép → ném lỗi.
       */
      dapAnGocChoTuCham: function () {
        var o = cauDaSoan(), x = luot.ds[o.dau.id];
        if (x.choTuCham !== o.dau.kieu) throw new Error('Chỉ xem đáp án gốc để tự chấm khi Gemini chưa chấm được câu này.');
        return { dapAnGoc: o.muc.dapAnGoc, nguonGoc: o.muc.nguonGoc || null };
      },
      /**
       * Ghi câu trả lời. Trắc nghiệm: { chon, chacChan, giay }. Nhớ lại: { traLoi, chacChan, giay, cham } hoặc { ..., tuCham }.
       * Trả { mau, hoiLai, hoiCap1, dapAn, conCau }.
       */
      traLoi: function (o) {
        var s = cauDaSoan(), dangLam = cauTuLuot();
        var kq = { tracNghiem: s.cau.tracNghiem, cauHoi: s.cau.cauHoi, chacChan: o.chacChan, giay: o.giay };
        if (s.cau.tracNghiem) {
          kq.chon = o.chon === undefined || o.chon === null || o.chon === '' ? null : Number(o.chon);
          kq.dung = kq.chon === s.cau.dapAn;
          kq.chuLuaChon = kq.chon === null ? null : s.cau.luaChon[kq.chon];
        } else {
          kq.traLoi = o.traLoi;
          if (o.cham) {
            kq.phanTram = o.cham.phanTram; kq.saiBanChat = o.cham.saiBanChat; kq.nguoiCham = o.cham.nguoiCham || 'gemini';
            kq.sai = o.cham.sai || []; kq.thieu = o.cham.thieu || [];   // "sai gì" tự điền (4.10)
            if (o.cham.nenChuyenClaude) { kq.choClaude = true; kq.lyDoClaude = o.cham.lyDoChuyen || 'kho'; }
          } else if (o.tuCham) {
            kq.phanTram = o.tuCham.phanTram; kq.saiBanChat = o.tuCham.saiBanChat; kq.nguoiCham = 'tu-cham';
            if (luot.ds[s.dau.id].khongCham !== s.dau.kieu) { kq.choClaude = true; kq.lyDoClaude = 'het-luot-gemini'; }
          }
        }
        var r = TT().ghiTraLoiOn(luot, s.muc, kq);
        giuBaiCham(luot.ds[s.dau.id], s.cau.tracNghiem ? null : o.cham);
        dongCau(dangLam, o);
        return { mau: r.mau, hoiLai: r.hoiLai, hoiCap1: r.hoiCap1, dapAn: dapAnHienThi(s.cau, s.muc), conCau: luot.hangDoi.length > 0 };
      },
      /** "Xem đáp án": mục Đỏ ở lần đầu. */
      xemDapAn: function (traLoiDangGo, chacChan) {
        var s = cauDaSoan(), dangLam = cauTuLuot();
        var r = TT().ghiTraLoiOn(luot, s.muc, { tracNghiem: s.cau.tracNghiem, cauHoi: s.cau.cauHoi, xemDapAn: true, traLoi: traLoiDangGo, chacChan: chacChan });
        dongCau(dangLam, null);
        return { mau: r.mau, hoiLai: r.hoiLai, hoiCap1: r.hoiCap1, dapAn: dapAnHienThi(s.cau, s.muc), conCau: luot.hangDoi.length > 0 };
      },
      /** "Không đồng ý điểm" cho lần trả lời nhớ lại vừa xong của mục: gửi Claude chấm lại khi kết thúc phần. */
      khongDongY: function (mucId) {
        var x = luot.ds[mucId], l = x && x.lan[x.lan.length - 1];
        if (!l || l.tracNghiem) return false;
        l.choClaude = true; l.lyDoClaude = 'khong-dong-y';
        luuTam();
        return true;
      },
      /** { daLam, tong, conLai, soPhan (từ 1), tongPhan, chuDe } */
      tienDo: function () {
        var daLam = Object.keys(luot.ds).filter(function (k) { return luot.ds[k].lan.length; }).length;
        return { daLam: daLam, tong: luot.tong, conLai: luot.hangDoi.length, soPhan: luot.soPhan + 1, tongPhan: luot.cacPhan.length, chuDe: luot.chuDe };
      },
      /**
       * Kết thúc phần đang làm (hết câu hoặc dừng sớm): lưu phần này, gửi thư chấm lại nếu có.
       * Trả Promise { soMuc, xanh, vang, do, soLoi, soLoiDong, chuaLuu: [mucId], conPhan, phanKe: { chuDe, soMuc } | null, canhBao }.
       * soLoi = số mục có lỗi trong phần (dòng mới + gộp vào lỗi đang mở); soLoiDong = số lỗi được đóng vì mục Xanh.
       */
      ketThucPhan: function () {
        if (dangKetThuc) return Promise.reject(new Error('Đang lưu phần này.'));
        // Phần đã lưu (vd. mở lại trang sau khi lưu) → không lưu lần hai, trả lại kết quả cũ.
        if (luot.daLuu) return Promise.resolve(Object.assign({}, luot.tomTat || {}, { daLuuTruoc: true }));
        var d = canDuLieu();
        var kq = TT().ketThucLuotOn(luot, d);
        var gop = kq.capNhatLoi.filter(function (x) { return !x.dong; }).length;
        var tom = { soMuc: kq.cacMuc.length, xanh: 0, vang: 0, do: 0, soLoi: kq.cacLoi.length + gop,
          soLoiDong: kq.capNhatLoi.length - gop, chuaLuu: kq.boQua };
        kq.cacMuc.forEach(function (x) { tom[x.muc.mau] = (tom[x.muc.mau] || 0) + 1; });
        var ke = luot.cacPhan[luot.soPhan + 1] || null;
        tom.conPhan = !!ke;
        tom.phanKe = ke ? { chuDe: ke.chuDe, soMuc: ke.ids.length } : null;
        function xong(canhBao) {
          Object.assign(tom, { canhBao: canhBao || [] });
          luot.daLuu = true; luot.tomTat = tom; dongCauHien(luot); luuTam(); baoCauDangLam();
          return tom;
        }
        if (!kq.cacMuc.length) return Promise.resolve(xong([]));
        dangKetThuc = true;
        var thu = chuanBiBan(luot, kq);
        return luuKetQuaLuot(kq).then(function (r) {
          dangKetThuc = false;
          var canhBao = (r.canhBao || []).slice();
          var gui = thu.map(function (c) {
            return guiThuChamLai('on', c.mucId, c.mucId, luot.ds[c.mucId].lan[c.lan - 1], c.lan, c.lyDo)
              .catch(function () { canhBao.push('Chưa gửi được mục "' + (d.muc[c.mucId] || {}).tieuDe + '" cho Claude chấm lại.'); });
          });
          return Promise.all(gui).then(function () { return xong(canhBao); });
        }, function (loi) { dangKetThuc = false; throw loi; });
      },
      /** Sang phần kế (chỉ sau ketThucPhan). Trả true nếu còn phần, false nếu đã hết (lượt kết thúc). */
      sangPhanKe: function () {
        if (!luot.daLuu) throw new Error('Hãy kết thúc phần này trước.');
        var so = luot.soPhan + 1;
        if (so >= luot.cacPhan.length) { ketLuot(); return false; }
        var moi = TT().taoLuotOn(luot.monId, luot.cheDo, luot.cacPhan, so);
        Object.keys(luot).forEach(function (k) { delete luot[k]; });
        Object.assign(luot, moi);
        luuTam();
        return true;
      },
      /** Dừng lượt sau khi đã kết thúc phần (không làm các phần còn lại). */
      dungLai: function () { ketLuot(); },
      /** Bỏ phần đang làm, không lưu. */
      huy: function () { ketLuot(); }
    };
    luotMo = { luot: luot, dk: dk };
    return dk;
  }

  /**
   * Bắt đầu lượt Ôn của một môn. cheDo: "nho-lai" (Ở nhà · Nhớ lại) | "trac-nghiem" (Ở ngoài · Trắc nghiệm,
   * chỉ mục được ôn trắc nghiệm — SPEC 4.5). Lấy toàn bộ mục đến hạn hôm nay (theo ngân sách), chia phần theo chủ đề.
   * Trả bộ điều khiển (phần 1) hoặc null nếu không có mục. Đang có lượt dở → báo lỗi.
   */
  function batDauLuotOn(monId, cheDo) {
    var d = canDuLieu();
    if (!d.mon[monId]) throw new Error('Không có môn này.');
    if (CHE_DO_ON.indexOf(cheDo) < 0) throw new Error('Chế độ ôn không hợp lệ.');
    if (luotDangDo()) throw new Error('Đang có một lượt làm dở. Hãy tiếp tục hoặc bỏ lượt đó trước.');
    var t = homNay(), mon = Object.assign({ id: monId }, d.mon[monId]);
    var ds = denHanCuaMon(monId).homNay;
    if (cheDo === 'trac-nghiem') ds = ds.filter(function (m) { return TT().duocOnTracNghiem(m, mon, t); });
    if (!ds.length) return null;
    var cacPhan = TT().chiaPhanOn(ds, t);
    var luot = TT().taoLuotOn(monId, cheDo, cacPhan, 0);
    API().luuBanTam(luot);
    return boDieuKhienOn(luot);
  }

  /** Số mục có thể ôn hôm nay theo từng chế độ: { nhoLai, tracNghiem, doiSau, phut }. */
  function demOnHomNay(monId) {
    var d = canDuLieu(), t = homNay();
    if (!d.mon[monId]) return { nhoLai: 0, tracNghiem: 0, doiSau: 0, phut: 0 };
    var mon = Object.assign({ id: monId }, d.mon[monId]);
    var dh = denHanCuaMon(monId);
    return {
      nhoLai: dh.homNay.length,
      tracNghiem: dh.homNay.filter(function (m) { return TT().duocOnTracNghiem(m, mon, t); }).length,
      doiSau: dh.doiSau.length, phut: dh.phut
    };
  }

  /** Mở lại lượt Ôn dở. */
  function tiepTucLuotOn() {
    var luot = API().docBanTam();
    if (!luot || luot.loai !== 'on' || !canDuLieu().mon[luot.monId]) return null;
    var dk = boDieuKhienOn(luot);
    // Phần trước đã lưu xong mà chưa sang phần kế (vd. tải lại trang ở màn kết quả phần):
    // tự sang phần kế; hết phần thì kết thúc lượt.
    if (luot.daLuu && !dk.sangPhanKe()) return null;
    return dk;
  }

  /** Giải thích chi tiết hai tầng (SPEC 6.4) cho mục ôn: soạn một lần, lưu vào muc.giaiThich. */
  function giaiThichChiTietMuc(mucId) {
    var d = canDuLieu(), m = d.muc[mucId];
    if (!m) return Promise.reject(new Error('Không có mục này.'));
    if (m.giaiThich && m.giaiThich.giaiThich) return Promise.resolve(m.giaiThich);
    var mon = d.mon[m.monId] || {};
    return API().soanGiaiThich({
      monTen: mon.ten, cauHoi: m.tieuDe, dapAn: m.dapAnGoc, nguonGoc: m.nguonGoc, tiengAnhChuyenNganh: laTiengAnhChuyenNganh(mon)
    }).then(function (r) {
      var gt = { giaiThich: r.giaiThich, nguon: r.nguon || [], nguoiSoan: r.nguoiSoan || null, soanLuc: r.soanLuc || null };
      var moi = canDuLieu().muc[mucId];
      if (!moi) return gt;
      return luu([API().ThaoTac.update('muc/' + mucId, { giaiThich: gt }, moi._v || 0)])
        .then(function () { return gt; }, function () { return gt; });
    });
  }

  /* ===================== Hai bên bàn chấm (SPEC 6.3, T38) ===================== */

  // Hàm cho biết còn gửi được mấy câu. null: giao diện chưa bật, câu cần chấm lại gửi thư như trước.
  var soCauBan = null;
  var dangApBan = null;    // Promise của lần ghi kết quả bàn đang chạy
  var dangLuu = 0;         // số lần luu() đang chạy
  var daGuiThuCham = {};   // "maBan|ma" đã gửi thư trong phiên này

  /** Các bản ghi đang chờ bàn: [{ khoa, id, loai, bg, cb }]. */
  function dsChoBan(maBan) {
    var d = canDuLieu(), ds = [];
    ['muc', 'cauHoi'].forEach(function (loai) {
      Object.keys(d[loai] || {}).forEach(function (id) {
        var bg = d[loai][id], cb = bg.choBan;
        if (cb && (!maBan || cb.maBan === maBan)) ds.push({ khoa: loai + '/' + id, id: id, loai: cb.loai, bg: bg, cb: cb });
      });
    });
    return ds;
  }
  function chuaCoDiem(cb) { return cb.cau.filter(function (c) { return !c.lech; }); }

  /** Lần bàn chưa có kết quả: [{ maBan, moLuc }]. */
  function cacBanCho() {
    var thay = {}, ds = [];
    dsChoBan().forEach(function (x) {
      if (thay[x.cb.maBan] || !chuaCoDiem(x.cb).length) return;
      thay[x.cb.maBan] = true;
      ds.push({ maBan: x.cb.maBan, moLuc: x.cb.moLuc });
    });
    return ds;
  }

  /** Đề của một lần trả lời, dùng chung cho lần bàn và thư chấm lại. mucId: mục sinh ra từ câu Học (nếu có). */
  function deCuaLan(loai, id, l, mucId) {
    var d = canDuLieu(), bg = (loai === 'hoc' ? d.cauHoi : d.muc)[id] || {}, co = Object.assign({ id: id }, bg);
    return {
      monId: bg.monId, mucId: loai === 'hoc' ? mucId || null : id, monTen: (d.mon[bg.monId] || {}).ten,
      cauHoi: loai === 'hoc' ? bg.cauHoi : l.cauHoi, tieuDe: loai === 'hoc' ? bg.cauHoi : bg.tieuDe,
      dapAnGoc: loai === 'hoc' ? String(TT().dapAnCauHoc(co)) : bg.dapAnGoc, nguonGoc: bg.nguonGoc || null,
      doanDoc: loai === 'hoc' ? doanDocCuaCau(co) : doanDocCuaMuc(co)
    };
  }

  /** Gửi thư "cham-lai" cho một lần trả lời. lan: thứ tự lần trả lời trong lượt, từ 1. */
  function guiThuChamLai(loai, id, mucId, l, lan, lyDo) {
    var de = deCuaLan(loai, id, l, mucId);
    var boiCanh = { loai: loai, mon: de.monTen, dapAnGoc: de.dapAnGoc, nguonGoc: de.nguonGoc,
      traLoi: l.traLoi, phanTram: l.phanTram, saiBanChat: l.saiBanChat, nguoiCham: l.nguoiCham };
    if (loai === 'hoc') boiCanh.cauHoiId = id; else { boiCanh.tieuDe = de.tieuDe; boiCanh.cap = l.cap; }
    return API().guiChamLai({ monId: de.monId, mucId: de.mucId, cauHoi: de.cauHoi, lyDo: lyDo, boiCanh: boiCanh,
      luot: { ngay: l.ngay, gio: l.gio, loai: loai, lan: lan } });
  }

  /** Trước khi lưu lượt: chọn câu đưa hai bên bàn và ghi thông tin chờ vào kết quả lượt. Trả các câu phải gửi thư. */
  function chuanBiBan(luot, kq) {
    if (!soCauBan) return kq.chamLai;
    var chon = TT().chonCauBan(kq.chamLai, luot, soCauBan());
    if (chon.gui.length) TT().ganChoBan(luot, kq, canDuLieu(), chon.gui, API().taoMaBan(), Date.now(), function (monId) { return sinhId(monId, 'loi'); });
    return chon.du;
  }

  /** Giữ bài chấm của Gemini cho lần trả lời vừa ghi, để lần bàn không phải nhờ Gemini chấm lại. */
  function giuBaiCham(x, cham) {
    if (!cham) return;
    (x.baiCham = x.baiCham || {})[x.lan.length - 1] = { phanTram: Number(cham.phanTram), saiBanChat: !!cham.saiBanChat,
      nhanXet: cham.nhanXet || '', dung: cham.dung || [], thieu: cham.thieu || [], sai: cham.sai || [] };
  }

  /** Dữ liệu gửi moBan của một lần bàn; null khi không còn câu nào chờ. */
  function deCham(maBan) {
    var cau = [], monId = null;
    dsChoBan(maBan).forEach(function (x) {
      monId = x.bg.monId;
      chuaCoDiem(x.cb).forEach(function (c) {
        var l = x.cb.lan[c.lan], de = deCuaLan(x.loai, x.id, l, x.cb.mucId);
        cau.push({ ma: c.ma, monId: de.monId, mucId: de.mucId, monTen: de.monTen, loaiLuot: x.loai, cauHoi: de.cauHoi, dapAnGoc: de.dapAnGoc,
          nguonGoc: de.nguonGoc, boiCanh: de.doanDoc, cap: x.loai === 'hoc' ? 1 : l.cap, dungGoiY: !!l.dungGoiY, traLoi: l.traLoi, baiGemini: c.baiGemini || null });
      });
    });
    return cau.length ? { maBan: maBan, loai: 'cham', monId: monId, cau: cau } : null;
  }

  /** Mục hoặc câu đang nằm trong lượt làm dở, hoặc đang "Làm lại": chưa đổi điểm. */
  function dangDungDo(x) {
    var mo = luotHienCo(), l = mo && !mo.luot.daLuu ? mo.luot : null;
    var mucId = x.loai === 'hoc' ? x.cb.mucId : x.id;
    if (l && (l.ds[x.id] || (mucId && l.ds[mucId]))) return true;
    var lai = lamLaiMo && lamLaiMo();
    return !!(lai && mucId && lai.mucId === mucId);
  }
  function dangBanGhi() { return !!(dangApBan || dangLuu || API().coLuotChoGui()); }

  /** Ghi ngầm: không báo "đang tải", không dùng hàng chờ của lượt học, vì kết quả bàn vẫn còn trên máy chủ. */
  function ghiNgam(thaoTac) {
    var d = canDuLieu();
    thaoTac.forEach(function (t) {
      var vt = t.duongDan.indexOf('/'), cu = (d[t.duongDan.slice(0, vt)] || {})[t.duongDan.slice(vt + 1)];
      // Số đếm của ngày tính từ bản đang có: máy khác vừa ghi thì phải báo xung đột để tính lại, không ghi đè.
      if (t.loai === 'merge' && cu) t.loai = 'update';
      if (t.loai === 'update') t.vGoc = (cu && cu._v) || 0;
    });
    function tai() { return API().taiDuLieu().then(function (moi) { D = moi; dangApBan = null; phat('cap-nhat', D); }); }
    var hua = dangApBan = API().luuLuot(d, thaoTac, true).then(tai, function (e) {
      if (e.ma === 'XUNG_DOT' || e.ma === 'KHONG_TIM_THAY') return tai().then(function () { throw e; });
      throw e;
    });
    function xong() { if (dangApBan === hua) dangApBan = null; }
    return hua.then(xong, function (e) { xong(); throw e; });
  }

  function thaoTacAp(ds, ketQua) {
    var d = canDuLieu(), tt = [];
    ds.forEach(function (x) {
      var moi = TT().apKetQuaBan(d, x.khoa, ketQua, sinhId, Date.now());
      d = API()._apCucBo(d, moi);
      tt = tt.concat(moi);
    });
    return tt;
  }

  /**
   * Áp kết quả một lần bàn. ketQua: { <mã câu>: { cach, diem, lech, claude, gemini } } đủ mọi câu; cach "khong-co" thì gửi thư.
   * Trả Promise true khi đã ghi; false khi chưa ghi được lúc này (đang lưu, hoặc mọi mục đều trong lượt làm dở).
   */
  function apBan(maBan, ketQua) {
    function conLam() {
      return dangBanGhi() ? [] : dsChoBan(maBan).filter(function (x) { return chuaCoDiem(x.cb).length && !dangDungDo(x); });
    }
    function chiChuaCo(ds) {   // câu còn lệch đã ghi trước đó thì không ghi lại
      var kq = {};
      ds.forEach(function (x) { chuaCoDiem(x.cb).forEach(function (c) { kq[c.ma] = ketQua[c.ma] || { cach: 'khong-co', diem: null }; }); });
      return kq;
    }
    var ds = conLam(), kq = chiChuaCo(ds), thu = [];
    if (!ds.length) return Promise.resolve(false);
    ds.forEach(function (x) {
      x.cb.cau.forEach(function (c) {
        var k = maBan + '|' + c.ma;
        if (!kq[c.ma] || kq[c.ma].cach !== 'khong-co' || daGuiThuCham[k]) return;
        daGuiThuCham[k] = true;
        thu.push(guiThuChamLai(x.loai, x.id, x.cb.mucId, x.cb.lan[c.lan], c.lan + 1, c.lyDo).catch(function (e) { delete daGuiThuCham[k]; throw e; }));
      });
    });
    return Promise.all(thu).then(function () {
      var con = conLam();
      if (!con.length) return false;
      return ghiNgam(thaoTacAp(con, chiChuaCo(con))).then(function () { return true; });
    });
  }

  function timKhoa(khoa) { return dsChoBan().filter(function (x) { return x.khoa === khoa; })[0] || null; }

  /** Hai bên vẫn lệch: người dùng chọn điểm của "claude" hoặc "gemini" cho một câu. Promise, xong thì 'cap-nhat' đã phát. */
  function chonDiemBan(khoa, ma, ben, daThuLai) {
    var x = timKhoa(khoa), c = x && x.cb.cau.filter(function (y) { return y.ma === ma && y.lech; })[0];
    if (!c) return Promise.reject(new Error('Câu này không còn chờ chọn điểm.'));
    var bai = (ben === 'claude' || ben === 'gemini') && c.lech[ben];
    if (!bai) return Promise.reject(new Error('Chọn điểm của Claude hoặc Gemini.'));
    if (dangBanGhi()) return Promise.reject(new Error('Đang lưu dữ liệu khác. Chờ một chút rồi chọn lại.'));
    if (dangDungDo(x)) return Promise.reject(new Error('Mục này đang nằm trong lượt làm dở. Làm xong lượt rồi chọn.'));
    var kq = {};
    kq[ma] = { cach: 'lech', chon: ben, lech: c.lech.lyDo, claude: c.lech.claude, gemini: c.lech.gemini, diem: Object.assign({}, bai, { nguoiCham: ben }) };
    return ghiNgam(thaoTacAp([x], kq)).catch(function (e) {
      if (e.ma !== 'XUNG_DOT' || daThuLai) throw e;
      return chonDiemBan(khoa, ma, ben, true);   // đã có bản mới nhất: tính lại một lần
    });
  }

  /** Đã xem kết quả: bỏ khỏi danh sách. Còn câu chờ chọn điểm hoặc đang bàn thì không bỏ được. */
  function daXemKetQuaBan(khoa) {
    var vt = khoa.indexOf('/'), bg = (canDuLieu()[khoa.slice(0, vt)] || {})[khoa.slice(vt + 1)];
    if (!bg || !bg.ketQuaBan) return Promise.resolve();
    if (bg.choBan && bg.choBan.maBan === bg.ketQuaBan.maBan) return Promise.reject(new Error('Câu này còn chờ chọn điểm.'));
    if (dangBanGhi()) return Promise.reject(new Error('Đang lưu dữ liệu khác. Chờ một chút rồi bấm lại.'));
    return ghiNgam([API().ThaoTac.update(khoa, { ketQuaBan: null }, 0)]);
  }

  /**
   * Danh sách cho giao diện, mới nhất trước. Mỗi mục: { khoa, loai ("hoc"·"on"), monId, tenMon, mucId, tieuDe, ngay,
   *   trangThai ("dang-ban"·"cho-chon"·"xong"), coLuotMoi (chỉ ghi nhận xét, không đổi màu), hocXong (câu Học nay tính là xong),
   *   doiMau, mauCu, mauMoi, capCu, capMoi, ngayOnCu, ngayOnMoi,
   *   cau: [{ ma, lan, cauHoi, traLoi, lyDo, cach ("dang-ban"·"thong-nhat"·"dung-lai"·"chi-claude"·"lech"·"khong-co": đã gửi thư), canChon, chon,
   *     phanTramCu, nguoiChamCu, phanTram, saiBanChat, nguoiCham, dung, thieu, sai, nhanXet, lech, claude, gemini }] }.
   */
  function dsChamLai() {
    var d = canDuLieu(), ds = [];
    ['muc', 'cauHoi'].forEach(function (loai) {
      Object.keys(d[loai] || {}).forEach(function (id) {
        var bg = d[loai][id], cb = bg.choBan || null, k = bg.ketQuaBan || null;
        if (!cb && !k) return;
        if (cb && k && k.maBan !== cb.maBan) k = null;   // kết quả của lần bàn trước
        var hoc = loai === 'cauHoi', choDiem = cb ? chuaCoDiem(cb) : [];
        var cau = (k ? k.cau : []).map(function (c) { return Object.assign({}, c, { canChon: c.cach === 'lech' && !c.chon }); })
          .concat(choDiem.map(function (c) {
            var l = cb.lan[c.lan];
            return { ma: c.ma, lan: c.lan + 1, cauHoi: hoc ? bg.cauHoi : l.cauHoi, traLoi: l.traLoi, lyDo: c.lyDo, cach: 'dang-ban', canChon: false, chon: null,
              phanTramCu: l.phanTram, nguoiChamCu: l.nguoiCham, phanTram: null };
          })).sort(function (a, b) { return a.lan - b.lan; });
        var tam = cb && cb.tam, moi = k || { mauCu: tam.mau, mauMoi: tam.mau, capCu: tam.cap, capMoi: tam.cap, ngayOnCu: tam.ngayOnKe, ngayOnMoi: tam.ngayOnKe };
        ds.push({
          khoa: loai + '/' + id, loai: hoc ? 'hoc' : 'on', monId: bg.monId, tenMon: (d.mon[bg.monId] || {}).ten || bg.monId,
          mucId: hoc ? bg.mucId || null : id, tieuDe: hoc ? bg.cauHoi : bg.tieuDe, ngay: (cb || k).ngay,
          trangThai: cau.some(function (c) { return c.canChon; }) ? 'cho-chon' : choDiem.length ? 'dang-ban' : 'xong',
          coLuotMoi: !!moi.coLuotMoi, hocXong: !!moi.hocXong, doiMau: moi.mauCu !== moi.mauMoi,
          mauCu: moi.mauCu, mauMoi: moi.mauMoi, capCu: moi.capCu, capMoi: moi.capMoi, ngayOnCu: moi.ngayOnCu, ngayOnMoi: moi.ngayOnMoi,
          _luc: k ? k.luc : cb.moLuc, cau: cau
        });
      });
    });
    return ds.sort(function (a, b) { return b._luc - a._luc; }).map(function (x) { delete x._luc; return x; });
  }

  /* ===================== Sổ lỗi (4.10) ===================== */

  /** Một lỗi kèm thông tin hiển thị: id, tenMon, canLamLai (ngayLamLai ≤ hôm nay), soLanSai, coMuc. */
  function moRongLoi(l, t) {
    var d = canDuLieu();
    return Object.assign({}, l, {
      tenMon: (d.mon[l.monId] || {}).ten || l.monId,
      canLamLai: !l.daLamLai && (!l.ngayLamLai || l.ngayLamLai <= t),
      soLanSai: l.soLanSai || 1, lanSai: l.lanSai || [], lamLai: l.lamLai || [],
      coMuc: !!(l.mucId && d.muc[l.mucId])
    });
  }

  /**
   * Sổ lỗi của một môn (monId không bắt buộc): { dangMo, daDong }.
   * dangMo: "chắc mà sai" lên đầu, rồi ngayLamLai sớm hơn. daDong: đóng gần nhất trước.
   */
  function soLoiCuaMon(monId) {
    var t = homNay();
    var ds = danhSach('soLoi').filter(function (l) { return !monId || l.monId === monId; })
      .map(function (l) { return moRongLoi(l, t); });
    return {
      dangMo: ds.filter(function (l) { return !l.daLamLai; }).sort(function (a, b) {
        if (!!a.uuTien !== !!b.uuTien) return a.uuTien ? -1 : 1;
        if ((a.ngayLamLai || '') !== (b.ngayLamLai || '')) return (a.ngayLamLai || '') < (b.ngayLamLai || '') ? -1 : 1;
        return (a.ngay || '') < (b.ngay || '') ? 1 : -1;
      }),
      daDong: ds.filter(function (l) { return l.daLamLai; }).sort(function (a, b) {
        return (a.dongLuc || '') < (b.dongLuc || '') ? 1 : (a.dongLuc || '') > (b.dongLuc || '') ? -1 : 0;
      })
    };
  }

  /** Đếm sổ lỗi theo môn (monId không bắt buộc): { dangMo, canLamLai, uuTien, daDong }. */
  function demLoi(monId) {
    var s = soLoiCuaMon(monId);
    return {
      dangMo: s.dangMo.length,
      canLamLai: s.dangMo.filter(function (l) { return l.canLamLai; }).length,
      uuTien: s.dangMo.filter(function (l) { return l.uuTien; }).length,
      daDong: s.daDong.length
    };
  }

  /**
   * "Làm lại" một lỗi đang mở (4.10): một câu nhớ lại theo cách khác — Gemini soạn ở cấp hiện tại của mục,
   * khác câu đã sai; Gemini lỗi → câu gốc. Xanh → đóng lỗi; không Xanh → giữ mở, dời ngày làm lại.
   * KHÔNG đổi mục ôn (màu, cấp, bậc, hệ số, lịch, lichSu). Không gửi Claude chấm lại.
   * Trả bộ điều khiển: cauHienTai (Promise), xinGoiY, chamTuLuan, dapAnGocChoTuCham, traLoi (Promise),
   * xemDapAn (Promise), daXong, huy.
   */
  function batDauLamLai(loiId) {
    var d = canDuLieu(), l0 = d.soLoi[loiId];
    if (!l0) throw new Error('Không có lỗi này.');
    if (l0.daLamLai) throw new Error('Lỗi này đã đóng.');
    if (!l0.mucId || !d.muc[l0.mucId]) throw new Error('Mục ôn của lỗi này không còn.');
    var cau = null, dangSoan = null, dungGoiY = false, choTuCham = false, ketQua = null, dangLuu = false, hien = null, daHuy = false;

    /** Câu "Làm lại" đang hiện mà chưa trả lời, cho Góc hỏi. */
    function cauChoGocHoi() {
      var l = canDuLieu().soLoi[loiId], m = canDuLieu().muc[l0.mucId];
      if (!hien || ketQua || dangLuu || !l || l.daLamLai || !m) return null;
      var muc = Object.assign({ id: l0.mucId }, m);
      return { ma: hien.ma, luc: hien.luc, loai: 'lam-lai', monId: m.monId, mucId: l0.mucId, cauHoiId: m.cauHoiId || null,
        lanDau: true, daVang: dungGoiY, boiCanh: boiCanhMuc(muc, { cauHoi: cau.cauHoi }),
        _nguon: { haVang: function () { dungGoiY = true; }, xemDapAn: function (chu) { return dk.xemDapAn(chu || ''); } } };
    }
    function thoiGocHoi() {
      if (lamLaiMo === cauChoGocHoi) lamLaiMo = null;
      if (dangNop && hien && dangNop.ma === hien.ma) dangNop = null;
      hien = null;
    }

    function loiHienTai() {
      var l = canDuLieu().soLoi[loiId];
      if (!l) throw new Error('Lỗi này đã bị xóa.');
      if (l.daLamLai && !ketQua) throw new Error('Lỗi này đã đóng.');
      return Object.assign({ id: loiId }, l);
    }
    function mucHienTai() {
      var m = mucGoc(l0.mucId);
      if (!m) throw new Error('Mục ôn của lỗi này không còn.');
      return m;
    }
    function canCau() { if (!cau) throw new Error('Câu chưa được soạn — gọi cauHienTai() trước.'); return cau; }
    // Gemini rà chéo T32: hàm trả Promise thì lỗi kiểm tra đầu hàm cũng phải thành Promise.reject, không ném đồng bộ.
    function hua(fn) {
      return function () {
        try { return Promise.resolve(fn.apply(null, arguments)); } catch (e) { return Promise.reject(e); }
      };
    }
    /** Câu hỏi gần nhất của lỗi (lần sai đầu, các lần sai thêm, các lần làm lại) để Gemini không hỏi lặp (6.5). */
    function cauDaSai(l) {
      var ds = [{ ngay: l.ngay || '', cauHoi: l.cauHoi }].concat(l.lanSai || [], l.lamLai || [])
        .filter(function (x) { return x && x.cauHoi; });
      var gan = null;
      ds.forEach(function (x) { if (!gan || (x.ngay || '') >= (gan.ngay || '')) gan = x; });
      return gan ? gan.cauHoi : null;
    }
    function ghi(kq, o) {
      if (ketQua) return Promise.resolve(ketQua);
      if (dangLuu) return Promise.reject(new Error('Đang lưu.'));
      var l = loiHienTai(), m = mucHienTai();
      var r = TT().ketQuaLamLai(l, Object.assign({ cauHoi: canCau().cauHoi, dungGoiY: dungGoiY }, kq));
      var dangLam = cauChoGocHoi();
      dangLuu = true;
      return luu([API().ThaoTac.update('soLoi/' + loiId, r.loi, l._v || 0)]).then(function () {
        dangLuu = false;
        ketQua = { mau: r.mau, dong: r.dong, ngayLamLai: r.dong ? null : r.loi.ngayLamLai, dapAn: m.dapAnGoc, nguonGoc: m.nguonGoc || null };
        thoiGocHoi();
        if (dangLam && !daHuy) nhoVuaXong(dangLam, o);
        baoCauDangLam();
        return ketQua;
      }, function (e) { dangLuu = false; throw e; });
    }

    var dk = {
      /** Promise { loi: { id, tieuDe, tenMon, saiGi, loaiLoi, soLanSai, uuTien }, muc: { id, tieuDe, chuDe, mauHienTai }, boiCanh, cau: { cauHoi, cap, nguon } }. */
      cauHienTai: hua(function () {
        var l = loiHienTai(), m = mucHienTai(), mon = canDuLieu().mon[m.monId] || {};
        var goc = cauGocCuaMuc(m);
        var cap = TT().capCauOn(m, 'chinh');
        if (!dangSoan) {
          dangSoan = API().raCauGemini({
            cheDo: 'nho-lai', monTen: mon.ten, cap: cap, tieuDe: m.tieuDe, dapAnGoc: m.dapAnGoc,
            nguonGoc: m.nguonGoc, boiCanh: doanDocCuaMuc(m), cauTruoc: cauDaSai(l)
          }).then(function (r) { return { cauHoi: r.cauHoi, cap: cap, nguon: 'gemini' }; },
            function () { return { cauHoi: goc ? goc.cauHoi : m.tieuDe, cap: cap, nguon: 'cau-goc-du-phong' }; })
            .then(function (c) { cau = c; return c; });
        }
        return dangSoan.then(function (c) {
          if (!hien && !ketQua && !daHuy) {
            var luc = Date.now();
            hien = { luc: luc, ma: ['lam-lai', loiId, luc].join('|') };
            lamLaiMo = cauChoGocHoi; vuaXong = null;
            baoCauDangLam();
          }
          var e = moRongLoi(l, homNay());
          return {
            loi: { id: loiId, tieuDe: e.tieuDe, tenMon: e.tenMon, saiGi: e.saiGi || '', loaiLoi: e.loaiLoi || null, soLanSai: e.soLanSai, uuTien: !!e.uuTien },
            muc: { id: m.id, tieuDe: m.tieuDe, chuDe: m.chuDe, mauHienTai: TT().mauHienTai(m, homNay()) },
            boiCanh: (goc && goc.boiCanh) || m.boiCanh || null,
            cau: { cauHoi: c.cauHoi, cap: c.cap, nguon: c.nguon }
          };
        });
      }),
      /** "Xin gợi ý": lần làm lại này tối đa Vàng (không đóng được lỗi). Promise chuỗi gợi ý. */
      xinGoiY: hua(function () {
        var c = canCau(), m = mucHienTai();
        dungGoiY = true;
        return layGoiY({ boiCanh: doanDocCuaMuc(m), monId: m.monId, cap: c.cap, cauHoi: c.cauHoi, luaChon: null, dapAn: m.dapAnGoc });
      }),
      /** Chấm bằng Gemini (chưa ghi). Lỗi → giao diện cho tự chấm rồi gọi traLoi({ tuCham }). */
      chamTuLuan: hua(function (traLoi) {
        var c = canCau(), m = mucHienTai(), mon = canDuLieu().mon[m.monId] || {};
        var huaCham = chamQuaMayChu({
          loaiLuot: 'lam-lai', boiCanh: doanDocCuaMuc(m), monTen: mon.ten, cap: c.cap, cauHoi: c.cauHoi, dapAnGoc: m.dapAnGoc, nguonGoc: m.nguonGoc,
          dungGoiY: dungGoiY, traLoi: traLoi
        });
        return (hien ? theoDoiNop(hien.ma, huaCham) : huaCham).catch(function (e) { choTuCham = true; throw e; });
      }),
      /** Đáp án gốc để tự chấm — chỉ sau khi chamTuLuan lỗi. Trả { dapAnGoc, nguonGoc }. */
      dapAnGocChoTuCham: function () {
        if (!choTuCham) throw new Error('Chỉ xem đáp án gốc để tự chấm khi Gemini chưa chấm được câu này.');
        var m = mucHienTai();
        return { dapAnGoc: m.dapAnGoc, nguonGoc: m.nguonGoc || null };
      },
      /** Ghi câu trả lời: { traLoi, cham } hoặc { traLoi, tuCham: { phanTram, saiBanChat } }. Promise { mau, dong, ngayLamLai, dapAn, nguonGoc }. */
      traLoi: hua(function (o) {
        var kq = { traLoi: o.traLoi };
        if (o.cham) { kq.phanTram = o.cham.phanTram; kq.saiBanChat = o.cham.saiBanChat; kq.nguoiCham = o.cham.nguoiCham || 'gemini'; }
        else if (o.tuCham) { kq.phanTram = o.tuCham.phanTram; kq.saiBanChat = o.tuCham.saiBanChat; kq.nguoiCham = 'tu-cham'; }
        else throw new Error('Thiếu kết quả chấm.');
        return ghi(kq, o);
      }),
      /** "Xem đáp án": lần làm lại này Đỏ, lỗi giữ mở. */
      xemDapAn: hua(function (traLoiDangGo) { return ghi({ traLoi: traLoiDangGo, xemDapAn: true }); }),
      daXong: function () { return !!ketQua; },
      huy: function () { daHuy = true; thoiGocHoi(); baoCauDangLam(); }
    };
    return dk;
  }

  /* ===================== Rep (4.15) ===================== */

  /** Các rep hôm nay, theo giờ bắt đầu. */
  function repHomNay() {
    var t = TT().bayGio(dongHo()).ngay;
    return danhSach('rep').filter(function (r) { return r.ngay === t; })
      .sort(function (a, b) { return (a.batDau || 0) - (b.batDau || 0); });
  }

  /**
   * Gợi ý khi chọn trạng thái: { moDuoc, lyDo, doDai, min, max, rutNgan, loiKhuyen, conLaiTran, nghi: { phut, min, max } | null }.
   */
  function goiYRep(trangThai) {
    var con = tapTrungHomNay().conLai;
    var g = TT().goiYDoDaiRep(trangThai, con);
    var b = TT().BANG_REP[trangThai];
    return Object.assign({}, g, { conLaiTran: con, nghi: b ? { phut: b.nghi, min: b.nghiMin, max: b.nghiMax } : null });
  }

  /**
   * Thông tin trước khi mở rep cho một môn ({ monId }) hoặc việc khác ({ viecKhac }):
   * { repTruoc: { ngay, mucTieu, soMucTieu, dat, diemDung, buocSau } | null, nhacDo3Rep, loiNhac }.
   */
  function thongTinMoRep(o) {
    var khoa = TT().khoaViecRep(o || {});
    var daDong = danhSach('rep').filter(function (r) { return r.ketThuc && TT().khoaViecRep(r) === khoa; })
      .sort(function (a, b) { return (b.batDau || 0) - (a.batDau || 0); });
    var t = daDong[0] || null;
    var nhac = TT().nhacDo3Rep(daDong);
    return {
      repTruoc: t ? { ngay: t.ngay, mucTieu: t.mucTieu, soMucTieu: t.soMucTieu, dat: t.dat, diemDung: t.diemDung || '', buocSau: t.buocSau || '' } : null,
      nhacDo3Rep: nhac, loiNhac: nhac ? TT().LOI_NHAC_DO_3_REP : null
    };
  }

  /** Gọi một lệnh rep của máy chủ rồi tải lại; lỗi thì phát 'loi' (XUNG_DOT: tải lại rồi ném). */
  function goiRep(hua) {
    return hua.then(function (kq) { return taiLai().then(function () { return kq; }); }, function (loi) {
      phat('loi', loi);
      if (loi && loi.ma === 'XUNG_DOT') return taiLai().then(function () { throw loi; });
      throw loi;
    });
  }

  function hetGioNghi(r, now) { return r.pha === 'nghi' && now >= (r.batDauNghi || 0) + (r.phutNghi || 0) * 60000; }

  function ketThucNghi_(id, r, now) {
    var kt = Math.min(now, (r.batDauNghi || now) + (r.phutNghi || 0) * 60000);
    return goiRep(API().dongRep(id, { pha: 'xong', ketThucNghi: kt }, r._v || 0));
  }

  /**
   * Mở rep (4.15). o = { trangThai ("cao"·"binh-thuong"·"yeu"), monId | viecKhac, mucTieu, soMucTieu, doDai (không bắt buộc) }.
   * Rep trước đang nghỉ mà đã hết giờ nghỉ → tự kết thúc nghỉ đúng giờ dự kiến rồi mở. Trả Promise bộ điều khiển rep.
   */
  function moRep(o) {
    try {
      o = o || {};
      var d = canDuLieu(), now = dongHo();
      if (TT().TRANG_THAI_REP.indexOf(o.trangThai) < 0) throw new Error('Hãy chọn trạng thái.');
      if (o.trangThai === 'can') throw new Error(TT().LOI_KHUYEN_CAN);
      var cu = repDangMo();
      if (cu && !hetGioNghi(cu, now)) throw new Error('Đang có một rep chưa xong. Hãy đóng rep đó (và nghỉ) trước.');
      var monId = o.monId || null, viecKhac = monId ? null : String(o.viecKhac || '').trim();
      if (monId && !d.mon[monId]) throw new Error('Không có môn này.');
      if (!monId && !viecKhac) throw new Error('Hãy chọn môn hoặc nhập tên việc khác.');
      var mucTieu = String(o.mucTieu || '').trim();
      var so = Number(o.soMucTieu);
      if (!mucTieu) throw new Error('Hãy ghi mục tiêu của rep.');
      if (!isFinite(so) || so <= 0) throw new Error('Mục tiêu cần một con số lớn hơn 0.');
      var batDau = function () {
        var n = dongHo();
        var doDai = TT().kiemDoDaiRep(o.trangThai, o.doDai, tapTrungHomNay().conLai);
        var r = {
          ngay: TT().bayGio(n).ngay, monId: monId, tenMon: monId ? d.mon[monId].ten : viecKhac, viecKhac: viecKhac,
          mucTieu: mucTieu, soMucTieu: so, dat: null, trangThai: o.trangThai, doDai: doDai,
          batDau: n, ketThucDuKien: n + doDai * 60000, giaHan: false, pha: 'hoc', phepThu: [], dungSom: false
        };
        return goiRep(API().moRep(r)).then(function (kq) { return boDieuKhienRep(kq.repId); });
      };
      if (cu) return ketThucNghi_(cu.id, cu, now).then(batDau);
      TT().kiemDoDaiRep(o.trangThai, o.doDai, tapTrungHomNay().conLai);
      return batDau();
    } catch (e) { return Promise.reject(e); }
  }

  /** Bộ điều khiển của rep chưa xong (mở lại trang), hoặc null. */
  function repHienTai() {
    var r = repDangMo();
    return r ? boDieuKhienRep(r.id) : null;
  }

  /**
   * Bộ điều khiển một rep. Giao diện gọi trangThai() mỗi giây để vẽ đếm ngược; mọi luật nằm ở đây.
   * buoc: "hoc" · "hoi-den-gio" (đến giờ, chưa trả lời) · "vuot" · "dong" (đang ghi điểm dừng) · "nghi" · "xong".
   */
  function boDieuKhienRep(repId) {
    var choDong = null;   // { ketThuc, dungSom } — chờ người dùng ghi điểm dừng
    function lay() {
      var r = canDuLieu().rep[repId];
      if (!r) throw new Error('Không có rep này.');
      return Object.assign({ id: repId }, r);
    }
    function hua(fn) {
      return function () { try { return Promise.resolve(fn.apply(null, arguments)); } catch (e) { return Promise.reject(e); } };
    }
    function capNhat(r, them) {
      return luu([API().ThaoTac.update('rep/' + repId, them, r._v || 0)]);
    }
    function phutDuKien(r) { return Math.round((r.ketThucDuKien - r.batDau) / 60000); }

    var dk = {
      id: repId,
      /** Trạng thái để vẽ. Không gọi máy chủ. */
      trangThai: function () {
        var r = lay(), now = dongHo();
        var buoc = r.pha === 'xong' ? 'xong' : r.pha === 'nghi' ? 'nghi' : choDong ? 'dong'
          : r.pha === 'vuot' ? 'vuot' : now >= r.ketThucDuKien ? 'hoi-den-gio' : 'hoc';
        var nghi = null;
        if (r.pha === 'nghi') {
          var hetNghi = (r.batDauNghi || now) + (r.phutNghi || 0) * 60000;
          nghi = { phutNghi: r.phutNghi, conLaiGiay: Math.max(0, Math.ceil((hetNghi - now) / 1000)), hetGio: now >= hetNghi };
        }
        var dangTinh = buoc === 'hoc' || buoc === 'vuot' || buoc === 'hoi-den-gio';
        return {
          buoc: buoc,
          rep: { id: repId, ngay: r.ngay, tenMon: r.tenMon, monId: r.monId || null, viecKhac: r.viecKhac || null, mucTieu: r.mucTieu,
            soMucTieu: r.soMucTieu, trangThai: r.trangThai, doDai: phutDuKien(r), batDau: r.batDau, ketThucDuKien: r.ketThucDuKien,
            giaHan: !!r.giaHan, soPhepThu: (r.phepThu || []).length },
          conLaiGiay: buoc === 'hoc' ? Math.max(0, Math.ceil((r.ketThucDuKien - now) / 1000)) : 0,
          daHocGiay: dangTinh ? Math.max(0, Math.floor((now - r.batDau) / 1000)) : null,
          vuotGiay: buoc === 'vuot' ? Math.max(0, Math.floor((now - r.ketThucDuKien) / 1000)) : 0,
          qua90: dangTinh && now - r.batDau > TT().REP_TOI_DA * 60000,
          coTheGiaHan: !choDong && TT().coTheGiaHanRep(r, now),
          // Đề xuất Gemini T18: được bỏ bước đóng để học tiếp (vừa qua phép thử, chưa đến giờ kết thúc)
          coTheBoDong: !!choDong && r.pha === 'hoc' && now < r.ketThucDuKien,
          giaHanToiDa: TT().REP_TOI_DA,
          nghi: nghi
        };
      },
      /** Gia hạn rep Cao ở phút 50 (một lần), đến tối đa 90 phút tính từ lúc bắt đầu (mặc định 90). */
      giaHan: hua(function (doDaiMoi) {
        var r = lay(), now = dongHo();
        if (!TT().coTheGiaHanRep(r, now)) throw new Error('Chỉ gia hạn rep Cao, một lần, từ phút 50 đến trước giờ kết thúc.');
        var x = doDaiMoi === undefined || doDaiMoi === null || doDaiMoi === '' ? TT().REP_TOI_DA : Number(doDaiMoi);
        var kt = r.batDau + x * 60000;
        if (!isFinite(x) || Math.round(x) !== x || x > TT().REP_TOI_DA || kt <= r.ketThucDuKien || kt <= now) {
          throw new Error('Độ dài mới phải lớn hơn hiện tại và không quá ' + TT().REP_TOI_DA + ' phút.');
        }
        return goiRep(API().giaHanRep(repId, kt, r._v || 0)).then(function () { return true; });
      }),
      /** Kết quả phép thử 2 phút (giao diện đếm 2 phút rồi hỏi). troiChay → sang đóng rep sớm. Promise { dong, hetGio }. */
      ghiPhepThu: hua(function (troiChay) {
        var r = lay(), now = dongHo();
        if (r.pha !== 'hoc' || choDong) throw new Error('Phép thử chỉ dùng khi rep đang học.');
        // Gemini rà chéo T33: phép thử xong khi đã qua giờ kết thúc dự kiến → không tính dừng sớm;
        // vẫn ghi lần thử, rep chuyển sang bước hỏi "Đã dừng đúng giờ / Vẫn đang làm".
        var hetGio = now >= r.ketThucDuKien;
        return capNhat(r, { phepThu: (r.phepThu || []).concat([{ luc: now, troiChay: !!troiChay }]) }).then(function () {
          if (troiChay && !hetGio) choDong = { ketThuc: now, dungSom: true };
          return { dong: !!troiChay && !hetGio, hetGio: hetGio };
        });
      }),
      /** Đến giờ kết thúc dự kiến: dungDungGio true → đóng tại giờ dự kiến; false → tính giờ vượt (pha "vuot"). */
      denGio: hua(function (dungDungGio) {
        var r = lay(), now = dongHo();
        if (r.pha !== 'hoc' || now < r.ketThucDuKien) throw new Error('Chưa đến giờ kết thúc dự kiến.');
        if (dungDungGio) { choDong = { ketThuc: r.ketThucDuKien, dungSom: false }; return true; }
        return capNhat(r, { pha: 'vuot' }).then(function () { return true; });
      }),
      /** Đang vượt giờ: bấm "Xong" / "Dừng" → đóng tại lúc bấm. */
      xongVuot: function () {
        var r = lay();
        if (r.pha !== 'vuot') throw new Error('Rep không ở giờ vượt.');
        choDong = { ketThuc: dongHo(), dungSom: false };
        return true;
      },
      /** Bỏ bước đóng (chỉ khi chưa đến giờ kết thúc, vd. vừa qua phép thử mà muốn làm tiếp). */
      boDong: function () {
        var r = lay();
        if (!choDong || r.pha !== 'hoc' || dongHo() >= r.ketThucDuKien) return false;
        choDong = null; return true;
      },
      /** Xem trước khi đóng: { ketThuc, phutHoc, phutVuot, dungSom, nghi: { phut, min, max, dai } }. */
      xemTruocDong: function () {
        var r = lay();
        if (!choDong) throw new Error('Chưa đến bước đóng rep.');
        var p = TT().tinhPhutRep(r, choDong.ketThuc);
        var soYeu = TT().soRepYeuLienTiep(repHomNay().filter(function (x) { return x.id !== repId; }).concat([r]));
        return Object.assign({ ketThuc: choDong.ketThuc, dungSom: choDong.dungSom }, p, { nghi: TT().goiYNghiRep(r.trangThai, p.phutHoc, soYeu) });
      },
      /** Đóng rep: { diemDung, buocSau, dat, phutNghi (không bắt buộc) } → sang nghỉ. */
      dong: hua(function (o) {
        o = o || {};
        var r = lay();
        if (!choDong) throw new Error('Chưa đến bước đóng rep.');
        var diemDung = String(o.diemDung || '').trim(), buocSau = String(o.buocSau || '').trim(), dat = Number(o.dat);
        if (!diemDung) throw new Error('Hãy ghi điểm dừng.');
        if (!buocSau) throw new Error('Hãy ghi bước đầu tiên của rep sau.');
        if (o.dat === '' || o.dat === null || o.dat === undefined || !isFinite(dat) || dat < 0) throw new Error('Hãy ghi số đã đạt (từ 0).');
        var xt = dk.xemTruocDong();
        var phutNghi = o.phutNghi === undefined || o.phutNghi === null || o.phutNghi === '' ? xt.nghi.phut : Number(o.phutNghi);
        if (!isFinite(phutNghi) || Math.round(phutNghi) !== phutNghi || phutNghi < xt.nghi.min || phutNghi > xt.nghi.max) {
          throw new Error('Thời gian nghỉ phải từ ' + xt.nghi.min + ' đến ' + xt.nghi.max + ' phút.');
        }
        var cn = { ketThuc: xt.ketThuc, phutHoc: xt.phutHoc, phutVuot: xt.phutVuot, dungSom: xt.dungSom,
          diemDung: diemDung, buocSau: buocSau, dat: dat, pha: 'nghi', phutNghi: phutNghi, batDauNghi: dongHo() };
        return goiRep(API().dongRep(repId, cn, r._v || 0)).then(function () { choDong = null; return true; });
      }),
      /** Kết thúc nghỉ (được sớm; trễ thì tính đúng giờ dự kiến) → rep xong. */
      xongNghi: hua(function () {
        var r = lay();
        if (r.pha !== 'nghi') throw new Error('Rep không ở giờ nghỉ.');
        return ketThucNghi_(repId, r, dongHo()).then(function () { return true; });
      })
    };
    return dk;
  }

  /* ===================== Xuất ===================== */

  goc.WebHocDuLieu = {
    on: on, off: off,
    taiLai: taiLai, dangTai: function () { return dangTai; }, daTai: function () { return !!D; },
    duLieu: function () { return D; },
    luu: luu, luuKetQuaLuot: luuKetQuaLuot,

    danhSachMon: danhSachMon, layMon: layMon, lichThi: lichThi, HINH_THUC: HINH_THUC.slice(),
    cacMucCuaMon: cacMucCuaMon, denHanCuaMon: denHanCuaMon, cauHocCuaMon: cauHocCuaMon,
    loiCanLamLai: loiCanLamLai, soLoi: soLoi, soLoiCuaMon: soLoiCuaMon, demLoi: demLoi, batDauLamLai: batDauLamLai,
    tapTrungHomNay: tapTrungHomNay, repDangMo: repDangMo,
    repHomNay: repHomNay, goiYRep: goiYRep, thongTinMoRep: thongTinMoRep, moRep: moRep, repHienTai: repHienTai,
    _datDongHo: function (fn) { dongHo = fn || function () { return Date.now(); }; }, nhipOn: nhipOn, lichOn: lichOn, cauHinh: cauHinh,

    luuMon: luuMon, xoaMon: xoaMon, demKhiXoaMon: demKhiXoaMon,
    luuCauHinh: luuCauHinh,

    themCauHoc: themCauHoc, themNhieuCauHoc: themNhieuCauHoc, suaCauHoc: suaCauHoc,
    xoaCauHoc: xoaCauHoc, demKhiXoaCauHoc: demKhiXoaCauHoc, cacChuDe: cacChuDe, cacNhom: cacNhom,
    dapAnCauHoc: function (cau) { return TT().dapAnCauHoc(cau); },

    // Thư viện 02 và khay chờ (SPEC 3.3, 3.5)
    khay: {
      thuVien: thuVien, tai: taiKhay, daTai: function () { return !!KH; }, danhSach: dsKhay, dangChay: function () { return dangNhap; },
      tachFile: tachFile, xemFile: xemFile, taiLen: taiLen, boTam: boTam, TRANG_MOI_LAN: TRANG_MOI_LAN, _datThuNhoAnh: function (fn) { thuNhoAnh = fn || thuNhoAnhThat; },
      timDapAn: timDapAnKhay, sua: suaKhay, bo: boKhay, duyet: duyetKhay
    },

    batDauLuotHoc: batDauLuotHoc, tiepTucLuotHoc: tiepTucLuotHoc, luotDangDo: luotDangDo,
    boLuotDangDo: boLuotDangDo, giaiThichChiTiet: giaiThichChiTiet,

    CHE_DO_ON: CHE_DO_ON.slice(), batDauLuotOn: batDauLuotOn, tiepTucLuotOn: tiepTucLuotOn,
    demOnHomNay: demOnHomNay, giaiThichChiTietMuc: giaiThichChiTietMuc,

    cauDangLam: cauDangLam,
    // Chỉ goc-hoi.js dùng; giao diện không gọi (có đáp án gốc bên trong).
    _gocHoi: {
      cauDangLam: cauDangLamDayDu, haVang: haVang, nhanDo: nhanDo,
      vuaXong: function () { return vuaXong; },
      // Hai bên bàn chấm (T38).
      datBanCham: function (fn) { soCauBan = fn || null; }, cacBanCho: cacBanCho, deCham: deCham, apBan: apBan,
      dsChamLai: dsChamLai, chonDiem: chonDiemBan, daXemChamLai: daXemKetQuaBan,
      // Trả { monId, mucId, cauHoiId, boiCanh }, null khi không còn mục hoặc câu đó.
      boiCanhCuaCauHoc: function (id) {
        var c = canDuLieu().cauHoi[id];
        return c ? { monId: c.monId, mucId: c.mucId || null, cauHoiId: id, boiCanh: boiCanhCauHoc(Object.assign({ id: id }, c)) } : null;
      },
      boiCanhCuaMuc: function (id) {
        var m = canDuLieu().muc[id];
        return m ? { monId: m.monId, mucId: id, cauHoiId: m.cauHoiId || null, boiCanh: boiCanhMuc(Object.assign({ id: id }, m), null) } : null;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
