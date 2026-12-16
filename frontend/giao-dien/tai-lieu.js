/**
 * Web học — Giao diện thư viện 02, tải file lên và khay chờ (T23, T26, SPEC.md mục 3.3, 3.5, 3.6, 10).
 * Chỉ gọi WebHocDuLieu (và WebHocDuLieu.khay) cùng tiện ích trong WebHocUI.
 */
(function (goc, taiLieu) {
  'use strict';

  var SO_CAU_MOI_TRANG = 30;
  var CHU_CAI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  var trangThai = {
    daGanDOM: false,
    daDangXuat: false,
    phienDangNhap: 1,
    daGoiTaiKhayLanDau: false,
    dangMo: false,
    tabCon: 'khay', // 'khay' | 'thu-vien' | 'tai-len'
    choChonTabTheoKhay: false,
    thuVienCanTaiLai: false,

    // Khay chờ
    dangTaiKhay: false,
    loiTaiKhay: null,
    locMon: '',
    locTrangThai: 'tat-ca', // 'tat-ca' | 'san-sang' | 'chua-co' | 'can-xem-ky'
    soHienThi: SO_CAU_MOI_TRANG,
    daChon: {},
    moChiTiet: {},
    moSoSanh: {},
    banSua: {},
    dangDuyet: false,
    ketQuaDuyet: null,
    dangTim: false,
    timBatDauLuc: 0,
    timDaXong: 0,
    timTong: 0,
    timCoTienDo: false,
    ketQuaTim: null,
    thongBaoKhay: null,
    thongBaoTaiKhayThanh: null,
    canhBaoSuaDo: '',
    hopThoaiBo: {
      dangMo: false,
      ids: [],
      dangBo: false,
      loi: '',
      khoaFocusTruoc: ''
    },

    // Thư viện 02
    thuVien: null,
    dangTaiThuVien: false,
    loiThuVien: null,
    thuMucDong: {},
    monFileChon: {},
    khoangTrangFile: {},
    loiFile: {},
    dangTachFileId: null,
    tachBatDauLuc: 0,
    tachBuoc: 'tach',
    tachDonVi: 'dòng',
    tachDongXong: 0,
    tachTongDong: 0,
    tachCoTienDo: false,
    ketQuaFile: {},
    ketQuaTaiKhayFile: {},

    // Tải file lên
    taiLen: {
      canVeLai: true,
      demUid: 0,
      mucChon: [],
      gopAnh: true,
      tenTaiLieuAnh: '',
      monId: '',
      cach: '02',
      chiLuu: false,
      thongBaoKeoTha: '',
      anhXemUid: null,
      anhXemUrl: null,
      anhXemLoi: '',
      dangChay: false,
      batDauLuc: 0,
      tienDo: null,
      loiTong: '',
      ketQuaDocs: [],
      dangTachDocId: null,
      tachDocBatDauLuc: 0,
      tachDocBuoc: 'tach',
      tachDocDonVi: 'dòng',
      tachDocDaXong: 0,
      tachDocTong: 0,
      tachDocCoTienDo: false,
      hoiTaiFileKhac: false,
      hoiGuiLuotMoi: false
    }
  };

  var boDemGiay = null;
  var dangVeToanBo = false;
  var coHoTroThuMuc = false;
  var lanYeuCauThuVien = 0;
  var phanTuGoc = {
    vung: null,
    khung: null,
    demHeader: null,
    nutMoDong: null,
    than: null,
    nutTabKhay: null,
    nutTabThuVien: null,
    nutTabTaiLen: null,
    vungKhay: null,
    vungThuVien: null,
    vungTaiLen: null,
    oFileChon: null,
    oFileThuMuc: null
  };

  /* ===================== Tiện ích chung ===================== */

  function tao(the, lop, noiDung) {
    var el = taiLieu.createElement(the);
    if (lop) el.className = lop;
    if (noiDung !== undefined && noiDung !== null) el.textContent = String(noiDung);
    return el;
  }

  function layKhay() {
    return goc.WebHocDuLieu && goc.WebHocDuLieu.khay ? goc.WebHocDuLieu.khay : null;
  }

  function coGiamChuyenDong() {
    return !!(goc.matchMedia && goc.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function daDangNhap() {
    if (trangThai.daDangXuat) return false;
    var ungDung = taiLieu.getElementById('ungDung');
    if (ungDung && ungDung.hidden) return false;
    return true;
  }

  function sanSangHien() {
    return daDangNhap() && !!(goc.WebHocDuLieu && typeof goc.WebHocDuLieu.daTai === 'function' && goc.WebHocDuLieu.daTai() && layKhay());
  }

  function layDanhSachKhay(monId) {
    if (!sanSangHien()) return [];
    var K = layKhay();
    if (!K || typeof K.danhSach !== 'function') return [];
    try {
      return K.danhSach(monId || undefined) || [];
    } catch (e) {
      return [];
    }
  }

  function dangChayViecDai() {
    var K = layKhay();
    return !!(
      trangThai.dangTachFileId ||
      trangThai.dangTim ||
      trangThai.taiLen.dangChay ||
      trangThai.taiLen.dangTachDocId ||
      (K && typeof K.dangChay === 'function' && K.dangChay())
    );
  }

  function layCauHocWeb() {
    if (!goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) return {};
    var dl = typeof goc.WebHocDuLieu.duLieu === 'function' ? goc.WebHocDuLieu.duLieu() : null;
    return dl && dl.cauHoi ? dl.cauHoi : {};
  }

  function tenMonTheoId(monId) {
    if (!monId) return '';
    if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.layMon === 'function') {
      var m = goc.WebHocDuLieu.layMon(monId);
      if (m && m.ten) return m.ten;
    }
    return String(monId);
  }

  function laTracNghiem(c) {
    return !!(c && Array.isArray(c.luaChon) && c.luaChon.length > 0);
  }

  function coDapAnCau(c) {
    if (!c) return false;
    return c.dapAn !== null && c.dapAn !== undefined && String(c.dapAn).trim() !== '';
  }

  function chiSoDapAnTN(c) {
    if (!laTracNghiem(c) || !coDapAnCau(c)) return null;
    var n = Number(c.dapAn);
    if (isNaN(n) || n < 0 || n >= c.luaChon.length || Math.floor(n) !== n) return null;
    return n;
  }

  function dinhDangDapAnTrongKhay(c) {
    if (!c || !coDapAnCau(c)) return 'Chưa có đáp án';
    if (laTracNghiem(c)) {
      var idx = chiSoDapAnTN(c);
      if (idx !== null) {
        var nhan = CHU_CAI[idx] || String(idx + 1);
        return nhan + '. ' + String(c.luaChon[idx] || '');
      }
      return String(c.dapAn);
    }
    return String(c.dapAn);
  }

  function dinhDangKichThuoc(bytes) {
    if (bytes === null || bytes === undefined || bytes === '' || isNaN(Number(bytes))) return '';
    var b = Number(bytes);
    if (b < 0) return '';
    if (b === 0) return '0 B';
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(b >= 10240 ? 0 : 1).replace('.', ',') + ' KB';
    return (b / (1024 * 1024)).toFixed(1).replace('.', ',') + ' MB';
  }

  function dinhDangNgaySua(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = d.getFullYear();
    return dd + '/' + mm + '/' + yyyy;
  }

  function loiThongBao(loi, macDinh) {
    if (!loi) return macDinh || 'Đã xảy ra lỗi. Vui lòng thử lại.';
    if (typeof loi === 'string') return loi;
    return loi.thongBao || loi.message || macDinh || 'Đã xảy ra lỗi. Vui lòng thử lại.';
  }

  function canXemKy(c) {
    if (!c) return false;
    var coCanhBao = Array.isArray(c.canDoiChieu) && c.canDoiChieu.length > 0;
    return coCanhBao || !!c.cauGiong || c.nguonDapAn === 'kho-02';
  }

  function duDieuKienChonSanSang(c) {
    if (!c) return false;
    var coCanhBao = Array.isArray(c.canDoiChieu) && c.canDoiChieu.length > 0;
    return c.trangThai === 'san-sang' && !coCanhBao && !c.cauGiong && c.nguonDapAn !== 'kho-02';
  }

  function biCheChongLo(c, dangLam, cauHocWeb) {
    if (!dangLam || !c || !c.cauGiong || !c.cauGiong.id) return false;
    if (dangLam.cauHoiId && c.cauGiong.id === dangLam.cauHoiId) return true;
    if (dangLam.mucId !== null && dangLam.mucId !== undefined) {
      var cauCu = cauHocWeb ? cauHocWeb[c.cauGiong.id] : null;
      if (cauCu && cauCu.mucId !== null && cauCu.mucId !== undefined && cauCu.mucId === dangLam.mucId) {
        return true;
      }
    }
    return false;
  }

  function nhanTrangThai(tt) {
    if (tt === 'san-sang') return { chu: 'Có đáp án', lop: 'tl-nhan-san-sang' };
    if (tt === 'khong-thay') return { chu: 'Không thấy trong tài liệu', lop: 'tl-nhan-khong-thay' };
    return { chu: 'Chưa có đáp án', lop: 'tl-nhan-thieu' };
  }

  function nhanNguonDapAn(nguon) {
    if (nguon === 'file') return { chu: 'Đáp án có trong file', lop: 'tl-nguon-file' };
    if (nguon === 'kho-02') return { chu: 'Gemini tìm trong tài liệu, cần đọc lại', lop: 'tl-nguon-kho' };
    if (nguon === 'ban') return { chu: 'Đáp án của bạn', lop: 'tl-nguon-ban' };
    return null;
  }

  function nhanCachDoc(cachDoc, canChep) {
    if (cachDoc === 'soan-san') return { chu: 'File soạn sẵn, không tốn lượt Gemini', lop: 'tl-cach-soan-san' };
    if (cachDoc === 'tach' && canChep) return { chu: 'Gemini chép chữ rồi tách câu', lop: 'tl-cach-tach' };
    if (cachDoc === 'tach') return { chu: 'Gemini tách câu', lop: 'tl-cach-tach' };
    return { chu: 'Web chưa đọc được loại này', lop: 'tl-cach-chua-doc' };
  }

  function nhanLoaiFileTaiLen(loai) {
    if (loai === 'anh') return 'Ảnh';
    if (loai === 'pdf') return 'PDF';
    if (loai === 'van-ban') return 'Văn bản';
    if (loai === 'soan-san') return 'File soạn sẵn';
    return 'Không nhận được';
  }

  function laFilePdf(m) {
    if (!m) return false;
    return /\.pdf$/i.test(m.ten || '') || (m.mimeType || '') === 'application/pdf';
  }

  function layTrangMoiLan() {
    var K = layKhay();
    return K && typeof K.TRANG_MOI_LAN === 'number' && K.TRANG_MOI_LAN > 0 ? K.TRANG_MOI_LAN : 50;
  }

  function kiemTraKhoangTrang(tuChu, denChu) {
    var tuS = String(tuChu === null || tuChu === undefined ? '' : tuChu).trim();
    var denS = String(denChu === null || denChu === undefined ? '' : denChu).trim();
    if (!tuS && !denS) {
      return { hopLe: true, khoang: null, loi: '' };
    }
    var tuSo = null;
    var denSo = null;
    if (tuS) {
      if (!/^\d+$/.test(tuS) || Number(tuS) < 1) {
        return { hopLe: false, khoang: null, loi: 'Trang đầu phải là số nguyên từ 1.' };
      }
      tuSo = Number(tuS);
    }
    if (denS) {
      if (!/^\d+$/.test(denS) || Number(denS) < 1) {
        return { hopLe: false, khoang: null, loi: 'Trang cuối phải là số nguyên từ 1.' };
      }
      denSo = Number(denS);
    }
    var batDau = tuSo || 1;
    if (denSo !== null) {
      if (denSo < batDau) {
        return { hopLe: false, khoang: null, loi: 'Trang cuối không được trước trang đầu.' };
      }
      var toiDa = layTrangMoiLan();
      if ((denSo - batDau + 1) > toiDa) {
        return { hopLe: false, khoang: null, loi: 'Khoảng trang tối đa ' + toiDa + ' trang mỗi lần.' };
      }
    }
    return {
      hopLe: true,
      khoang: { tuTrang: batDau, denTrang: denSo },
      loi: ''
    };
  }

  function soSanhTenTuNhien(a, b) {
    var sa = String(a || '');
    var sb = String(b || '');
    var pa = sa.match(/(\d+|\D+)/g) || [];
    var pb = sb.match(/(\d+|\D+)/g) || [];
    var len = Math.min(pa.length, pb.length);
    for (var i = 0; i < len; i += 1) {
      var xa = pa[i];
      var xb = pb[i];
      var laSoA = /^\d+$/.test(xa);
      var laSoB = /^\d+$/.test(xb);
      if (laSoA && laSoB) {
        var na = Number(xa);
        var nb = Number(xb);
        if (na !== nb) return na - nb;
        if (xa.length !== xb.length) return xa.length - xb.length;
      } else {
        var cmp = xa.localeCompare(xb, 'vi', { sensitivity: 'base' });
        if (cmp !== 0) return cmp;
      }
    }
    return pa.length - pb.length;
  }

  function chuBuocTaiLen(buoc, daXong, tong, donVi) {
    var coSo = daXong !== null && daXong !== undefined && tong !== null && tong !== undefined;
    if (buoc === 'chuan-bi') return 'Đang chuẩn bị file';
    if (buoc === 'tai-len') return 'Đang tải lên, file gần 15 MB có thể mất 2–3 phút';
    if (buoc === 'chep') {
      return coSo ? ('Đã chép chữ ' + daXong + '/' + tong + ' ' + (donVi || 'trang')) : 'Đang chép chữ';
    }
    if (buoc === 'tach') {
      return coSo ? ('Đang tách câu, đã đọc ' + daXong + '/' + tong + ' ' + (donVi || 'dòng')) : 'Đang tách câu';
    }
    return 'Đang xử lý';
  }

  /* ===================== Lưu & khôi phục focus / cuộn ===================== */

  function luuViTriFocus() {
    var vung = phanTuGoc.vung;
    var active = taiLieu.activeElement;
    var viTri = {
      khoa: '',
      start: null,
      end: null,
      scrollY: goc.scrollY !== undefined ? goc.scrollY : (goc.pageYOffset || 0)
    };
    if (!vung || !active || !vung.contains(active)) return viTri;
    var el = active;
    while (el && el !== vung) {
      var k = el.getAttribute && el.getAttribute('data-tl-focus');
      if (k) {
        viTri.khoa = k;
        break;
      }
      el = el.parentNode;
    }
    var tag = active.tagName ? active.tagName.toUpperCase() : '';
    if (tag === 'TEXTAREA' || (tag === 'INPUT' && (active.type === 'text' || active.type === 'search'))) {
      try {
        viTri.start = active.selectionStart;
        viTri.end = active.selectionEnd;
      } catch (e) { /* bỏ qua */ }
    }
    return viTri;
  }

  function dangGoTrongOInput() {
    var active = taiLieu.activeElement;
    if (!active) return false;
    var tag = active.tagName ? active.tagName.toUpperCase() : '';
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      var loai = (active.type || 'text').toLowerCase();
      return loai !== 'checkbox' && loai !== 'radio' && loai !== 'button' && loai !== 'submit' && loai !== 'reset';
    }
    return !!active.isContentEditable;
  }

  function layChieuCaoDauTrang() {
    var dau = taiLieu.querySelector('.khung-dau');
    if (dau && typeof dau.getBoundingClientRect === 'function') {
      return Math.ceil(dau.getBoundingClientRect().height || 0);
    }
    return 116;
  }

  function laOInputTrongFormSua(el) {
    if (!el || !phanTuGoc.vungKhay || !phanTuGoc.vungKhay.contains(el)) return false;
    var tag = el.tagName ? el.tagName.toUpperCase() : '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return false;
    var p = el.parentNode;
    while (p && p !== phanTuGoc.vungKhay) {
      if (p.classList && p.classList.contains('tl-form-sua')) return true;
      p = p.parentNode;
    }
    return false;
  }

  function cuonOInputKhoiThanh(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function' || !phanTuGoc.vungKhay) return;
    var thanh = phanTuGoc.vungKhay.querySelector('.tl-thanh-thao-tac');
    if (!thanh || typeof thanh.getBoundingClientRect !== 'function') return;
    var rectThanh = thanh.getBoundingClientRect();
    if (!rectThanh || rectThanh.height <= 0 || rectThanh.top <= 0) return;
    var rectO = el.getBoundingClientRect();
    if (!rectO || rectO.height <= 0) return;

    var gioiHanDuoi = rectThanh.top - 12;
    if (rectO.bottom <= gioiHanDuoi) return;

    var delta = rectO.bottom - gioiHanDuoi;
    var gioiHanTren = layChieuCaoDauTrang() + 12;
    if (rectO.top - delta < gioiHanTren) {
      delta = Math.max(0, rectO.top - gioiHanTren);
    }
    if (delta <= 0) return;

    var hienTai = goc.scrollY !== undefined ? goc.scrollY : (goc.pageYOffset || 0);
    var mucTieuY = Math.max(0, Math.round(hienTai + delta));
    if (typeof goc.scrollTo === 'function') {
      try {
        goc.scrollTo({
          top: mucTieuY,
          behavior: coGiamChuyenDong() ? 'auto' : 'smooth'
        });
      } catch (e) {
        try { goc.scrollTo(0, mucTieuY); } catch (e2) { /* bỏ qua */ }
      }
    }
  }

  function cuonToiKetQuaKhayNeuCan() {
    if (dangGoTrongOInput()) return;
    if (!trangThai.dangMo || trangThai.tabCon !== 'khay' || !phanTuGoc.vungKhay) return;
    var hop = phanTuGoc.vungKhay.querySelector('.tl-khay-tren [data-tl-ket-qua-khay]');
    if (!hop || typeof hop.getBoundingClientRect !== 'function') return;

    var caoDau = layChieuCaoDauTrang();
    var rect = hop.getBoundingClientRect();
    var caoManHinh = goc.innerHeight || (taiLieu.documentElement && taiLieu.documentElement.clientHeight) || 0;
    var gioiHanDuoi = caoManHinh;
    var thanh = phanTuGoc.vungKhay.querySelector('.tl-thanh-thao-tac');
    if (thanh && typeof thanh.getBoundingClientRect === 'function') {
      var rectThanh = thanh.getBoundingClientRect();
      if (rectThanh && rectThanh.height > 0 && rectThanh.top > 0) {
        gioiHanDuoi = Math.min(gioiHanDuoi, rectThanh.top);
      }
    }

    var namTrongManHinh = rect.top >= caoDau && (gioiHanDuoi <= 0 || rect.bottom <= gioiHanDuoi);
    if (namTrongManHinh) return;

    hop.style.scrollMarginTop = (caoDau + 16) + 'px';
    if (typeof hop.scrollIntoView === 'function') {
      try {
        hop.scrollIntoView({
          behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
          block: 'start'
        });
      } catch (e) {
        try { hop.scrollIntoView(true); } catch (e2) { /* bỏ qua */ }
      }
    }
  }

  function tabMonHocDangHien() {
    if (goc.WebHocUI && typeof goc.WebHocUI.tabHienTai === 'function') {
      return goc.WebHocUI.tabHienTai() === 'mon-hoc';
    }
    var bang = taiLieu.getElementById('bang-mon-hoc');
    if (bang) return !bang.hidden;
    return true;
  }

  function cuonToiKhungTaiLenNeuCan(selector) {
    if (!selector || !sanSangHien()) return;
    if (!tabMonHocDangHien()) return;
    if (!trangThai.dangMo || trangThai.tabCon !== 'tai-len' || !phanTuGoc.vungTaiLen || phanTuGoc.vungTaiLen.hidden) return;
    if (dangGoTrongOInput()) return;

    var mucTieu = phanTuGoc.vungTaiLen.querySelector(selector);
    if (!mucTieu || typeof mucTieu.getBoundingClientRect !== 'function') return;

    var caoDau = layChieuCaoDauTrang();
    var rect = mucTieu.getBoundingClientRect();
    var caoManHinh = goc.innerHeight || (taiLieu.documentElement && taiLieu.documentElement.clientHeight) || 0;
    var namTrongManHinh;
    if (caoManHinh <= 0) {
      namTrongManHinh = rect.top >= caoDau;
    } else {
      var caoVungNhin = Math.max(0, caoManHinh - caoDau);
      if (rect.height <= caoVungNhin) {
        namTrongManHinh = rect.top >= caoDau && rect.bottom <= caoManHinh;
      } else {
        namTrongManHinh = rect.top >= caoDau && rect.top < caoManHinh - 80;
      }
    }
    if (namTrongManHinh) return;

    mucTieu.style.scrollMarginTop = (caoDau + 16) + 'px';
    if (typeof mucTieu.scrollIntoView === 'function') {
      try {
        mucTieu.scrollIntoView({
          behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
          block: 'start'
        });
      } catch (e) {
        try { mucTieu.scrollIntoView(true); } catch (e2) { /* bỏ qua */ }
      }
    }
  }

  function timPhanTuFocus(khoa) {
    if (!khoa || !phanTuGoc.vung) return null;
    var ds = phanTuGoc.vung.querySelectorAll('[data-tl-focus]');
    for (var i = 0; i < ds.length; i += 1) {
      if (ds[i].getAttribute('data-tl-focus') === khoa) {
        if (!ds[i].disabled && !ds[i].hidden) return ds[i];
      }
    }
    return null;
  }

  function khoiPhucFocus(danhSachKhoa, viTriTruoc) {
    var khoaThu = [];
    if (Array.isArray(danhSachKhoa)) {
      danhSachKhoa.forEach(function (k) { if (k && khoaThu.indexOf(k) < 0) khoaThu.push(k); });
    } else if (typeof danhSachKhoa === 'string' && danhSachKhoa) {
      khoaThu.push(danhSachKhoa);
    }
    if (viTriTruoc && viTriTruoc.khoa && khoaThu.indexOf(viTriTruoc.khoa) < 0) {
      khoaThu.push(viTriTruoc.khoa);
    }
    var mucTieu = null;
    for (var i = 0; i < khoaThu.length; i += 1) {
      mucTieu = timPhanTuFocus(khoaThu[i]);
      if (mucTieu) break;
    }
    if (mucTieu && typeof mucTieu.focus === 'function') {
      try {
        mucTieu.focus({ preventScroll: true });
      } catch (e) {
        try { mucTieu.focus(); } catch (e2) { /* bỏ qua */ }
      }
      if (viTriTruoc && viTriTruoc.khoa === mucTieu.getAttribute('data-tl-focus') && viTriTruoc.start !== null) {
        var tag = mucTieu.tagName ? mucTieu.tagName.toUpperCase() : '';
        if (tag === 'TEXTAREA' || (tag === 'INPUT' && (mucTieu.type === 'text' || mucTieu.type === 'search'))) {
          try {
            mucTieu.setSelectionRange(viTriTruoc.start, viTriTruoc.end);
          } catch (e3) { /* bỏ qua */ }
        }
      }
    }
  }

  function giuCuon(scrollY) {
    if (typeof goc.scrollTo !== 'function' || scrollY === undefined || scrollY === null) return;
    var hienTai = goc.scrollY !== undefined ? goc.scrollY : (goc.pageYOffset || 0);
    if (Math.abs(hienTai - scrollY) > 2) {
      try { goc.scrollTo(0, scrollY); } catch (e) { /* bỏ qua */ }
    }
  }

  /* ===================== Bộ đếm giây (không vẽ lại DOM) ===================== */

  function batBoDemGiay() {
    tatBoDemGiay();
    boDemGiay = setInterval(function () {
      capNhatChuDemGiay();
    }, 1000);
  }

  function tatBoDemGiay() {
    if (boDemGiay) {
      clearInterval(boDemGiay);
      boDemGiay = null;
    }
  }

  function soGiayDaCho(batDauLuc) {
    if (!batDauLuc) return 0;
    return Math.max(0, Math.floor((Date.now() - batDauLuc) / 1000));
  }

  function capNhatChuDemGiay() {
    if (!phanTuGoc.vung) return;
    if (trangThai.dangTachFileId) {
      var oTach = phanTuGoc.vung.querySelector('[data-tl-dem-giay="tach"]');
      if (oTach) oTach.textContent = 'Đang xử lý… Đã chờ ' + soGiayDaCho(trangThai.tachBatDauLuc) + ' giây';
    }
    if (trangThai.dangTim) {
      var oTim = phanTuGoc.vung.querySelector('[data-tl-dem-giay="tim"]');
      if (oTim) oTim.textContent = 'Đang tìm đáp án… Đã chờ ' + soGiayDaCho(trangThai.timBatDauLuc) + ' giây';
    }
    if (trangThai.taiLen.dangChay) {
      var oTaiLen = phanTuGoc.vung.querySelector('[data-tl-dem-giay="tai-len"]');
      if (oTaiLen) oTaiLen.textContent = 'Đã chờ ' + soGiayDaCho(trangThai.taiLen.batDauLuc) + ' giây';
    }
    if (trangThai.taiLen.dangTachDocId) {
      var oTachDoc = phanTuGoc.vung.querySelector('[data-tl-dem-giay="tai-len-doc"]');
      if (oTachDoc) oTachDoc.textContent = 'Đã chờ ' + soGiayDaCho(trangThai.taiLen.tachDocBatDauLuc) + ' giây';
    }
  }

  /* ===================== Khung vỏ cố định ===================== */

  function damBaoKhung() {
    var vung = taiLieu.getElementById('vungTaiLieu');
    if (!vung) return null;
    phanTuGoc.vung = vung;
    if (phanTuGoc.khung && phanTuGoc.khung.parentNode === vung) return phanTuGoc;

    vung.textContent = '';
    var khung = tao('section', 'the tl-khung');
    khung.setAttribute('aria-labelledby', 'tieuDeTaiLieuKhay');

    // Hai ô chọn file tạo một lần, nằm ngoài vùng bị xóa vẽ lại (tránh Safari mất file khi DOM đổi)
    var oFileChon = tao('input', 'tl-o-file-an');
    oFileChon.type = 'file';
    oFileChon.multiple = true;
    oFileChon.tabIndex = -1;
    oFileChon.setAttribute('aria-hidden', 'true');
    oFileChon.addEventListener('change', function () {
      var mang = Array.prototype.slice.call(oFileChon.files || []);
      oFileChon.value = '';
      if (mang.length) {
        trangThai.taiLen.thongBaoKeoTha = '';
        themFileVaoTaiLen(mang, false);
      }
    });

    var oFileThuMuc = tao('input', 'tl-o-file-an');
    oFileThuMuc.type = 'file';
    oFileThuMuc.multiple = true;
    oFileThuMuc.tabIndex = -1;
    oFileThuMuc.setAttribute('aria-hidden', 'true');
    coHoTroThuMuc = 'webkitdirectory' in oFileThuMuc;
    if (coHoTroThuMuc) {
      oFileThuMuc.webkitdirectory = true;
      oFileThuMuc.setAttribute('webkitdirectory', '');
    }
    oFileThuMuc.addEventListener('change', function () {
      var mang = Array.prototype.slice.call(oFileThuMuc.files || []);
      oFileThuMuc.value = '';
      if (mang.length) {
        trangThai.taiLen.thongBaoKeoTha = '';
        themFileVaoTaiLen(mang, true);
      }
    });

    var dau = tao('div', 'tl-dau');
    var dauTrai = tao('div', 'tl-dau-trai');
    var tieuDe = tao('h3', 'tl-tieu-de', 'Tài liệu và khay chờ');
    tieuDe.id = 'tieuDeTaiLieuKhay';
    var dem = tao('span', 'tl-dem-dau', '0 câu chờ duyệt');
    dem.setAttribute('role', 'status');
    dauTrai.appendChild(tieuDe);
    dauTrai.appendChild(dem);

    var nutMo = tao('button', 'nut nut-phu tl-nut-cham tl-nut-mo', 'Mở');
    nutMo.type = 'button';
    nutMo.setAttribute('aria-expanded', 'false');
    nutMo.setAttribute('aria-controls', 'thanTaiLieuKhay');
    nutMo.setAttribute('data-tl-focus', 'nut-mo-khoi');
    nutMo.addEventListener('click', function () {
      batTatKhoi();
    });

    dau.appendChild(dauTrai);
    dau.appendChild(nutMo);

    var than = tao('div', 'tl-than');
    than.id = 'thanTaiLieuKhay';
    than.hidden = true;

    var thanhChuyen = tao('div', 'tl-thanh-chuyen');
    thanhChuyen.setAttribute('role', 'tablist');
    thanhChuyen.setAttribute('aria-label', 'Chuyển giữa Khay chờ, Tài liệu trong kho 02 và Tải file lên');

    var tabKhay = tao('button', 'tl-nut-tab-con', 'Khay chờ');
    tabKhay.type = 'button';
    tabKhay.id = 'tlTabKhay';
    tabKhay.setAttribute('role', 'tab');
    tabKhay.setAttribute('aria-selected', 'true');
    tabKhay.setAttribute('aria-controls', 'tlBangKhay');
    tabKhay.setAttribute('data-tl-focus', 'tab-khay');
    tabKhay.addEventListener('click', function () {
      chuyenTabCon('khay', true);
    });

    var tabTV = tao('button', 'tl-nut-tab-con', 'Tài liệu trong kho 02');
    tabTV.type = 'button';
    tabTV.id = 'tlTabThuVien';
    tabTV.setAttribute('role', 'tab');
    tabTV.setAttribute('aria-selected', 'false');
    tabTV.setAttribute('aria-controls', 'tlBangThuVien');
    tabTV.setAttribute('data-tl-focus', 'tab-thu-vien');
    tabTV.addEventListener('click', function () {
      chuyenTabCon('thu-vien', true);
    });

    var tabTaiLen = tao('button', 'tl-nut-tab-con', 'Tải file lên');
    tabTaiLen.type = 'button';
    tabTaiLen.id = 'tlTabTaiLen';
    tabTaiLen.setAttribute('role', 'tab');
    tabTaiLen.setAttribute('aria-selected', 'false');
    tabTaiLen.setAttribute('aria-controls', 'tlBangTaiLen');
    tabTaiLen.setAttribute('data-tl-focus', 'tab-tai-len');
    tabTaiLen.addEventListener('click', function () {
      chuyenTabCon('tai-len', true);
    });

    thanhChuyen.appendChild(tabKhay);
    thanhChuyen.appendChild(tabTV);
    thanhChuyen.appendChild(tabTaiLen);

    var vungKhay = tao('div', 'tl-bang-con');
    vungKhay.id = 'tlBangKhay';
    vungKhay.setAttribute('role', 'tabpanel');
    vungKhay.setAttribute('aria-labelledby', 'tlTabKhay');
    vungKhay.addEventListener('focus', function (e) {
      if (dangVeToanBo) return;
      var target = e && e.target ? e.target : null;
      if (laOInputTrongFormSua(target)) {
        cuonOInputKhoiThanh(target);
      }
    }, true);

    var vungTV = tao('div', 'tl-bang-con');
    vungTV.id = 'tlBangThuVien';
    vungTV.setAttribute('role', 'tabpanel');
    vungTV.setAttribute('aria-labelledby', 'tlTabThuVien');
    vungTV.hidden = true;

    var vungTaiLen = tao('div', 'tl-bang-con');
    vungTaiLen.id = 'tlBangTaiLen';
    vungTaiLen.setAttribute('role', 'tabpanel');
    vungTaiLen.setAttribute('aria-labelledby', 'tlTabTaiLen');
    vungTaiLen.hidden = true;

    than.appendChild(thanhChuyen);
    than.appendChild(vungKhay);
    than.appendChild(vungTV);
    than.appendChild(vungTaiLen);

    khung.appendChild(oFileChon);
    khung.appendChild(oFileThuMuc);
    khung.appendChild(dau);
    khung.appendChild(than);
    vung.appendChild(khung);

    phanTuGoc.khung = khung;
    phanTuGoc.demHeader = dem;
    phanTuGoc.nutMoDong = nutMo;
    phanTuGoc.than = than;
    phanTuGoc.nutTabKhay = tabKhay;
    phanTuGoc.nutTabThuVien = tabTV;
    phanTuGoc.nutTabTaiLen = tabTaiLen;
    phanTuGoc.vungKhay = vungKhay;
    phanTuGoc.vungThuVien = vungTV;
    phanTuGoc.vungTaiLen = vungTaiLen;
    phanTuGoc.oFileChon = oFileChon;
    phanTuGoc.oFileThuMuc = oFileThuMuc;
    return phanTuGoc;
  }

  /* ===================== Mở/đóng khối & nạp dữ liệu ===================== */

  function canTaiThuVien() {
    return (!trangThai.thuVien || trangThai.thuVienCanTaiLai) && !trangThai.dangTaiThuVien;
  }

  function batTatKhoi() {
    if (!sanSangHien()) return;
    trangThai.dangMo = !trangThai.dangMo;
    if (trangThai.dangMo) {
      var K = layKhay();
      if (K && K.daTai()) {
        var coCau = layDanhSachKhay(trangThai.locMon || null).length > 0 || layDanhSachKhay().length > 0;
        trangThai.tabCon = coCau ? 'khay' : 'thu-vien';
        if (trangThai.tabCon === 'thu-vien' && canTaiThuVien()) {
          taiThuVien(false);
        }
      } else {
        trangThai.choChonTabTheoKhay = true;
        trangThai.tabCon = 'khay';
        if (!trangThai.dangTaiKhay) taiKhay(false);
      }
    }
    veToanBo();
  }

  function chuyenTabCon(tab, tuNguoiDung) {
    if (tab === 'thu-vien' || tab === 'tai-len') trangThai.tabCon = tab;
    else trangThai.tabCon = 'khay';
    if (tuNguoiDung) trangThai.choChonTabTheoKhay = false;
    if (trangThai.tabCon === 'thu-vien' && canTaiThuVien()) {
      taiThuVien(false);
    }
    veToanBo();
    if (trangThai.tabCon === 'tai-len') {
      capNhatTienDoTaiLenDOM();
      capNhatChuDemGiay();
    }
  }

  function timDocTaiLenTheoId(docId) {
    if (!docId) return null;
    var ds = trangThai.taiLen.ketQuaDocs || [];
    for (var i = 0; i < ds.length; i += 1) {
      if (ds[i].id === docId) return ds[i];
    }
    return null;
  }

  function taiKhay(tuNut, tuyChon) {
    var K = layKhay();
    if (!K || !sanSangHien() || trangThai.dangTaiKhay) return Promise.resolve();
    var tuFileId = tuyChon && tuyChon.tuFileId ? tuyChon.tuFileId : '';
    var tuTaiLenDocId = tuyChon && tuyChon.tuTaiLenDocId ? tuyChon.tuTaiLenDocId : '';
    var tuThanhThaoTac = !!(tuyChon && tuyChon.tuThanhThaoTac);
    var khoaFocus = tuyChon && tuyChon.khoaFocus ? tuyChon.khoaFocus : '';
    var phien = trangThai.phienDangNhap;
    if (tuNut) {
      trangThai.choChonTabTheoKhay = false;
    }
    trangThai.dangTaiKhay = true;
    trangThai.loiTaiKhay = null;
    if (tuFileId) {
      delete trangThai.ketQuaTaiKhayFile[tuFileId];
    }
    if (tuTaiLenDocId) {
      var docTruoc = timDocTaiLenTheoId(tuTaiLenDocId);
      if (docTruoc) {
        docTruoc.ketQuaTaiKhay = null;
        trangThai.taiLen.canVeLai = true;
      }
    }
    if (tuThanhThaoTac || (tuNut && !tuFileId && !tuTaiLenDocId)) {
      trangThai.thongBaoTaiKhayThanh = null;
    }
    veToanBo();

    return K.tai().then(function () {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTaiKhay = false;
      trangThai.loiTaiKhay = null;
      if (trangThai.choChonTabTheoKhay) {
        trangThai.choChonTabTheoKhay = false;
        var soTheoLoc = layDanhSachKhay(trangThai.locMon || null).length;
        var soTong = layDanhSachKhay().length;
        var coCau = trangThai.locMon ? soTheoLoc > 0 : soTong > 0;
        trangThai.tabCon = coCau ? 'khay' : 'thu-vien';
        if (trangThai.dangMo && trangThai.tabCon === 'thu-vien' && canTaiThuVien()) {
          taiThuVien(false);
        }
      }
      var dsMoi = layDanhSachKhay();
      var soCauKhay = dsMoi.length;
      if (tuFileId) {
        trangThai.ketQuaTaiKhayFile[tuFileId] = {
          loai: 'status',
          chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu'
        };
        veToanBo([khoaFocus || ('nut-tai-lai-khay-file-' + tuFileId), 'nut-tach-' + tuFileId, 'nut-tai-lai-thu-vien']);
      } else if (tuTaiLenDocId) {
        var docSau = timDocTaiLenTheoId(tuTaiLenDocId);
        if (docSau) {
          docSau.ketQuaTaiKhay = {
            loai: 'status',
            chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu'
          };
          trangThai.taiLen.canVeLai = true;
        }
        veToanBo([khoaFocus || ('nut-tai-lai-khay-tl-' + tuTaiLenDocId), 'nut-lam-tiep-tl-' + tuTaiLenDocId, 'nut-tai-file-khac-tl']);
      } else if (tuThanhThaoTac) {
        if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) {
          trangThai.ketQuaTim = null;
        }
        var cauHocWeb = layCauHocWeb();
        var dangLam = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.cauDangLam === 'function' ? goc.WebHocDuLieu.cauDangLam() : null;
        var conChon = dsMoi.some(function (c) { return !!trangThai.daChon[c.id] && !biCheChongLo(c, dangLam, cauHocWeb); });
        if (conChon) {
          trangThai.thongBaoTaiKhayThanh = {
            loai: 'status',
            chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu'
          };
          veToanBo(['nut-tim-dap-an-khay', 'nut-duyet-khay', 'nut-bo-chon-khay', 'nut-tai-lai-khay']);
        } else {
          trangThai.thongBaoKhay = { loai: 'status', chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu' };
          veToanBo(['nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi']);
        }
      } else {
        if (tuNut) {
          if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) {
            trangThai.ketQuaTim = null;
          }
          trangThai.thongBaoKhay = { loai: 'status', chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu' };
        }
        veToanBo(tuNut ? [khoaFocus || 'nut-tai-lai-khay', 'nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi'] : null);
      }
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTaiKhay = false;
      var chuLoi = loiThongBao(loi, 'Chưa tải được khay chờ.');
      trangThai.loiTaiKhay = chuLoi;
      if (tuFileId) {
        trangThai.ketQuaTaiKhayFile[tuFileId] = {
          loai: 'alert',
          chu: chuLoi
        };
        veToanBo([khoaFocus || ('nut-tai-lai-khay-file-' + tuFileId), 'nut-tach-' + tuFileId, 'nut-tai-lai-thu-vien']);
      } else if (tuTaiLenDocId) {
        var docLoi = timDocTaiLenTheoId(tuTaiLenDocId);
        if (docLoi) {
          docLoi.ketQuaTaiKhay = {
            loai: 'alert',
            chu: chuLoi
          };
          trangThai.taiLen.canVeLai = true;
        }
        veToanBo([khoaFocus || ('nut-tai-lai-khay-tl-' + tuTaiLenDocId), 'nut-lam-tiep-tl-' + tuTaiLenDocId, 'nut-tai-file-khac-tl']);
      } else if (tuThanhThaoTac) {
        if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) {
          trangThai.ketQuaTim = null;
        }
        trangThai.thongBaoTaiKhayThanh = {
          loai: 'alert',
          chu: chuLoi
        };
        veToanBo(['nut-tai-lai-khay-tim', 'nut-tim-dap-an-khay', 'nut-tai-lai-khay']);
      } else {
        veToanBo(tuNut ? [khoaFocus || 'nut-tai-lai-khay', 'nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi'] : null);
      }
    });
  }

  function taiKhayLanDauNeuCan() {
    if (!sanSangHien() || trangThai.daGoiTaiKhayLanDau) return;
    var tab = goc.WebHocUI && typeof goc.WebHocUI.tabHienTai === 'function' ? goc.WebHocUI.tabHienTai() : '';
    if (tab !== 'mon-hoc') return;
    var K = layKhay();
    if (!K) return;
    trangThai.daGoiTaiKhayLanDau = true;
    if (!K.daTai() && !trangThai.dangTaiKhay) {
      taiKhay(false);
    } else {
      veToanBo();
    }
  }

  function taiThuVien(tuNut) {
    var K = layKhay();
    if (!K || !sanSangHien() || trangThai.dangTaiThuVien) return Promise.resolve();
    var phien = trangThai.phienDangNhap;
    var yeuCau = lanYeuCauThuVien;
    trangThai.dangTaiThuVien = true;
    trangThai.loiThuVien = null;
    veToanBo();

    return K.thuVien().then(function (kq) {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTaiThuVien = false;
      trangThai.loiThuVien = null;
      trangThai.thuVien = kq || { mucs: [], cat: false };
      if (lanYeuCauThuVien === yeuCau) {
        trangThai.thuVienCanTaiLai = false;
      }
      veToanBo(tuNut ? ['nut-tai-lai-thu-vien', 'tab-thu-vien', 'nut-mo-khoi'] : null);
      if (trangThai.thuVienCanTaiLai && trangThai.dangMo && trangThai.tabCon === 'thu-vien') {
        taiThuVien(false);
      }
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTaiThuVien = false;
      trangThai.loiThuVien = loiThongBao(loi, 'Không tải được danh sách tài liệu trong kho 02.');
      veToanBo(tuNut ? ['nut-tai-lai-thu-vien', 'tab-thu-vien', 'nut-mo-khoi'] : null);
    });
  }

  function cuonToiKhoi() {
    var vung = taiLieu.getElementById('vungTaiLieu');
    if (!vung || vung.hidden) return;
    var dau = taiLieu.querySelector('.khung-dau');
    if (dau && typeof dau.getBoundingClientRect === 'function') {
      var caoDau = Math.ceil(dau.getBoundingClientRect().height || 0);
      vung.style.scrollMarginTop = (caoDau + 16) + 'px';
    }
    try {
      vung.scrollIntoView({
        behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
        block: 'start'
      });
    } catch (e) {
      try { vung.scrollIntoView(true); } catch (e2) { /* bỏ qua */ }
    }
  }

  function moTaiLieu(monId) {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab('mon-hoc');
    }
    trangThai.dangMo = true;
    trangThai.locMon = monId ? String(monId) : '';
    if (monId && !trangThai.taiLen.dangChay && !trangThai.taiLen.dangTachDocId) {
      trangThai.taiLen.monId = String(monId);
    }
    trangThai.soHienThi = SO_CAU_MOI_TRANG;

    if (sanSangHien()) {
      var K = layKhay();
      if (K && K.daTai()) {
        var soCau = layDanhSachKhay(trangThai.locMon || null).length;
        trangThai.tabCon = soCau > 0 ? 'khay' : 'thu-vien';
        if (trangThai.tabCon === 'thu-vien' && canTaiThuVien()) {
          taiThuVien(false);
        }
      } else {
        trangThai.choChonTabTheoKhay = true;
        trangThai.tabCon = 'khay';
        trangThai.daGoiTaiKhayLanDau = true;
        if (!trangThai.dangTaiKhay) taiKhay(false);
      }
    }

    veToanBo();
    setTimeout(cuonToiKhoi, 30);
  }

  /* ===================== Phần 2: Thư viện 02 ===================== */

  function demCauTheoFile() {
    var daNhap = {};
    var trongKhay = {};
    var web = layCauHocWeb();
    Object.keys(web).forEach(function (id) {
      var n = web[id] && web[id].nguonNhap;
      if (n && n.fileId) daNhap[n.fileId] = (daNhap[n.fileId] || 0) + 1;
    });
    layDanhSachKhay().forEach(function (c) {
      var fId = c && c.nguonNhap && c.nguonNhap.fileId;
      if (fId) trongKhay[fId] = (trongKhay[fId] || 0) + 1;
    });
    return { daNhap: daNhap, trongKhay: trongKhay };
  }

  function gomFileTheoDuongDan(mucs) {
    var danhSachNhom = [];
    var theoKhoa = {};

    function damBaoNhom(duongDan) {
      var mang = Array.isArray(duongDan) ? duongDan : [];
      var khoa = mang.length ? mang.join(' / ') : 'thu-muc-goc-02';
      if (!theoKhoa[khoa]) {
        theoKhoa[khoa] = {
          khoa: khoa,
          nhan: mang.length ? mang.join(' / ') : 'Thư mục gốc 02',
          files: []
        };
        danhSachNhom.push(theoKhoa[khoa]);
      }
      return theoKhoa[khoa];
    }

    (mucs || []).forEach(function (m) {
      if (!m) return;
      if (m.loai === 'file') {
        var nhom = damBaoNhom(m.duongDan);
        nhom.files.push(m);
      }
    });
    return danhSachNhom;
  }

  /* ===================== Phần dùng chung: Kết quả tách câu (Kho 02 & Tải lên) ===================== */

  function veHopKetQuaTach(tt) {
    var kq = tt && tt.kq;
    if (!kq) return null;
    var khoa = tt.khoa || 'file';
    var luuVao02 = !!tt.luuVao02;
    var khoaNutDai = dangChayViecDai();
    var coHong = !!(kq.trang && Array.isArray(kq.trang.hong) && kq.trang.hong.length > 0);

    function ganGhiChuDaCo(hop) {
      if (kq.daCo) {
        hop.appendChild(tao('p', 'tl-ghi-chu', 'File này đã có sẵn, web dùng lại bản đó.'));
      }
    }

    function ganTrangHong(hop) {
      if (!coHong) return;
      hop.appendChild(tao('p', 'tl-chu-dam', 'Trang chưa chép được chữ: ' + kq.trang.hong.join(', ')));
    }

    function ganBoTam(hang, hop) {
      if (kq.tam && !kq.daBoTam && typeof tt.khiBoTam === 'function') {
        var nutBoTam = tao('button', 'nut nut-phu tl-nut-cham', kq.dangBoTam ? 'Đang bỏ file tạm…' : 'Không đọc tiếp, bỏ file tạm');
        nutBoTam.type = 'button';
        nutBoTam.disabled = !!kq.dangBoTam || khoaNutDai;
        nutBoTam.setAttribute('data-tl-focus', 'nut-bo-tam-' + khoa);
        nutBoTam.setAttribute('data-tl-khoa-khi-chay', '1');
        nutBoTam.addEventListener('click', function () {
          tt.khiBoTam('nut-bo-tam-' + khoa);
        });
        hang.appendChild(nutBoTam);
      }
      if (kq.daBoTam) {
        var tbBo = tao('p', 'tl-ghi-chu', 'Đã chuyển file tạm vào thùng rác Drive.');
        tbBo.setAttribute('role', 'status');
        hop.appendChild(tbBo);
      }
      if (kq.loiBoTam) {
        var errBo = tao('p', 'tl-loi-nho', kq.loiBoTam + ' Không bỏ được thì web tự dọn sau 7 ngày.');
        errBo.setAttribute('role', 'alert');
        hop.appendChild(errBo);
      }
    }

    function taoNutXemKhay(monId, chinh) {
      var nutXem = tao('button', 'nut ' + (chinh ? 'nut-chinh' : 'nut-phu') + ' tl-nut-cham', 'Xem khay');
      nutXem.type = 'button';
      nutXem.setAttribute('data-tl-focus', 'nut-xem-khay-' + khoa);
      nutXem.addEventListener('click', function () {
        if (typeof tt.khiXemKhay === 'function') tt.khiXemKhay(monId);
      });
      return nutXem;
    }

    function taoNutTaiLaiKhay() {
      var nutTai = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
      nutTai.type = 'button';
      nutTai.disabled = trangThai.dangTaiKhay;
      nutTai.setAttribute('data-tl-focus', 'nut-tai-lai-khay-' + khoa);
      nutTai.addEventListener('click', function () {
        if (typeof tt.khiTaiLaiKhay === 'function') tt.khiTaiLaiKhay('nut-tai-lai-khay-' + khoa);
      });
      return nutTai;
    }

    // 1. Lỗi trực tiếp (Promise bị từ chối)
    if (kq.loiTrucTiep) {
      var hopLoi = tao('div', 'tl-thong-bao tl-thong-bao-loi');
      hopLoi.setAttribute('role', 'alert');
      ganGhiChuDaCo(hopLoi);
      if (kq.loiTrucTiep.ma === 'MAT_KET_NOI') {
        hopLoi.appendChild(tao('p', '',
          'Mất kết nối hoặc chờ quá 2 phút. Máy chủ có thể vẫn đang làm. Chờ khoảng 1 phút rồi bấm Tải lại khay trước khi tách lại.'
        ));
      } else {
        hopLoi.appendChild(tao('p', '', loiThongBao(kq.loiTrucTiep, 'Không tách được file này.')));
      }
      ganTrangHong(hopLoi);
      var hangLoi = tao('div', 'tl-hang-nut-nho');
      if (kq.dongDo && !kq.daBoTam && typeof tt.khiLamTiep === 'function') {
        var nutTiepLoi = tao('button', 'nut nut-chinh tl-nut-cham', 'Làm tiếp');
        nutTiepLoi.type = 'button';
        nutTiepLoi.disabled = khoaNutDai;
        nutTiepLoi.setAttribute('data-tl-focus', 'nut-lam-tiep-' + khoa);
        nutTiepLoi.setAttribute('data-tl-khoa-khi-chay', '1');
        nutTiepLoi.addEventListener('click', function () {
          tt.khiLamTiep(kq.dongDo, 'nut-lam-tiep-' + khoa);
        });
        hangLoi.appendChild(nutTiepLoi);
      } else if (!kq.dongDo && !kq.daBoTam && typeof tt.khiTachNgay === 'function') {
        var nutThuTach = tao('button', 'nut nut-chinh tl-nut-cham', 'Tách câu ngay');
        nutThuTach.type = 'button';
        nutThuTach.disabled = khoaNutDai;
        nutThuTach.setAttribute('data-tl-focus', 'nut-tach-ngay-' + khoa);
        nutThuTach.setAttribute('data-tl-khoa-khi-chay', '1');
        nutThuTach.addEventListener('click', function () {
          tt.khiTachNgay('nut-tach-ngay-' + khoa);
        });
        hangLoi.appendChild(nutThuTach);
      }
      if (kq.loiTrucTiep.ma === 'MAT_KET_NOI' && typeof tt.khiTaiLaiKhay === 'function') {
        hangLoi.appendChild(taoNutTaiLaiKhay());
      }
      if (kq.them > 0 && typeof tt.khiXemKhay === 'function') {
        hangLoi.appendChild(taoNutXemKhay(kq.monId, false));
      }
      ganBoTam(hangLoi, hopLoi);
      if (hangLoi.childNodes.length) hopLoi.appendChild(hangLoi);
      return hopLoi;
    }

    // 2. Kết quả có mã kq.loi (CON_TRANG, TRANG_HONG, MAT_KET_NOI, hoặc lỗi giữa chừng khác)
    if (kq.loi) {
      var ma = kq.loi.ma || '';
      var chuDaThem = 'Đã thêm ' + (kq.them || 0) + ' câu vào khay' + (kq.boTrung > 0 ? ', bỏ ' + kq.boTrung + ' câu đã có' : '') + '.';

      if (ma === 'CON_TRANG') {
        var hopCon = tao('div', 'tl-thong-bao tl-thong-bao-thong-tin');
        hopCon.setAttribute('role', 'status');
        ganGhiChuDaCo(hopCon);
        hopCon.appendChild(tao('p', '', chuDaThem));
        if (kq.loi.thongBao) hopCon.appendChild(tao('p', '', kq.loi.thongBao));
        ganTrangHong(hopCon);
        var hangCon = tao('div', 'tl-hang-nut-nho');
        if (kq.dongDo && !kq.daBoTam && typeof tt.khiLamTiep === 'function') {
          var nutDocTiep = tao('button', 'nut nut-chinh tl-nut-cham', 'Đọc tiếp');
          nutDocTiep.type = 'button';
          nutDocTiep.disabled = khoaNutDai;
          nutDocTiep.setAttribute('data-tl-focus', 'nut-lam-tiep-' + khoa);
          nutDocTiep.setAttribute('data-tl-khoa-khi-chay', '1');
          nutDocTiep.addEventListener('click', function () {
            tt.khiLamTiep(kq.dongDo, 'nut-lam-tiep-' + khoa);
          });
          hangCon.appendChild(nutDocTiep);
        }
        if (kq.them > 0 && typeof tt.khiXemKhay === 'function') {
          hangCon.appendChild(taoNutXemKhay(kq.monId, false));
        }
        ganBoTam(hangCon, hopCon);
        if (hangCon.childNodes.length) hopCon.appendChild(hangCon);
        return hopCon;
      }

      if (ma === 'TRANG_HONG') {
        var hopHong = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao');
        hopHong.setAttribute('role', 'status');
        ganGhiChuDaCo(hopHong);
        hopHong.appendChild(tao('p', '', chuDaThem));
        if (kq.loi.thongBao) hopHong.appendChild(tao('p', '', kq.loi.thongBao));
        ganTrangHong(hopHong);
        var hangHong = tao('div', 'tl-hang-nut-nho');
        if (kq.dongDo && !kq.daBoTam && typeof tt.khiLamTiep === 'function') {
          var nutThuTrang = tao('button', 'nut nut-chinh tl-nut-cham', 'Thử lại các trang này');
          nutThuTrang.type = 'button';
          nutThuTrang.disabled = khoaNutDai;
          nutThuTrang.setAttribute('data-tl-focus', 'nut-lam-tiep-' + khoa);
          nutThuTrang.setAttribute('data-tl-khoa-khi-chay', '1');
          nutThuTrang.addEventListener('click', function () {
            tt.khiLamTiep(kq.dongDo, 'nut-lam-tiep-' + khoa);
          });
          hangHong.appendChild(nutThuTrang);
        }
        if (kq.them > 0 && typeof tt.khiXemKhay === 'function') {
          hangHong.appendChild(taoNutXemKhay(kq.monId, false));
        }
        ganBoTam(hangHong, hopHong);
        if (hangHong.childNodes.length) hopHong.appendChild(hangHong);
        return hopHong;
      }

      var hopDo = tao('div', 'tl-thong-bao ' + (ma === 'MAT_KET_NOI' ? 'tl-thong-bao-loi' : 'tl-thong-bao-canh-bao'));
      hopDo.setAttribute('role', 'alert');
      ganGhiChuDaCo(hopDo);
      if (ma === 'MAT_KET_NOI') {
        if (kq.them > 0 || kq.boTrung > 0) hopDo.appendChild(tao('p', '', chuDaThem));
        hopDo.appendChild(tao('p', '',
          'Mất kết nối hoặc chờ quá 2 phút. Máy chủ có thể vẫn đang làm. Chờ khoảng 1 phút rồi bấm Tải lại khay trước khi tách lại.'
        ));
      } else {
        hopDo.appendChild(tao('p', '', chuDaThem + ' Lỗi giữa chừng: ' + loiThongBao(kq.loi, 'Không đọc tiếp được.')));
      }
      ganTrangHong(hopDo);
      var hangDo = tao('div', 'tl-hang-nut-nho');
      if (kq.dongDo && !kq.daBoTam && typeof tt.khiLamTiep === 'function') {
        var nutTiep = tao('button', 'nut nut-chinh tl-nut-cham', 'Làm tiếp');
        nutTiep.type = 'button';
        nutTiep.disabled = khoaNutDai;
        nutTiep.setAttribute('data-tl-focus', 'nut-lam-tiep-' + khoa);
        nutTiep.setAttribute('data-tl-khoa-khi-chay', '1');
        nutTiep.addEventListener('click', function () {
          tt.khiLamTiep(kq.dongDo, 'nut-lam-tiep-' + khoa);
        });
        hangDo.appendChild(nutTiep);
      }
      if (ma === 'MAT_KET_NOI' && typeof tt.khiTaiLaiKhay === 'function') {
        hangDo.appendChild(taoNutTaiLaiKhay());
      }
      if (kq.them > 0 && typeof tt.khiXemKhay === 'function') {
        hangDo.appendChild(taoNutXemKhay(kq.monId, false));
      }
      ganBoTam(hangDo, hopDo);
      if (hangDo.childNodes.length) hopDo.appendChild(hangDo);
      return hopDo;
    }

    // 3. Chỉ lưu vào 02 (chưa tách câu)
    if (kq.chiLuuXong) {
      var hopLuu = tao('div', 'tl-thong-bao tl-thong-bao-ok');
      hopLuu.setAttribute('role', 'status');
      hopLuu.appendChild(tao('p', '', 'Đã lưu vào 02.'));
      ganGhiChuDaCo(hopLuu);
      if (typeof tt.khiTachNgay === 'function') {
        var hangLuu = tao('div', 'tl-hang-nut-nho');
        var nutTachNgay = tao('button', 'nut nut-chinh tl-nut-cham', 'Tách câu ngay');
        nutTachNgay.type = 'button';
        nutTachNgay.disabled = khoaNutDai;
        nutTachNgay.setAttribute('data-tl-focus', 'nut-tach-ngay-' + khoa);
        nutTachNgay.setAttribute('data-tl-khoa-khi-chay', '1');
        nutTachNgay.addEventListener('click', function () {
          tt.khiTachNgay('nut-tach-ngay-' + khoa);
        });
        hangLuu.appendChild(nutTachNgay);
        hopLuu.appendChild(hangLuu);
      }
      return hopLuu;
    }

    // 4. Thành công trọn vẹn
    var hopOk = tao('div', 'tl-thong-bao tl-thong-bao-ok');
    hopOk.setAttribute('role', 'status');
    ganGhiChuDaCo(hopOk);
    var hangOk = tao('div', 'tl-hang-nut-nho');
    if (kq.them > 0) {
      var cauTB = 'Đã thêm ' + kq.them + ' câu vào khay' + (kq.boTrung > 0 ? ', bỏ ' + kq.boTrung + ' câu đã có' : '') + '.';
      hopOk.appendChild(tao('p', '', cauTB));
      if (typeof tt.khiXemKhay === 'function') {
        hangOk.appendChild(taoNutXemKhay(kq.monId, true));
      }
    } else if (kq.boTrung > 0) {
      hopOk.appendChild(tao('p', '', 'Không có câu mới, ' + kq.boTrung + ' câu đã có.'));
    } else {
      hopOk.appendChild(tao('p', '', luuVao02
        ? 'Không tìm thấy câu hỏi trong file. File bài giảng vẫn được dùng để tìm đáp án.'
        : 'Không tìm thấy câu hỏi trong file.'
      ));
    }
    ganTrangHong(hopOk);
    ganBoTam(hangOk, hopOk);
    if (hangOk.childNodes.length) hopOk.appendChild(hangOk);
    return hopOk;
  }

  /* ===================== Phần 2: Thư viện 02 ===================== */

  function chayTachFile(fileId, monId, tuDong, khoaFocusNguon, khoang) {
    var K = layKhay();
    if (!K || dangChayViecDai()) return;
    if (!monId) {
      trangThai.loiFile[fileId] = 'Hãy chọn môn học trước khi tách câu.';
      veToanBo(['chon-mon-' + fileId]);
      return;
    }

    var kqCu = trangThai.ketQuaFile[fileId] || null;
    var phien = trangThai.phienDangNhap;
    delete trangThai.loiFile[fileId];
    delete trangThai.ketQuaFile[fileId];
    delete trangThai.ketQuaTaiKhayFile[fileId];
    if (trangThai.taiLen.hoiGuiLuotMoi) {
      trangThai.taiLen.hoiGuiLuotMoi = false;
      trangThai.taiLen.canVeLai = true;
    }
    trangThai.dangTachFileId = fileId;
    trangThai.tachBatDauLuc = Date.now();
    trangThai.tachBuoc = 'tach';
    trangThai.tachDonVi = 'dòng';
    trangThai.tachDongXong = 0;
    trangThai.tachTongDong = 0;
    trangThai.tachCoTienDo = false;
    batBoDemGiay();
    veToanBo();

    function tienDo(daXong, tong, thongTin) {
      if (phien !== trangThai.phienDangNhap) return;
      var buoc = thongTin && thongTin.buoc ? thongTin.buoc : 'tach';
      var donVi = thongTin && thongTin.donVi ? thongTin.donVi : (buoc === 'chep' ? 'trang' : 'dòng');
      trangThai.tachBuoc = buoc;
      trangThai.tachDonVi = donVi;
      trangThai.tachDongXong = daXong;
      trangThai.tachTongDong = tong;
      trangThai.tachCoTienDo = true;
      var oTD = phanTuGoc.vung ? phanTuGoc.vung.querySelector('[data-tl-tien-do="tach"]') : null;
      if (oTD) {
        oTD.textContent = chuBuocTaiLen(buoc, daXong, tong, donVi);
        oTD.hidden = false;
      }
    }

    var focusSau = [khoaFocusNguon, 'nut-tach-' + fileId, 'nut-tai-lai-thu-vien'];
    var khoangGui = tuDong ? undefined : (khoang || undefined);

    K.tachFile(fileId, monId, tienDo, tuDong || 0, khoangGui).then(function (kq) {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTachFileId = null;
      tatBoDemGiay();
      trangThai.ketQuaFile[fileId] = {
        monId: monId,
        them: kq && typeof kq.them === 'number' ? kq.them : 0,
        boTrung: kq && typeof kq.boTrung === 'number' ? kq.boTrung : 0,
        loi: kq ? kq.loi : null,
        dongDo: kq ? kq.dongDo : null,
        trang: kq ? kq.trang : null,
        tam: !!(kq && kq.tam),
        loiTrucTiep: null
      };
      var uuTien = kq && kq.loi ? ['nut-lam-tiep-file-' + fileId, 'nut-tai-lai-khay-file-' + fileId].concat(focusSau)
        : (kq && kq.them > 0 ? ['nut-xem-khay-file-' + fileId].concat(focusSau) : focusSau);
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          veToanBo(dangGoTrongOInput() ? null : uuTien);
        }, 0);
      }
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      trangThai.dangTachFileId = null;
      tatBoDemGiay();
      var dongDoGiu = tuDong || (kqCu ? kqCu.dongDo : null);
      trangThai.ketQuaFile[fileId] = {
        monId: monId,
        them: tuDong && kqCu ? (kqCu.them || 0) : 0,
        boTrung: tuDong && kqCu ? (kqCu.boTrung || 0) : 0,
        loi: null,
        dongDo: dongDoGiu || null,
        trang: tuDong && kqCu ? (kqCu.trang || null) : null,
        tam: tuDong && kqCu ? !!kqCu.tam : false,
        loiTrucTiep: loi
      };
      var uuTien = dongDoGiu
        ? ['nut-lam-tiep-file-' + fileId, 'nut-tai-lai-khay-file-' + fileId].concat(focusSau)
        : (loi && loi.ma === 'MAT_KET_NOI' ? ['nut-tai-lai-khay-file-' + fileId].concat(focusSau) : focusSau);
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          veToanBo(dangGoTrongOInput() ? null : uuTien);
        }, 0);
      }
    });
  }

  function veKetQuaFile(m) {
    var kq = trangThai.ketQuaFile[m.id];
    if (!kq) return null;
    return veHopKetQuaTach({
      kq: kq,
      khoa: 'file-' + m.id,
      luuVao02: true,
      khiLamTiep: function (dongDo, khoaFocus) {
        chayTachFile(m.id, kq.monId, dongDo, khoaFocus, null);
      },
      khiXemKhay: function (monId) {
        trangThai.locMon = monId || '';
        trangThai.soHienThi = SO_CAU_MOI_TRANG;
        chuyenTabCon('khay', true);
      },
      khiTaiLaiKhay: function (khoaFocus) {
        taiKhay(true, { tuFileId: m.id, khoaFocus: khoaFocus });
      }
    });
  }

  function veThuVien() {
    var vung = phanTuGoc.vungThuVien;
    if (!vung) return;
    vung.textContent = '';

    var dau = tao('div', 'tl-thanh-cong-cu');
    dau.appendChild(tao('p', 'tl-mo-ta-nho', 'Chọn file trong thư mục 02 Tài liệu gốc để tách câu hỏi đưa vào khay chờ duyệt.'));
    var nutTaiLai = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiThuVien ? 'Đang tải…' : 'Tải lại danh sách');
    nutTaiLai.type = 'button';
    nutTaiLai.disabled = trangThai.dangTaiThuVien;
    nutTaiLai.setAttribute('data-tl-focus', 'nut-tai-lai-thu-vien');
    nutTaiLai.addEventListener('click', function () {
      taiThuVien(true);
    });
    dau.appendChild(nutTaiLai);
    vung.appendChild(dau);

    if (trangThai.dangTaiThuVien && !trangThai.thuVien) {
      var dangTai = tao('div', 'tl-thong-bao tl-thong-bao-thuong', 'Đang tải danh sách tài liệu trong kho 02…');
      dangTai.setAttribute('role', 'status');
      vung.appendChild(dangTai);
      return;
    }

    if (trangThai.loiThuVien) {
      var loiBox = tao('div', 'tl-thong-bao tl-thong-bao-loi');
      loiBox.setAttribute('role', 'alert');
      loiBox.appendChild(tao('p', '', trangThai.loiThuVien));
      vung.appendChild(loiBox);
      if (!trangThai.thuVien) return;
    }

    if (!trangThai.thuVien) {
      var chuaTai = tao('div', 'tl-thong-bao tl-thong-bao-thuong', 'Chưa tải danh sách tài liệu.');
      chuaTai.setAttribute('role', 'status');
      vung.appendChild(chuaTai);
      return;
    }

    if (trangThai.thuVien.cat) {
      var catBox = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao', 'Danh sách quá dài, chỉ hiện một phần.');
      catBox.setAttribute('role', 'status');
      vung.appendChild(catBox);
    }

    var dsMon = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var coMon = dsMon.length > 0;
    if (!coMon) {
      var nhacMon = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao', 'Chưa có môn học nào. Hãy thêm môn học bên dưới trước khi tách câu từ tài liệu.');
      nhacMon.setAttribute('role', 'status');
      vung.appendChild(nhacMon);
    }

    var nhomFiles = gomFileTheoDuongDan(trangThai.thuVien.mucs);
    if (!nhomFiles.length) {
      var trong = tao('div', 'tl-thong-bao tl-thong-bao-thuong', 'Chưa có tài liệu nào trong thư mục 02 Tài liệu gốc.');
      trong.setAttribute('role', 'status');
      vung.appendChild(trong);
      return;
    }

    var dem = demCauTheoFile();
    var khoaNutDai = dangChayViecDai();
    var trangMoiLan = layTrangMoiLan();

    var danhSachThuMuc = tao('div', 'tl-ds-thu-muc');
    nhomFiles.forEach(function (nhom) {
      var dangDong = !!trangThai.thuMucDong[nhom.khoa];
      var khoiTM = tao('div', 'tl-thu-muc');

      var nutTM = tao('button', 'tl-thu-muc-dau');
      nutTM.type = 'button';
      nutTM.setAttribute('aria-expanded', dangDong ? 'false' : 'true');
      nutTM.setAttribute('data-tl-focus', 'thu-muc-' + nhom.khoa);
      nutTM.appendChild(tao('span', 'tl-thu-muc-ten', nhom.nhan));
      var phaiTM = tao('span', 'tl-thu-muc-phai');
      phaiTM.appendChild(tao('span', 'tl-thu-muc-dem', nhom.files.length + ' file'));
      phaiTM.appendChild(tao('span', 'tl-thu-muc-dau-hieu', dangDong ? '+' : '−'));
      nutTM.appendChild(phaiTM);
      nutTM.addEventListener('click', function () {
        trangThai.thuMucDong[nhom.khoa] = !trangThai.thuMucDong[nhom.khoa];
        veToanBo(['thu-muc-' + nhom.khoa]);
      });

      khoiTM.appendChild(nutTM);

      if (!dangDong) {
        var thanTM = tao('div', 'tl-thu-muc-than');
        nhom.files.forEach(function (m) {
          var soDaNhap = dem.daNhap[m.id] !== undefined ? dem.daNhap[m.id] : (m.soDaNhap || 0);
          var soTrongKhay = layKhay() && layKhay().daTai() ? (dem.trongKhay[m.id] || 0) : (m.soTrongKhay || 0);
          var theFile = tao('article', 'tl-file');

          var thongTin = tao('div', 'tl-file-thong-tin');
          thongTin.appendChild(tao('div', 'tl-file-ten', m.ten || 'Không tên'));

          var phu = tao('div', 'tl-file-phu');
          var kt = dinhDangKichThuoc(m.kichThuoc);
          if (kt) phu.appendChild(tao('span', 'tl-chip-nhe', kt));
          var ngay = dinhDangNgaySua(m.sua);
          if (ngay) phu.appendChild(tao('span', 'tl-chip-nhe', 'Sửa: ' + ngay));
          var cach = nhanCachDoc(m.cachDoc, !!m.canChep);
          phu.appendChild(tao('span', 'tl-chip ' + cach.lop, cach.chu));
          if (soDaNhap > 0) phu.appendChild(tao('span', 'tl-chip tl-chip-ok', 'Đã nhập ' + soDaNhap + ' câu'));
          if (soTrongKhay > 0) phu.appendChild(tao('span', 'tl-chip tl-chip-canh-bao', soTrongKhay + ' câu trong khay'));
          thongTin.appendChild(phu);

          theFile.appendChild(thongTin);

          if (m.cachDoc !== 'chua-doc') {
            var laPdf = laFilePdf(m);
            var khPdf = trangThai.khoangTrangFile[m.id] || { mo: false, tu: '', den: '' };
            var ktBanDau = laPdf && khPdf.mo ? kiemTraKhoangTrang(khPdf.tu, khPdf.den) : { hopLe: true, khoang: null, loi: '' };

            var hanhDong = tao('div', 'tl-file-hanh-dong');
            var monMacDinh = m.monGoiY && dsMon.some(function (x) { return x.id === m.monGoiY; }) ? m.monGoiY : '';
            var monChon = trangThai.monFileChon[m.id] !== undefined ? trangThai.monFileChon[m.id] : monMacDinh;
            if (monChon && !dsMon.some(function (x) { return x.id === monChon; })) monChon = '';

            var selectMon = tao('select', 'o-nhap tl-o-nhap tl-chon-mon-file');
            selectMon.setAttribute('aria-label', 'Chọn môn học cho ' + (m.ten || 'file'));
            selectMon.setAttribute('data-tl-focus', 'chon-mon-' + m.id);
            selectMon.disabled = !coMon || khoaNutDai;

            var optRong = tao('option', '', '— Chọn môn —');
            optRong.value = '';
            selectMon.appendChild(optRong);
            dsMon.forEach(function (mon) {
              var opt = tao('option', '', mon.ten);
              opt.value = mon.id;
              selectMon.appendChild(opt);
            });
            selectMon.value = monChon;
            selectMon.addEventListener('change', function () {
              trangThai.monFileChon[m.id] = selectMon.value;
              if (selectMon.value) {
                delete trangThai.loiFile[m.id];
                var oLoi = theFile.querySelector('[data-tl-loi-file="' + m.id + '"]');
                if (oLoi) oLoi.hidden = true;
              }
            });

            var daCoCau = soDaNhap > 0 || soTrongKhay > 0;
            var nutTach = tao('button', 'nut nut-chinh tl-nut-cham', daCoCau ? 'Tách lại' : 'Tách câu');
            nutTach.type = 'button';
            nutTach.disabled = !coMon || khoaNutDai || !ktBanDau.hopLe;
            nutTach.setAttribute('data-tl-focus', 'nut-tach-' + m.id);
            nutTach.addEventListener('click', function () {
              var khoangGui = null;
              if (laPdf) {
                var khHien = trangThai.khoangTrangFile[m.id] || { mo: false, tu: '', den: '' };
                if (khHien.mo) {
                  var ktHien = kiemTraKhoangTrang(khHien.tu, khHien.den);
                  if (!ktHien.hopLe) {
                    var oLoiTrang = theFile.querySelector('[data-tl-loi-trang-file="' + m.id + '"]');
                    if (oLoiTrang) {
                      oLoiTrang.textContent = ktHien.loi;
                      oLoiTrang.hidden = false;
                    }
                    return;
                  }
                  khoangGui = ktHien.khoang;
                }
              }
              chayTachFile(m.id, selectMon.value, 0, 'nut-tach-' + m.id, khoangGui);
            });

            hanhDong.appendChild(selectMon);
            if (laPdf) {
              var nutChonTrang = tao('button', 'nut nut-phu tl-nut-cham', khPdf.mo ? 'Bỏ chọn trang' : 'Chọn trang');
              nutChonTrang.type = 'button';
              nutChonTrang.disabled = khoaNutDai;
              nutChonTrang.setAttribute('aria-expanded', khPdf.mo ? 'true' : 'false');
              nutChonTrang.setAttribute('data-tl-focus', 'nut-chon-trang-' + m.id);
              nutChonTrang.addEventListener('click', function () {
                if (trangThai.khoangTrangFile[m.id] && trangThai.khoangTrangFile[m.id].mo) {
                  delete trangThai.khoangTrangFile[m.id];
                  veToanBo(['nut-chon-trang-' + m.id]);
                } else {
                  trangThai.khoangTrangFile[m.id] = { mo: true, tu: '', den: '' };
                  veToanBo(['tu-trang-file-' + m.id, 'nut-chon-trang-' + m.id]);
                }
              });
              hanhDong.appendChild(nutChonTrang);
            }
            hanhDong.appendChild(nutTach);
            theFile.appendChild(hanhDong);

            if (laPdf && khPdf.mo) {
              var khungTrang = tao('div', 'tl-khoang-trang');
              var hangTrang = tao('div', 'tl-khoang-trang-hang');

              var nhomTu = tao('div', 'tl-khoang-trang-o');
              var idTu = 'tlTuTrangFile-' + m.id;
              var nhanTu = tao('label', 'nhan-truong', 'Từ trang');
              nhanTu.setAttribute('for', idTu);
              var oTu = tao('input', 'o-nhap tl-o-nhap');
              oTu.id = idTu;
              oTu.type = 'text';
              oTu.setAttribute('inputmode', 'numeric');
              oTu.value = khPdf.tu || '';
              oTu.disabled = khoaNutDai;
              oTu.setAttribute('data-tl-focus', 'tu-trang-file-' + m.id);
              nhomTu.appendChild(nhanTu);
              nhomTu.appendChild(oTu);

              var nhomDen = tao('div', 'tl-khoang-trang-o');
              var idDen = 'tlDenTrangFile-' + m.id;
              var nhanDen = tao('label', 'nhan-truong', 'Đến trang');
              nhanDen.setAttribute('for', idDen);
              var oDen = tao('input', 'o-nhap tl-o-nhap');
              oDen.id = idDen;
              oDen.type = 'text';
              oDen.setAttribute('inputmode', 'numeric');
              oDen.value = khPdf.den || '';
              oDen.disabled = khoaNutDai;
              oDen.setAttribute('data-tl-focus', 'den-trang-file-' + m.id);
              nhomDen.appendChild(nhanDen);
              nhomDen.appendChild(oDen);

              hangTrang.appendChild(nhomTu);
              hangTrang.appendChild(nhomDen);
              khungTrang.appendChild(hangTrang);
              khungTrang.appendChild(tao('p', 'tl-ghi-chu', 'Bỏ trống thì đọc từ trang 1, mỗi đợt ' + trangMoiLan + ' trang'));

              var loiTrangEl = tao('p', 'tl-loi-nho', ktBanDau.loi || '');
              loiTrangEl.setAttribute('role', 'alert');
              loiTrangEl.setAttribute('data-tl-loi-trang-file', m.id);
              loiTrangEl.hidden = ktBanDau.hopLe;
              khungTrang.appendChild(loiTrangEl);

              function capNhatKhoangFile() {
                if (!trangThai.khoangTrangFile[m.id]) {
                  trangThai.khoangTrangFile[m.id] = { mo: true, tu: '', den: '' };
                }
                trangThai.khoangTrangFile[m.id].tu = oTu.value;
                trangThai.khoangTrangFile[m.id].den = oDen.value;
                var ktMoi = kiemTraKhoangTrang(oTu.value, oDen.value);
                loiTrangEl.textContent = ktMoi.loi || '';
                loiTrangEl.hidden = ktMoi.hopLe;
                nutTach.disabled = !coMon || dangChayViecDai() || !ktMoi.hopLe;
              }
              oTu.addEventListener('input', capNhatKhoangFile);
              oDen.addEventListener('input', capNhatKhoangFile);

              theFile.appendChild(khungTrang);
            }
          }

          if (trangThai.loiFile[m.id]) {
            var loiChon = tao('div', 'tl-thong-bao tl-thong-bao-loi', trangThai.loiFile[m.id]);
            loiChon.setAttribute('role', 'alert');
            loiChon.setAttribute('data-tl-loi-file', m.id);
            theFile.appendChild(loiChon);
          }

          if (trangThai.dangTachFileId === m.id) {
            var dangTachBox = tao('div', 'tl-thong-bao tl-thong-bao-chay');
            var dongGiay = tao('p', 'tl-chu-dam', 'Đang xử lý… Đã chờ ' + soGiayDaCho(trangThai.tachBatDauLuc) + ' giây');
            dongGiay.setAttribute('data-tl-dem-giay', 'tach');
            dangTachBox.appendChild(dongGiay);
            var dongTienDo = tao('p', '', trangThai.tachCoTienDo
              ? chuBuocTaiLen(trangThai.tachBuoc, trangThai.tachDongXong, trangThai.tachTongDong, trangThai.tachDonVi)
              : (m.canChep ? 'Đang chép chữ…' : 'Đang tách câu…'));
            dongTienDo.setAttribute('role', 'status');
            dongTienDo.setAttribute('data-tl-tien-do', 'tach');
            dangTachBox.appendChild(dongTienDo);
            dangTachBox.appendChild(tao('p', 'tl-ghi-chu', m.canChep
              ? 'PDF 30 trang mất khoảng 2 phút. Lúc Gemini bận có thể lâu hơn.'
              : 'Thường mất dưới nửa phút, lúc Gemini bận có thể hơn 2 phút.'
            ));
            theFile.appendChild(dangTachBox);
          }

          var kqNode = veKetQuaFile(m);
          if (kqNode) theFile.appendChild(kqNode);

          var tbTaiKhayFile = trangThai.ketQuaTaiKhayFile[m.id];
          if (tbTaiKhayFile && tbTaiKhayFile.chu) {
            var hopTBF = tao('div', 'tl-thong-bao ' + (tbTaiKhayFile.loai === 'alert' ? 'tl-thong-bao-loi' : 'tl-thong-bao-ok'), tbTaiKhayFile.chu);
            hopTBF.setAttribute('role', tbTaiKhayFile.loai === 'alert' ? 'alert' : 'status');
            theFile.appendChild(hopTBF);
          }

          thanTM.appendChild(theFile);
        });
        khoiTM.appendChild(thanTM);
      }
      danhSachThuMuc.appendChild(khoiTM);
    });

    vung.appendChild(danhSachThuMuc);
  }

  /* ===================== Phần 2b: Tải file lên (T26, SPEC 3.6) ===================== */

  function dongXemAnhTaiLen() {
    var tl = trangThai.taiLen;
    if (tl.anhXemUrl && goc.URL && typeof goc.URL.revokeObjectURL === 'function') {
      try { goc.URL.revokeObjectURL(tl.anhXemUrl); } catch (e) { /* bỏ qua */ }
    }
    tl.anhXemUid = null;
    tl.anhXemUrl = null;
    tl.anhXemLoi = '';
  }

  function xemDanhSachFileTaiLen() {
    var K = layKhay();
    var dsChon = trangThai.taiLen.mucChon;
    if (!K || typeof K.xemFile !== 'function' || !dsChon.length) return [];
    var files = dsChon.map(function (m) { return m.file; });
    var ketQua = K.xemFile(files) || [];
    var daDung = [];
    return ketQua.map(function (x) {
      var muc = null;
      for (var i = 0; i < dsChon.length; i += 1) {
        if (daDung.indexOf(i) < 0 && dsChon[i].file === x.file) {
          daDung.push(i);
          muc = dsChon[i];
          break;
        }
      }
      return {
        uid: muc ? muc.uid : '',
        muc: muc,
        file: x.file,
        ten: x.ten,
        loai: x.loai,
        kichThuoc: x.kichThuoc,
        loi: x.loi
      };
    });
  }

  function taoDanhSachTaiLieuGui() {
    var tl = trangThai.taiLen;
    var xem = xemDanhSachFileTaiLen();
    var anhHopLe = xem.filter(function (x) { return !x.loi && x.loai === 'anh'; });
    var laGopAnh = anhHopLe.length >= 2 && tl.gopAnh;
    var daGopAnh = false;
    var docs = [];
    var coLoiKhoang = false;

    xem.forEach(function (x) {
      if (x.loi) return;
      if (laGopAnh && x.loai === 'anh') {
        if (daGopAnh) return;
        daGopAnh = true;
        var tenAnh = String(tl.tenTaiLieuAnh || '').trim();
        docs.push({
          tenHienThi: tenAnh || ('Ảnh chụp (' + anhHopLe.length + ' trang)'),
          payload: {
            ten: tenAnh || undefined,
            files: anhHopLe.map(function (a) { return a.file; })
          },
          khoang: null
        });
        return;
      }
      var khoang = null;
      var payload = { files: [x.file] };
      if (x.loai === 'pdf' && x.muc) {
        var kt = kiemTraKhoangTrang(x.muc.tuTrang, x.muc.denTrang);
        if (!kt.hopLe) {
          coLoiKhoang = true;
        } else if (kt.khoang) {
          khoang = kt.khoang;
          payload.tuTrang = kt.khoang.tuTrang;
          if (kt.khoang.denTrang) payload.denTrang = kt.khoang.denTrang;
        }
      }
      docs.push({
        tenHienThi: x.ten,
        payload: payload,
        khoang: khoang
      });
    });

    return { xem: xem, anhHopLe: anhHopLe, laGopAnh: laGopAnh, docs: docs, coLoiKhoang: coLoiKhoang };
  }

  function themFileVaoTaiLen(mangFile, tuThuMuc) {
    var K = layKhay();
    var tl = trangThai.taiLen;
    if (!K || typeof K.xemFile !== 'function' || tl.dangChay || tl.dangTachDocId) return;
    var dsMoi = Array.prototype.slice.call(mangFile || []).filter(Boolean);
    if (tuThuMuc && dsMoi.length > 1) {
      dsMoi.sort(function (a, b) {
        return soSanhTenTuNhien(a && a.name, b && b.name);
      });
    }
    var daLocAn = (K.xemFile(dsMoi) || []).map(function (x) { return x.file; });
    var coThem = false;
    daLocAn.forEach(function (f) {
      if (!f) return;
      var trung = tl.mucChon.some(function (m) {
        return m.file && m.file.name === f.name && m.file.size === f.size && m.file.lastModified === f.lastModified;
      });
      if (trung) return;
      tl.demUid += 1;
      tl.mucChon.push({
        uid: 'f' + tl.demUid,
        file: f,
        tuTrang: '',
        denTrang: ''
      });
      coThem = true;
    });
    if (coThem) {
      tl.loiTong = '';
      tl.hoiTaiFileKhac = false;
      tl.hoiGuiLuotMoi = false;
      tl.canVeLai = true;
      veToanBo(['nut-chon-file-tl']);
    }
  }

  function boFileTaiLen(uid) {
    var tl = trangThai.taiLen;
    if (tl.dangChay || tl.dangTachDocId) return;
    var viTri = -1;
    for (var i = 0; i < tl.mucChon.length; i += 1) {
      if (tl.mucChon[i].uid === uid) { viTri = i; break; }
    }
    if (viTri < 0) return;
    if (tl.anhXemUid === uid) dongXemAnhTaiLen();
    tl.mucChon.splice(viTri, 1);
    var focusKe = tl.mucChon[viTri] ? ('tl-file-bo-' + tl.mucChon[viTri].uid)
      : (tl.mucChon[viTri - 1] ? ('tl-file-bo-' + tl.mucChon[viTri - 1].uid) : 'nut-chon-file-tl');
    tl.loiTong = '';
    tl.canVeLai = true;
    veToanBo([focusKe, 'nut-chon-file-tl']);
  }

  function boCacFileLoiTaiLen() {
    var tl = trangThai.taiLen;
    if (tl.dangChay || tl.dangTachDocId) return;
    var xem = xemDanhSachFileTaiLen();
    var uidLoi = {};
    xem.forEach(function (x) {
      if (x.loi && x.uid) uidLoi[x.uid] = true;
    });
    if (tl.anhXemUid && uidLoi[tl.anhXemUid]) dongXemAnhTaiLen();
    tl.mucChon = tl.mucChon.filter(function (m) { return !uidLoi[m.uid]; });
    tl.loiTong = '';
    tl.canVeLai = true;
    veToanBo(['nut-chon-file-tl']);
  }

  function doiThuTuAnhTaiLen(uid, huong) {
    var tl = trangThai.taiLen;
    if (tl.dangChay || tl.dangTachDocId) return;
    var xem = xemDanhSachFileTaiLen();
    var anhHopLe = xem.filter(function (x) { return !x.loi && x.loai === 'anh' && x.muc; });
    var viTriAnh = -1;
    for (var i = 0; i < anhHopLe.length; i += 1) {
      if (anhHopLe[i].uid === uid) { viTriAnh = i; break; }
    }
    var viTriDich = viTriAnh + huong;
    if (viTriAnh < 0 || viTriDich < 0 || viTriDich >= anhHopLe.length) return;
    var idxA = tl.mucChon.indexOf(anhHopLe[viTriAnh].muc);
    var idxB = tl.mucChon.indexOf(anhHopLe[viTriDich].muc);
    if (idxA < 0 || idxB < 0) return;
    var tam = tl.mucChon[idxA];
    tl.mucChon[idxA] = tl.mucChon[idxB];
    tl.mucChon[idxB] = tam;
    tl.canVeLai = true;
    var focusUuTien = huong < 0
      ? ['tl-anh-len-' + uid, 'tl-anh-xuong-' + uid, 'tl-anh-xem-' + uid, 'tl-file-bo-' + uid]
      : ['tl-anh-xuong-' + uid, 'tl-anh-len-' + uid, 'tl-anh-xem-' + uid, 'tl-file-bo-' + uid];
    veToanBo(focusUuTien);
  }

  function batTatXemAnhTaiLen(uid, file) {
    var tl = trangThai.taiLen;
    if (tl.anhXemUid === uid) {
      dongXemAnhTaiLen();
      tl.canVeLai = true;
      veToanBo(['tl-anh-xem-' + uid, 'nut-chon-file-tl']);
      return;
    }
    dongXemAnhTaiLen();
    tl.anhXemUid = uid;
    tl.anhXemLoi = '';
    if (file && goc.URL && typeof goc.URL.createObjectURL === 'function') {
      try {
        tl.anhXemUrl = goc.URL.createObjectURL(file);
      } catch (e) {
        tl.anhXemUrl = null;
        tl.anhXemLoi = 'Không mở được ảnh này trên trình duyệt, bạn vẫn có thể gửi lên.';
      }
    } else {
      tl.anhXemUrl = null;
      tl.anhXemLoi = 'Trình duyệt không hỗ trợ xem trước ảnh này, bạn vẫn có thể gửi lên.';
    }
    tl.canVeLai = true;
    veToanBo(['tl-anh-dong-' + uid, 'tl-anh-xem-' + uid]);
  }

  function laKeoFile(e) {
    var dt = e && e.dataTransfer;
    if (!dt) return false;
    if (dt.types && dt.types.length) {
      for (var i = 0; i < dt.types.length; i += 1) {
        if (dt.types[i] === 'Files') return true;
      }
      return false;
    }
    if (dt.items && dt.items.length) {
      for (var j = 0; j < dt.items.length; j += 1) {
        if (dt.items[j] && dt.items[j].kind === 'file') return true;
      }
      return false;
    }
    return !!(dt.files && dt.files.length > 0);
  }

  function xuLyThaFile(e) {
    if (!laKeoFile(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (trangThai.taiLen.dangChay || trangThai.taiLen.dangTachDocId) return;

    var dt = e.dataTransfer;
    var mangFile = [];
    var coThuMuc = false;

    if (dt && dt.items && dt.items.length) {
      for (var i = 0; i < dt.items.length; i += 1) {
        var item = dt.items[i];
        if (!item || item.kind !== 'file') continue;
        var entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
        if (entry && entry.isDirectory) {
          coThuMuc = true;
          continue;
        }
        var f = typeof item.getAsFile === 'function' ? item.getAsFile() : null;
        if (f) mangFile.push(f);
      }
    } else if (dt && dt.files && dt.files.length) {
      mangFile = Array.prototype.slice.call(dt.files);
    }

    if (coThuMuc) {
      trangThai.taiLen.thongBaoKeoTha = coHoTroThuMuc
        ? 'Kéo thả không nhận thư mục, hãy bấm Chọn thư mục'
        : 'Mở thư mục rồi kéo từng file';
      trangThai.taiLen.canVeLai = true;
    } else {
      trangThai.taiLen.thongBaoKeoTha = '';
    }

    if (mangFile.length) {
      themFileVaoTaiLen(mangFile, false);
    } else if (coThuMuc) {
      veToanBo(['nut-chon-thu-muc-tl', 'nut-chon-file-tl']);
    }
  }

  function coTaiLieuChuaXongTaiLen() {
    return trangThai.taiLen.ketQuaDocs.some(function (doc) {
      if (doc.trangThai === 'chua-lam') return true;
      var kq = doc.ketQua;
      if (!kq) return true;
      if (kq.loi && !kq.fileId) return true;
      if ((kq.loi || kq.loiTrucTiep) && kq.dongDo && !kq.daBoTam) return true;
      if (kq.loiTrucTiep && !kq.dongDo && !kq.daBoTam) return true;
      return false;
    });
  }

  function datLaiTaiFileKhac() {
    var tl = trangThai.taiLen;
    dongXemAnhTaiLen();
    tl.mucChon = [];
    tl.tenTaiLieuAnh = '';
    tl.thongBaoKeoTha = '';
    tl.loiTong = '';
    tl.ketQuaDocs = [];
    tl.hoiTaiFileKhac = false;
    tl.hoiGuiLuotMoi = false;
    tl.canVeLai = true;
    veToanBo(['nut-chon-file-tl']);
  }

  function capNhatTienDoTaiLenDOM() {
    var vung = phanTuGoc.vungTaiLen;
    var tl = trangThai.taiLen;
    if (!vung || !tl.dangChay || !tl.tienDo) return;
    var p = tl.tienDo;
    var oDoc = vung.querySelector('[data-tl-tai-len-doc]');
    if (oDoc) {
      oDoc.textContent = 'Tài liệu ' + (p.so || 1) + '/' + (p.tongSo || 1) + ': ' + (p.ten || '');
    }
    var oBuoc = vung.querySelector('[data-tl-tai-len-buoc]');
    if (oBuoc) {
      oBuoc.textContent = chuBuocTaiLen(p.buoc, p.daXong, p.tong, p.donVi);
    }
  }

  function chayTaiLen(dsDocGui, khoaFocusNguon, laLuotMoi, ketQuaDocsTruoc) {
    var K = layKhay();
    var tl = trangThai.taiLen;
    if (!K || typeof K.taiLen !== 'function' || dangChayViecDai() || !dsDocGui || !dsDocGui.length) return;

    var phien = trangThai.phienDangNhap;
    var monId = dsDocGui[0].monId;
    var cach = dsDocGui[0].cach === 'tam' ? 'tam' : '02';
    var chiLuu = cach === '02' ? !!dsDocGui[0].chiLuu : false;

    tl.dangChay = true;
    tl.batDauLuc = Date.now();
    tl.loiTong = '';
    tl.hoiTaiFileKhac = false;
    tl.hoiGuiLuotMoi = false;
    dongXemAnhTaiLen();
    tl.tienDo = {
      so: 1,
      tongSo: dsDocGui.length,
      ten: dsDocGui[0].tenHienThi || '',
      buoc: 'chuan-bi',
      daXong: null,
      tong: null,
      donVi: null
    };
    batBoDemGiay();
    tl.canVeLai = true;
    veToanBo();
    cuonToiKhungTaiLenNeuCan('[data-tl-khung-tien-do-tl]');

    function tienDo(p) {
      if (phien !== trangThai.phienDangNhap) return;
      tl.tienDo = p || tl.tienDo;
      capNhatTienDoTaiLenDOM();
    }

    var taiLieuPayload = dsDocGui.map(function (d) { return d.payload; });

    K.taiLen({
      monId: monId,
      cach: cach,
      chiLuu: chiLuu,
      taiLieu: taiLieuPayload
    }, tienDo).then(function (r) {
      if (phien !== trangThai.phienDangNhap) return;
      tl.dangChay = false;
      tl.tienDo = null;
      tatBoDemGiay();

      // Bỏ khỏi tl.mucChon đúng các file thuộc tài liệu vừa gửi; giữ lại file lỗi chưa từng gửi
      var fileDaGui = [];
      dsDocGui.forEach(function (d) {
        if (d && d.payload && Array.isArray(d.payload.files)) {
          d.payload.files.forEach(function (f) {
            if (f && fileDaGui.indexOf(f) < 0) fileDaGui.push(f);
          });
        }
      });
      if (fileDaGui.length) {
        var soChonTruoc = tl.mucChon.length;
        tl.mucChon = tl.mucChon.filter(function (m) {
          return !m || fileDaGui.indexOf(m.file) < 0;
        });
        if (laLuotMoi || tl.mucChon.length !== soChonTruoc) {
          tl.tenTaiLieuAnh = '';
        }
      } else if (laLuotMoi) {
        tl.tenTaiLieuAnh = '';
      }

      var dsKQ = r && Array.isArray(r.ketQua) ? r.ketQua : [];
      dsKQ.forEach(function (item) {
        var idx = (item && typeof item.so === 'number' ? item.so : 1) - 1;
        var doc = dsDocGui[idx];
        if (!doc) return;
        if (item.ten) doc.tenHienThi = item.ten;
        if (doc.cach === '02' && item.fileId) {
          trangThai.thuVienCanTaiLai = true;
          lanYeuCauThuVien += 1;
        }
        var chiLuuXong = !!(doc.cach === '02' && doc.chiLuu && item.fileId && !item.loi);
        doc.ketQua = {
          fileId: item.fileId || null,
          ten: item.ten || doc.tenHienThi,
          daCo: !!item.daCo,
          monId: doc.monId,
          them: typeof item.them === 'number' ? item.them : 0,
          boTrung: typeof item.boTrung === 'number' ? item.boTrung : 0,
          loi: item.loi || null,
          dongDo: item.dongDo || null,
          trang: item.trang || null,
          tam: !!item.tam,
          loiTrucTiep: null,
          chiLuuXong: chiLuuXong,
          daBoTam: false,
          dangBoTam: false,
          loiBoTam: ''
        };
        doc.ketQuaTaiKhay = null;
        doc.trangThai = item.loi ? 'loi' : 'xong';
      });

      var chuaLam = r && Array.isArray(r.chuaLam) ? r.chuaLam : [];
      chuaLam.forEach(function (so) {
        var docChua = dsDocGui[(so || 1) - 1];
        if (!docChua) return;
        docChua.trangThai = 'chua-lam';
        docChua.ketQua = null;
      });

      var uuTien = [];
      if (tl.ketQuaDocs.some(function (d) { return d.trangThai === 'chua-lam'; })) {
        uuTien.push('nut-lam-tiep-con-lai-tl');
      }
      tl.ketQuaDocs.forEach(function (d) {
        if (d.ketQua && d.ketQua.loi && !d.ketQua.fileId) uuTien.push('nut-thu-lai-tl-' + d.id);
        else if (d.ketQua && d.ketQua.loi && d.ketQua.fileId) uuTien.push('nut-lam-tiep-tl-' + d.id);
        else if (d.ketQua && d.ketQua.chiLuuXong) uuTien.push('nut-tach-ngay-tl-' + d.id);
        else if (d.ketQua && d.ketQua.them > 0) uuTien.push('nut-xem-khay-tl-' + d.id);
      });
      uuTien.push('nut-tai-file-khac-tl', 'nut-chon-file-tl');

      var nenFocus = tabMonHocDangHien() && trangThai.dangMo && trangThai.tabCon === 'tai-len' && !dangGoTrongOInput();
      tl.canVeLai = true;
      veToanBo(nenFocus ? uuTien : null);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          var nenFocusSau = tabMonHocDangHien() && trangThai.dangMo && trangThai.tabCon === 'tai-len' && !dangGoTrongOInput();
          tl.canVeLai = true;
          veToanBo(nenFocusSau ? uuTien : null);
          cuonToiKhungTaiLenNeuCan('[data-tl-ket-qua-tai-len]');
        }, 0);
      } else {
        cuonToiKhungTaiLenNeuCan('[data-tl-ket-qua-tai-len]');
      }

      if (trangThai.thuVienCanTaiLai && trangThai.dangMo && trangThai.tabCon === 'thu-vien' && !trangThai.dangTaiThuVien) {
        taiThuVien(false);
      }
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      tl.dangChay = false;
      tl.tienDo = null;
      tatBoDemGiay();
      tl.loiTong = loiThongBao(loi, 'Không tải được tài liệu lên.');
      if (laLuotMoi) {
        tl.ketQuaDocs = Array.isArray(ketQuaDocsTruoc) ? ketQuaDocsTruoc : [];
      }
      var uuTien = [khoaFocusNguon, 'nut-gui-tai-len', 'nut-chon-file-tl'];
      var nenFocus = tabMonHocDangHien() && trangThai.dangMo && trangThai.tabCon === 'tai-len' && !dangGoTrongOInput();
      tl.canVeLai = true;
      veToanBo(nenFocus ? uuTien : null);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          var nenFocusSau = tabMonHocDangHien() && trangThai.dangMo && trangThai.tabCon === 'tai-len' && !dangGoTrongOInput();
          tl.canVeLai = true;
          veToanBo(nenFocusSau ? uuTien : null);
          cuonToiKhungTaiLenNeuCan('[data-tl-loi-tong-tl]');
        }, 0);
      } else {
        cuonToiKhungTaiLenNeuCan('[data-tl-loi-tong-tl]');
      }
    });
  }

  function batDauGuiLuotMoiTaiLen() {
    var tl = trangThai.taiLen;
    var dsMonHien = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var monGui = chonMonMacDinhTaiLen(dsMonHien);
    var kqTao = taoDanhSachTaiLieuGui();
    if (!monGui || !kqTao.docs.length || kqTao.coLoiKhoang || dangChayViecDai()) {
      tl.hoiGuiLuotMoi = false;
      tl.canVeLai = true;
      veToanBo(['nut-gui-tai-len']);
      return;
    }
    var cachGui = tl.cach === 'tam' ? 'tam' : '02';
    var chiLuuGui = cachGui === '02' ? !!tl.chiLuu : false;
    var ketQuaDocsTruoc = tl.ketQuaDocs.slice();
    tl.hoiGuiLuotMoi = false;
    tl.ketQuaDocs = kqTao.docs.map(function (d, i) {
      return {
        id: 'd' + Date.now() + '-' + (i + 1),
        tenHienThi: d.tenHienThi,
        monId: monGui,
        cach: cachGui,
        chiLuu: chiLuuGui,
        payload: d.payload,
        khoang: d.khoang,
        trangThai: 'cho',
        ketQua: null,
        ketQuaTaiKhay: null
      };
    });
    chayTaiLen(tl.ketQuaDocs, 'nut-gui-tai-len', true, ketQuaDocsTruoc);
  }

  function chayTachDocTaiLen(docId, tuDong, khoaFocusNguon) {
    var K = layKhay();
    var tl = trangThai.taiLen;
    var doc = timDocTaiLenTheoId(docId);
    if (!K || !doc || !doc.ketQua || !doc.ketQua.fileId || dangChayViecDai()) return;

    var phien = trangThai.phienDangNhap;
    var fileId = doc.ketQua.fileId;
    var kqCu = Object.assign({}, doc.ketQua);
    var khoangGui = tuDong ? undefined : (doc.khoang || undefined);

    tl.dangTachDocId = docId;
    tl.tachDocBatDauLuc = Date.now();
    tl.tachDocBuoc = 'tach';
    tl.tachDocDonVi = 'dòng';
    tl.tachDocDaXong = 0;
    tl.tachDocTong = 0;
    tl.tachDocCoTienDo = false;
    tl.hoiTaiFileKhac = false;
    tl.hoiGuiLuotMoi = false;
    doc.ketQuaTaiKhay = null;
    batBoDemGiay();
    tl.canVeLai = true;
    veToanBo();

    function tienDo(daXong, tong, thongTin) {
      if (phien !== trangThai.phienDangNhap) return;
      var buoc = thongTin && thongTin.buoc ? thongTin.buoc : 'tach';
      var donVi = thongTin && thongTin.donVi ? thongTin.donVi : (buoc === 'chep' ? 'trang' : 'dòng');
      tl.tachDocBuoc = buoc;
      tl.tachDocDonVi = donVi;
      tl.tachDocDaXong = daXong;
      tl.tachDocTong = tong;
      tl.tachDocCoTienDo = true;
      var oTD = phanTuGoc.vungTaiLen ? phanTuGoc.vungTaiLen.querySelector('[data-tl-tien-do="tai-len-doc"]') : null;
      if (oTD) {
        oTD.textContent = chuBuocTaiLen(buoc, daXong, tong, donVi);
        oTD.hidden = false;
      }
    }

    var focusSau = [khoaFocusNguon, 'nut-tai-file-khac-tl', 'nut-chon-file-tl'];

    K.tachFile(fileId, doc.monId, tienDo, tuDong || 0, khoangGui).then(function (kq) {
      if (phien !== trangThai.phienDangNhap) return;
      tl.dangTachDocId = null;
      tatBoDemGiay();
      doc.ketQua = {
        fileId: fileId,
        ten: kqCu.ten,
        daCo: !!kqCu.daCo,
        monId: doc.monId,
        them: kq && typeof kq.them === 'number' ? kq.them : 0,
        boTrung: kq && typeof kq.boTrung === 'number' ? kq.boTrung : 0,
        loi: kq ? kq.loi : null,
        dongDo: kq ? kq.dongDo : null,
        trang: kq ? kq.trang : null,
        tam: !!(kq && kq.tam),
        loiTrucTiep: null,
        chiLuuXong: false,
        daBoTam: false,
        dangBoTam: false,
        loiBoTam: ''
      };
      doc.trangThai = doc.ketQua.loi ? 'loi' : 'xong';
      var uuTien = doc.ketQua.loi
        ? ['nut-lam-tiep-tl-' + docId, 'nut-tai-lai-khay-tl-' + docId].concat(focusSau)
        : (doc.ketQua.them > 0 ? ['nut-xem-khay-tl-' + docId].concat(focusSau) : focusSau);
      tl.canVeLai = true;
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          tl.canVeLai = true;
          veToanBo(dangGoTrongOInput() ? null : uuTien);
        }, 0);
      }
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      tl.dangTachDocId = null;
      tatBoDemGiay();
      var dongDoGiu = tuDong || kqCu.dongDo || null;
      doc.ketQua = {
        fileId: fileId,
        ten: kqCu.ten,
        daCo: !!kqCu.daCo,
        monId: doc.monId,
        them: tuDong ? (kqCu.them || 0) : 0,
        boTrung: tuDong ? (kqCu.boTrung || 0) : 0,
        loi: null,
        dongDo: dongDoGiu,
        trang: tuDong ? (kqCu.trang || null) : null,
        tam: !!kqCu.tam,
        loiTrucTiep: loi,
        chiLuuXong: false,
        daBoTam: false,
        dangBoTam: false,
        loiBoTam: ''
      };
      doc.trangThai = 'loi';
      var uuTien = dongDoGiu
        ? ['nut-lam-tiep-tl-' + docId, 'nut-tai-lai-khay-tl-' + docId].concat(focusSau)
        : (loi && loi.ma === 'MAT_KET_NOI'
          ? ['nut-tai-lai-khay-tl-' + docId, 'nut-tach-ngay-tl-' + docId].concat(focusSau)
          : ['nut-tach-ngay-tl-' + docId].concat(focusSau));
      tl.canVeLai = true;
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () {
          if (phien !== trangThai.phienDangNhap) return;
          tl.canVeLai = true;
          veToanBo(dangGoTrongOInput() ? null : uuTien);
        }, 0);
      }
    });
  }

  function chayBoTamDoc(docId, khoaFocus) {
    var K = layKhay();
    var tl = trangThai.taiLen;
    var doc = timDocTaiLenTheoId(docId);
    if (!K || typeof K.boTam !== 'function' || !doc || !doc.ketQua || !doc.ketQua.fileId || doc.ketQua.dangBoTam || dangChayViecDai()) return;

    var phien = trangThai.phienDangNhap;
    tl.hoiTaiFileKhac = false;
    tl.hoiGuiLuotMoi = false;
    doc.ketQua.dangBoTam = true;
    doc.ketQua.loiBoTam = '';
    tl.canVeLai = true;
    veToanBo();

    K.boTam(doc.ketQua.fileId).then(function () {
      if (phien !== trangThai.phienDangNhap) return;
      doc.ketQua.dangBoTam = false;
      doc.ketQua.tam = false;
      doc.ketQua.daBoTam = true;
      doc.ketQua.loiBoTam = '';
      tl.canVeLai = true;
      veToanBo(dangGoTrongOInput() ? null : ['nut-xem-khay-tl-' + docId, 'nut-tai-file-khac-tl', 'nut-chon-file-tl']);
    }, function (loi) {
      if (phien !== trangThai.phienDangNhap) return;
      doc.ketQua.dangBoTam = false;
      doc.ketQua.loiBoTam = loiThongBao(loi, 'Không bỏ được file tạm.');
      tl.canVeLai = true;
      veToanBo(dangGoTrongOInput() ? null : [khoaFocus, 'nut-bo-tam-tl-' + docId, 'nut-tai-file-khac-tl']);
    });
  }

  function chonMonMacDinhTaiLen(dsMon) {
    var tl = trangThai.taiLen;
    var hopLe = tl.monId && dsMon.some(function (m) { return m.id === tl.monId; });
    if (hopLe) return tl.monId;
    if (dsMon.length === 1) {
      tl.monId = dsMon[0].id;
      return tl.monId;
    }
    tl.monId = '';
    return '';
  }

  function capNhatNutGuiTaiLenDOM() {
    var vung = phanTuGoc.vungTaiLen;
    if (!vung) return;
    var tl = trangThai.taiLen;
    var dsMon = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var monHien = chonMonMacDinhTaiLen(dsMon);
    var tomTat = taoDanhSachTaiLieuGui();
    var soTL = tomTat.docs.length;
    var khoaDai = dangChayViecDai();

    var nutGui = vung.querySelector('[data-tl-nut-gui-tai-len]');
    var lyDoEl = vung.querySelector('[data-tl-ly-do-khoa-gui]');
    if (nutGui) {
      nutGui.textContent = (tl.cach === '02' && tl.chiLuu)
        ? ('Lưu ' + soTL + ' tài liệu vào 02')
        : ('Tải lên và tách câu (' + soTL + ' tài liệu)');
      var lyDo = '';
      if (tl.dangChay) {
        lyDo = 'Đang tải lên, tiến độ ở đầu mục này.';
      } else if (khoaDai) {
        lyDo = 'Đang xử lý việc khác, chờ xong đã.';
      } else if (!dsMon.length) {
        lyDo = 'Chưa có môn học nào. Hãy thêm môn học bên dưới trước.';
      } else if (soTL === 0) {
        lyDo = 'Hãy chọn ít nhất một file hợp lệ.';
      } else if (tomTat.coLoiKhoang) {
        lyDo = 'Sửa khoảng trang PDF chưa hợp lệ trước khi gửi.';
      } else if (!monHien) {
        lyDo = 'Hãy chọn môn học trước khi gửi.';
      }
      nutGui.disabled = !!lyDo;
      if (lyDoEl) {
        lyDoEl.textContent = lyDo;
        lyDoEl.hidden = !lyDo;
      }
    }

    var oChiLuu = vung.querySelector('[data-tl-dong-chi-luu]');
    if (oChiLuu) {
      oChiLuu.hidden = tl.cach !== '02';
    }
    var cbChiLuu = vung.querySelector('[data-tl-cb-chi-luu]');
    if (cbChiLuu) {
      cbChiLuu.checked = tl.cach === '02' && !!tl.chiLuu;
      cbChiLuu.disabled = khoaDai;
    }
  }

  function capNhatNenTaiLen() {
    var vung = phanTuGoc.vungTaiLen;
    if (!vung || !vung.childNodes.length) return;
    var tl = trangThai.taiLen;
    var dsMon = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var monChon = chonMonMacDinhTaiLen(dsMon);
    var khoaDai = dangChayViecDai();

    var nhacMon = vung.querySelector('[data-tl-nhac-mon-tl]');
    if (nhacMon) nhacMon.hidden = dsMon.length > 0;

    var selectMon = vung.querySelector('[data-tl-chon-mon-tl]');
    if (selectMon) {
      var chuKyMoi = dsMon.map(function (m) { return m.id + ':' + m.ten; }).join('|');
      if (selectMon.getAttribute('data-tl-mon-sig') !== chuKyMoi) {
        selectMon.textContent = '';
        var optRong = tao('option', '', '— Chọn môn —');
        optRong.value = '';
        selectMon.appendChild(optRong);
        dsMon.forEach(function (mon) {
          var opt = tao('option', '', mon.ten);
          opt.value = mon.id;
          selectMon.appendChild(opt);
        });
        selectMon.setAttribute('data-tl-mon-sig', chuKyMoi);
      }
      selectMon.value = monChon;
      selectMon.disabled = !dsMon.length || khoaDai;
    }

    var dsKhoa = vung.querySelectorAll('[data-tl-khoa-khi-chay]');
    for (var i = 0; i < dsKhoa.length; i += 1) {
      var el = dsKhoa[i];
      if (el.getAttribute('data-tl-luon-khoa') === '1') {
        el.disabled = true;
      } else {
        el.disabled = khoaDai;
      }
    }

    var vungTha = vung.querySelector('.tl-vung-tha');
    if (vungTha) vungTha.classList.toggle('tl-vung-tha-khoa', khoaDai);

    capNhatNutGuiTaiLenDOM();
    capNhatTienDoTaiLenDOM();
    capNhatChuDemGiay();
  }

  function veKetQuaTaiLen(vung) {
    var tl = trangThai.taiLen;
    if (!tl.ketQuaDocs.length) return;

    var khungKQ = tao('div', 'tl-tl-ket-qua-nhom');
    khungKQ.setAttribute('data-tl-ket-qua-tai-len', '1');
    var dauKQ = tao('div', 'tl-thanh-cong-cu');
    dauKQ.appendChild(tao('h4', 'tl-tieu-de-phu', 'Kết quả tải lên'));

    var hangDauNut = tao('div', 'tl-hang-nut-nho');
    var dsChuaLam = tl.ketQuaDocs.filter(function (d) { return d.trangThai === 'chua-lam'; });
    if (dsChuaLam.length > 0) {
      var nutTiepConLai = tao('button', 'nut nut-chinh tl-nut-cham', 'Làm tiếp ' + dsChuaLam.length + ' tài liệu còn lại');
      nutTiepConLai.type = 'button';
      nutTiepConLai.disabled = dangChayViecDai();
      nutTiepConLai.setAttribute('data-tl-focus', 'nut-lam-tiep-con-lai-tl');
      nutTiepConLai.setAttribute('data-tl-khoa-khi-chay', '1');
      nutTiepConLai.addEventListener('click', function () {
        var conLaiHien = tl.ketQuaDocs.filter(function (d) { return d.trangThai === 'chua-lam'; });
        if (conLaiHien.length) chayTaiLen(conLaiHien, 'nut-lam-tiep-con-lai-tl', false);
      });
      hangDauNut.appendChild(nutTiepConLai);
    }

    var nutTaiKhac = tao('button', 'nut nut-phu tl-nut-cham', 'Tải file khác');
    nutTaiKhac.type = 'button';
    nutTaiKhac.disabled = dangChayViecDai();
    nutTaiKhac.setAttribute('data-tl-focus', 'nut-tai-file-khac-tl');
    nutTaiKhac.setAttribute('data-tl-khoa-khi-chay', '1');
    nutTaiKhac.addEventListener('click', function () {
      tl.hoiGuiLuotMoi = false;
      if (coTaiLieuChuaXongTaiLen()) {
        tl.hoiTaiFileKhac = true;
        tl.canVeLai = true;
        veToanBo(['nut-giu-lai-tl', 'nut-xac-nhan-tai-khac-tl']);
      } else {
        datLaiTaiFileKhac();
      }
    });
    hangDauNut.appendChild(nutTaiKhac);
    dauKQ.appendChild(hangDauNut);
    khungKQ.appendChild(dauKQ);

    if (tl.hoiTaiFileKhac) {
      var hopHoi = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao');
      hopHoi.setAttribute('role', 'alert');
      hopHoi.appendChild(tao('p', 'tl-chu-dam', 'Vẫn còn tài liệu chưa xử lý xong. Xóa danh sách và kết quả để tải file khác?'));
      var hangHoi = tao('div', 'tl-hang-nut-nho');

      var nutXN = tao('button', 'nut nut-nguy tl-nut-cham', 'Xóa và tải file khác');
      nutXN.type = 'button';
      nutXN.disabled = dangChayViecDai();
      nutXN.setAttribute('data-tl-focus', 'nut-xac-nhan-tai-khac-tl');
      nutXN.setAttribute('data-tl-khoa-khi-chay', '1');
      nutXN.addEventListener('click', function () {
        datLaiTaiFileKhac();
      });

      var nutGiu = tao('button', 'nut nut-phu tl-nut-cham', 'Giữ lại');
      nutGiu.type = 'button';
      nutGiu.setAttribute('data-tl-focus', 'nut-giu-lai-tl');
      nutGiu.addEventListener('click', function () {
        tl.hoiTaiFileKhac = false;
        tl.canVeLai = true;
        veToanBo(['nut-tai-file-khac-tl']);
      });

      hangHoi.appendChild(nutXN);
      hangHoi.appendChild(nutGiu);
      hopHoi.appendChild(hangHoi);
      khungKQ.appendChild(hopHoi);
    }

    var dsHop = tao('div', 'tl-tl-ds-ket-qua');
    tl.ketQuaDocs.forEach(function (doc) {
      var hop = tao('article', 'tl-tl-hop-kq');
      hop.appendChild(tao('div', 'tl-file-ten', doc.tenHienThi || 'Tài liệu'));

      if (tl.dangTachDocId === doc.id) {
        var hopChayDoc = tao('div', 'tl-thong-bao tl-thong-bao-chay');
        var dongGiayDoc = tao('p', 'tl-chu-dam', 'Đã chờ ' + soGiayDaCho(tl.tachDocBatDauLuc) + ' giây');
        dongGiayDoc.setAttribute('data-tl-dem-giay', 'tai-len-doc');
        hopChayDoc.appendChild(dongGiayDoc);
        var dongTDDoc = tao('p', '', tl.tachDocCoTienDo
          ? chuBuocTaiLen(tl.tachDocBuoc, tl.tachDocDaXong, tl.tachDocTong, tl.tachDocDonVi)
          : 'Đang xử lý tài liệu…');
        dongTDDoc.setAttribute('role', 'status');
        dongTDDoc.setAttribute('data-tl-tien-do', 'tai-len-doc');
        hopChayDoc.appendChild(dongTDDoc);
        hopChayDoc.appendChild(tao('p', 'tl-ghi-chu', 'Giữ trang này mở, đừng khóa màn hình.'));
        hop.appendChild(hopChayDoc);
      } else if (doc.trangThai === 'chua-lam') {
        var hopChua = tao('div', 'tl-thong-bao tl-thong-bao-thuong', 'Chưa làm.');
        hopChua.setAttribute('role', 'status');
        hop.appendChild(hopChua);
      } else if (doc.ketQua && doc.ketQua.loi && !doc.ketQua.fileId) {
        // Lỗi trước khi có fileId: nút Thử lại gửi lại đúng tài liệu đó
        var hopLoiGui = tao('div', 'tl-thong-bao tl-thong-bao-loi');
        hopLoiGui.setAttribute('role', 'alert');
        hopLoiGui.appendChild(tao('p', '', loiThongBao(doc.ketQua.loi, 'Không tải được tài liệu này lên.')));
        var hangThuLai = tao('div', 'tl-hang-nut-nho');
        var nutThuLai = tao('button', 'nut nut-chinh tl-nut-cham', 'Thử lại');
        nutThuLai.type = 'button';
        nutThuLai.disabled = dangChayViecDai();
        nutThuLai.setAttribute('data-tl-focus', 'nut-thu-lai-tl-' + doc.id);
        nutThuLai.setAttribute('data-tl-khoa-khi-chay', '1');
        nutThuLai.addEventListener('click', function () {
          chayTaiLen([doc], 'nut-thu-lai-tl-' + doc.id, false);
        });
        hangThuLai.appendChild(nutThuLai);
        hopLoiGui.appendChild(hangThuLai);
        hop.appendChild(hopLoiGui);
      } else if (doc.ketQua) {
        // Có fileId hoặc đã xong: dùng chung bộ vẽ kết quả tách (Phần 2)
        var hopKQ = veHopKetQuaTach({
          kq: doc.ketQua,
          khoa: 'tl-' + doc.id,
          luuVao02: doc.cach === '02',
          khiLamTiep: function (dongDo, khoaFocus) {
            chayTachDocTaiLen(doc.id, dongDo, khoaFocus);
          },
          khiTachNgay: function (khoaFocus) {
            chayTachDocTaiLen(doc.id, 0, khoaFocus);
          },
          khiXemKhay: function (monId) {
            trangThai.locMon = monId || '';
            trangThai.soHienThi = SO_CAU_MOI_TRANG;
            chuyenTabCon('khay', true);
          },
          khiTaiLaiKhay: function (khoaFocus) {
            taiKhay(true, { tuTaiLenDocId: doc.id, khoaFocus: khoaFocus });
          },
          khiBoTam: function (khoaFocus) {
            chayBoTamDoc(doc.id, khoaFocus);
          }
        });
        if (hopKQ) hop.appendChild(hopKQ);
      }

      if (doc.ketQuaTaiKhay && doc.ketQuaTaiKhay.chu) {
        var hopTBDoc = tao('div', 'tl-thong-bao ' + (doc.ketQuaTaiKhay.loai === 'alert' ? 'tl-thong-bao-loi' : 'tl-thong-bao-ok'), doc.ketQuaTaiKhay.chu);
        hopTBDoc.setAttribute('role', doc.ketQuaTaiKhay.loai === 'alert' ? 'alert' : 'status');
        hop.appendChild(hopTBDoc);
      }

      dsHop.appendChild(hop);
    });

    khungKQ.appendChild(dsHop);
    vung.appendChild(khungKQ);
  }

  function veTaiLen() {
    var vung = phanTuGoc.vungTaiLen;
    if (!vung) return;
    vung.textContent = '';

    var tl = trangThai.taiLen;
    var khoaDai = dangChayViecDai();
    var dsMon = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var monChon = chonMonMacDinhTaiLen(dsMon);
    var tomTat = taoDanhSachTaiLieuGui();
    var xem = tomTat.xem;
    var anhHopLe = tomTat.anhHopLe;
    var laGopAnh = tomTat.laGopAnh;
    var trangMoiLan = layTrangMoiLan();

    // Vùng kéo thả + nút chọn file / chọn thư mục
    var vungTha = tao('div', 'tl-vung-tha' + (khoaDai ? ' tl-vung-tha-khoa' : ''));
    vungTha.addEventListener('dragenter', function (e) {
      if (!laKeoFile(e) || dangChayViecDai()) return;
      e.preventDefault();
      vungTha.classList.add('dang-keo');
    });
    vungTha.addEventListener('dragover', function (e) {
      if (!laKeoFile(e) || dangChayViecDai()) return;
      e.preventDefault();
      vungTha.classList.add('dang-keo');
    });
    vungTha.addEventListener('dragleave', function (e) {
      if (e.target === vungTha) vungTha.classList.remove('dang-keo');
    });
    vungTha.addEventListener('drop', function (e) {
      vungTha.classList.remove('dang-keo');
      xuLyThaFile(e);
    });

    vungTha.appendChild(tao('p', 'tl-vung-tha-chu', 'Kéo file vào đây hoặc bấm Chọn file'));

    var hangChonFile = tao('div', 'tl-hang-nut-nho tl-vung-tha-nut');
    var nutChonFile = tao('button', 'nut nut-chinh tl-nut-cham', 'Chọn file');
    nutChonFile.type = 'button';
    nutChonFile.disabled = khoaDai;
    nutChonFile.setAttribute('data-tl-focus', 'nut-chon-file-tl');
    nutChonFile.setAttribute('data-tl-khoa-khi-chay', '1');
    nutChonFile.addEventListener('click', function () {
      if (phanTuGoc.oFileChon && !dangChayViecDai()) {
        phanTuGoc.oFileChon.click();
      }
    });
    hangChonFile.appendChild(nutChonFile);

    if (coHoTroThuMuc) {
      var nutChonTM = tao('button', 'nut nut-phu tl-nut-cham', 'Chọn thư mục');
      nutChonTM.type = 'button';
      nutChonTM.disabled = khoaDai;
      nutChonTM.setAttribute('data-tl-focus', 'nut-chon-thu-muc-tl');
      nutChonTM.setAttribute('data-tl-khoa-khi-chay', '1');
      nutChonTM.addEventListener('click', function () {
        if (phanTuGoc.oFileThuMuc && !dangChayViecDai()) {
          phanTuGoc.oFileThuMuc.click();
        }
      });
      hangChonFile.appendChild(nutChonTM);
    }

    vungTha.appendChild(hangChonFile);
    vung.appendChild(vungTha);

    if (tl.thongBaoKeoTha) {
      var hopKeoTha = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao', tl.thongBaoKeoTha);
      hopKeoTha.setAttribute('role', 'alert');
      vung.appendChild(hopKeoTha);
    }

    // Tiến độ đang chạy cả lượt taiLen
    if (tl.dangChay && tl.tienDo) {
      var hopChay = tao('div', 'tl-thong-bao tl-thong-bao-chay');
      hopChay.setAttribute('data-tl-khung-tien-do-tl', '1');
      var pDoc = tao('p', 'tl-chu-dam', 'Tài liệu ' + (tl.tienDo.so || 1) + '/' + (tl.tienDo.tongSo || 1) + ': ' + (tl.tienDo.ten || ''));
      pDoc.setAttribute('role', 'status');
      pDoc.setAttribute('data-tl-tai-len-doc', '1');
      hopChay.appendChild(pDoc);

      var pBuoc = tao('p', '', chuBuocTaiLen(tl.tienDo.buoc, tl.tienDo.daXong, tl.tienDo.tong, tl.tienDo.donVi));
      pBuoc.setAttribute('role', 'status');
      pBuoc.setAttribute('data-tl-tai-len-buoc', '1');
      hopChay.appendChild(pBuoc);

      var pGiay = tao('p', 'tl-ghi-chu', 'Đã chờ ' + soGiayDaCho(tl.batDauLuc) + ' giây');
      pGiay.setAttribute('data-tl-dem-giay', 'tai-len');
      hopChay.appendChild(pGiay);

      hopChay.appendChild(tao('p', 'tl-ghi-chu', 'Giữ trang này mở, đừng khóa màn hình.'));
      vung.appendChild(hopChay);
    }

    if (tl.loiTong) {
      var hopLoiTong = tao('div', 'tl-thong-bao tl-thong-bao-loi', tl.loiTong);
      hopLoiTong.setAttribute('role', 'alert');
      hopLoiTong.setAttribute('data-tl-loi-tong-tl', '1');
      vung.appendChild(hopLoiTong);
    }

    // Kết quả (nếu đã chạy xong hoặc đang có kết quả các tài liệu)
    veKetQuaTaiLen(vung);

    // Tùy chọn gộp ảnh khi có từ 2 ảnh hợp lệ trở lên
    if (anhHopLe.length >= 2) {
      var hopAnh = tao('fieldset', 'tl-nhom-tuy-chon');
      hopAnh.appendChild(tao('legend', 'nhan-truong', 'Cách gộp ' + anhHopLe.length + ' ảnh hợp lệ'));

      var hangGop = tao('label', 'tl-radio-dong');
      var rGop = tao('input', 'tl-radio');
      rGop.type = 'radio';
      rGop.name = 'tlCheDoAnh';
      rGop.value = 'gop';
      rGop.checked = tl.gopAnh;
      rGop.disabled = khoaDai;
      rGop.setAttribute('data-tl-focus', 'tl-radio-gop-anh');
      rGop.setAttribute('data-tl-khoa-khi-chay', '1');
      rGop.addEventListener('change', function () {
        if (!rGop.checked) return;
        tl.gopAnh = true;
        tl.canVeLai = true;
        veToanBo(['tl-radio-gop-anh']);
      });
      hangGop.appendChild(rGop);
      hangGop.appendChild(tao('span', '', 'Các ảnh là những trang của một tài liệu'));

      var hangRieng = tao('label', 'tl-radio-dong');
      var rRieng = tao('input', 'tl-radio');
      rRieng.type = 'radio';
      rRieng.name = 'tlCheDoAnh';
      rRieng.value = 'rieng';
      rRieng.checked = !tl.gopAnh;
      rRieng.disabled = khoaDai;
      rRieng.setAttribute('data-tl-focus', 'tl-radio-anh-rieng');
      rRieng.setAttribute('data-tl-khoa-khi-chay', '1');
      rRieng.addEventListener('change', function () {
        if (!rRieng.checked) return;
        tl.gopAnh = false;
        tl.canVeLai = true;
        veToanBo(['tl-radio-anh-rieng']);
      });
      hangRieng.appendChild(rRieng);
      hangRieng.appendChild(tao('span', '', 'Mỗi ảnh là một tài liệu riêng'));

      hopAnh.appendChild(hangGop);
      hopAnh.appendChild(hangRieng);

      if (laGopAnh) {
        var nhomTen = tao('div', 'nhom-truong tl-o-ten-tai-lieu');
        var nhanTen = tao('label', 'nhan-truong', 'Tên tài liệu (không bắt buộc)');
        nhanTen.setAttribute('for', 'tlTenTaiLieuAnh');
        var oTen = tao('input', 'o-nhap tl-o-nhap');
        oTen.id = 'tlTenTaiLieuAnh';
        oTen.type = 'text';
        oTen.value = tl.tenTaiLieuAnh || '';
        oTen.disabled = khoaDai;
        oTen.setAttribute('placeholder', 'Ví dụ: Đề giữa kỳ chương 2');
        oTen.setAttribute('data-tl-focus', 'tl-ten-tai-lieu-anh');
        oTen.setAttribute('data-tl-khoa-khi-chay', '1');
        oTen.addEventListener('input', function () {
          tl.tenTaiLieuAnh = oTen.value;
        });
        nhomTen.appendChild(nhanTen);
        nhomTen.appendChild(oTen);
        hopAnh.appendChild(nhomTen);
      }

      vung.appendChild(hopAnh);
    }

    // Danh sách file đã chọn
    if (xem.length > 0) {
      var soLoi = xem.filter(function (x) { return !!x.loi; }).length;
      var dauDS = tao('div', 'tl-thanh-cong-cu');
      dauDS.appendChild(tao('span', 'tl-chu-dam', 'Đã chọn ' + xem.length + ' file'));
      if (soLoi > 0) {
        var nutBoLoi = tao('button', 'nut nut-phu tl-nut-cham', 'Bỏ các file không nhận được (' + soLoi + ')');
        nutBoLoi.type = 'button';
        nutBoLoi.disabled = khoaDai;
        nutBoLoi.setAttribute('data-tl-focus', 'nut-bo-file-loi-tl');
        nutBoLoi.setAttribute('data-tl-khoa-khi-chay', '1');
        nutBoLoi.addEventListener('click', boCacFileLoiTaiLen);
        dauDS.appendChild(nutBoLoi);
      }
      vung.appendChild(dauDS);

      var dsThe = tao('div', 'tl-ds-file-chon');
      var chiSoAnh = 0;

      xem.forEach(function (x) {
        var the = tao('article', 'tl-file-chon' + (x.loi ? ' tl-file-chon-loi' : ''));
        var laAnhHopLe = !x.loi && x.loai === 'anh';
        var sttAnh = laAnhHopLe ? (++chiSoAnh) : 0;

        var dauThe = tao('div', 'tl-file-chon-dau');
        var trai = tao('div', 'tl-file-thong-tin');
        trai.appendChild(tao('div', 'tl-file-ten', x.ten || 'Không tên'));

        var hangChip = tao('div', 'tl-file-phu');
        if (laGopAnh && laAnhHopLe) {
          hangChip.appendChild(tao('span', 'tl-chip tl-chip-ok', 'Trang ' + sttAnh));
        }
        hangChip.appendChild(tao('span', 'tl-chip-nhe', nhanLoaiFileTaiLen(x.loai)));
        var ktStr = dinhDangKichThuoc(x.kichThuoc);
        if (ktStr) hangChip.appendChild(tao('span', 'tl-chip-nhe', ktStr));
        trai.appendChild(hangChip);

        if (x.loi) {
          var pLoi = tao('p', 'tl-loi-nho', x.loi);
          pLoi.setAttribute('role', 'alert');
          trai.appendChild(pLoi);
        }

        var nutPhai = tao('div', 'tl-hang-nut-nho tl-file-chon-nut');

        if (laGopAnh && laAnhHopLe) {
          var nutLen = tao('button', 'nut nut-phu tl-nut-cham', 'Lên');
          nutLen.type = 'button';
          nutLen.disabled = khoaDai || sttAnh === 1;
          nutLen.setAttribute('aria-label', 'Đưa ảnh ' + (x.ten || '') + ' lên trước');
          nutLen.setAttribute('data-tl-focus', 'tl-anh-len-' + x.uid);
          nutLen.setAttribute('data-tl-khoa-khi-chay', '1');
          if (sttAnh === 1) nutLen.setAttribute('data-tl-luon-khoa', '1');
          nutLen.addEventListener('click', function () {
            doiThuTuAnhTaiLen(x.uid, -1);
          });

          var nutXuong = tao('button', 'nut nut-phu tl-nut-cham', 'Xuống');
          nutXuong.type = 'button';
          nutXuong.disabled = khoaDai || sttAnh === anhHopLe.length;
          nutXuong.setAttribute('aria-label', 'Đưa ảnh ' + (x.ten || '') + ' xuống sau');
          nutXuong.setAttribute('data-tl-focus', 'tl-anh-xuong-' + x.uid);
          nutXuong.setAttribute('data-tl-khoa-khi-chay', '1');
          if (sttAnh === anhHopLe.length) nutXuong.setAttribute('data-tl-luon-khoa', '1');
          nutXuong.addEventListener('click', function () {
            doiThuTuAnhTaiLen(x.uid, 1);
          });

          nutPhai.appendChild(nutLen);
          nutPhai.appendChild(nutXuong);
        }

        if (x.loai === 'anh' && x.uid) {
          var dangXem = tl.anhXemUid === x.uid;
          var nutXemAnh = tao('button', 'nut nut-phu tl-nut-cham', dangXem ? 'Đóng ảnh' : 'Xem ảnh');
          nutXemAnh.type = 'button';
          nutXemAnh.disabled = khoaDai;
          nutXemAnh.setAttribute('aria-expanded', dangXem ? 'true' : 'false');
          nutXemAnh.setAttribute('data-tl-focus', 'tl-anh-xem-' + x.uid);
          nutXemAnh.setAttribute('data-tl-khoa-khi-chay', '1');
          nutXemAnh.addEventListener('click', function () {
            batTatXemAnhTaiLen(x.uid, x.file);
          });
          nutPhai.appendChild(nutXemAnh);
        }

        var nutBo = tao('button', 'nut nut-phu tl-nut-cham', 'Bỏ');
        nutBo.type = 'button';
        nutBo.disabled = khoaDai;
        nutBo.setAttribute('aria-label', 'Bỏ file ' + (x.ten || ''));
        nutBo.setAttribute('data-tl-focus', 'tl-file-bo-' + x.uid);
        nutBo.setAttribute('data-tl-khoa-khi-chay', '1');
        nutBo.addEventListener('click', function () {
          boFileTaiLen(x.uid);
        });
        nutPhai.appendChild(nutBo);

        dauThe.appendChild(trai);
        dauThe.appendChild(nutPhai);
        the.appendChild(dauThe);

        // Khung xem trước ảnh (chỉ mở một ảnh mỗi lúc)
        if (x.loai === 'anh' && tl.anhXemUid === x.uid) {
          var khungXem = tao('div', 'tl-xem-anh');
          var loiAnhEl = tao('p', 'tl-loi-nho', tl.anhXemLoi || '');
          loiAnhEl.setAttribute('role', 'alert');
          loiAnhEl.hidden = !tl.anhXemLoi;
          khungXem.appendChild(loiAnhEl);

          if (tl.anhXemUrl) {
            var img = tao('img', 'tl-xem-anh-hinh');
            img.src = tl.anhXemUrl;
            img.alt = 'Xem trước ' + (x.ten || 'ảnh');
            img.addEventListener('error', function () {
              img.hidden = true;
              if (tl.anhXemUrl && goc.URL && typeof goc.URL.revokeObjectURL === 'function') {
                try { goc.URL.revokeObjectURL(tl.anhXemUrl); } catch (e) { /* bỏ qua */ }
              }
              tl.anhXemUrl = null;
              tl.anhXemLoi = 'Không mở được ảnh này trên trình duyệt, bạn vẫn có thể gửi lên.';
              loiAnhEl.textContent = tl.anhXemLoi;
              loiAnhEl.hidden = false;
            });
            khungXem.appendChild(img);
          }

          var nutDongAnh = tao('button', 'nut nut-phu tl-nut-cham', 'Đóng ảnh');
          nutDongAnh.type = 'button';
          nutDongAnh.setAttribute('data-tl-focus', 'tl-anh-dong-' + x.uid);
          nutDongAnh.addEventListener('click', function () {
            dongXemAnhTaiLen();
            tl.canVeLai = true;
            veToanBo(['tl-anh-xem-' + x.uid, 'nut-chon-file-tl']);
          });
          khungXem.appendChild(nutDongAnh);
          the.appendChild(khungXem);
        }

        // Hai ô Từ trang / Đến trang cho PDF hợp lệ
        if (!x.loi && x.loai === 'pdf' && x.muc) {
          var ktPdf = kiemTraKhoangTrang(x.muc.tuTrang, x.muc.denTrang);
          var khungPdf = tao('div', 'tl-khoang-trang');
          var hangPdf = tao('div', 'tl-khoang-trang-hang');

          var nhomTuP = tao('div', 'tl-khoang-trang-o');
          var idTuP = 'tlPdfTu-' + x.uid;
          var nhanTuP = tao('label', 'nhan-truong', 'Từ trang');
          nhanTuP.setAttribute('for', idTuP);
          var oTuP = tao('input', 'o-nhap tl-o-nhap');
          oTuP.id = idTuP;
          oTuP.type = 'text';
          oTuP.setAttribute('inputmode', 'numeric');
          oTuP.value = x.muc.tuTrang || '';
          oTuP.disabled = khoaDai;
          oTuP.setAttribute('data-tl-focus', 'tl-pdf-tu-' + x.uid);
          oTuP.setAttribute('data-tl-khoa-khi-chay', '1');
          nhomTuP.appendChild(nhanTuP);
          nhomTuP.appendChild(oTuP);

          var nhomDenP = tao('div', 'tl-khoang-trang-o');
          var idDenP = 'tlPdfDen-' + x.uid;
          var nhanDenP = tao('label', 'nhan-truong', 'Đến trang');
          nhanDenP.setAttribute('for', idDenP);
          var oDenP = tao('input', 'o-nhap tl-o-nhap');
          oDenP.id = idDenP;
          oDenP.type = 'text';
          oDenP.setAttribute('inputmode', 'numeric');
          oDenP.value = x.muc.denTrang || '';
          oDenP.disabled = khoaDai;
          oDenP.setAttribute('data-tl-focus', 'tl-pdf-den-' + x.uid);
          oDenP.setAttribute('data-tl-khoa-khi-chay', '1');
          nhomDenP.appendChild(nhanDenP);
          nhomDenP.appendChild(oDenP);

          hangPdf.appendChild(nhomTuP);
          hangPdf.appendChild(nhomDenP);
          khungPdf.appendChild(hangPdf);
          khungPdf.appendChild(tao('p', 'tl-ghi-chu', 'Bỏ trống thì đọc từ trang 1, mỗi đợt ' + trangMoiLan + ' trang'));

          var loiPdfEl = tao('p', 'tl-loi-nho', ktPdf.loi || '');
          loiPdfEl.setAttribute('role', 'alert');
          loiPdfEl.setAttribute('data-tl-loi-trang-uid', x.uid);
          loiPdfEl.hidden = ktPdf.hopLe;
          khungPdf.appendChild(loiPdfEl);

          function capNhatKhoangPdf() {
            x.muc.tuTrang = oTuP.value;
            x.muc.denTrang = oDenP.value;
            var ktMoi = kiemTraKhoangTrang(oTuP.value, oDenP.value);
            loiPdfEl.textContent = ktMoi.loi || '';
            loiPdfEl.hidden = ktMoi.hopLe;
            capNhatNutGuiTaiLenDOM();
          }
          oTuP.addEventListener('input', capNhatKhoangPdf);
          oDenP.addEventListener('input', capNhatKhoangPdf);

          the.appendChild(khungPdf);
        }

        dsThe.appendChild(the);
      });

      vung.appendChild(dsThe);
    }

    // Môn học và nơi lưu
    var khoiCauHinh = tao('div', 'tl-tai-len-cau-hinh');

    var nhacMon = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao', 'Chưa có môn học nào. Hãy thêm môn học bên dưới trước khi tải file lên.');
    nhacMon.setAttribute('role', 'status');
    nhacMon.setAttribute('data-tl-nhac-mon-tl', '1');
    nhacMon.hidden = dsMon.length > 0;
    khoiCauHinh.appendChild(nhacMon);

    var nhomMon = tao('div', 'nhom-truong');
    var nhanMon = tao('label', 'nhan-truong', 'Môn học (bắt buộc)');
    nhanMon.setAttribute('for', 'tlChonMonTaiLen');
    var selectMon = tao('select', 'o-nhap tl-o-nhap');
    selectMon.id = 'tlChonMonTaiLen';
    selectMon.disabled = !dsMon.length || khoaDai;
    selectMon.setAttribute('data-tl-focus', 'tl-chon-mon-tai-len');
    selectMon.setAttribute('data-tl-chon-mon-tl', '1');
    selectMon.setAttribute('data-tl-mon-sig', dsMon.map(function (m) { return m.id + ':' + m.ten; }).join('|'));
    var optRong = tao('option', '', '— Chọn môn —');
    optRong.value = '';
    selectMon.appendChild(optRong);
    dsMon.forEach(function (mon) {
      var opt = tao('option', '', mon.ten);
      opt.value = mon.id;
      selectMon.appendChild(opt);
    });
    selectMon.value = monChon;
    selectMon.addEventListener('change', function () {
      tl.monId = selectMon.value;
      capNhatNutGuiTaiLenDOM();
    });
    nhomMon.appendChild(nhanMon);
    nhomMon.appendChild(selectMon);
    khoiCauHinh.appendChild(nhomMon);

    // Nơi lưu
    var nhomLuu = tao('fieldset', 'tl-nhom-tuy-chon');
    nhomLuu.appendChild(tao('legend', 'nhan-truong', 'Nơi lưu file'));

    var dong02 = tao('label', 'tl-radio-dong tl-radio-dong-mo-ta');
    var r02 = tao('input', 'tl-radio');
    r02.type = 'radio';
    r02.name = 'tlNoiLuu';
    r02.value = '02';
    r02.checked = tl.cach !== 'tam';
    r02.disabled = khoaDai;
    r02.setAttribute('data-tl-focus', 'tl-radio-luu-02');
    r02.setAttribute('data-tl-khoa-khi-chay', '1');
    r02.addEventListener('change', function () {
      if (!r02.checked) return;
      tl.cach = '02';
      capNhatNutGuiTaiLenDOM();
    });
    var chu02 = tao('span', 'tl-radio-noi-dung');
    chu02.appendChild(tao('span', 'tl-chu-dam', 'Lưu vào 02'));
    chu02.appendChild(tao('span', 'tl-ghi-chu', 'File gốc vào thư mục môn trên Drive, mở lại để so được và dùng được khi tìm đáp án'));
    dong02.appendChild(r02);
    dong02.appendChild(chu02);
    nhomLuu.appendChild(dong02);

    var dongChiLuu = tao('label', 'tl-checkbox-dong tl-chi-luu-dong');
    dongChiLuu.setAttribute('data-tl-dong-chi-luu', '1');
    dongChiLuu.hidden = tl.cach === 'tam';
    var cbChiLuu = tao('input', 'tl-o-chon');
    cbChiLuu.type = 'checkbox';
    cbChiLuu.checked = tl.cach === '02' && !!tl.chiLuu;
    cbChiLuu.disabled = khoaDai;
    cbChiLuu.setAttribute('data-tl-focus', 'tl-cb-chi-luu');
    cbChiLuu.setAttribute('data-tl-cb-chi-luu', '1');
    cbChiLuu.setAttribute('data-tl-khoa-khi-chay', '1');
    cbChiLuu.addEventListener('change', function () {
      tl.chiLuu = !!cbChiLuu.checked;
      capNhatNutGuiTaiLenDOM();
    });
    dongChiLuu.appendChild(cbChiLuu);
    dongChiLuu.appendChild(tao('span', '', 'Chỉ lưu, tách câu sau'));
    nhomLuu.appendChild(dongChiLuu);

    var dongTam = tao('label', 'tl-radio-dong tl-radio-dong-mo-ta');
    var rTam = tao('input', 'tl-radio');
    rTam.type = 'radio';
    rTam.name = 'tlNoiLuu';
    rTam.value = 'tam';
    rTam.checked = tl.cach === 'tam';
    rTam.disabled = khoaDai;
    rTam.setAttribute('data-tl-focus', 'tl-radio-chi-nhap');
    rTam.setAttribute('data-tl-khoa-khi-chay', '1');
    rTam.addEventListener('change', function () {
      if (!rTam.checked) return;
      tl.cach = 'tam';
      tl.chiLuu = false;
      capNhatNutGuiTaiLenDOM();
    });
    var chuTam = tao('span', 'tl-radio-noi-dung');
    chuTam.appendChild(tao('span', 'tl-chu-dam', 'Chỉ nhập vào web'));
    chuTam.appendChild(tao('span', 'tl-ghi-chu', 'Lấy câu xong thì file vào thùng rác Drive'));
    dongTam.appendChild(rTam);
    dongTam.appendChild(chuTam);
    nhomLuu.appendChild(dongTam);

    khoiCauHinh.appendChild(nhomLuu);

    // Ghi chú riêng tư luôn hiện (cảnh báo) + ghi chú lượt Gemini
    var canhBaoRiengTu = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao',
      'Không tải file có thông tin cá nhân như họ tên, mã sinh viên. Nội dung được gửi cho Gemini bản miễn phí, người kiểm duyệt của Google có thể đọc'
    );
    khoiCauHinh.appendChild(canhBaoRiengTu);
    khoiCauHinh.appendChild(tao('p', 'tl-ghi-chu', 'Ảnh và PDF: cứ 5 trang tốn khoảng một lượt Gemini, thêm lượt tách câu'));

    // Nút chính và lý do khóa cạnh nút
    var hangGui = tao('div', 'tl-hang-gui-tai-len');
    var nutGui = tao('button', 'nut nut-chinh tl-nut-cham', '');
    nutGui.type = 'button';
    nutGui.setAttribute('data-tl-focus', 'nut-gui-tai-len');
    nutGui.setAttribute('data-tl-nut-gui-tai-len', '1');
    nutGui.addEventListener('click', function () {
      var dsMonHien = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
      var monGui = chonMonMacDinhTaiLen(dsMonHien);
      var kqTao = taoDanhSachTaiLieuGui();
      if (!monGui || !kqTao.docs.length || kqTao.coLoiKhoang || dangChayViecDai()) {
        capNhatNutGuiTaiLenDOM();
        return;
      }
      if (coTaiLieuChuaXongTaiLen()) {
        tl.hoiGuiLuotMoi = true;
        tl.hoiTaiFileKhac = false;
        tl.canVeLai = true;
        veToanBo(['nut-giu-lai-gui-tl', 'nut-xac-nhan-gui-moi-tl']);
        var hopHoiMoi = phanTuGoc.vungTaiLen ? phanTuGoc.vungTaiLen.querySelector('[data-tl-hoi-gui-moi]') : null;
        if (hopHoiMoi && typeof hopHoiMoi.getBoundingClientRect === 'function') {
          var rHoi = hopHoiMoi.getBoundingClientRect();
          var caoMH = goc.innerHeight || (taiLieu.documentElement && taiLieu.documentElement.clientHeight) || 0;
          if (caoMH > 0 && rHoi.bottom > caoMH && typeof hopHoiMoi.scrollIntoView === 'function') {
            try {
              hopHoiMoi.scrollIntoView({
                behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
                block: 'nearest'
              });
            } catch (e) { /* bỏ qua */ }
          }
        }
        return;
      }
      batDauGuiLuotMoiTaiLen();
    });

    var lyDoGui = tao('span', 'tl-ghi-chu tl-ly-do-khoa', '');
    lyDoGui.setAttribute('data-tl-ly-do-khoa-gui', '1');

    hangGui.appendChild(nutGui);
    hangGui.appendChild(lyDoGui);
    khoiCauHinh.appendChild(hangGui);

    if (tl.hoiGuiLuotMoi && (!coTaiLieuChuaXongTaiLen() || !tomTat.docs.length)) {
      tl.hoiGuiLuotMoi = false;
    }
    if (tl.hoiGuiLuotMoi) {
      var hopHoiGui = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao');
      hopHoiGui.setAttribute('role', 'alert');
      hopHoiGui.setAttribute('data-tl-hoi-gui-moi', '1');
      hopHoiGui.appendChild(tao('p', 'tl-chu-dam', 'Vẫn còn tài liệu chưa xử lý xong. Gửi lượt mới sẽ xóa kết quả của lượt trước?'));
      var hangHoiGui = tao('div', 'tl-hang-nut-nho');

      var nutXNGui = tao('button', 'nut nut-nguy tl-nut-cham', 'Xóa và gửi lượt mới');
      nutXNGui.type = 'button';
      nutXNGui.disabled = khoaDai;
      nutXNGui.setAttribute('data-tl-focus', 'nut-xac-nhan-gui-moi-tl');
      nutXNGui.setAttribute('data-tl-khoa-khi-chay', '1');
      nutXNGui.addEventListener('click', function () {
        tl.hoiGuiLuotMoi = false;
        batDauGuiLuotMoiTaiLen();
      });

      var nutGiuGui = tao('button', 'nut nut-phu tl-nut-cham', 'Giữ lại');
      nutGiuGui.type = 'button';
      nutGiuGui.setAttribute('data-tl-focus', 'nut-giu-lai-gui-tl');
      nutGiuGui.addEventListener('click', function () {
        tl.hoiGuiLuotMoi = false;
        tl.canVeLai = true;
        veToanBo(['nut-gui-tai-len']);
      });

      hangHoiGui.appendChild(nutXNGui);
      hangHoiGui.appendChild(nutGiuGui);
      hopHoiGui.appendChild(hangHoiGui);
      khoiCauHinh.appendChild(hopHoiGui);
    }

    vung.appendChild(khoiCauHinh);
    capNhatNutGuiTaiLenDOM();
  }

  /* ===================== Phần 3: Khay chờ — Sửa một câu ===================== */

  function taoBanSua(c) {
    var laTN = laTracNghiem(c);
    var luaChonGoc = laTN ? c.luaChon.map(function (x) { return String(x || '').trim(); }) : [];
    var dapAnGoc = laTN ? chiSoDapAnTN(c) : (coDapAnCau(c) ? String(c.dapAn).trim() : '');
    var banGoc = {
      chuDe: String(c.chuDe || '').trim(),
      cauHoi: String(c.cauHoi || '').trim(),
      luaChon: luaChonGoc.slice(),
      dapAn: dapAnGoc,
      giaiThich: String(c.giaiThich || '').trim()
    };
    return {
      banGoc: banGoc,
      laTN: laTN,
      monId: c.monId,
      chuDe: banGoc.chuDe,
      cauHoi: banGoc.cauHoi,
      luaChon: luaChonGoc.slice(),
      dapAn: dapAnGoc,
      giaiThich: banGoc.giaiThich,
      dangLuu: false,
      loi: '',
      banMoiXungDot: null,
      biXoaKhoiKhay: false,
      hoiBoSua: false
    };
  }

  function coThayDoiChuaLuu(id) {
    var ban = trangThai.banSua[id];
    if (!ban || ban.biXoaKhoiKhay) return false;
    return Object.keys(timThayDoiSua(ban)).length > 0;
  }

  function timCauSuaDoTrong(ids) {
    if (!Array.isArray(ids) || !ids.length) return [];
    return ids.filter(function (id) { return coThayDoiChuaLuu(id); });
  }

  function hienVaFocusFormSua(id) {
    var tatCa = layDanhSachKhay();
    var cau = tatCa.filter(function (c) { return c.id === id; })[0] || null;
    if (cau) {
      var dsLocHien = locDanhSachKhay(tatCa);
      var dangHienTrongLoc = dsLocHien.some(function (c) { return c.id === id; });
      if (!dangHienTrongLoc) {
        if (trangThai.locMon && cau.monId !== trangThai.locMon) {
          trangThai.locMon = '';
        }
        if (!locDanhSachKhay([cau]).length) {
          trangThai.locTrangThai = 'tat-ca';
        }
      }
      var dsLocMoi = locDanhSachKhay(tatCa);
      var soBiXoa = Object.keys(trangThai.banSua).filter(function (k) {
        return trangThai.banSua[k] && trangThai.banSua[k].biXoaKhoiKhay;
      }).length;
      var viTri = -1;
      for (var i = 0; i < dsLocMoi.length; i += 1) {
        if (dsLocMoi[i].id === id) { viTri = i; break; }
      }
      if (viTri >= 0 && (soBiXoa + viTri) >= trangThai.soHienThi) {
        trangThai.soHienThi = soBiXoa + viTri + 1;
      }
    }
    var khoaUuTien = ['sua-cau-hoi-' + id, 'sua-chu-de-' + id, 'sua-dap-an-' + id, 'nut-luu-sua-' + id];
    veToanBo(khoaUuTien);
    var mucTieu = timPhanTuFocus(khoaUuTien[0]) || timPhanTuFocus(khoaUuTien[1]) || timPhanTuFocus(khoaUuTien[2]) || timPhanTuFocus(khoaUuTien[3]);
    if (mucTieu && typeof mucTieu.scrollIntoView === 'function') {
      try {
        mucTieu.scrollIntoView({
          behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
          block: 'center'
        });
      } catch (e) {
        try { mucTieu.scrollIntoView(); } catch (e2) { /* bỏ qua */ }
      }
    }
  }

  function yeuCauDongFormSua(id) {
    var ban = trangThai.banSua[id];
    if (!ban || ban.dangLuu) return;
    if (ban.biXoaKhoiKhay || !coThayDoiChuaLuu(id)) {
      delete trangThai.banSua[id];
      trangThai.canhBaoSuaDo = '';
      veToanBo(['nut-sua-' + id, 'nut-tai-lai-khay']);
      return;
    }
    ban.hoiBoSua = true;
    veToanBo(['nut-sua-tiep-' + id, 'nut-bo-phan-sua-' + id]);
    var oHoi = phanTuGoc.vung ? phanTuGoc.vung.querySelector('[data-tl-xac-nhan-dong="' + id + '"]') : null;
    if (oHoi && typeof oHoi.scrollIntoView === 'function') {
      var thanhHoi = phanTuGoc.vungKhay ? phanTuGoc.vungKhay.querySelector('.tl-thanh-thao-tac') : null;
      if (thanhHoi && typeof thanhHoi.getBoundingClientRect === 'function') {
        var rThanhHoi = thanhHoi.getBoundingClientRect();
        if (rThanhHoi && rThanhHoi.height > 0) {
          var leDuoi = Math.ceil(rThanhHoi.height + 28);
          if (leDuoi > 204) oHoi.style.scrollMarginBottom = leDuoi + 'px';
        }
      }
      try {
        oHoi.scrollIntoView({
          behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
          block: 'nearest'
        });
      } catch (e) { /* bỏ qua */ }
    }
  }

  function timThayDoiSua(ban) {
    var doi = {};
    var chuDeMoi = String(ban.chuDe || '').trim();
    var cauHoiMoi = String(ban.cauHoi || '').trim();
    var giaiThichMoi = String(ban.giaiThich || '').trim();

    if (chuDeMoi !== ban.banGoc.chuDe) doi.chuDe = chuDeMoi;
    if (cauHoiMoi !== ban.banGoc.cauHoi) doi.cauHoi = cauHoiMoi;
    if (giaiThichMoi !== ban.banGoc.giaiThich) doi.giaiThich = giaiThichMoi;

    if (ban.laTN) {
      var lcMoi = (ban.luaChon || []).map(function (x) { return String(x || '').trim(); });
      if (JSON.stringify(lcMoi) !== JSON.stringify(ban.banGoc.luaChon)) {
        doi.luaChon = lcMoi;
      }
      var daMoi = ban.dapAn === null || ban.dapAn === '' || ban.dapAn === undefined ? null : Number(ban.dapAn);
      if (daMoi !== ban.banGoc.dapAn) {
        doi.dapAn = daMoi === null ? '' : daMoi;
      }
    } else {
      var daMoiTL = String(ban.dapAn === null || ban.dapAn === undefined ? '' : ban.dapAn).trim();
      if (daMoiTL !== ban.banGoc.dapAn) {
        doi.dapAn = daMoiTL;
      }
    }
    return doi;
  }

  function luuSuaCau(id) {
    var ban = trangThai.banSua[id];
    var K = layKhay();
    if (!ban || !K || ban.dangLuu || ban.biXoaKhoiKhay) return;

    var thayDoi = timThayDoiSua(ban);
    if (!Object.keys(thayDoi).length) {
      delete trangThai.banSua[id];
      trangThai.canhBaoSuaDo = '';
      trangThai.thongBaoKhay = { loai: 'status', chu: 'Chưa có thay đổi nào để lưu.' };
      veToanBo(['nut-sua-' + id, 'nut-tai-lai-khay']);
      return;
    }

    ban.dangLuu = true;
    ban.loi = '';
    ban.banMoiXungDot = null;
    ban.hoiBoSua = false;
    veToanBo(['nut-luu-sua-' + id]);

    K.sua(id, thayDoi).then(function () {
      delete trangThai.banSua[id];
      trangThai.canhBaoSuaDo = '';
      trangThai.thongBaoKhay = { loai: 'status', chu: 'Đã lưu thay đổi câu trong khay.' };
      veToanBo(['nut-sua-' + id, 'nut-tai-lai-khay']);
    }, function (loi) {
      var banHien = trangThai.banSua[id];
      if (!banHien) return;
      banHien.dangLuu = false;
      var ma = loi && loi.ma ? loi.ma : '';
      var conTrongKhay = layDanhSachKhay().filter(function (x) { return x.id === id; })[0] || null;
      if (ma === 'KHONG_TIM_THAY' || (!conTrongKhay && ma === 'XUNG_DOT')) {
        banHien.biXoaKhoiKhay = true;
        banHien.loi = 'Câu này không còn trong khay (có thể đã được duyệt hoặc bỏ ở nơi khác). Chữ bạn đang gõ vẫn được giữ để bạn chép lại.';
        veToanBo(['nut-huy-sua-' + id]);
        return;
      }
      if (ma === 'XUNG_DOT') {
        banHien.loi = 'Câu này vừa được sửa ở nơi khác.';
        banHien.banMoiXungDot = conTrongKhay;
        if (conTrongKhay) {
          var daDoiTruoc = timThayDoiSua(banHien);
          var banMoi = taoBanSua(conTrongKhay);
          var banMoiGoc = banMoi.banGoc;
          if (!Object.prototype.hasOwnProperty.call(daDoiTruoc, 'chuDe')) {
            banHien.chuDe = banMoiGoc.chuDe;
          }
          if (!Object.prototype.hasOwnProperty.call(daDoiTruoc, 'cauHoi')) {
            banHien.cauHoi = banMoiGoc.cauHoi;
          }
          if (!Object.prototype.hasOwnProperty.call(daDoiTruoc, 'luaChon')) {
            banHien.luaChon = banMoiGoc.luaChon.slice();
            banHien.laTN = banMoi.laTN;
          }
          if (!Object.prototype.hasOwnProperty.call(daDoiTruoc, 'dapAn')) {
            banHien.dapAn = banMoiGoc.dapAn;
          }
          if (!Object.prototype.hasOwnProperty.call(daDoiTruoc, 'giaiThich')) {
            banHien.giaiThich = banMoiGoc.giaiThich;
          }
          banHien.banGoc = banMoiGoc;
        }
        veToanBo(['nut-luu-sua-' + id, 'sua-cau-hoi-' + id]);
        return;
      }
      banHien.loi = loiThongBao(loi, 'Không lưu được thay đổi.');
      veToanBo(['nut-luu-sua-' + id, 'sua-cau-hoi-' + id]);
    });
  }

  function taoHopSoSanhXungDot(id, ban) {
    var moi = ban.banMoiXungDot;
    if (!moi) return null;
    var hop = tao('div', 'tl-xung-dot');
    hop.appendChild(tao('p', 'tl-chu-dam', 'Bản mới hiện có trên máy chủ (để so với chữ bạn đang gõ):'));

    var luoi = tao('div', 'tl-so-sanh-hai-cot');

    var cotMoi = tao('div', 'tl-so-sanh-cot');
    cotMoi.appendChild(tao('div', 'tl-so-sanh-nhan', 'Bản mới trên máy chủ'));
    if (moi.chuDe) cotMoi.appendChild(tao('p', 'tl-so-sanh-phu', 'Chủ đề: ' + moi.chuDe));
    cotMoi.appendChild(tao('p', 'tl-van-ban-giu-dong', moi.cauHoi || ''));
    cotMoi.appendChild(tao('p', 'tl-so-sanh-dap-an tl-van-ban-giu-dong', 'Đáp án: ' + dinhDangDapAnTrongKhay(moi)));
    if (moi.giaiThich) cotMoi.appendChild(tao('p', 'tl-so-sanh-phu tl-van-ban-giu-dong', 'Giải thích: ' + moi.giaiThich));

    var cotBan = tao('div', 'tl-so-sanh-cot');
    cotBan.appendChild(tao('div', 'tl-so-sanh-nhan', 'Nội dung bạn đang gõ'));
    if (ban.chuDe) cotBan.appendChild(tao('p', 'tl-so-sanh-phu', 'Chủ đề: ' + ban.chuDe));
    cotBan.appendChild(tao('p', 'tl-van-ban-giu-dong', ban.cauHoi || ''));
    var daBan = ban.laTN
      ? (ban.dapAn !== null && ban.dapAn !== '' && ban.luaChon[ban.dapAn] !== undefined
        ? (CHU_CAI[ban.dapAn] || String(ban.dapAn + 1)) + '. ' + ban.luaChon[ban.dapAn]
        : 'Chưa có đáp án')
      : (String(ban.dapAn || '').trim() || 'Chưa có đáp án');
    cotBan.appendChild(tao('p', 'tl-so-sanh-dap-an tl-van-ban-giu-dong', 'Đáp án: ' + daBan));
    if (ban.giaiThich) cotBan.appendChild(tao('p', 'tl-so-sanh-phu tl-van-ban-giu-dong', 'Giải thích: ' + ban.giaiThich));

    luoi.appendChild(cotMoi);
    luoi.appendChild(cotBan);
    hop.appendChild(luoi);

    var nutNap = tao('button', 'nut nut-phu tl-nut-cham', 'Lấy bản mới vào ô sửa');
    nutNap.type = 'button';
    nutNap.setAttribute('data-tl-focus', 'nut-nap-ban-moi-' + id);
    nutNap.addEventListener('click', function () {
      trangThai.banSua[id] = taoBanSua(moi);
      veToanBo(['sua-cau-hoi-' + id]);
    });
    hop.appendChild(nutNap);
    return hop;
  }

  function veFormSua(id, ban) {
    var form = tao('form', 'tl-form-sua');
    form.setAttribute('data-sua-id', id);
    form.setAttribute('novalidate', 'novalidate');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      luuSuaCau(id);
    });

    if (ban.biXoaKhoiKhay) {
      var canhBaoXoa = tao('div', 'tl-thong-bao tl-thong-bao-loi',
        'Câu này không còn trong khay (có thể đã được duyệt hoặc bỏ ở nơi khác). Chữ bạn đang gõ vẫn được giữ để bạn chép lại.'
      );
      canhBaoXoa.setAttribute('role', 'alert');
      form.appendChild(canhBaoXoa);
    } else if (ban.loi) {
      var canhBaoLoi = tao('div', 'tl-thong-bao tl-thong-bao-loi', ban.loi);
      canhBaoLoi.setAttribute('role', 'alert');
      form.appendChild(canhBaoLoi);
    }

    if (ban.banMoiXungDot) {
      var hopXD = taoHopSoSanhXungDot(id, ban);
      if (hopXD) form.appendChild(hopXD);
    }

    // Chủ đề (có gợi ý từ cacChuDe)
    var nhomCD = tao('div', 'nhom-truong');
    var idCD = 'tlSuaChuDe-' + id;
    var idListCD = 'tlGoiYChuDe-' + id;
    var nhanCD = tao('label', 'nhan-truong', 'Chủ đề');
    nhanCD.setAttribute('for', idCD);
    var oCD = tao('input', 'o-nhap tl-o-nhap');
    oCD.id = idCD;
    oCD.type = 'text';
    oCD.value = ban.chuDe || '';
    oCD.setAttribute('list', idListCD);
    oCD.setAttribute('data-tl-focus', 'sua-chu-de-' + id);
    oCD.disabled = ban.dangLuu;
    oCD.addEventListener('input', function () { ban.chuDe = oCD.value; });

    var dlCD = tao('datalist', '');
    dlCD.id = idListCD;
    var dsChuDe = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.cacChuDe === 'function' ? goc.WebHocDuLieu.cacChuDe(ban.monId) : [];
    dsChuDe.forEach(function (cd) {
      var opt = tao('option', '');
      opt.value = cd;
      dlCD.appendChild(opt);
    });
    nhomCD.appendChild(nhanCD);
    nhomCD.appendChild(oCD);
    nhomCD.appendChild(dlCD);
    form.appendChild(nhomCD);

    // Câu hỏi
    var nhomCH = tao('div', 'nhom-truong');
    var idCH = 'tlSuaCauHoi-' + id;
    var nhanCH = tao('label', 'nhan-truong', 'Câu hỏi');
    nhanCH.setAttribute('for', idCH);
    var oCH = tao('textarea', 'o-nhap tl-o-nhap tl-o-nhap-nhieu');
    oCH.id = idCH;
    oCH.rows = 3;
    oCH.value = ban.cauHoi || '';
    oCH.setAttribute('data-tl-focus', 'sua-cau-hoi-' + id);
    oCH.disabled = ban.dangLuu;
    oCH.addEventListener('input', function () { ban.cauHoi = oCH.value; });
    nhomCH.appendChild(nhanCH);
    nhomCH.appendChild(oCH);
    form.appendChild(nhomCH);

    // Lựa chọn & đáp án (trắc nghiệm) hoặc Lời giải (tự luận)
    if (ban.laTN) {
      var nhomTN = tao('fieldset', 'tl-nhom-lua-chon');
      nhomTN.appendChild(tao('legend', 'nhan-truong', 'Lựa chọn và đáp án đúng (trắc nghiệm)'));
      var tenRadio = 'tlDapAnTN-' + id;

      ban.luaChon.forEach(function (giaTri, idx) {
        var hang = tao('div', 'tl-hang-lua-chon');
        var bocRadio = tao('label', 'tl-radio-cham');
        var radio = tao('input', 'tl-radio');
        radio.type = 'radio';
        radio.name = tenRadio;
        radio.value = String(idx);
        radio.checked = ban.dapAn === idx;
        radio.disabled = ban.dangLuu;
        radio.setAttribute('data-tl-focus', 'sua-radio-' + id + '-' + idx);
        radio.setAttribute('aria-label', 'Chọn phương án ' + (CHU_CAI[idx] || String(idx + 1)) + ' làm đáp án đúng');
        radio.addEventListener('change', function () {
          if (radio.checked) ban.dapAn = idx;
        });
        bocRadio.appendChild(radio);
        bocRadio.appendChild(tao('span', 'tl-radio-nhan', CHU_CAI[idx] || String(idx + 1)));

        var oLC = tao('input', 'o-nhap tl-o-nhap');
        oLC.type = 'text';
        oLC.value = giaTri;
        oLC.disabled = ban.dangLuu;
        oLC.setAttribute('aria-label', 'Nội dung phương án ' + (CHU_CAI[idx] || String(idx + 1)));
        oLC.setAttribute('data-tl-focus', 'sua-lc-' + id + '-' + idx);
        oLC.addEventListener('input', function () {
          ban.luaChon[idx] = oLC.value;
        });

        hang.appendChild(bocRadio);
        hang.appendChild(oLC);
        nhomTN.appendChild(hang);
      });

      var hangTrong = tao('label', 'tl-radio-trong');
      var radioTrong = tao('input', 'tl-radio');
      radioTrong.type = 'radio';
      radioTrong.name = tenRadio;
      radioTrong.value = '';
      radioTrong.checked = ban.dapAn === null || ban.dapAn === '';
      radioTrong.disabled = ban.dangLuu;
      radioTrong.setAttribute('data-tl-focus', 'sua-radio-trong-' + id);
      radioTrong.addEventListener('change', function () {
        if (radioTrong.checked) ban.dapAn = null;
      });
      hangTrong.appendChild(radioTrong);
      hangTrong.appendChild(tao('span', '', 'Chưa có đáp án đúng'));
      nhomTN.appendChild(hangTrong);

      form.appendChild(nhomTN);
    } else {
      var nhomDA = tao('div', 'nhom-truong');
      var idDA = 'tlSuaDapAn-' + id;
      var nhanDA = tao('label', 'nhan-truong', 'Lời giải / đáp án (được để trống)');
      nhanDA.setAttribute('for', idDA);
      var oDA = tao('textarea', 'o-nhap tl-o-nhap tl-o-nhap-nhieu');
      oDA.id = idDA;
      oDA.rows = 4;
      oDA.value = ban.dapAn || '';
      oDA.setAttribute('data-tl-focus', 'sua-dap-an-' + id);
      oDA.disabled = ban.dangLuu;
      oDA.addEventListener('input', function () { ban.dapAn = oDA.value; });
      nhomDA.appendChild(nhanDA);
      nhomDA.appendChild(oDA);
      form.appendChild(nhomDA);
    }

    // Giải thích
    var nhomGT = tao('div', 'nhom-truong');
    var idGT = 'tlSuaGiaiThich-' + id;
    var nhanGT = tao('label', 'nhan-truong', 'Giải thích');
    nhanGT.setAttribute('for', idGT);
    var oGT = tao('textarea', 'o-nhap tl-o-nhap tl-o-nhap-nhieu');
    oGT.id = idGT;
    oGT.rows = 3;
    oGT.value = ban.giaiThich || '';
    oGT.setAttribute('data-tl-focus', 'sua-giai-thich-' + id);
    oGT.disabled = ban.dangLuu;
    oGT.addEventListener('input', function () { ban.giaiThich = oGT.value; });
    nhomGT.appendChild(nhanGT);
    nhomGT.appendChild(oGT);
    form.appendChild(nhomGT);

    // Ghi chú bắt buộc
    var ghiChu = tao('div', 'tl-ghi-chu-form');
    ghiChu.appendChild(tao('p', '', 'Sửa lời giải thì web bỏ dòng nguồn và đoạn trích cũ.'));
    ghiChu.appendChild(tao('p', '', 'Lưu xong, các cảnh báo của câu này sẽ được xóa.'));
    form.appendChild(ghiChu);

    // Nút Lưu / Hủy
    var hangNut = tao('div', 'tl-hang-nut-sua');
    var nutLuu = tao('button', 'nut nut-chinh tl-nut-cham', ban.dangLuu ? 'Đang lưu…' : 'Lưu');
    nutLuu.type = 'submit';
    nutLuu.disabled = ban.dangLuu || ban.biXoaKhoiKhay;
    nutLuu.setAttribute('data-tl-focus', 'nut-luu-sua-' + id);

    var nutHuy = tao('button', 'nut nut-phu tl-nut-cham', ban.biXoaKhoiKhay ? 'Đóng' : 'Hủy');
    nutHuy.type = 'button';
    nutHuy.disabled = ban.dangLuu;
    nutHuy.setAttribute('data-tl-focus', 'nut-huy-sua-' + id);
    nutHuy.addEventListener('click', function () {
      yeuCauDongFormSua(id);
    });

    hangNut.appendChild(nutLuu);
    hangNut.appendChild(nutHuy);
    form.appendChild(hangNut);

    if (ban.hoiBoSua && !ban.biXoaKhoiKhay) {
      var hopHoiDong = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao tl-xac-nhan-dong-sua');
      hopHoiDong.setAttribute('role', 'alert');
      hopHoiDong.setAttribute('data-tl-xac-nhan-dong', id);
      hopHoiDong.appendChild(tao('p', 'tl-chu-dam', 'Bỏ phần sửa chưa lưu?'));
      var hangHoiDong = tao('div', 'tl-hang-nut-nho');

      var nutBoSua = tao('button', 'nut nut-nguy tl-nut-cham', 'Bỏ phần sửa');
      nutBoSua.type = 'button';
      nutBoSua.disabled = ban.dangLuu;
      nutBoSua.setAttribute('data-tl-focus', 'nut-bo-phan-sua-' + id);
      nutBoSua.addEventListener('click', function () {
        delete trangThai.banSua[id];
        trangThai.canhBaoSuaDo = '';
        veToanBo(['nut-sua-' + id, 'nut-tai-lai-khay']);
      });

      var nutSuaTiep = tao('button', 'nut nut-phu tl-nut-cham', 'Sửa tiếp');
      nutSuaTiep.type = 'button';
      nutSuaTiep.disabled = ban.dangLuu;
      nutSuaTiep.setAttribute('data-tl-focus', 'nut-sua-tiep-' + id);
      nutSuaTiep.addEventListener('click', function () {
        ban.hoiBoSua = false;
        veToanBo(['sua-cau-hoi-' + id, 'nut-huy-sua-' + id]);
      });

      hangHoiDong.appendChild(nutBoSua);
      hangHoiDong.appendChild(nutSuaTiep);
      hopHoiDong.appendChild(hangHoiDong);
      form.appendChild(hopHoiDong);
    }

    return form;
  }

  /* ===================== Phần 3: Khay chờ — Hộp thoại xác nhận Bỏ ===================== */

  function damBaoHopThoaiBo() {
    var nen = taiLieu.getElementById('hopThoaiBoKhay');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiBoKhay';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeHopThoaiBoKhay');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai');
    var td = tao('h2', 'hop-thoai-tieu-de', 'Bỏ câu khỏi khay chờ?');
    td.id = 'tieuDeHopThoaiBoKhay';

    var nd = tao('div', 'hop-thoai-noi-dung');
    var p = tao('p', '');
    p.id = 'noiDungHopThoaiBoKhay';
    var canhBaoSua = tao('p', 'tl-thong-bao tl-thong-bao-canh-bao');
    canhBaoSua.id = 'canhBaoSuaDoHopThoaiBoKhay';
    canhBaoSua.hidden = true;
    var loi = tao('div', 'tl-thong-bao tl-thong-bao-loi');
    loi.id = 'loiHopThoaiBoKhay';
    loi.setAttribute('role', 'alert');
    loi.hidden = true;
    nd.appendChild(p);
    nd.appendChild(canhBaoSua);
    nd.appendChild(loi);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu tl-nut-cham', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyBoKhay';
    nutHuy.addEventListener('click', function () {
      if (!trangThai.hopThoaiBo.dangBo) dongHopThoaiBo(true);
    });

    var nutXacNhan = tao('button', 'nut nut-nguy tl-nut-cham', 'Bỏ khỏi khay');
    nutXacNhan.type = 'button';
    nutXacNhan.id = 'nutXacNhanBoKhay';
    nutXacNhan.addEventListener('click', function () {
      thucHienBoKhay();
    });

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutXacNhan);

    hop.appendChild(td);
    hop.appendChild(nd);
    hop.appendChild(hangNut);
    nen.appendChild(hop);

    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiBo.dangBo) {
        dongHopThoaiBo(true);
      }
    });

    taiLieu.body.appendChild(nen);
    return nen;
  }

  function moHopThoaiBo(ids, khoaFocusTruoc) {
    if (!ids || !ids.length) return;
    var nen = damBaoHopThoaiBo();
    trangThai.hopThoaiBo = {
      dangMo: true,
      ids: ids.slice(),
      dangBo: false,
      loi: '',
      khoaFocusTruoc: khoaFocusTruoc || 'nut-bo-chon-khay'
    };
    capNhatHopThoaiBo();
    nen.hidden = false;
    var nutHuy = taiLieu.getElementById('nutHuyBoKhay');
    if (nutHuy) nutHuy.focus();
  }

  function capNhatHopThoaiBo() {
    var ht = trangThai.hopThoaiBo;
    var p = taiLieu.getElementById('noiDungHopThoaiBoKhay');
    var canhBaoSua = taiLieu.getElementById('canhBaoSuaDoHopThoaiBoKhay');
    var loi = taiLieu.getElementById('loiHopThoaiBoKhay');
    var nutHuy = taiLieu.getElementById('nutHuyBoKhay');
    var nutXN = taiLieu.getElementById('nutXacNhanBoKhay');
    var n = ht.ids.length;
    if (p) {
      var tatCa = layDanhSachKhay();
      var theoId = {};
      tatCa.forEach(function (c) { theoId[c.id] = c; });
      var coCauTaiLen = ht.ids.some(function (id) {
        var c = theoId[id];
        return !!(c && c.nguonNhap && c.nguonNhap.loai === 'tai-len');
      });
      var cauCuoi = coCauTaiLen
        ? 'Câu từ file chỉ nhập vào web: phải tải lại file thì mới có lại.'
        : 'Tách lại file thì có lại.';
      p.textContent = 'Bỏ ' + n + ' câu khỏi khay? Câu trong Học không bị ảnh hưởng. ' + cauCuoi;
    }
    if (canhBaoSua) {
      var soSuaDo = timCauSuaDoTrong(ht.ids).length;
      if (soSuaDo > 0) {
        canhBaoSua.textContent = soSuaDo + ' câu đang sửa chưa lưu sẽ mất phần sửa';
        canhBaoSua.hidden = false;
      } else {
        canhBaoSua.textContent = '';
        canhBaoSua.hidden = true;
      }
    }
    if (loi) {
      loi.textContent = ht.loi || '';
      loi.hidden = !ht.loi;
    }
    if (nutHuy) nutHuy.disabled = ht.dangBo;
    if (nutXN) {
      nutXN.disabled = ht.dangBo;
      nutXN.textContent = ht.dangBo ? 'Đang bỏ…' : ('Bỏ ' + n + ' câu');
    }
  }

  function dongHopThoaiBo(traFocus) {
    var nen = taiLieu.getElementById('hopThoaiBoKhay');
    var khoaCu = trangThai.hopThoaiBo.khoaFocusTruoc;
    trangThai.hopThoaiBo.dangMo = false;
    trangThai.hopThoaiBo.dangBo = false;
    trangThai.hopThoaiBo.ids = [];
    trangThai.hopThoaiBo.loi = '';
    if (nen) nen.hidden = true;
    if (traFocus) {
      khoiPhucFocus([khoaCu, 'nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi']);
    }
  }

  function thucHienBoKhay() {
    var K = layKhay();
    var ht = trangThai.hopThoaiBo;
    if (!K || ht.dangBo || !ht.ids.length) return;
    var ids = ht.ids.slice();
    ht.dangBo = true;
    ht.loi = '';
    if (trangThai.taiLen.hoiGuiLuotMoi) {
      trangThai.taiLen.hoiGuiLuotMoi = false;
      trangThai.taiLen.canVeLai = true;
    }
    capNhatHopThoaiBo();

    K.bo(ids).then(function () {
      ids.forEach(function (id) {
        delete trangThai.daChon[id];
        delete trangThai.moChiTiet[id];
        delete trangThai.moSoSanh[id];
        delete trangThai.banSua[id];
      });
      dongHopThoaiBo(false);
      trangThai.canhBaoSuaDo = '';
      trangThai.ketQuaDuyet = null;
      trangThai.ketQuaTim = null;
      trangThai.thongBaoTaiKhayThanh = null;
      trangThai.thongBaoKhay = { loai: 'status', chu: 'Đã bỏ ' + ids.length + ' câu khỏi khay.' };
      var dangGoBo = dangGoTrongOInput();
      veToanBo(dangGoBo ? null : ['nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi'], dangGoBo);
      if (!dangGoBo) cuonToiKetQuaKhayNeuCan();
    }, function (loi) {
      ht.dangBo = false;
      ht.loi = loiThongBao(loi, 'Không bỏ được các câu đã chọn.');
      capNhatHopThoaiBo();
      var nutXN = taiLieu.getElementById('nutXacNhanBoKhay');
      if (nutXN) nutXN.focus();
    });
  }

  /* ===================== Phần 3: Thao tác hàng loạt (Duyệt & Tìm đáp án) ===================== */

  function chayDuyetKhay(ids) {
    var K = layKhay();
    if (!K || !ids.length || trangThai.dangDuyet) return;

    var dsSuaDo = timCauSuaDoTrong(ids);
    if (dsSuaDo.length > 0) {
      trangThai.thongBaoKhay = null;
      if (trangThai.ketQuaDuyet && trangThai.ketQuaDuyet.loiMang) trangThai.ketQuaDuyet = null;
      if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) trangThai.ketQuaTim = null;
      trangThai.canhBaoSuaDo = dsSuaDo.length + ' câu đang sửa chưa lưu. Lưu hoặc hủy phần sửa trước';
      hienVaFocusFormSua(dsSuaDo[0]);
      return;
    }

    trangThai.dangDuyet = true;
    trangThai.ketQuaDuyet = null;
    trangThai.ketQuaTim = null;
    trangThai.thongBaoKhay = null;
    trangThai.thongBaoTaiKhayThanh = null;
    trangThai.canhBaoSuaDo = '';
    if (trangThai.taiLen.hoiGuiLuotMoi) {
      trangThai.taiLen.hoiGuiLuotMoi = false;
      trangThai.taiLen.canVeLai = true;
    }
    veToanBo();

    K.duyet(ids).then(function (kq) {
      trangThai.dangDuyet = false;
      var conLai = {};
      layDanhSachKhay().forEach(function (c) { conLai[c.id] = true; });
      Object.keys(trangThai.daChon).forEach(function (id) {
        if (!conLai[id]) delete trangThai.daChon[id];
      });
      ids.forEach(function (id) {
        if (!conLai[id]) {
          delete trangThai.banSua[id];
          delete trangThai.moChiTiet[id];
          delete trangThai.moSoSanh[id];
        }
      });
      trangThai.ketQuaDuyet = {
        soVao: kq && Array.isArray(kq.cauHoiIds) ? kq.cauHoiIds.length : 0,
        soDaCo: kq && Array.isArray(kq.daCo) ? kq.daCo.length : 0,
        loi: kq && Array.isArray(kq.loi) ? kq.loi : [],
        loiMang: null
      };
      var dangGo = dangGoTrongOInput();
      veToanBo(dangGo ? null : ['nut-duyet-khay', 'nut-tai-lai-khay', 'tab-khay'], dangGo);
      if (!dangGo) cuonToiKetQuaKhayNeuCan();
    }, function (loi) {
      trangThai.dangDuyet = false;
      // Giữ nguyên trangThai.daChon khi lỗi mạng để bấm lại an toàn
      trangThai.ketQuaDuyet = {
        soVao: 0,
        soDaCo: 0,
        loi: [],
        loiMang: loiThongBao(loi, 'Chưa duyệt được câu vào Học. Lựa chọn vẫn được giữ nguyên để bạn thử lại an toàn.')
      };
      var dangGo = dangGoTrongOInput();
      veToanBo(dangGo ? null : ['nut-duyet-khay', 'nut-tai-lai-khay'], dangGo);
      if (!dangGo) cuonToiKetQuaKhayNeuCan();
    });
  }

  function chayTimDapAn(ids, khoaFocusNguon) {
    var K = layKhay();
    if (!K || !ids.length || dangChayViecDai()) return;

    var dsSuaDo = timCauSuaDoTrong(ids);
    if (dsSuaDo.length > 0) {
      trangThai.thongBaoKhay = null;
      if (trangThai.ketQuaDuyet && trangThai.ketQuaDuyet.loiMang) trangThai.ketQuaDuyet = null;
      if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) trangThai.ketQuaTim = null;
      trangThai.canhBaoSuaDo = dsSuaDo.length + ' câu đang sửa chưa lưu. Lưu hoặc hủy phần sửa trước';
      hienVaFocusFormSua(dsSuaDo[0]);
      return;
    }

    trangThai.dangTim = true;
    trangThai.timBatDauLuc = Date.now();
    trangThai.timDaXong = 0;
    trangThai.timTong = ids.length;
    trangThai.timCoTienDo = false;
    trangThai.ketQuaDuyet = null;
    trangThai.ketQuaTim = null;
    trangThai.thongBaoKhay = null;
    trangThai.thongBaoTaiKhayThanh = null;
    trangThai.canhBaoSuaDo = '';
    if (trangThai.taiLen.hoiGuiLuotMoi) {
      trangThai.taiLen.hoiGuiLuotMoi = false;
      trangThai.taiLen.canVeLai = true;
    }
    batBoDemGiay();
    veToanBo();

    function tienDo(daXong, tong) {
      trangThai.timDaXong = daXong;
      trangThai.timTong = tong;
      trangThai.timCoTienDo = true;
      var oTD = phanTuGoc.vung ? phanTuGoc.vung.querySelector('[data-tl-tien-do="tim"]') : null;
      if (oTD) {
        oTD.textContent = 'Đã xử lý ' + daXong + '/' + tong + ' câu';
        oTD.hidden = false;
      }
    }

    var focusSau = [khoaFocusNguon || 'nut-tim-dap-an-khay', 'nut-tai-lai-khay', 'tab-khay'];

    K.timDapAn(ids, tienDo).then(function (kq) {
      trangThai.dangTim = false;
      tatBoDemGiay();
      var timThay = kq && Array.isArray(kq.timThay) ? kq.timThay : [];
      if (timThay.length) {
        var theoIdMoi = {};
        layDanhSachKhay().forEach(function (c) { theoIdMoi[c.id] = c; });
        timThay.forEach(function (id) {
          if (trangThai.banSua[id] && !coThayDoiChuaLuu(id) && theoIdMoi[id]) {
            trangThai.banSua[id] = taoBanSua(theoIdMoi[id]);
          }
        });
      }
      trangThai.ketQuaTim = {
        timThay: timThay,
        khongThay: kq && Array.isArray(kq.khongThay) ? kq.khongThay : [],
        conLai: kq && Array.isArray(kq.conLai) ? kq.conLai : [],
        fileKhongDoc: kq && Array.isArray(kq.fileKhongDoc) ? kq.fileKhongDoc : [],
        loi: kq ? kq.loi : null,
        loiMang: null
      };
      var uuTien = kq && kq.loi ? ['nut-tim-tiep'].concat(focusSau) : focusSau;
      var dangGo = dangGoTrongOInput();
      veToanBo(dangGo ? null : uuTien, dangGo);
      if (K.dangChay()) {
        setTimeout(function () {
          var dangGoSau = dangGo || dangGoTrongOInput();
          veToanBo(dangGoSau ? null : uuTien, dangGoSau);
          if (!dangGoSau) cuonToiKetQuaKhayNeuCan();
        }, 0);
      } else if (!dangGo) {
        cuonToiKetQuaKhayNeuCan();
      }
    }, function (loi) {
      trangThai.dangTim = false;
      tatBoDemGiay();
      trangThai.ketQuaTim = {
        timThay: [],
        khongThay: [],
        conLai: [],
        fileKhongDoc: [],
        loi: null,
        loiMang: loi
      };
      var uuTien = loi && loi.ma === 'MAT_KET_NOI' ? ['nut-tai-lai-khay-tim'].concat(focusSau) : focusSau;
      var dangGo = dangGoTrongOInput();
      veToanBo(dangGo ? null : uuTien, dangGo);
      if (K.dangChay()) {
        setTimeout(function () {
          var dangGoSau = dangGo || dangGoTrongOInput();
          veToanBo(dangGoSau ? null : uuTien, dangGoSau);
          if (!dangGoSau) cuonToiKetQuaKhayNeuCan();
        }, 0);
      } else if (!dangGo) {
        cuonToiKetQuaKhayNeuCan();
      }
    });
  }

  /* ===================== Phần 3: Vẽ thẻ câu trong Khay chờ ===================== */

  function veSoSanhCauGiong(c, cauHocWeb) {
    var cauCu = c.cauGiong && c.cauGiong.id ? cauHocWeb[c.cauGiong.id] : null;
    var hop = tao('div', 'tl-so-sanh');
    var luoi = tao('div', 'tl-so-sanh-hai-cot');

    var cotCu = tao('div', 'tl-so-sanh-cot');
    cotCu.appendChild(tao('div', 'tl-so-sanh-nhan', 'Câu đã có trong Học'));
    if (cauCu) {
      cotCu.appendChild(tao('p', 'tl-van-ban-giu-dong', cauCu.cauHoi || ''));
      var dapAnCu = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.dapAnCauHoc === 'function'
        ? goc.WebHocDuLieu.dapAnCauHoc(cauCu)
        : (cauCu.dapAn !== undefined && cauCu.dapAn !== null ? String(cauCu.dapAn) : '');
      cotCu.appendChild(tao('p', 'tl-so-sanh-dap-an tl-van-ban-giu-dong', 'Lời giải: ' + (dapAnCu || 'Chưa có')));
    } else {
      cotCu.appendChild(tao('p', 'tl-van-ban-giu-dong', c.cauGiong.cauHoi || 'Không còn thấy câu này trong Học.'));
    }

    var cotMoi = tao('div', 'tl-so-sanh-cot');
    cotMoi.appendChild(tao('div', 'tl-so-sanh-nhan', 'Câu trong khay'));
    cotMoi.appendChild(tao('p', 'tl-van-ban-giu-dong', c.cauHoi || ''));
    cotMoi.appendChild(tao('p', 'tl-so-sanh-dap-an tl-van-ban-giu-dong', 'Lời giải: ' + dinhDangDapAnTrongKhay(c)));

    luoi.appendChild(cotCu);
    luoi.appendChild(cotMoi);
    hop.appendChild(luoi);
    hop.appendChild(tao('p', 'tl-ghi-chu', 'Duyệt sẽ thêm câu thứ hai, không thay câu cũ.'));
    return hop;
  }

  function veChiTietCau(c) {
    var hop = tao('div', 'tl-chi-tiet');
    var coNoiDung = false;

    if (c.boiCanh && String(c.boiCanh).trim()) {
      coNoiDung = true;
      var kDoc = tao('div', 'tl-chi-tiet-muc');
      kDoc.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Đoạn đọc'));
      kDoc.appendChild(tao('div', 'tl-doan-doc tl-van-ban-giu-dong', c.boiCanh));
      hop.appendChild(kDoc);
    }

    if (laTracNghiem(c)) {
      coNoiDung = true;
      var kLC = tao('div', 'tl-chi-tiet-muc');
      kLC.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Các lựa chọn'));
      var dsLC = tao('ul', 'tl-ds-lua-chon');
      var idxDung = chiSoDapAnTN(c);
      c.luaChon.forEach(function (lc, idx) {
        var dung = idxDung === idx;
        var li = tao('li', 'tl-muc-lua-chon' + (dung ? ' tl-lua-chon-dung' : ''));
        li.appendChild(tao('span', 'tl-ky-hieu-lc', (CHU_CAI[idx] || String(idx + 1)) + '.'));
        li.appendChild(tao('span', 'tl-van-ban-giu-dong', lc));
        if (dung) li.appendChild(tao('span', 'tl-chip tl-chip-ok', 'Đáp án đúng'));
        dsLC.appendChild(li);
      });
      kLC.appendChild(dsLC);
      hop.appendChild(kLC);
    } else if (coDapAnCau(c)) {
      coNoiDung = true;
      var kDA = tao('div', 'tl-chi-tiet-muc');
      kDA.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Lời giải'));
      kDA.appendChild(tao('div', 'tl-loi-giai tl-van-ban-giu-dong', c.dapAn));
      hop.appendChild(kDA);
    }

    if (c.giaiThich && String(c.giaiThich).trim()) {
      coNoiDung = true;
      var kGT = tao('div', 'tl-chi-tiet-muc');
      kGT.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Giải thích'));
      kGT.appendChild(tao('div', 'tl-van-ban-giu-dong', c.giaiThich));
      hop.appendChild(kGT);
    }

    if (c.nguonGoc && String(c.nguonGoc).trim()) {
      coNoiDung = true;
      var kNG = tao('div', 'tl-chi-tiet-muc');
      kNG.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Nguồn'));
      kNG.appendChild(tao('div', 'tl-van-ban-giu-dong', c.nguonGoc));
      hop.appendChild(kNG);
    }

    if (Array.isArray(c.trich) && c.trich.length > 0) {
      var trichHopLe = c.trich.filter(function (t) { return t && (t.cau || t.tenFile || t.phan); });
      if (trichHopLe.length) {
        coNoiDung = true;
        var kTr = tao('div', 'tl-chi-tiet-muc');
        kTr.appendChild(tao('div', 'tl-chi-tiet-nhan', 'Đoạn trích từ tài liệu'));
        var dsTr = tao('ul', 'tl-ds-trich');
        trichHopLe.forEach(function (t) {
          var li = tao('li', 'tl-muc-trich');
          var nguonTr = [t.tenFile, t.phan].filter(Boolean).join(' · ');
          if (nguonTr) li.appendChild(tao('div', 'tl-trich-nguon', nguonTr));
          if (t.cau) li.appendChild(tao('div', 'tl-van-ban-giu-dong', t.cau));
          dsTr.appendChild(li);
        });
        kTr.appendChild(dsTr);
        hop.appendChild(kTr);
      }
    }

    if (!coNoiDung) {
      hop.appendChild(tao('p', 'tl-ghi-chu', 'Chưa có lời giải hay thông tin chi tiết bổ sung.'));
    }
    return hop;
  }

  function veTheCau(c, dangLam, cauHocWeb) {
    var the = tao('article', 'tl-the-cau');
    the.setAttribute('data-khay-id', c.id);

    // Chống lộ đáp án
    if (biCheChongLo(c, dangLam, cauHocWeb)) {
      delete trangThai.daChon[c.id];
      the.className = 'tl-the-cau tl-the-che';
      the.appendChild(tao('p', 'tl-thong-bao-che', 'Câu này giống câu bạn đang làm, trả lời xong mới xem được.'));
      return the;
    }

    var banSua = trangThai.banSua[c.id];

    // Câu đã bị xóa khỏi khay nhưng người dùng vẫn đang sửa dở
    if (!c.cauHoi && banSua && banSua.biXoaKhoiKhay) {
      the.appendChild(veFormSua(c.id, banSua));
      return the;
    }

    var hangDau = tao('div', 'tl-the-dau');

    var bocChon = tao('label', 'tl-o-chon-cham');
    var oChon = tao('input', 'tl-o-chon');
    oChon.type = 'checkbox';
    oChon.checked = !!trangThai.daChon[c.id];
    oChon.disabled = !!(banSua && banSua.biXoaKhoiKhay);
    oChon.setAttribute('aria-label', 'Chọn câu: ' + String(c.cauHoi || '').slice(0, 80));
    oChon.setAttribute('data-tl-focus', 'chon-cau-' + c.id);
    oChon.addEventListener('change', function () {
      if (oChon.checked) trangThai.daChon[c.id] = true;
      else delete trangThai.daChon[c.id];
      trangThai.canhBaoSuaDo = '';
      trangThai.thongBaoTaiKhayThanh = null;
      veToanBo(['chon-cau-' + c.id]);
    });
    bocChon.appendChild(oChon);

    var thanDau = tao('div', 'tl-the-dau-noi-dung');
    thanDau.appendChild(tao('div', 'tl-cau-hoi tl-van-ban-giu-dong', c.cauHoi || ''));

    var nhanHang = tao('div', 'tl-the-nhan');
    var tt = nhanTrangThai(c.trangThai);
    nhanHang.appendChild(tao('span', 'tl-chip ' + tt.lop, tt.chu));

    var nguonDA = nhanNguonDapAn(c.nguonDapAn);
    if (nguonDA) nhanHang.appendChild(tao('span', 'tl-chip ' + nguonDA.lop, nguonDA.chu));

    var tenMon = tenMonTheoId(c.monId);
    if (tenMon) nhanHang.appendChild(tao('span', 'tl-chip-nhe', tenMon));
    if (c.chuDe) nhanHang.appendChild(tao('span', 'tl-chip-nhe', c.chuDe));
    if (c.nhom) {
      nhanHang.appendChild(tao('span', 'tl-chip-nhe', c.thuTuNhom ? (c.nhom + ' · #' + c.thuTuNhom) : c.nhom));
    }
    if (c.nguonNhap && c.nguonNhap.tenFile) {
      nhanHang.appendChild(tao('span', 'tl-chip-nhe tl-ten-file-chip', c.nguonNhap.tenFile));
    }
    thanDau.appendChild(nhanHang);

    hangDau.appendChild(bocChon);
    hangDau.appendChild(thanDau);
    the.appendChild(hangDau);

    // Cảnh báo canDoiChieu: hiện hết, không giấu trong phần thu gọn
    if (Array.isArray(c.canDoiChieu) && c.canDoiChieu.length > 0) {
      var cacDongCB = c.canDoiChieu.filter(function (d) { return d && String(d).trim(); });
      if (cacDongCB.length) {
        var hopCB = tao('div', 'tl-canh-bao-cau');
        hopCB.setAttribute('role', 'alert');
        cacDongCB.forEach(function (dong) {
          hopCB.appendChild(tao('p', '', dong));
        });
        the.appendChild(hopCB);
      }
    }

    // Câu gần giống đã có trong Học
    if (c.cauGiong) {
      var hopGiong = tao('div', 'tl-cau-giong');
      var dauGiong = tao('div', 'tl-cau-giong-dau');
      var chuGiong = tao('div', 'tl-cau-giong-chu');
      chuGiong.appendChild(tao('p', 'tl-van-ban-giu-dong', 'Giống câu đã có trong Học: ' + (c.cauGiong.cauHoi || '')));
      chuGiong.appendChild(tao('p', 'tl-ghi-chu', 'Duyệt sẽ thêm câu thứ hai, không thay câu cũ.'));
      dauGiong.appendChild(chuGiong);

      var dangMoSS = !!trangThai.moSoSanh[c.id];
      var nutSS = tao('button', 'nut nut-phu tl-nut-cham', dangMoSS ? 'Ẩn so sánh' : 'So sánh');
      nutSS.type = 'button';
      nutSS.setAttribute('aria-expanded', dangMoSS ? 'true' : 'false');
      nutSS.setAttribute('data-tl-focus', 'nut-so-sanh-' + c.id);
      nutSS.addEventListener('click', function () {
        if (trangThai.moSoSanh[c.id]) delete trangThai.moSoSanh[c.id];
        else trangThai.moSoSanh[c.id] = true;
        veToanBo(['nut-so-sanh-' + c.id]);
      });
      dauGiong.appendChild(nutSS);
      hopGiong.appendChild(dauGiong);

      if (dangMoSS) {
        hopGiong.appendChild(veSoSanhCauGiong(c, cauHocWeb));
      }
      the.appendChild(hopGiong);
    }

    // Hàng nút của thẻ: Xem chi tiết / Sửa
    var hangNut = tao('div', 'tl-the-nut');
    var dangMoCT = !!trangThai.moChiTiet[c.id];
    var nutCT = tao('button', 'nut nut-phu tl-nut-cham', dangMoCT ? 'Thu gọn chi tiết' : 'Xem chi tiết');
    nutCT.type = 'button';
    nutCT.setAttribute('aria-expanded', dangMoCT ? 'true' : 'false');
    nutCT.setAttribute('data-tl-focus', 'nut-chi-tiet-' + c.id);
    nutCT.addEventListener('click', function () {
      if (trangThai.moChiTiet[c.id]) delete trangThai.moChiTiet[c.id];
      else trangThai.moChiTiet[c.id] = true;
      veToanBo(['nut-chi-tiet-' + c.id]);
    });

    var nutSua = tao('button', 'nut nut-phu tl-nut-cham', banSua ? 'Đang sửa' : 'Sửa');
    nutSua.type = 'button';
    nutSua.setAttribute('aria-expanded', banSua ? 'true' : 'false');
    nutSua.setAttribute('data-tl-focus', 'nut-sua-' + c.id);
    nutSua.addEventListener('click', function () {
      if (trangThai.banSua[c.id]) {
        yeuCauDongFormSua(c.id);
      } else {
        trangThai.banSua[c.id] = taoBanSua(c);
        veToanBo(['sua-cau-hoi-' + c.id]);
      }
    });

    hangNut.appendChild(nutCT);
    hangNut.appendChild(nutSua);
    the.appendChild(hangNut);

    if (dangMoCT) {
      the.appendChild(veChiTietCau(c));
    }

    if (banSua) {
      the.appendChild(veFormSua(c.id, banSua));
    }

    return the;
  }

  /* ===================== Phần 3: Vẽ toàn bộ Khay chờ ===================== */

  function locDanhSachKhay(tatCa) {
    return tatCa.filter(function (c) {
      if (trangThai.locMon && c.monId !== trangThai.locMon) return false;
      if (trangThai.locTrangThai === 'san-sang') return c.trangThai === 'san-sang';
      if (trangThai.locTrangThai === 'chua-co') return c.trangThai === 'thieu' || c.trangThai === 'khong-thay';
      if (trangThai.locTrangThai === 'can-xem-ky') return canXemKy(c);
      return true;
    });
  }

  function taoHopDangTim(trongThanh) {
    var hopDangTim = tao('div', 'tl-thong-bao tl-thong-bao-chay' + (trongThanh ? ' tl-thong-bao-thanh' : ''));
    var dongGiay = tao('p', 'tl-chu-dam', 'Đang tìm đáp án… Đã chờ ' + soGiayDaCho(trangThai.timBatDauLuc) + ' giây');
    dongGiay.setAttribute('data-tl-dem-giay', 'tim');
    hopDangTim.appendChild(dongGiay);
    var dongTD = tao('p', '', trangThai.timCoTienDo ? ('Đã xử lý ' + trangThai.timDaXong + '/' + trangThai.timTong + ' câu') : '');
    dongTD.setAttribute('role', 'status');
    dongTD.setAttribute('data-tl-tien-do', 'tim');
    dongTD.hidden = !trangThai.timCoTienDo;
    hopDangTim.appendChild(dongTD);
    if (!trongThanh) {
      hopDangTim.appendChild(tao('p', 'tl-ghi-chu', 'Tối đa 8 câu một lượt Gemini. Thường mất dưới nửa phút, lúc Gemini bận có thể hơn 2 phút.'));
    }
    return hopDangTim;
  }

  function taoHopLoiMangTim(loiMang, trongThanh) {
    var hopLoiT = tao('div', 'tl-thong-bao tl-thong-bao-loi' + (trongThanh ? ' tl-canh-bao-thanh' : ''));
    hopLoiT.setAttribute('role', 'alert');
    if (!trongThanh) hopLoiT.setAttribute('data-tl-ket-qua-khay', 'tim');
    if (loiMang.ma === 'MAT_KET_NOI') {
      hopLoiT.appendChild(tao('p', '',
        'Mất kết nối hoặc chờ quá 2 phút. Máy chủ có thể vẫn đang tìm đáp án. Chờ khoảng 1 phút rồi bấm Tải lại khay trước khi thử lại.'
      ));
      var nutTL = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
      nutTL.type = 'button';
      nutTL.disabled = trangThai.dangTaiKhay;
      nutTL.setAttribute('data-tl-focus', 'nut-tai-lai-khay-tim');
      nutTL.addEventListener('click', function () {
        taiKhay(true, { khoaFocus: 'nut-tai-lai-khay-tim', tuThanhThaoTac: !!trongThanh });
      });
      var hangLoiT = tao('div', 'tl-hang-nut-nho');
      hangLoiT.appendChild(nutTL);
      hopLoiT.appendChild(hangLoiT);
    } else {
      hopLoiT.appendChild(tao('p', '', loiThongBao(loiMang, 'Không tìm được đáp án.')));
    }
    return hopLoiT;
  }

  function veKetQuaKhay(vung, coThanhThaoTac) {
    if (trangThai.canhBaoSuaDo && !coThanhThaoTac) {
      var hopCBSuaTren = tao('div', 'tl-thong-bao tl-thong-bao-loi', trangThai.canhBaoSuaDo);
      hopCBSuaTren.setAttribute('role', 'alert');
      vung.appendChild(hopCBSuaTren);
    }

    if (trangThai.thongBaoKhay && trangThai.thongBaoKhay.chu) {
      var hopTB = tao('div', 'tl-thong-bao ' + (trangThai.thongBaoKhay.loai === 'alert' ? 'tl-thong-bao-loi' : 'tl-thong-bao-ok'), trangThai.thongBaoKhay.chu);
      hopTB.setAttribute('role', trangThai.thongBaoKhay.loai === 'alert' ? 'alert' : 'status');
      hopTB.setAttribute('data-tl-ket-qua-khay', 'thong-bao');
      vung.appendChild(hopTB);
    }

    var anLoiTaiKhayTren = coThanhThaoTac && trangThai.thongBaoTaiKhayThanh && trangThai.thongBaoTaiKhayThanh.loai === 'alert';
    if (trangThai.loiTaiKhay && !anLoiTaiKhayTren) {
      var hopLoiKhay = tao('div', 'tl-thong-bao tl-thong-bao-loi', trangThai.loiTaiKhay);
      hopLoiKhay.setAttribute('role', 'alert');
      vung.appendChild(hopLoiKhay);
    }

    // Tiến độ đang tìm đáp án (khi có thanh thao tác thì hiện trong thanh, không lặp bản thứ hai ở đầu khay)
    if (trangThai.dangTim && !coThanhThaoTac) {
      vung.appendChild(taoHopDangTim(false));
    }

    // Kết quả duyệt
    if (trangThai.ketQuaDuyet) {
      var kqD = trangThai.ketQuaDuyet;
      if (kqD.loiMang) {
        if (!coThanhThaoTac) {
          var hopLoiD = tao('div', 'tl-thong-bao tl-thong-bao-loi', kqD.loiMang);
          hopLoiD.setAttribute('role', 'alert');
          hopLoiD.setAttribute('data-tl-ket-qua-khay', 'duyet');
          vung.appendChild(hopLoiD);
        }
      } else {
        var dongOkD = [];
        if (kqD.soVao > 0) {
          dongOkD.push('Đã đưa ' + kqD.soVao + ' câu vào Học.');
        }
        if (kqD.soDaCo > 0) {
          dongOkD.push(kqD.soDaCo + ' câu đã có sẵn trong Học, đã gỡ khỏi khay.');
        }
        if (!dongOkD.length && !(kqD.loi && kqD.loi.length)) {
          dongOkD.push('Đã đưa 0 câu vào Học.');
        }
        if (dongOkD.length) {
          var hopOkD = tao('div', 'tl-thong-bao tl-thong-bao-ok');
          hopOkD.setAttribute('role', 'status');
          hopOkD.setAttribute('data-tl-ket-qua-khay', 'duyet');
          dongOkD.forEach(function (dong) {
            hopOkD.appendChild(tao('p', '', dong));
          });
          vung.appendChild(hopOkD);
        }
        if (kqD.loi && kqD.loi.length) {
          var hopLoiList = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao');
          hopLoiList.setAttribute('role', 'alert');
          if (!dongOkD.length) hopLoiList.setAttribute('data-tl-ket-qua-khay', 'duyet');
          hopLoiList.appendChild(tao('p', 'tl-chu-dam', kqD.loi.length + ' câu chưa đưa vào Học:'));
          var ul = tao('ul', 'tl-ds-loi');
          kqD.loi.forEach(function (item) {
            var li = tao('li', '', (item.cauHoi || item.id || 'Câu hỏi') + ': ' + (item.thongBao || 'Chưa đủ điều kiện'));
            ul.appendChild(li);
          });
          hopLoiList.appendChild(ul);
          vung.appendChild(hopLoiList);
        }
      }
    }

    // Kết quả tìm đáp án
    if (trangThai.ketQuaTim) {
      var kqT = trangThai.ketQuaTim;
      if (kqT.loiMang) {
        if (!coThanhThaoTac) {
          vung.appendChild(taoHopLoiMangTim(kqT.loiMang, false));
        }
      } else {
        var hopKQ = tao('div', 'tl-thong-bao ' + (kqT.loi ? 'tl-thong-bao-canh-bao' : 'tl-thong-bao-ok'));
        hopKQ.setAttribute('role', kqT.loi ? 'alert' : 'status');
        hopKQ.setAttribute('data-tl-ket-qua-khay', 'tim');
        hopKQ.appendChild(tao('p', '',
          'Tìm thấy đáp án cho ' + kqT.timThay.length + ' câu · Không thấy trong tài liệu: ' + kqT.khongThay.length + ' câu.'
        ));
        if (kqT.fileKhongDoc && kqT.fileKhongDoc.length) {
          hopKQ.appendChild(tao('p', 'tl-ghi-chu', 'File chưa đọc được: ' + kqT.fileKhongDoc.join(', ')));
        }
        if (kqT.loi) {
          hopKQ.appendChild(tao('p', '',
            'Dừng giữa chừng (' + loiThongBao(kqT.loi, 'Lỗi') + '). Còn lại ' + kqT.conLai.length + ' câu chưa tìm.'
          ));
          if (kqT.conLai.length) {
            var hangTiep = tao('div', 'tl-hang-nut-nho');
            var nutTimTiep = tao('button', 'nut nut-chinh tl-nut-cham', 'Tìm tiếp');
            nutTimTiep.type = 'button';
            nutTimTiep.disabled = dangChayViecDai();
            nutTimTiep.setAttribute('data-tl-focus', 'nut-tim-tiep');
            nutTimTiep.addEventListener('click', function () {
              chayTimDapAn(kqT.conLai.slice(), 'nut-tim-tiep');
            });
            hangTiep.appendChild(nutTimTiep);
            hopKQ.appendChild(hangTiep);
          }
        }
        vung.appendChild(hopKQ);
      }
    }
  }

  function timTheDangSuaFocus(vungKhay) {
    var active = taiLieu.activeElement;
    if (!vungKhay || !active || !vungKhay.contains(active)) return null;
    var el = active;
    var trongForm = false;
    while (el && el !== vungKhay) {
      if (el.classList && el.classList.contains('tl-form-sua')) trongForm = true;
      if (trongForm && el.getAttribute && el.getAttribute('data-khay-id')) {
        return { id: el.getAttribute('data-khay-id'), the: el };
      }
      el = el.parentNode;
    }
    return null;
  }

  function veKhayCho(chiCapNhatNen) {
    var vung = phanTuGoc.vungKhay;
    if (!vung) return;

    var tatCa = layDanhSachKhay();
    var cauHocWeb = layCauHocWeb();
    var dangLam = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.cauDangLam === 'function' ? goc.WebHocDuLieu.cauDangLam() : null;

    // Kiểm tra xem có câu nào đang sửa dở mà vừa biến mất khỏi khay không
    var theoId = {};
    tatCa.forEach(function (c) { theoId[c.id] = c; });
    Object.keys(trangThai.banSua).forEach(function (id) {
      if (!theoId[id]) {
        trangThai.banSua[id].biXoaKhoiKhay = true;
        trangThai.banSua[id].banMoiXungDot = null;
      }
    });

    // Dọn các câu đã chọn nếu không còn trong khay hoặc đang bị che chống lộ
    Object.keys(trangThai.daChon).forEach(function (id) {
      if (!theoId[id] || biCheChongLo(theoId[id], dangLam, cauHocWeb)) {
        delete trangThai.daChon[id];
      }
    });

    // Khi cập nhật nền (khay / cap-nhat), giữ nguyên thẻ đang có con trỏ gõ trong form sửa để không mất con trỏ / bàn phím trên iPad
    var dangSuaFocus = chiCapNhatNen ? timTheDangSuaFocus(vung) : null;
    var giuId = null;
    var theGiu = null;
    if (dangSuaFocus && trangThai.banSua[dangSuaFocus.id]) {
      var cauGiu = theoId[dangSuaFocus.id];
      var cheGiu = cauGiu ? biCheChongLo(cauGiu, dangLam, cauHocWeb) : false;
      if (!cheGiu && !trangThai.banSua[dangSuaFocus.id].biXoaKhoiKhay && !trangThai.banSua[dangSuaFocus.id].dangLuu) {
        giuId = dangSuaFocus.id;
        theGiu = dangSuaFocus.the;
      }
    }

    var dsLoc = locDanhSachKhay(tatCa);

    // Chèn các bản đang sửa dở bị xóa khỏi khay để người dùng vẫn thấy thông báo và chép lại được
    var dsHienDayDu = dsLoc.slice();
    Object.keys(trangThai.banSua).forEach(function (id) {
      if (trangThai.banSua[id].biXoaKhoiKhay) {
        dsHienDayDu.unshift({ id: id, monId: trangThai.banSua[id].monId, cauHoi: '' });
      }
    });

    // Đảm bảo thẻ đang giữ nằm trong tập hiển thị
    var gioiHan = Math.min(dsHienDayDu.length, trangThai.soHienThi);
    if (giuId) {
      var viTriGiu = -1;
      for (var g = 0; g < dsHienDayDu.length; g += 1) {
        if (dsHienDayDu[g].id === giuId) { viTriGiu = g; break; }
      }
      if (viTriGiu >= gioiHan) {
        gioiHan = viTriGiu + 1;
        trangThai.soHienThi = Math.max(trangThai.soHienThi, gioiHan);
      } else if (viTriGiu < 0) {
        giuId = null;
        theGiu = null;
      }
    }

    // Dựng cấu trúc vùng khay (nếu đang giữ thẻ trong ds cũ thì giữ nguyên container .tl-danh-sach-cau)
    var vungTren = vung.querySelector('.tl-khay-tren');
    var vungDS = vung.querySelector('.tl-danh-sach-cau');
    var vungDuoi = vung.querySelector('.tl-khay-duoi');
    if (!theGiu || !vungTren || !vungDS || !vungDuoi || !vungDS.contains(theGiu)) {
      theGiu = null;
      giuId = null;
      vung.textContent = '';
      vungTren = tao('div', 'tl-khay-tren');
      vungDS = tao('div', 'tl-danh-sach-cau');
      vungDuoi = tao('div', 'tl-khay-duoi');
      vung.appendChild(vungTren);
      vung.appendChild(vungDS);
      vung.appendChild(vungDuoi);
    } else {
      vungTren.textContent = '';
      vungDuoi.textContent = '';
      var thanhCu = vung.querySelectorAll('.tl-thanh-thao-tac');
      for (var tc = 0; tc < thanhCu.length; tc += 1) {
        if (thanhCu[tc].parentNode === vung) vung.removeChild(thanhCu[tc]);
      }
    }

    var K = layKhay();
    var daTaiKhay = !!(K && K.daTai());

    // Lỗi tải khay lần đầu (chưa có dữ liệu khay): chỉ hiện lỗi và nút Tải lại khay
    if (!daTaiKhay && trangThai.loiTaiKhay) {
      var hopLoiChuaTai = tao('div', 'tl-thong-bao tl-thong-bao-loi');
      hopLoiChuaTai.setAttribute('role', 'alert');
      hopLoiChuaTai.appendChild(tao('p', '', trangThai.loiTaiKhay));
      var hangNutThuLai = tao('div', 'tl-hang-nut-nho');
      var nutThuLaiKhay = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
      nutThuLaiKhay.type = 'button';
      nutThuLaiKhay.disabled = trangThai.dangTaiKhay;
      nutThuLaiKhay.setAttribute('data-tl-focus', 'nut-tai-lai-khay');
      nutThuLaiKhay.addEventListener('click', function () {
        taiKhay(true);
      });
      hangNutThuLai.appendChild(nutThuLaiKhay);
      hopLoiChuaTai.appendChild(hangNutThuLai);
      vungTren.appendChild(hopLoiChuaTai);
      if (!theGiu) vungDS.textContent = '';
      return;
    }

    // Thanh lọc môn, trạng thái và nút tải lại khay
    var thanhLoc = tao('div', 'tl-thanh-loc');

    var dsMon = goc.WebHocDuLieu && typeof goc.WebHocDuLieu.danhSachMon === 'function' ? goc.WebHocDuLieu.danhSachMon() : [];
    var monCoSan = {};
    var oLocMon = tao('select', 'o-nhap tl-o-nhap tl-loc-select');
    oLocMon.setAttribute('aria-label', 'Lọc khay chờ theo môn học');
    oLocMon.setAttribute('data-tl-focus', 'loc-mon-khay');
    var optTatCaMon = tao('option', '', 'Tất cả các môn');
    optTatCaMon.value = '';
    oLocMon.appendChild(optTatCaMon);
    dsMon.forEach(function (m) {
      monCoSan[m.id] = true;
      var opt = tao('option', '', m.ten);
      opt.value = m.id;
      oLocMon.appendChild(opt);
    });
    tatCa.forEach(function (c) {
      if (c.monId && !monCoSan[c.monId]) {
        monCoSan[c.monId] = true;
        var opt = tao('option', '', tenMonTheoId(c.monId));
        opt.value = c.monId;
        oLocMon.appendChild(opt);
      }
    });
    oLocMon.value = monCoSan[trangThai.locMon] ? trangThai.locMon : '';
    if (trangThai.locMon && !monCoSan[trangThai.locMon]) trangThai.locMon = '';
    oLocMon.addEventListener('change', function () {
      trangThai.locMon = oLocMon.value;
      trangThai.soHienThi = SO_CAU_MOI_TRANG;
      veToanBo(['loc-mon-khay']);
    });

    var oLocTT = tao('select', 'o-nhap tl-o-nhap tl-loc-select');
    oLocTT.setAttribute('aria-label', 'Lọc khay chờ theo trạng thái');
    oLocTT.setAttribute('data-tl-focus', 'loc-trang-thai-khay');
    [
      { ma: 'tat-ca', ten: 'Tất cả' },
      { ma: 'san-sang', ten: 'Có đáp án' },
      { ma: 'chua-co', ten: 'Chưa có đáp án' },
      { ma: 'can-xem-ky', ten: 'Cần xem kỹ' }
    ].forEach(function (tt) {
      var opt = tao('option', '', tt.ten);
      opt.value = tt.ma;
      oLocTT.appendChild(opt);
    });
    oLocTT.value = trangThai.locTrangThai;
    oLocTT.addEventListener('change', function () {
      trangThai.locTrangThai = oLocTT.value;
      trangThai.soHienThi = SO_CAU_MOI_TRANG;
      veToanBo(['loc-trang-thai-khay']);
    });

    var nutTaiLaiKhay = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
    nutTaiLaiKhay.type = 'button';
    nutTaiLaiKhay.disabled = trangThai.dangTaiKhay;
    nutTaiLaiKhay.setAttribute('data-tl-focus', 'nut-tai-lai-khay');
    nutTaiLaiKhay.addEventListener('click', function () {
      taiKhay(true);
    });

    thanhLoc.appendChild(oLocMon);
    thanhLoc.appendChild(oLocTT);
    thanhLoc.appendChild(nutTaiLaiKhay);
    vungTren.appendChild(thanhLoc);

    var dsDaChon = tatCa.filter(function (c) { return !!trangThai.daChon[c.id] && !biCheChongLo(c, dangLam, cauHocWeb); });

    veKetQuaKhay(vungTren, dsDaChon.length > 0);

    if (trangThai.dangTaiKhay && !daTaiKhay) {
      var dangTaiBox = tao('div', 'tl-thong-bao tl-thong-bao-thuong', 'Đang tải khay chờ…');
      dangTaiBox.setAttribute('role', 'status');
      vungTren.appendChild(dangTaiBox);
      if (!theGiu) vungDS.textContent = '';
      return;
    }

    // Thanh chọn nhanh: Chọn câu sẵn sàng / Bỏ chọn / K câu cần bạn đọc và tự chọn
    var dsLocHienDuoc = dsLoc.filter(function (c) { return !biCheChongLo(c, dangLam, cauHocWeb); });
    var dsSanSang = dsLocHienDuoc.filter(duDieuKienChonSanSang);
    var soCanDoc = Math.max(0, dsLocHienDuoc.length - dsSanSang.length);

    if (dsLoc.length > 0) {
      var thanhChon = tao('div', 'tl-thanh-chon');
      var nhomNutChon = tao('div', 'tl-hang-nut-nho');

      var nutChonSS = tao('button', 'nut nut-phu tl-nut-cham', 'Chọn câu sẵn sàng (' + dsSanSang.length + ')');
      nutChonSS.type = 'button';
      nutChonSS.disabled = dsSanSang.length === 0;
      nutChonSS.setAttribute('data-tl-focus', 'nut-chon-san-sang');
      nutChonSS.addEventListener('click', function () {
        dsSanSang.forEach(function (c) { trangThai.daChon[c.id] = true; });
        trangThai.canhBaoSuaDo = '';
        trangThai.thongBaoTaiKhayThanh = null;
        veToanBo(['nut-chon-san-sang']);
      });

      var nutBoChon = tao('button', 'nut nut-phu tl-nut-cham', 'Bỏ chọn');
      nutBoChon.type = 'button';
      nutBoChon.disabled = dsDaChon.length === 0;
      nutBoChon.setAttribute('data-tl-focus', 'nut-bo-chon-het');
      nutBoChon.addEventListener('click', function () {
        trangThai.daChon = {};
        trangThai.canhBaoSuaDo = '';
        trangThai.thongBaoTaiKhayThanh = null;
        veToanBo(['nut-chon-san-sang', 'nut-tai-lai-khay']);
      });

      nhomNutChon.appendChild(nutChonSS);
      nhomNutChon.appendChild(nutBoChon);
      thanhChon.appendChild(nhomNutChon);
      thanhChon.appendChild(tao('span', 'tl-chu-can-doc', soCanDoc + ' câu cần bạn đọc và tự chọn'));
      vungTren.appendChild(thanhChon);
    }

    // Danh sách thẻ câu
    var tapHien = dsHienDayDu.slice(0, gioiHan);
    if (!tapHien.length) {
      vungDS.textContent = '';
      var chuTrong = tatCa.length === 0
        ? 'Khay chờ đang trống. Mở mục Tài liệu trong kho 02 hoặc Tải file lên để tách câu hỏi từ tài liệu.'
        : 'Không có câu nào khớp bộ lọc hiện tại.';
      var hopTrong = tao('div', 'tl-thong-bao tl-thong-bao-thuong', chuTrong);
      hopTrong.setAttribute('role', 'status');
      vungDS.appendChild(hopTrong);
    } else if (theGiu && giuId) {
      while (theGiu.previousSibling) vungDS.removeChild(theGiu.previousSibling);
      while (theGiu.nextSibling) vungDS.removeChild(theGiu.nextSibling);
      var daQuaGiu = false;
      tapHien.forEach(function (c) {
        if (c.id === giuId) {
          daQuaGiu = true;
          return;
        }
        var theMoi = veTheCau(c, dangLam, cauHocWeb);
        if (!daQuaGiu) vungDS.insertBefore(theMoi, theGiu);
        else vungDS.appendChild(theMoi);
      });
    } else {
      vungDS.textContent = '';
      tapHien.forEach(function (c) {
        vungDS.appendChild(veTheCau(c, dangLam, cauHocWeb));
      });
    }

    // Nút Xem thêm (phân trang 30 câu)
    if (dsHienDayDu.length > gioiHan) {
      var conLai = dsHienDayDu.length - gioiHan;
      var hangThem = tao('div', 'tl-hang-xem-them');
      var nutXemThem = tao('button', 'nut nut-phu tl-nut-cham', 'Xem thêm (còn ' + conLai + ' câu)');
      nutXemThem.type = 'button';
      nutXemThem.setAttribute('data-tl-focus', 'nut-xem-them-khay');
      nutXemThem.addEventListener('click', function () {
        trangThai.soHienThi += SO_CAU_MOI_TRANG;
        veToanBo(['nut-xem-them-khay']);
      });
      hangThem.appendChild(nutXemThem);
      vungDuoi.appendChild(hangThem);
    }

    // Thanh thao tác nhiều câu (con trực tiếp của vungKhay, đứng sau .tl-khay-duoi để sticky bottom hoạt động)
    if (dsDaChon.length > 0) {
      var tongChon = dsDaChon.length;
      var idsChon = dsDaChon.map(function (c) { return c.id; });
      var idsSanSang = dsDaChon.filter(function (c) { return c.trangThai === 'san-sang'; }).map(function (c) { return c.id; });
      var idsChuaCoDapAn = dsDaChon.filter(function (c) { return c.trangThai !== 'san-sang'; }).map(function (c) { return c.id; });
      var soCoDapAn = idsSanSang.length;
      var soChuaCoDapAn = idsChuaCoDapAn.length;
      var trongLoc = {};
      dsLoc.forEach(function (c) { trongLoc[c.id] = true; });
      var soChonBiAn = dsDaChon.filter(function (c) { return !trongLoc[c.id]; }).length;
      var khoaViecDai = dangChayViecDai();

      var thanhTT = tao('div', 'tl-thanh-thao-tac');
      thanhTT.setAttribute('role', 'region');
      thanhTT.setAttribute('aria-label', 'Thao tác với các câu đã chọn');

      if (trangThai.canhBaoSuaDo) {
        var hopCBSua = tao('div', 'tl-thong-bao tl-thong-bao-loi tl-canh-bao-thanh', trangThai.canhBaoSuaDo);
        hopCBSua.setAttribute('role', 'alert');
        thanhTT.appendChild(hopCBSua);
      }

      if (trangThai.dangTim) {
        thanhTT.appendChild(taoHopDangTim(true));
      }

      if (trangThai.ketQuaDuyet && trangThai.ketQuaDuyet.loiMang) {
        var hopLoiDThanh = tao('div', 'tl-thong-bao tl-thong-bao-loi tl-canh-bao-thanh', trangThai.ketQuaDuyet.loiMang);
        hopLoiDThanh.setAttribute('role', 'alert');
        thanhTT.appendChild(hopLoiDThanh);
      }

      if (trangThai.ketQuaTim && trangThai.ketQuaTim.loiMang) {
        thanhTT.appendChild(taoHopLoiMangTim(trangThai.ketQuaTim.loiMang, true));
      }

      if (trangThai.thongBaoTaiKhayThanh && trangThai.thongBaoTaiKhayThanh.chu) {
        var tbThanh = trangThai.thongBaoTaiKhayThanh;
        var laLoiThanh = tbThanh.loai === 'alert';
        var hopTBThanh = tao('div', 'tl-thong-bao ' + (laLoiThanh ? 'tl-thong-bao-loi tl-canh-bao-thanh' : 'tl-thong-bao-ok tl-thong-bao-thanh'));
        hopTBThanh.setAttribute('role', laLoiThanh ? 'alert' : 'status');
        hopTBThanh.appendChild(tao('p', '', tbThanh.chu));
        if (laLoiThanh) {
          var nutThuTaiThanh = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
          nutThuTaiThanh.type = 'button';
          nutThuTaiThanh.disabled = trangThai.dangTaiKhay;
          nutThuTaiThanh.setAttribute('data-tl-focus', 'nut-tai-lai-khay-tim');
          nutThuTaiThanh.addEventListener('click', function () {
            taiKhay(true, { khoaFocus: 'nut-tai-lai-khay-tim', tuThanhThaoTac: true });
          });
          var hangTaiThanh = tao('div', 'tl-hang-nut-nho');
          hangTaiThanh.appendChild(nutThuTaiThanh);
          hopTBThanh.appendChild(hangTaiThanh);
        }
        thanhTT.appendChild(hopTBThanh);
      }

      var hangNutTT = tao('div', 'tl-thanh-thao-tac-nut');

      var nutDuyet = tao('button', 'nut nut-chinh tl-nut-cham',
        trangThai.dangDuyet ? 'Đang duyệt…' : ('Duyệt ' + soCoDapAn + ' câu vào Học')
      );
      nutDuyet.type = 'button';
      nutDuyet.disabled = trangThai.dangDuyet || soCoDapAn === 0;
      nutDuyet.setAttribute('data-tl-focus', 'nut-duyet-khay');
      nutDuyet.addEventListener('click', function () {
        chayDuyetKhay(idsSanSang);
      });

      var nutTim = tao('button', 'nut nut-phu tl-nut-cham', 'Tìm đáp án cho ' + soChuaCoDapAn + ' câu');
      nutTim.type = 'button';
      nutTim.disabled = khoaViecDai || soChuaCoDapAn === 0;
      nutTim.setAttribute('data-tl-focus', 'nut-tim-dap-an-khay');
      nutTim.addEventListener('click', function () {
        chayTimDapAn(idsChuaCoDapAn, 'nut-tim-dap-an-khay');
      });

      var nutBo = tao('button', 'nut nut-nguy tl-nut-cham', 'Bỏ ' + tongChon + ' câu');
      nutBo.type = 'button';
      nutBo.disabled = trangThai.hopThoaiBo.dangBo;
      nutBo.setAttribute('data-tl-focus', 'nut-bo-chon-khay');
      nutBo.addEventListener('click', function () {
        moHopThoaiBo(idsChon, 'nut-bo-chon-khay');
      });

      hangNutTT.appendChild(nutDuyet);
      hangNutTT.appendChild(nutTim);
      hangNutTT.appendChild(nutBo);

      thanhTT.appendChild(hangNutTT);

      var vungGhiChuTT = tao('div', 'tl-thanh-ghi-chu');
      if (soChuaCoDapAn > 0) {
        vungGhiChuTT.appendChild(tao('p', 'tl-ghi-chu tl-ghi-chu-thanh', soChuaCoDapAn + ' câu chưa có đáp án sẽ ở lại khay'));
      }
      if (soChonBiAn > 0) {
        vungGhiChuTT.appendChild(tao('p', 'tl-ghi-chu tl-ghi-chu-thanh tl-ghi-chu-an-loc', 'Đã chọn ' + tongChon + ' câu, trong đó ' + soChonBiAn + ' câu đang bị bộ lọc ẩn'));
      }
      vungGhiChuTT.appendChild(tao('p', 'tl-ghi-chu tl-ghi-chu-thanh', 'Tối đa 8 câu một lượt Gemini.'));
      thanhTT.appendChild(vungGhiChuTT);

      vung.appendChild(thanhTT);
    }
  }

  /* ===================== Vẽ toàn bộ khối ===================== */

  function veToanBo(khoaFocusUuTien, chiCapNhatNen) {
    var vung = taiLieu.getElementById('vungTaiLieu');
    if (!vung) return;
    phanTuGoc.vung = vung;

    if (!sanSangHien()) {
      vung.hidden = true;
      return;
    }

    var viTriTruoc = luuViTriFocus();
    vung.hidden = false;
    var gocEl = damBaoKhung();
    if (!gocEl) return;

    var K = layKhay();
    var daTaiKhay = !!(K && K.daTai());
    var tatCa = daTaiKhay ? layDanhSachKhay() : [];
    var tongKhay = tatCa.length;

    if (daTaiKhay) {
      gocEl.demHeader.textContent = tongKhay + ' câu chờ duyệt';
    } else if (trangThai.dangTaiKhay) {
      gocEl.demHeader.textContent = 'Đang tải khay…';
    } else if (trangThai.loiTaiKhay) {
      gocEl.demHeader.textContent = 'Chưa tải được khay';
    } else {
      gocEl.demHeader.textContent = '0 câu chờ duyệt';
    }

    gocEl.nutMoDong.textContent = trangThai.dangMo ? 'Thu gọn' : 'Mở';
    gocEl.nutMoDong.setAttribute('aria-expanded', trangThai.dangMo ? 'true' : 'false');
    gocEl.than.hidden = !trangThai.dangMo;

    gocEl.nutTabKhay.textContent = daTaiKhay ? ('Khay chờ (' + tongKhay + ')') : 'Khay chờ';
    var tab = trangThai.tabCon;
    var laKhay = tab === 'khay';
    var laThuVien = tab === 'thu-vien';
    var laTaiLen = tab === 'tai-len';
    if (!laKhay && !laThuVien && !laTaiLen) {
      laKhay = true;
      trangThai.tabCon = 'khay';
    }

    gocEl.nutTabKhay.setAttribute('aria-selected', laKhay ? 'true' : 'false');
    gocEl.nutTabKhay.classList.toggle('dang-chon', laKhay);
    gocEl.nutTabThuVien.setAttribute('aria-selected', laThuVien ? 'true' : 'false');
    gocEl.nutTabThuVien.classList.toggle('dang-chon', laThuVien);
    gocEl.nutTabTaiLen.setAttribute('aria-selected', laTaiLen ? 'true' : 'false');
    gocEl.nutTabTaiLen.classList.toggle('dang-chon', laTaiLen);

    gocEl.vungKhay.hidden = !laKhay;
    gocEl.vungThuVien.hidden = !laThuVien;
    gocEl.vungTaiLen.hidden = !laTaiLen;

    dangVeToanBo = true;
    try {
      if (trangThai.dangMo) {
        if (laKhay) {
          veKhayCho(!!chiCapNhatNen);
        } else if (laThuVien) {
          veThuVien();
        } else {
          if (!chiCapNhatNen && (trangThai.taiLen.canVeLai || !gocEl.vungTaiLen.childNodes.length)) {
            trangThai.taiLen.canVeLai = false;
            veTaiLen();
          } else if (!gocEl.vungTaiLen.childNodes.length) {
            trangThai.taiLen.canVeLai = false;
            veTaiLen();
          } else {
            capNhatNenTaiLen();
          }
        }
      }

      if (khoaFocusUuTien) {
        khoiPhucFocus(khoaFocusUuTien, viTriTruoc);
      } else if (viTriTruoc.khoa && (!taiLieu.activeElement || taiLieu.activeElement === taiLieu.body)) {
        khoiPhucFocus([viTriTruoc.khoa], viTriTruoc);
      }
      giuCuon(viTriTruoc.scrollY);
    } finally {
      dangVeToanBo = false;
    }

    if (!chiCapNhatNen && khoaFocusUuTien && laOInputTrongFormSua(taiLieu.activeElement)) {
      cuonOInputKhoiThanh(taiLieu.activeElement);
    }
  }

  /* ===================== Đặt lại khi đăng xuất ===================== */

  function xoaKhiDangXuat() {
    tatBoDemGiay();
    dongHopThoaiBo(false);
    dongXemAnhTaiLen();

    trangThai.phienDangNhap += 1;
    trangThai.daDangXuat = true;
    trangThai.daGoiTaiKhayLanDau = false;
    trangThai.dangMo = false;
    trangThai.tabCon = 'khay';
    trangThai.choChonTabTheoKhay = false;
    trangThai.thuVienCanTaiLai = false;

    trangThai.dangTaiKhay = false;
    trangThai.loiTaiKhay = null;
    trangThai.locMon = '';
    trangThai.locTrangThai = 'tat-ca';
    trangThai.soHienThi = SO_CAU_MOI_TRANG;
    trangThai.daChon = {};
    trangThai.moChiTiet = {};
    trangThai.moSoSanh = {};
    trangThai.banSua = {};
    trangThai.dangDuyet = false;
    trangThai.ketQuaDuyet = null;
    trangThai.dangTim = false;
    trangThai.timBatDauLuc = 0;
    trangThai.timDaXong = 0;
    trangThai.timTong = 0;
    trangThai.timCoTienDo = false;
    trangThai.ketQuaTim = null;
    trangThai.thongBaoKhay = null;
    trangThai.thongBaoTaiKhayThanh = null;
    trangThai.canhBaoSuaDo = '';

    trangThai.thuVien = null;
    trangThai.dangTaiThuVien = false;
    trangThai.loiThuVien = null;
    trangThai.thuMucDong = {};
    trangThai.monFileChon = {};
    trangThai.khoangTrangFile = {};
    trangThai.loiFile = {};
    trangThai.dangTachFileId = null;
    trangThai.tachBatDauLuc = 0;
    trangThai.tachBuoc = 'tach';
    trangThai.tachDonVi = 'dòng';
    trangThai.tachDongXong = 0;
    trangThai.tachTongDong = 0;
    trangThai.tachCoTienDo = false;
    trangThai.ketQuaFile = {};
    trangThai.ketQuaTaiKhayFile = {};

    trangThai.taiLen = {
      canVeLai: true,
      demUid: 0,
      mucChon: [],
      gopAnh: true,
      tenTaiLieuAnh: '',
      monId: '',
      cach: '02',
      chiLuu: false,
      thongBaoKeoTha: '',
      anhXemUid: null,
      anhXemUrl: null,
      anhXemLoi: '',
      dangChay: false,
      batDauLuc: 0,
      tienDo: null,
      loiTong: '',
      ketQuaDocs: [],
      dangTachDocId: null,
      tachDocBatDauLuc: 0,
      tachDocBuoc: 'tach',
      tachDocDonVi: 'dòng',
      tachDocDaXong: 0,
      tachDocTong: 0,
      tachDocCoTienDo: false,
      hoiTaiFileKhac: false,
      hoiGuiLuotMoi: false
    };

    var vung = taiLieu.getElementById('vungTaiLieu');
    if (vung) {
      vung.textContent = '';
      vung.hidden = true;
    }
    phanTuGoc.khung = null;
    phanTuGoc.oFileChon = null;
    phanTuGoc.oFileThuMuc = null;
  }

  /* ===================== Chia sẻ WebHocUI.moTaiLieu & Khởi tạo ===================== */

  if (goc.WebHocUI) {
    goc.WebHocUI.moTaiLieu = moTaiLieu;
  }

  function khoiTao() {
    if (trangThai.daGanDOM) return;
    trangThai.daGanDOM = true;

    if (goc.WebHocUI) {
      goc.WebHocUI.moTaiLieu = moTaiLieu;
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && trangThai.hopThoaiBo.dangMo && !trangThai.hopThoaiBo.dangBo) {
        dongHopThoaiBo(true);
      }
    });

    // Khi khối đang mở, thả file trượt ra ngoài vùng thả không được làm trình duyệt rời trang; không chặn kéo chữ
    goc.addEventListener('dragover', function (e) {
      if (!trangThai.dangMo || !sanSangHien()) return;
      if (!laKeoFile(e)) return;
      e.preventDefault();
    });
    goc.addEventListener('drop', function (e) {
      if (!trangThai.dangMo || !sanSangHien()) return;
      if (!laKeoFile(e)) return;
      e.preventDefault();
    });

    if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
      goc.WebHocDuLieu.on('cap-nhat', function () {
        var ungDung = taiLieu.getElementById('ungDung');
        if (!ungDung || !ungDung.hidden) {
          trangThai.daDangXuat = false;
        }
        taiKhayLanDauNeuCan();
        veToanBo(null, true);
      });

      goc.WebHocDuLieu.on('khay', function () {
        veToanBo(null, true);
      });

      goc.WebHocDuLieu.on('cau-dang-lam', function () {
        veToanBo(null, true);
      });
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'mon-hoc') {
          taiKhayLanDauNeuCan();
          veToanBo();
        }
      });

      goc.WebHocUI.on('dang-nhap', function () {
        trangThai.daDangXuat = false;
        veToanBo();
      });

      goc.WebHocUI.on('dang-xuat', function () {
        xoaKhiDangXuat();
      });
    }

    taiKhayLanDauNeuCan();
    veToanBo();
  }

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
