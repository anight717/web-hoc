/**
 * Web học — Giao diện thư viện 02 và khay chờ (T23, SPEC.md mục 3.3, 3.5, 10).
 * Chỉ gọi WebHocDuLieu (và WebHocDuLieu.khay) cùng tiện ích trong WebHocUI.
 */
(function (goc, taiLieu) {
  'use strict';

  var SO_CAU_MOI_TRANG = 30;
  var CHU_CAI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  var trangThai = {
    daGanDOM: false,
    daDangXuat: false,
    daGoiTaiKhayLanDau: false,
    dangMo: false,
    tabCon: 'khay', // 'khay' | 'thu-vien'
    choChonTabTheoKhay: false,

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
    loiFile: {},
    dangTachFileId: null,
    tachBatDauLuc: 0,
    tachDongXong: 0,
    tachTongDong: 0,
    tachCoTienDo: false,
    ketQuaFile: {},
    ketQuaTaiKhayFile: {}
  };

  var boDemGiay = null;
  var dangVeToanBo = false;
  var phanTuGoc = {
    vung: null,
    khung: null,
    demHeader: null,
    nutMoDong: null,
    than: null,
    nutTabKhay: null,
    nutTabThuVien: null,
    vungKhay: null,
    vungThuVien: null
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
    return !!(trangThai.dangTachFileId || trangThai.dangTim || (K && typeof K.dangChay === 'function' && K.dangChay()));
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
    if (b <= 0) return '';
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

  function nhanCachDoc(cachDoc) {
    if (cachDoc === 'soan-san') return { chu: 'File soạn sẵn, không tốn lượt Gemini', lop: 'tl-cach-soan-san' };
    if (cachDoc === 'tach') return { chu: 'Gemini tách câu', lop: 'tl-cach-tach' };
    return { chu: 'Web chưa đọc được loại này', lop: 'tl-cach-chua-doc' };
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
      if (oTach) oTach.textContent = 'Đang tách câu… Đã chờ ' + soGiayDaCho(trangThai.tachBatDauLuc) + ' giây';
    }
    if (trangThai.dangTim) {
      var oTim = phanTuGoc.vung.querySelector('[data-tl-dem-giay="tim"]');
      if (oTim) oTim.textContent = 'Đang tìm đáp án… Đã chờ ' + soGiayDaCho(trangThai.timBatDauLuc) + ' giây';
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
    thanhChuyen.setAttribute('aria-label', 'Chuyển giữa Khay chờ và Tài liệu trong kho 02');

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

    thanhChuyen.appendChild(tabKhay);
    thanhChuyen.appendChild(tabTV);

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

    than.appendChild(thanhChuyen);
    than.appendChild(vungKhay);
    than.appendChild(vungTV);

    khung.appendChild(dau);
    khung.appendChild(than);
    vung.appendChild(khung);

    phanTuGoc.khung = khung;
    phanTuGoc.demHeader = dem;
    phanTuGoc.nutMoDong = nutMo;
    phanTuGoc.than = than;
    phanTuGoc.nutTabKhay = tabKhay;
    phanTuGoc.nutTabThuVien = tabTV;
    phanTuGoc.vungKhay = vungKhay;
    phanTuGoc.vungThuVien = vungTV;
    return phanTuGoc;
  }

  /* ===================== Mở/đóng khối & nạp dữ liệu ===================== */

  function batTatKhoi() {
    if (!sanSangHien()) return;
    trangThai.dangMo = !trangThai.dangMo;
    if (trangThai.dangMo) {
      var K = layKhay();
      if (K && K.daTai()) {
        var coCau = layDanhSachKhay(trangThai.locMon || null).length > 0 || layDanhSachKhay().length > 0;
        trangThai.tabCon = coCau ? 'khay' : 'thu-vien';
        if (trangThai.tabCon === 'thu-vien' && !trangThai.thuVien && !trangThai.dangTaiThuVien) {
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
    trangThai.tabCon = tab === 'thu-vien' ? 'thu-vien' : 'khay';
    if (tuNguoiDung) trangThai.choChonTabTheoKhay = false;
    if (trangThai.tabCon === 'thu-vien' && !trangThai.thuVien && !trangThai.dangTaiThuVien) {
      taiThuVien(false);
    }
    veToanBo();
  }

  function taiKhay(tuNut, tuyChon) {
    var K = layKhay();
    if (!K || !sanSangHien() || trangThai.dangTaiKhay) return Promise.resolve();
    var tuFileId = tuyChon && tuyChon.tuFileId ? tuyChon.tuFileId : '';
    var khoaFocus = tuyChon && tuyChon.khoaFocus ? tuyChon.khoaFocus : '';
    if (tuNut) {
      trangThai.choChonTabTheoKhay = false;
    }
    trangThai.dangTaiKhay = true;
    trangThai.loiTaiKhay = null;
    if (tuFileId) {
      delete trangThai.ketQuaTaiKhayFile[tuFileId];
    }
    veToanBo();

    return K.tai().then(function () {
      trangThai.dangTaiKhay = false;
      trangThai.loiTaiKhay = null;
      if (trangThai.choChonTabTheoKhay) {
        trangThai.choChonTabTheoKhay = false;
        var soTheoLoc = layDanhSachKhay(trangThai.locMon || null).length;
        var soTong = layDanhSachKhay().length;
        var coCau = trangThai.locMon ? soTheoLoc > 0 : soTong > 0;
        trangThai.tabCon = coCau ? 'khay' : 'thu-vien';
        if (trangThai.dangMo && trangThai.tabCon === 'thu-vien' && !trangThai.thuVien && !trangThai.dangTaiThuVien) {
          taiThuVien(false);
        }
      }
      var soCauKhay = layDanhSachKhay().length;
      if (tuFileId) {
        trangThai.ketQuaTaiKhayFile[tuFileId] = {
          loai: 'status',
          chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu'
        };
        veToanBo([khoaFocus || ('nut-tai-lai-khay-file-' + tuFileId), 'nut-tach-' + tuFileId, 'nut-tai-lai-thu-vien']);
      } else {
        if (tuNut) {
          trangThai.thongBaoKhay = { loai: 'status', chu: 'Đã tải lại khay, hiện có ' + soCauKhay + ' câu' };
        }
        veToanBo(tuNut ? [khoaFocus || 'nut-tai-lai-khay', 'nut-tai-lai-khay', 'tab-khay', 'nut-mo-khoi'] : null);
      }
    }, function (loi) {
      trangThai.dangTaiKhay = false;
      var chuLoi = loiThongBao(loi, 'Chưa tải được khay chờ.');
      trangThai.loiTaiKhay = chuLoi;
      if (tuFileId) {
        trangThai.ketQuaTaiKhayFile[tuFileId] = {
          loai: 'alert',
          chu: chuLoi
        };
        veToanBo([khoaFocus || ('nut-tai-lai-khay-file-' + tuFileId), 'nut-tach-' + tuFileId, 'nut-tai-lai-thu-vien']);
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
    trangThai.dangTaiThuVien = true;
    trangThai.loiThuVien = null;
    veToanBo();

    return K.thuVien().then(function (kq) {
      trangThai.dangTaiThuVien = false;
      trangThai.loiThuVien = null;
      trangThai.thuVien = kq || { mucs: [], cat: false };
      veToanBo(tuNut ? ['nut-tai-lai-thu-vien', 'tab-thu-vien', 'nut-mo-khoi'] : null);
    }, function (loi) {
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
    trangThai.soHienThi = SO_CAU_MOI_TRANG;

    if (sanSangHien()) {
      var K = layKhay();
      if (K && K.daTai()) {
        var soCau = layDanhSachKhay(trangThai.locMon || null).length;
        trangThai.tabCon = soCau > 0 ? 'khay' : 'thu-vien';
        if (trangThai.tabCon === 'thu-vien' && !trangThai.thuVien && !trangThai.dangTaiThuVien) {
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

  function chayTachFile(fileId, monId, tuDong, khoaFocusNguon) {
    var K = layKhay();
    if (!K || dangChayViecDai()) return;
    if (!monId) {
      trangThai.loiFile[fileId] = 'Hãy chọn môn học trước khi tách câu.';
      veToanBo(['chon-mon-' + fileId]);
      return;
    }

    delete trangThai.loiFile[fileId];
    delete trangThai.ketQuaFile[fileId];
    delete trangThai.ketQuaTaiKhayFile[fileId];
    trangThai.dangTachFileId = fileId;
    trangThai.tachBatDauLuc = Date.now();
    trangThai.tachDongXong = 0;
    trangThai.tachTongDong = 0;
    trangThai.tachCoTienDo = false;
    batBoDemGiay();
    veToanBo();

    function tienDo(dongXong, tongDong) {
      trangThai.tachDongXong = dongXong;
      trangThai.tachTongDong = tongDong;
      trangThai.tachCoTienDo = true;
      var oTD = phanTuGoc.vung ? phanTuGoc.vung.querySelector('[data-tl-tien-do="tach"]') : null;
      if (oTD) {
        oTD.textContent = 'Đã đọc ' + dongXong + '/' + tongDong + ' dòng';
        oTD.hidden = false;
      }
    }

    var focusSau = [khoaFocusNguon, 'nut-tach-' + fileId, 'nut-tai-lai-thu-vien'];

    K.tachFile(fileId, monId, tienDo, tuDong || undefined).then(function (kq) {
      trangThai.dangTachFileId = null;
      tatBoDemGiay();
      trangThai.ketQuaFile[fileId] = {
        monId: monId,
        them: kq && typeof kq.them === 'number' ? kq.them : 0,
        boTrung: kq && typeof kq.boTrung === 'number' ? kq.boTrung : 0,
        loi: kq ? kq.loi : null,
        dongDo: kq ? kq.dongDo : null,
        loiTrucTiep: null
      };
      var uuTien = kq && kq.loi ? ['nut-lam-tiep-' + fileId].concat(focusSau)
        : (kq && kq.them > 0 ? ['nut-xem-khay-' + fileId].concat(focusSau) : focusSau);
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () { veToanBo(dangGoTrongOInput() ? null : uuTien); }, 0);
      }
    }, function (loi) {
      trangThai.dangTachFileId = null;
      tatBoDemGiay();
      trangThai.ketQuaFile[fileId] = {
        monId: monId,
        them: 0,
        boTrung: 0,
        loi: null,
        dongDo: null,
        loiTrucTiep: loi
      };
      var uuTien = loi && loi.ma === 'MAT_KET_NOI' ? ['nut-tai-lai-khay-file-' + fileId].concat(focusSau) : focusSau;
      veToanBo(dangGoTrongOInput() ? null : uuTien);
      if (K.dangChay()) {
        setTimeout(function () { veToanBo(dangGoTrongOInput() ? null : uuTien); }, 0);
      }
    });
  }

  function veKetQuaFile(m) {
    var kq = trangThai.ketQuaFile[m.id];
    if (!kq) return null;

    // Lỗi trực tiếp (reject)
    if (kq.loiTrucTiep) {
      var hopLoi = tao('div', 'tl-thong-bao tl-thong-bao-loi');
      hopLoi.setAttribute('role', 'alert');
      if (kq.loiTrucTiep.ma === 'MAT_KET_NOI') {
        hopLoi.appendChild(tao('p', '',
          'Mất kết nối hoặc chờ quá 2 phút. Máy chủ có thể vẫn đang làm. Chờ khoảng 1 phút rồi bấm Tải lại khay trước khi tách lại.'
        ));
        var nutTai = tao('button', 'nut nut-phu tl-nut-cham', trangThai.dangTaiKhay ? 'Đang tải…' : 'Tải lại khay');
        nutTai.type = 'button';
        nutTai.disabled = trangThai.dangTaiKhay;
        nutTai.setAttribute('data-tl-focus', 'nut-tai-lai-khay-file-' + m.id);
        nutTai.addEventListener('click', function () {
          taiKhay(true, { tuFileId: m.id, khoaFocus: 'nut-tai-lai-khay-file-' + m.id });
        });
        var hangNutLoi = tao('div', 'tl-hang-nut-nho');
        hangNutLoi.appendChild(nutTai);
        hopLoi.appendChild(hangNutLoi);
      } else {
        hopLoi.appendChild(tao('p', '', loiThongBao(kq.loiTrucTiep, 'Không tách được file này.')));
      }
      return hopLoi;
    }

    // Lỗi giữa chừng (multi-chunk, đã có phần vào khay)
    if (kq.loi) {
      var hopDo = tao('div', 'tl-thong-bao tl-thong-bao-canh-bao');
      hopDo.setAttribute('role', 'alert');
      var chuDaThem = 'Đã thêm ' + kq.them + ' câu vào khay' + (kq.boTrung > 0 ? ', bỏ ' + kq.boTrung + ' câu đã có' : '') + '.';
      hopDo.appendChild(tao('p', '', chuDaThem + ' Lỗi giữa chừng: ' + loiThongBao(kq.loi, 'Không đọc tiếp được.')));
      var hangDo = tao('div', 'tl-hang-nut-nho');
      var nutTiep = tao('button', 'nut nut-chinh tl-nut-cham', 'Làm tiếp');
      nutTiep.type = 'button';
      nutTiep.disabled = dangChayViecDai();
      nutTiep.setAttribute('data-tl-focus', 'nut-lam-tiep-' + m.id);
      nutTiep.addEventListener('click', function () {
        chayTachFile(m.id, kq.monId, kq.dongDo, 'nut-lam-tiep-' + m.id);
      });
      hangDo.appendChild(nutTiep);
      if (kq.them > 0) {
        var nutXemDo = tao('button', 'nut nut-phu tl-nut-cham', 'Xem khay');
        nutXemDo.type = 'button';
        nutXemDo.addEventListener('click', function () {
          trangThai.locMon = kq.monId || '';
          trangThai.soHienThi = SO_CAU_MOI_TRANG;
          chuyenTabCon('khay', true);
        });
        hangDo.appendChild(nutXemDo);
      }
      hopDo.appendChild(hangDo);
      return hopDo;
    }

    // Thành công trọn vẹn
    var hopOk = tao('div', 'tl-thong-bao tl-thong-bao-ok');
    hopOk.setAttribute('role', 'status');
    if (kq.them > 0) {
      var cauTB = 'Đã thêm ' + kq.them + ' câu vào khay' + (kq.boTrung > 0 ? ', bỏ ' + kq.boTrung + ' câu đã có' : '') + '.';
      hopOk.appendChild(tao('p', '', cauTB));
      var hangOk = tao('div', 'tl-hang-nut-nho');
      var nutXem = tao('button', 'nut nut-chinh tl-nut-cham', 'Xem khay');
      nutXem.type = 'button';
      nutXem.setAttribute('data-tl-focus', 'nut-xem-khay-' + m.id);
      nutXem.addEventListener('click', function () {
        trangThai.locMon = kq.monId || '';
        trangThai.soHienThi = SO_CAU_MOI_TRANG;
        chuyenTabCon('khay', true);
      });
      hangOk.appendChild(nutXem);
      hopOk.appendChild(hangOk);
    } else if (kq.boTrung > 0) {
      hopOk.appendChild(tao('p', '', 'Không có câu mới, ' + kq.boTrung + ' câu đã có.'));
    } else {
      hopOk.appendChild(tao('p', '', 'Không tìm thấy câu hỏi trong file. File bài giảng vẫn được dùng để tìm đáp án.'));
    }
    return hopOk;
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
          var cach = nhanCachDoc(m.cachDoc);
          phu.appendChild(tao('span', 'tl-chip ' + cach.lop, cach.chu));
          if (soDaNhap > 0) phu.appendChild(tao('span', 'tl-chip tl-chip-ok', 'Đã nhập ' + soDaNhap + ' câu'));
          if (soTrongKhay > 0) phu.appendChild(tao('span', 'tl-chip tl-chip-canh-bao', soTrongKhay + ' câu trong khay'));
          thongTin.appendChild(phu);

          theFile.appendChild(thongTin);

          if (m.cachDoc !== 'chua-doc') {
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
            nutTach.disabled = !coMon || khoaNutDai;
            nutTach.setAttribute('data-tl-focus', 'nut-tach-' + m.id);
            nutTach.addEventListener('click', function () {
              chayTachFile(m.id, selectMon.value, 0, 'nut-tach-' + m.id);
            });

            hanhDong.appendChild(selectMon);
            hanhDong.appendChild(nutTach);
            theFile.appendChild(hanhDong);
          }

          if (trangThai.loiFile[m.id]) {
            var loiChon = tao('div', 'tl-thong-bao tl-thong-bao-loi', trangThai.loiFile[m.id]);
            loiChon.setAttribute('role', 'alert');
            loiChon.setAttribute('data-tl-loi-file', m.id);
            theFile.appendChild(loiChon);
          }

          if (trangThai.dangTachFileId === m.id) {
            var dangTachBox = tao('div', 'tl-thong-bao tl-thong-bao-chay');
            dangTachBox.setAttribute('role', 'status');
            var dongGiay = tao('p', 'tl-chu-dam', 'Đang tách câu… Đã chờ ' + soGiayDaCho(trangThai.tachBatDauLuc) + ' giây');
            dongGiay.setAttribute('data-tl-dem-giay', 'tach');
            dangTachBox.appendChild(dongGiay);
            var dongTienDo = tao('p', '', trangThai.tachCoTienDo ? ('Đã đọc ' + trangThai.tachDongXong + '/' + trangThai.tachTongDong + ' dòng') : '');
            dongTienDo.setAttribute('data-tl-tien-do', 'tach');
            dongTienDo.hidden = !trangThai.tachCoTienDo;
            dangTachBox.appendChild(dongTienDo);
            dangTachBox.appendChild(tao('p', 'tl-ghi-chu', 'Thường mất dưới nửa phút, lúc Gemini bận có thể hơn 2 phút.'));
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
      p.textContent = 'Bỏ ' + n + ' câu khỏi khay? Câu trong Học không bị ảnh hưởng. Tách lại file thì có lại.';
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
    trangThai.canhBaoSuaDo = '';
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
    trangThai.canhBaoSuaDo = '';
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
    hopDangTim.setAttribute('role', 'status');
    var dongGiay = tao('p', 'tl-chu-dam', 'Đang tìm đáp án… Đã chờ ' + soGiayDaCho(trangThai.timBatDauLuc) + ' giây');
    dongGiay.setAttribute('data-tl-dem-giay', 'tim');
    hopDangTim.appendChild(dongGiay);
    var dongTD = tao('p', '', trangThai.timCoTienDo ? ('Đã xử lý ' + trangThai.timDaXong + '/' + trangThai.timTong + ' câu') : '');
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
      nutTL.addEventListener('click', function () { taiKhay(true, { khoaFocus: 'nut-tai-lai-khay-tim' }); });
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

    if (trangThai.loiTaiKhay) {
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
        veToanBo(['nut-chon-san-sang']);
      });

      var nutBoChon = tao('button', 'nut nut-phu tl-nut-cham', 'Bỏ chọn');
      nutBoChon.type = 'button';
      nutBoChon.disabled = dsDaChon.length === 0;
      nutBoChon.setAttribute('data-tl-focus', 'nut-bo-chon-het');
      nutBoChon.addEventListener('click', function () {
        trangThai.daChon = {};
        trangThai.canhBaoSuaDo = '';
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
        ? 'Khay chờ đang trống. Mở mục Tài liệu trong kho 02 để tách câu hỏi từ tài liệu.'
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
    var laKhay = trangThai.tabCon !== 'thu-vien';
    gocEl.nutTabKhay.setAttribute('aria-selected', laKhay ? 'true' : 'false');
    gocEl.nutTabKhay.classList.toggle('dang-chon', laKhay);
    gocEl.nutTabThuVien.setAttribute('aria-selected', laKhay ? 'false' : 'true');
    gocEl.nutTabThuVien.classList.toggle('dang-chon', !laKhay);

    gocEl.vungKhay.hidden = !laKhay;
    gocEl.vungThuVien.hidden = laKhay;

    dangVeToanBo = true;
    try {
      if (trangThai.dangMo) {
        if (laKhay) veKhayCho(!!chiCapNhatNen);
        else veThuVien();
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

    trangThai.daDangXuat = true;
    trangThai.daGoiTaiKhayLanDau = false;
    trangThai.dangMo = false;
    trangThai.tabCon = 'khay';
    trangThai.choChonTabTheoKhay = false;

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
    trangThai.canhBaoSuaDo = '';

    trangThai.thuVien = null;
    trangThai.dangTaiThuVien = false;
    trangThai.loiThuVien = null;
    trangThai.thuMucDong = {};
    trangThai.monFileChon = {};
    trangThai.loiFile = {};
    trangThai.dangTachFileId = null;
    trangThai.tachBatDauLuc = 0;
    trangThai.tachDongXong = 0;
    trangThai.tachTongDong = 0;
    trangThai.tachCoTienDo = false;
    trangThai.ketQuaFile = {};
    trangThai.ketQuaTaiKhayFile = {};

    var vung = taiLieu.getElementById('vungTaiLieu');
    if (vung) {
      vung.textContent = '';
      vung.hidden = true;
    }
    phanTuGoc.khung = null;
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
