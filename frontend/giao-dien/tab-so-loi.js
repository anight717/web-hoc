/**
 * Web học — Tab Sổ lỗi (T17; SPEC.md mục 3.1 soLoi, 4.10, 10.1, 10.3).
 * Mọi đọc/ghi và mọi luật Sổ lỗi đi qua WebHocDuLieu và bộ điều khiển Làm lại.
 * Chỉ gán chữ qua textContent, giữ ngắt dòng, dùng hộp xác nhận trong trang,
 * không lưu tạm trình duyệt, không tự tính màu, ngày làm lại, đóng lỗi hay thứ tự lỗi.
 */
(function (goc, taiLieu) {
  'use strict';

  var NHAN_LOAI_LOI = {
    'sai-ban-chat': 'Sai bản chất',
    'quen': 'Quên',
    'nham-lan': 'Nhầm lẫn',
    'thieu-y': 'Thiếu ý'
  };

  var NHAN_DONG_BOI = {
    'on': 'Ôn lại đạt Xanh',
    'lam-lai': 'Làm lại đạt Xanh',
    'hai-ben': 'Hai bên chấm lại đạt Xanh'
  };

  var NHAN_NGUOI_CHAM = {
    'gemini': 'Gemini chấm',
    'gemini-nhanh': 'Gemini chấm nhanh',
    'claude': 'Claude chấm',
    'hai-ben': 'Hai bên chấm',
    'tu-cham': 'Tự chấm'
  };

  var MOC_TU_CHAM = [0, 25, 50, 70, 85, 100];

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    monDangChonId: null,     // null = "Tất cả môn"
    monTuUICuoi: undefined,  // theo dõi thay đổi từ WebHocUI.monDangChon
    moDaDong: false,         // mục "Đã đóng" mặc định thu gọn
    lamLai: null,            // trạng thái màn Làm lại (chỉ giữ trong bộ nhớ, không lưu tạm)

    hopThoaiXacNhan: {
      dangMo: false,
      dangXuLy: false,
      onXacNhan: null,
      phanTuTruoc: null
    }
  };

  /* ===================== Tiện ích DOM & định dạng ===================== */

  function tao(the, lop, noiDung) {
    var el = taiLieu.createElement(the);
    if (lop) el.className = lop;
    if (noiDung !== undefined && noiDung !== null) el.textContent = String(noiDung);
    return el;
  }

  function taoSvg(duongDan, lop) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = taiLieu.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', lop ? 'bieu-tuong ' + lop : 'bieu-tuong');
    duongDan.forEach(function (d) {
      var p = taiLieu.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  function dinhDangNgay(chuoiNgay) {
    if (!chuoiNgay) return '';
    var p = String(chuoiNgay).split('-');
    if (p.length !== 3) return String(chuoiNgay);
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function laUrlAnToan(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
  }

  function thongTinMau(mau) {
    if (mau === 'xanh') return { chu: 'Xanh', lop: 'mau-xanh', ma: 'xanh' };
    if (mau === 'vang') return { chu: 'Vàng', lop: 'mau-vang', ma: 'vang' };
    if (mau === 'do') return { chu: 'Đỏ', lop: 'mau-do', ma: 'do' };
    return { chu: 'Mới', lop: 'mau-moi', ma: 'moi' };
  }

  function nhanLoaiLoi(ma) {
    return ma && NHAN_LOAI_LOI[ma] ? NHAN_LOAI_LOI[ma] : '';
  }

  function nhanDongBoi(ma) {
    return ma && NHAN_DONG_BOI[ma] ? NHAN_DONG_BOI[ma] : 'Đã đóng';
  }

  function nhanNguoiCham(ma) {
    if (!ma) return '';
    return NHAN_NGUOI_CHAM[ma] || 'Chấm điểm';
  }

  function giaiThichLoi(loi) {
    if (!loi) return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
    if (loi.ma === 'XUNG_DOT') {
      return 'Dữ liệu trên máy chủ vừa thay đổi từ nơi khác. Đã tải lại bản mới nhất — vui lòng thử lại.';
    }
    if (loi.ma === 'SAI_MA') {
      return 'Mã bí mật không khớp với máy chủ. Hãy bấm "Đăng xuất mã" ở góc trên để nhập lại.';
    }
    if (loi.ma === 'CHUA_CAU_HINH') {
      return 'Chưa cấu hình địa chỉ máy chủ trong config.js.';
    }
    if (loi.ma === 'KHONG_KHOA') {
      return 'Máy chủ đang bận ghi dữ liệu khác. Vui lòng đợi vài giây rồi thử lại.';
    }
    if (loi.ma === 'MAT_KET_NOI') {
      return 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';
    }
    return loi.thongBao || loi.message || 'Có lỗi xảy ra. Vui lòng thử lại.';
  }

  function thongBao(noiDung, loai) {
    if (goc.WebHocUI && typeof goc.WebHocUI.thongBao === 'function') {
      goc.WebHocUI.thongBao(noiDung, loai);
    }
  }

  function vungTab() {
    if (goc.WebHocUI && typeof goc.WebHocUI.vungTab === 'function') {
      return goc.WebHocUI.vungTab('so-loi');
    }
    return taiLieu.querySelector('[data-vung-tab="so-loi"]');
  }

  function chuyenSangGocHoi() {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab('goc-hoi');
    }
  }

  function veTabGiuConTro() {
    var o = taiLieu.getElementById('oTraLoiLamLai');
    var dangFocus = !!(o && taiLieu.activeElement === o);
    var dau = dangFocus ? o.selectionStart : null;
    var cuoi = dangFocus ? o.selectionEnd : null;
    veTab(true);
    if (dangFocus) {
      var oMoi = taiLieu.getElementById('oTraLoiLamLai');
      if (oMoi) {
        oMoi.focus();
        try { oMoi.setSelectionRange(dau, cuoi); } catch (e) { /* bỏ qua */ }
      }
    }
  }

  function xuLyHoiViSaoSai() {
    var L = trangThai.lamLai;
    if (!L || !goc.WebHocGocHoi) return;
    L.loiViSaoSai = '';
    try {
      var maCau = L.maCauDangLam || null;
      var kq = goc.WebHocGocHoi.hoiViSaoSai(maCau);
      L.viSaoSaiId = kq && kq.id ? kq.id : null;
      veTab(true);
    } catch (e) {
      L.loiViSaoSai = giaiThichLoi(e);
      thongBao(L.loiViSaoSai, 'loi');
      veTab(true);
    }
  }

  function timTinViSaoSai(id) {
    if (!id || !goc.WebHocGocHoi || typeof goc.WebHocGocHoi.tin !== 'function') return null;
    var ds = goc.WebHocGocHoi.tin();
    for (var i = 0; i < ds.length; i += 1) {
      if (ds[i].id === id) return ds[i];
    }
    return null;
  }

  function taoNutViSaoSai(L) {
    if (!goc.WebHocGocHoi || typeof goc.WebHocGocHoi.coTheHoiViSaoSai !== 'function') return null;
    var maCau = L && L.maCauDangLam ? L.maCauDangLam : null;
    if (!goc.WebHocGocHoi.coTheHoiViSaoSai(maCau) || L.viSaoSaiId) return null;
    var boc = tao('div', 'gh-boc-vi-sao-sai');
    var nut = tao('button', 'nut nut-phu nut-nho', 'Chưa hiểu vì sao sai');
    nut.type = 'button';
    nut.addEventListener('click', xuLyHoiViSaoSai);
    boc.appendChild(nut);
    boc.appendChild(tao('span', 'gh-ghi-chu-vi-sao', 'Hai bên bàn, tốn một lần bàn'));
    return boc;
  }

  function dongBoMonDangChon(dsMon) {
    var tonTai = {};
    dsMon.forEach(function (m) { tonTai[m.id] = true; });

    var monUI = goc.WebHocUI ? (goc.WebHocUI.monDangChon || null) : null;
    if (monUI !== trangThai.monTuUICuoi) {
      trangThai.monTuUICuoi = monUI;
      if (monUI && tonTai[monUI]) {
        trangThai.monDangChonId = monUI;
      }
    }

    if (trangThai.monDangChonId && !tonTai[trangThai.monDangChonId]) {
      trangThai.monDangChonId = null;
    }
  }

  /* ===================== Hộp thoại xác nhận trong trang ===================== */

  function damBaoHopThoaiXacNhan() {
    var nen = taiLieu.getElementById('hopThoaiXacNhanSoLoi');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiXacNhanSoLoi';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeXacNhanSoLoi');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Xác nhận');
    tieuDe.id = 'tieuDeXacNhanSoLoi';

    var noiDung = tao('div', 'hop-thoai-noi-dung');
    var moTa = tao('p');
    moTa.id = 'moTaXacNhanSoLoi';
    noiDung.appendChild(moTa);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyXacNhanSoLoi';

    var nutOK = tao('button', 'nut nut-nguy', 'Xác nhận');
    nutOK.type = 'button';
    nutOK.id = 'nutDongYXacNhanSoLoi';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutOK);

    hop.appendChild(tieuDe);
    hop.appendChild(noiDung);
    hop.appendChild(hangNut);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    nutHuy.addEventListener('click', function () {
      if (!trangThai.hopThoaiXacNhan.dangXuLy) dongHopThoaiXacNhan();
    });
    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiXacNhan.dangXuLy) dongHopThoaiXacNhan();
    });
    nutOK.addEventListener('click', function () {
      var ht = trangThai.hopThoaiXacNhan;
      if (ht.dangXuLy || typeof ht.onXacNhan !== 'function') return;
      var ham = ht.onXacNhan;
      dongHopThoaiXacNhan();
      ham();
    });

    return nen;
  }

  function moHopThoaiXacNhan(tuyChon) {
    var nen = damBaoHopThoaiXacNhan();
    var ht = trangThai.hopThoaiXacNhan;
    ht.dangMo = true;
    ht.dangXuLy = false;
    ht.onXacNhan = tuyChon.onXacNhan || null;
    ht.phanTuTruoc = taiLieu.activeElement;

    var tieuDe = taiLieu.getElementById('tieuDeXacNhanSoLoi');
    var moTa = taiLieu.getElementById('moTaXacNhanSoLoi');
    var nutHuy = taiLieu.getElementById('nutHuyXacNhanSoLoi');
    var nutOK = taiLieu.getElementById('nutDongYXacNhanSoLoi');

    if (tieuDe) tieuDe.textContent = tuyChon.tieuDe || 'Xác nhận';
    if (moTa) moTa.textContent = tuyChon.noiDung || '';
    if (nutHuy) {
      nutHuy.textContent = tuyChon.chuHuy || 'Hủy';
      nutHuy.disabled = false;
    }
    if (nutOK) {
      nutOK.textContent = tuyChon.chuXacNhan || 'Xác nhận';
      nutOK.className = 'nut ' + (tuyChon.loaiNut || 'nut-nguy');
      nutOK.disabled = false;
    }

    nen.hidden = false;
    if (nutHuy) {
      setTimeout(function () { nutHuy.focus(); }, 20);
    }
  }

  function dongHopThoaiXacNhan() {
    var nen = taiLieu.getElementById('hopThoaiXacNhanSoLoi');
    var ht = trangThai.hopThoaiXacNhan;
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    ht.dangMo = false;
    ht.dangXuLy = false;
    ht.onXacNhan = null;
    if (ht.phanTuTruoc && typeof ht.phanTuTruoc.focus === 'function') {
      ht.phanTuTruoc.focus();
    }
    ht.phanTuTruoc = null;
  }

  /* ===================== 1. Chọn môn & Thống kê số đếm ===================== */

  function vePhanChonMonVaDem(dsMon, dem) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Lọc môn và tổng quan sổ lỗi');

    var thanhLoc = tao('div', 'sl-thanh-loc-mon');
    thanhLoc.setAttribute('role', 'tablist');
    thanhLoc.setAttribute('aria-label', 'Chọn môn trong Sổ lỗi');

    var tongTatCa = goc.WebHocDuLieu.demLoi();
    var chonTatCa = trangThai.monDangChonId === null;
    var nutTatCa = tao('button', 'sl-chip-mon' + (chonTatCa ? ' dang-chon' : ''));
    nutTatCa.type = 'button';
    nutTatCa.setAttribute('role', 'tab');
    nutTatCa.setAttribute('aria-selected', chonTatCa ? 'true' : 'false');
    nutTatCa.appendChild(tao('span', 'sl-chip-ten', 'Tất cả môn'));
    nutTatCa.appendChild(tao('span', 'sl-chip-so', String(tongTatCa.dangMo)));
    nutTatCa.addEventListener('click', function () {
      if (trangThai.monDangChonId === null) return;
      trangThai.monDangChonId = null;
      veTab(false);
    });
    thanhLoc.appendChild(nutTatCa);

    dsMon.forEach(function (mon) {
      var demMon = goc.WebHocDuLieu.demLoi(mon.id);
      var dangChon = trangThai.monDangChonId === mon.id;
      var nut = tao('button', 'sl-chip-mon' + (dangChon ? ' dang-chon' : ''));
      nut.type = 'button';
      nut.setAttribute('role', 'tab');
      nut.setAttribute('aria-selected', dangChon ? 'true' : 'false');
      nut.appendChild(tao('span', 'sl-chip-ten', mon.ten));
      nut.appendChild(tao('span', 'sl-chip-so', String(demMon.dangMo)));
      nut.addEventListener('click', function () {
        trangThai.monDangChonId = mon.id;
        trangThai.monTuUICuoi = mon.id;
        if (goc.WebHocUI) goc.WebHocUI.monDangChon = mon.id;
        veTab(false);
      });
      thanhLoc.appendChild(nut);
    });

    phan.appendChild(thanhLoc);

    // 4 thẻ đếm từ demLoi: đang mở, cần làm lại, chắc mà sai, đã đóng
    var luoiDem = tao('div', 'sl-luoi-dem');

    var oMo = tao('div', 'the sl-o-dem');
    oMo.appendChild(tao('span', 'nhan-chi-so', 'Đang mở'));
    oMo.appendChild(tao('strong', 'sl-so-dem', String(dem.dangMo)));

    var oCan = tao('div', 'the sl-o-dem' + (dem.canLamLai > 0 ? ' noi-bat-vang' : ''));
    oCan.appendChild(tao('span', 'nhan-chi-so', 'Cần làm lại'));
    oCan.appendChild(tao('strong', 'sl-so-dem', String(dem.canLamLai)));

    var oUuTien = tao('div', 'the sl-o-dem' + (dem.uuTien > 0 ? ' noi-bat-do' : ''));
    oUuTien.appendChild(tao('span', 'nhan-chi-so', 'Chắc mà sai'));
    oUuTien.appendChild(tao('strong', 'sl-so-dem', String(dem.uuTien)));

    var oDong = tao('div', 'the sl-o-dem' + (dem.daDong > 0 ? ' noi-bat-xanh' : ''));
    oDong.appendChild(tao('span', 'nhan-chi-so', 'Đã đóng'));
    oDong.appendChild(tao('strong', 'sl-so-dem', String(dem.daDong)));

    luoiDem.appendChild(oMo);
    luoiDem.appendChild(oCan);
    luoiDem.appendChild(oUuTien);
    luoiDem.appendChild(oDong);

    phan.appendChild(luoiDem);
    return phan;
  }

  /* ===================== 2. Mục "Đang mở" ===================== */

  function veKhoiThuGon(tieuDe, lopThem, taoNoiDung) {
    var det = tao('details', 'sl-thu-gon' + (lopThem ? ' ' + lopThem : ''));
    var sum = tao('summary', 'sl-thu-gon-dau');
    sum.appendChild(tao('span', 'sl-thu-gon-tieu-de', tieuDe));
    det.appendChild(sum);
    var than = tao('div', 'sl-thu-gon-than');
    taoNoiDung(than);
    det.appendChild(than);
    return det;
  }

  function veThongTinHoiLai(than, hl) {
    var hang = tao('div', 'sl-hang-nhan-nho');
    var kieuChu = hl.kieu === 'cap1' ? 'Câu Cấp 1' : 'Hỏi lại cuối phần';
    hang.appendChild(tao('span', 'sl-nhan-phu', kieuChu));
    if (hl.mau) {
      var m = thongTinMau(hl.mau);
      hang.appendChild(tao('span', 'nhan-mau ' + m.lop, m.chu));
    }
    if (hl.phanTram !== null && hl.phanTram !== undefined) {
      hang.appendChild(tao('span', 'sl-nhan-phu', hl.phanTram + '%'));
    }
    than.appendChild(hang);

    if (hl.cauHoi) {
      var khoiCH = tao('div', 'sl-khoi-chi-tiet-nho');
      khoiCH.appendChild(tao('span', 'sl-nhan-khoi', 'Câu hỏi'));
      khoiCH.appendChild(tao('p', 'sl-chu-giu-dong', hl.cauHoi));
      than.appendChild(khoiCH);
    }
    if (hl.traLoi) {
      var khoiTL = tao('div', 'sl-khoi-chi-tiet-nho');
      khoiTL.appendChild(tao('span', 'sl-nhan-khoi', 'Câu trả lời'));
      khoiTL.appendChild(tao('p', 'sl-chu-giu-dong', hl.traLoi));
      than.appendChild(khoiTL);
    }
  }

  function veTheLoiDangMo(loi) {
    var the = tao('article', 'the sl-the-loi' + (loi.uuTien ? ' uu-tien' : '') + (loi.canLamLai ? ' can-lam-lai' : ''));

    // Hàng đầu: các nhãn + nút Làm lại
    var dauThe = tao('div', 'sl-the-dau');

    var nhomNhan = tao('div', 'sl-hang-nhan');
    nhomNhan.appendChild(tao('span', 'sl-nhan-mon', loi.tenMon || loi.monId || 'Không rõ môn'));

    if (loi.uuTien) {
      nhomNhan.appendChild(tao('span', 'sl-nhan-uu-tien', 'Chắc mà sai'));
    }

    var chuLoai = nhanLoaiLoi(loi.loaiLoi);
    if (chuLoai) {
      nhomNhan.appendChild(tao('span', 'sl-nhan-loai-loi loai-' + loi.loaiLoi, chuLoai));
    }

    if (loi.canLamLai) {
      nhomNhan.appendChild(tao('span', 'sl-nhan-can-lam-lai', 'Cần làm lại'));
    } else if (loi.ngayLamLai) {
      nhomNhan.appendChild(tao('span', 'sl-nhan-ngay-lam-lai', 'Làm lại từ ' + dinhDangNgay(loi.ngayLamLai)));
    }

    if (loi.soLanSai > 1) {
      nhomNhan.appendChild(tao('span', 'sl-nhan-so-lan', 'Sai ' + loi.soLanSai + ' lần'));
    }

    var nhomNut = tao('div', 'sl-the-hanh-dong');
    var nutLamLai = tao('button', 'nut ' + (loi.coMuc ? 'nut-chinh' : 'nut-phu') + ' nut-nho', 'Làm lại');
    nutLamLai.type = 'button';
    if (!loi.coMuc) {
      nutLamLai.disabled = true;
      nutLamLai.setAttribute('aria-label', 'Làm lại — Mục ôn không còn');
      nhomNut.appendChild(nutLamLai);
      nhomNut.appendChild(tao('span', 'sl-ghi-chu-mat-muc', 'Mục ôn không còn'));
    } else {
      nutLamLai.addEventListener('click', function () {
        moManLamLai(loi.id);
      });
      nhomNut.appendChild(nutLamLai);
    }

    dauThe.appendChild(nhomNhan);
    dauThe.appendChild(nhomNut);
    the.appendChild(dauThe);

    // Tiêu đề mục lỗi
    the.appendChild(tao('h4', 'sl-tieu-de-loi', loi.tieuDe || loi.cauHoi || '(Chưa có tiêu đề)'));

    // Sai gì (trống thì không hiện)
    var saiGi = String(loi.saiGi || '').trim();
    if (saiGi) {
      var khoiSai = tao('div', 'sl-hop-sai-gi');
      khoiSai.appendChild(tao('span', 'sl-nhan-khoi', 'Sai gì'));
      khoiSai.appendChild(tao('p', 'sl-chu-giu-dong sl-chu-sai-gi', saiGi));
      the.appendChild(khoiSai);
    }

    // Câu đã hỏi & câu trả lời
    var luoiNoiDung = tao('div', 'sl-luoi-hoi-dap');

    var oCauHoi = tao('div', 'sl-o-hoi-dap');
    oCauHoi.appendChild(tao('span', 'sl-nhan-khoi', 'Câu đã hỏi'));
    oCauHoi.appendChild(tao('p', 'sl-chu-giu-dong', loi.cauHoi || '(Không ghi lại câu hỏi)'));

    var oTraLoi = tao('div', 'sl-o-hoi-dap');
    oTraLoi.appendChild(tao('span', 'sl-nhan-khoi', 'Câu trả lời'));
    var chuTL = loi.traLoi !== null && loi.traLoi !== undefined && String(loi.traLoi).trim() !== ''
      ? String(loi.traLoi)
      : '(Không có câu trả lời)';
    oTraLoi.appendChild(tao('p', 'sl-chu-giu-dong' + (chuTL === '(Không có câu trả lời)' ? ' chu-mo' : ''), chuTL));

    luoiNoiDung.appendChild(oCauHoi);
    luoiNoiDung.appendChild(oTraLoi);
    the.appendChild(luoiNoiDung);

    // Các khung thu gọn (mặc định đóng)
    var nhomThuGon = tao('div', 'sl-nhom-thu-gon');

    // Cách đúng — mặc định đóng
    nhomThuGon.appendChild(veKhoiThuGon('Xem cách đúng', 'sl-thu-gon-cach-dung', function (than) {
      var cachDung = String(loi.cachDung || '').trim();
      than.appendChild(tao('p', 'sl-chu-giu-dong' + (!cachDung ? ' chu-mo' : ''), cachDung || '(Chưa có đáp án gốc)'));
    }));

    // Các lần sai thêm (khi soLanSai > 1 và có lanSai)
    if (loi.soLanSai > 1 && Array.isArray(loi.lanSai) && loi.lanSai.length > 0) {
      nhomThuGon.appendChild(veKhoiThuGon('Xem các lần sai thêm (' + loi.lanSai.length + ')', '', function (than) {
        var ds = tao('ul', 'sl-ds-lich-su');
        loi.lanSai.forEach(function (ls, idx) {
          var li = tao('li', 'sl-dong-lich-su');
          var dau = tao('div', 'sl-hang-nhan-nho');
          dau.appendChild(tao('strong', 'sl-thu-tu-ls', 'Lần sai #' + (idx + 2)));
          if (ls.ngay) dau.appendChild(tao('span', 'sl-ngay-ls', dinhDangNgay(ls.ngay)));
          if (ls.mau) {
            var m = thongTinMau(ls.mau);
            dau.appendChild(tao('span', 'nhan-mau ' + m.lop, m.chu));
          }
          var ll = nhanLoaiLoi(ls.loaiLoi);
          if (ll) dau.appendChild(tao('span', 'sl-nhan-loai-loi loai-' + ls.loaiLoi, ll));
          li.appendChild(dau);

          if (ls.saiGi && String(ls.saiGi).trim()) {
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-sai-gi', 'Sai gì: ' + ls.saiGi));
          }
          if (ls.cauHoi) {
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-dong', 'Câu hỏi: ' + ls.cauHoi));
          }
          if (ls.traLoi !== null && ls.traLoi !== undefined && String(ls.traLoi).trim() !== '') {
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-dong', 'Trả lời: ' + ls.traLoi));
          }
          if (ls.hoiLai) {
            var hlMau = ls.hoiLai.mau ? thongTinMau(ls.hoiLai.mau).chu : '';
            var hlKieu = ls.hoiLai.kieu === 'cap1' ? 'Câu Cấp 1' : 'Hỏi lại';
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-phu',
              hlKieu + (hlMau ? ': ' + hlMau : '') +
              (ls.hoiLai.phanTram !== null && ls.hoiLai.phanTram !== undefined ? ' (' + ls.hoiLai.phanTram + '%)' : '')
            ));
          }
          ds.appendChild(li);
        });
        than.appendChild(ds);
      }));
    }

    // Hỏi lại trong lượt Ôn (nếu có)
    if (loi.hoiLai) {
      var mHL = loi.hoiLai.mau ? thongTinMau(loi.hoiLai.mau).chu : '';
      var tdHL = 'Hỏi lại trong lượt Ôn' + (mHL ? ' · ' + mHL : '');
      nhomThuGon.appendChild(veKhoiThuGon(tdHL, '', function (than) {
        veThongTinHoiLai(than, loi.hoiLai);
      }));
    }

    // Lịch sử làm lại (nếu có)
    if (Array.isArray(loi.lamLai) && loi.lamLai.length > 0) {
      nhomThuGon.appendChild(veKhoiThuGon('Lịch sử làm lại (' + loi.lamLai.length + ' lần)', '', function (than) {
        var dsLL = tao('ul', 'sl-ds-lich-su');
        loi.lamLai.forEach(function (ll, idx) {
          var li = tao('li', 'sl-dong-lich-su');
          var dau = tao('div', 'sl-hang-nhan-nho');
          dau.appendChild(tao('strong', 'sl-thu-tu-ls', 'Lần ' + (idx + 1)));
          if (ll.ngay) dau.appendChild(tao('span', 'sl-ngay-ls', dinhDangNgay(ll.ngay)));
          if (ll.mau) {
            var m = thongTinMau(ll.mau);
            dau.appendChild(tao('span', 'nhan-mau ' + m.lop, m.chu));
          }
          if (ll.phanTram !== null && ll.phanTram !== undefined) {
            dau.appendChild(tao('span', 'sl-nhan-phu', ll.phanTram + '%'));
          }
          if (ll.xemDapAn) {
            dau.appendChild(tao('span', 'sl-nhan-phu', 'Xem đáp án'));
          }
          if (ll.dungGoiY) {
            dau.appendChild(tao('span', 'sl-nhan-phu', 'Có dùng gợi ý'));
          }
          if (ll.saiBanChat) {
            dau.appendChild(tao('span', 'sl-nhan-loai-loi loai-sai-ban-chat', 'Sai bản chất'));
          }
          if (ll.nguoiCham) {
            dau.appendChild(tao('span', 'sl-nhan-phu', nhanNguoiCham(ll.nguoiCham)));
          }
          li.appendChild(dau);

          if (ll.cauHoi) {
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-dong', 'Câu hỏi: ' + ll.cauHoi));
          }
          if (ll.traLoi !== null && ll.traLoi !== undefined && String(ll.traLoi).trim() !== '') {
            li.appendChild(tao('p', 'sl-chu-giu-dong sl-ls-dong', 'Trả lời: ' + ll.traLoi));
          }
          dsLL.appendChild(li);
        });
        than.appendChild(dsLL);
      }));
    }

    the.appendChild(nhomThuGon);
    return the;
  }

  function vePhanDangMo(dangMo) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Lỗi đang mở');

    var nhomTD = tao('div', 'nhom-tieu-de-phan');
    nhomTD.appendChild(tao('h3', 'tieu-de-phan', 'Đang mở (' + dangMo.length + ')'));
    nhomTD.appendChild(tao('p', 'mo-ta-phan',
      'Các câu "Chắc mà sai" và đến hạn làm lại sớm hơn được xếp lên đầu. Làm lại đạt Xanh sẽ đóng lỗi mà không đổi lịch ôn của mục.'
    ));
    phan.appendChild(nhomTD);

    if (!dangMo.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Không có lỗi nào đang mở'));
      trong.appendChild(tao('p', 'tq-trong-chu',
        trangThai.monDangChonId
          ? 'Môn này hiện không có lỗi mở. Bạn có thể chuyển sang "Tất cả môn" hoặc xem mục Đã đóng bên dưới.'
          : 'Sổ lỗi đang sạch sẽ. Khi có mục không đạt Xanh trong lượt Ôn, lỗi sẽ tự ghi vào đây.'
      ));
      phan.appendChild(trong);
      return phan;
    }

    var ds = tao('div', 'sl-ds-dang-mo');
    // GIỮ NGUYÊN thứ tự trả về từ soLoiCuaMon(monId).dangMo
    dangMo.forEach(function (loi) {
      ds.appendChild(veTheLoiDangMo(loi));
    });
    phan.appendChild(ds);
    return phan;
  }

  /* ===================== 3. Mục "Đã đóng" (mặc định thu gọn) ===================== */

  function vePhanDaDong(daDong) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Lỗi đã đóng');

    var det = tao('details', 'the sl-khung-da-dong');
    if (trangThai.moDaDong) det.open = true;
    det.addEventListener('toggle', function () {
      trangThai.moDaDong = det.open;
    });

    var sum = tao('summary', 'sl-da-dong-dau');
    var nhomTD = tao('div', 'sl-da-dong-tieu-de-nhom');
    nhomTD.appendChild(tao('h3', 'tieu-de-phan', 'Đã đóng (' + daDong.length + ')'));
    nhomTD.appendChild(tao('span', 'sl-da-dong-goi-y', 'Bấm để xem các lỗi đã khắc phục'));
    sum.appendChild(nhomTD);
    det.appendChild(sum);

    var than = tao('div', 'sl-da-dong-than');
    if (!daDong.length) {
      than.appendChild(tao('p', 'sl-da-dong-trong', 'Chưa có lỗi nào được đóng.'));
    } else {
      var ul = tao('ul', 'sl-ds-da-dong');
      daDong.forEach(function (loi) {
        var li = tao('li', 'sl-dong-da-dong');

        var hangNhan = tao('div', 'sl-hang-nhan-nho');
        hangNhan.appendChild(tao('span', 'sl-nhan-mon', loi.tenMon || loi.monId || 'Không rõ môn'));
        hangNhan.appendChild(tao('span', 'nhan-mau mau-xanh', nhanDongBoi(loi.dongBoi)));
        if (loi.dongLuc) {
          hangNhan.appendChild(tao('span', 'sl-ngay-dong', 'Đóng ngày ' + dinhDangNgay(loi.dongLuc)));
        }

        li.appendChild(hangNhan);
        li.appendChild(tao('p', 'sl-da-dong-tieu-de', loi.tieuDe || loi.cauHoi || '(Chưa có tiêu đề)'));
        ul.appendChild(li);
      });
      than.appendChild(ul);
    }

    det.appendChild(than);
    phan.appendChild(det);
    return phan;
  }

  /* ===================== 4. Luồng "Làm lại" ===================== */

  function moManLamLai(loiId) {
    var dk;
    try {
      dk = goc.WebHocDuLieu.batDauLamLai(loiId);
    } catch (loi) {
      thongBao(giaiThichLoi(loi), 'loi');
      return;
    }

    trangThai.lamLai = {
      loiId: loiId,
      dk: dk,
      token: 1,
      buoc: 'dang-soan', // 'dang-soan' | 'loi-soan' | 'lam' | 'dang-cham' | 'tu-cham' | 'cho-luu-lai' | 'ket-qua'
      info: null,
      loiSoan: '',
      traLoiTL: '',
      loiNhap: '',
      daXinGoiY: false,
      dangLayGoiY: false,
      goiY: '',
      loiCham: '',
      laKhongCham: false,
      ketQuaCham: null,
      tuChamPhanTram: 50,
      tuChamSaiBanChat: false,
      tuChamDapAn: null, // { dapAnGoc, nguonGoc } chỉ gọi sau khi chamTuLuan lỗi
      daTuCham: false,
      daXemDapAn: false,
      dongBoiGocHoi: false,
      daHoiGocHoiVang: false,
      maCauDangLam: null,
      viSaoSaiId: null,
      loiViSaoSai: '',
      dangLuu: false,
      loiLuu: '',
      lenhLuuCuoi: null, // { loai: 'tra-loi-cham' | 'tra-loi-tu-cham' | 'xem-dap-an', thamSo }
      ketQuaLuu: null,   // { mau, dong, ngayLamLai, dapAn, nguonGoc }
      giaiThichCT: null,
      dangLayGT: false,
      loiGT: ''
    };

    napCauLamLai();
  }

  function napCauLamLai() {
    var L = trangThai.lamLai;
    if (!L) return;

    L.token += 1;
    var tokenHienTai = L.token;
    L.buoc = 'dang-soan';
    L.loiSoan = '';
    veTab(true);

    Promise.resolve().then(function () {
      return L.dk.cauHienTai();
    }).then(function (info) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.info = info;
      var dangLam = goc.WebHocDuLieu.cauDangLam();
      trangThai.lamLai.maCauDangLam = (dangLam && dangLam.loai === 'lam-lai' && dangLam.ma) ? dangLam.ma : null;
      trangThai.lamLai.daHoiGocHoiVang = false;
      trangThai.lamLai.dongBoiGocHoi = false;
      trangThai.lamLai.laKhongCham = false;
      trangThai.lamLai.viSaoSaiId = null;
      trangThai.lamLai.loiViSaoSai = '';
      trangThai.lamLai.buoc = 'lam';
      veTab(true);
    }, function (loi) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.buoc = 'loi-soan';
      trangThai.lamLai.loiSoan = giaiThichLoi(loi);
      veTab(true);
    });
  }

  function quayLaiSoLoi() {
    var L = trangThai.lamLai;
    if (L && L.dangLuu) return;
    if (L && L.dk && typeof L.dk.huy === 'function') {
      try { L.dk.huy(); } catch (e) { /* bỏ qua */ }
    }
    trangThai.lamLai = null;
    dongHopThoaiXacNhan();
    veTab(true);
  }

  function xuLyXinGoiY() {
    var L = trangThai.lamLai;
    if (!L || L.buoc !== 'lam' || L.daXinGoiY || L.dangLayGoiY || L.dangLuu) return;

    var tokenHienTai = L.token;
    L.daXinGoiY = true;
    L.dangLayGoiY = true;
    veTab(true);

    Promise.resolve().then(function () {
      return L.dk.xinGoiY();
    }).then(function (chu) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.dangLayGoiY = false;
      trangThai.lamLai.goiY = chu || '';
      veTab(true);
    }, function (loi) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.dangLayGoiY = false;
      thongBao(giaiThichLoi(loi), 'loi');
      veTab(true);
    });
  }

  function thucHienLuu(loaiLenh, thamSo) {
    var L = trangThai.lamLai;
    if (!L || L.dangLuu) return;

    var tokenHienTai = L.token;
    L.lenhLuuCuoi = { loai: loaiLenh, thamSo: thamSo };
    L.dangLuu = true;
    L.loiLuu = '';
    veTab(true);

    Promise.resolve().then(function () {
      if (loaiLenh === 'xem-dap-an') {
        return L.dk.xemDapAn(thamSo.traLoiDangGo);
      }
      if (loaiLenh === 'tra-loi-cham') {
        return L.dk.traLoi({ traLoi: thamSo.traLoi, cham: thamSo.cham });
      }
      return L.dk.traLoi({ traLoi: thamSo.traLoi, tuCham: thamSo.tuCham });
    }).then(function (kq) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      var cur = trangThai.lamLai;
      cur.dangLuu = false;
      cur.loiLuu = '';
      cur.lenhLuuCuoi = null;
      cur.ketQuaLuu = kq;
      cur.daXemDapAn = loaiLenh === 'xem-dap-an';
      cur.daTuCham = loaiLenh === 'tra-loi-tu-cham';
      cur.buoc = 'ket-qua';
      thongBao(kq.dong ? 'Đã đóng lỗi.' : 'Đã lưu kết quả làm lại.', kq.dong ? 'thanh-cong' : 'thuong');
      veTab(true);
    }, function (loi) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      var cur = trangThai.lamLai;
      var chuLoi = giaiThichLoi(loi);
      cur.dangLuu = false;
      cur.loiLuu = chuLoi;
      if (loaiLenh === 'tra-loi-cham') {
        cur.buoc = 'cho-luu-lai';
      }
      thongBao(chuLoi, 'loi');
      veTab(true);
    });
  }

  function thuLuuLai() {
    var L = trangThai.lamLai;
    if (!L || !L.lenhLuuCuoi || L.dangLuu) return;
    thucHienLuu(L.lenhLuuCuoi.loai, L.lenhLuuCuoi.thamSo);
  }

  function xuLyNopLamLai() {
    var L = trangThai.lamLai;
    if (!L || L.buoc !== 'lam' || L.dangLuu) return;

    var traLoi = String(L.traLoiTL || '').trim();
    if (!traLoi) {
      L.loiNhap = 'Hãy nhập câu trả lời của bạn hoặc bấm "Xem đáp án".';
      veTab(true);
      return;
    }

    var tokenHienTai = L.token;
    L.loiNhap = '';
    L.loiLuu = '';
    L.lenhLuuCuoi = null;
    L.buoc = 'dang-cham';
    veTab(true);

    Promise.resolve().then(function () {
      return L.dk.chamTuLuan(traLoi);
    }).then(function (cham) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      var cur = trangThai.lamLai;
      cur.ketQuaCham = cham;
      cur.daTuCham = false;
      cur.buoc = 'cho-luu-lai';
      thucHienLuu('tra-loi-cham', { traLoi: traLoi, cham: cham });
    }, function (loi) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      var cur = trangThai.lamLai;
      cur.laKhongCham = !!(loi && loi.ma === 'KHONG_CHAM');
      cur.loiCham = giaiThichLoi(loi);
      cur.tuChamPhanTram = 50;
      cur.tuChamSaiBanChat = false;
      cur.tuChamDapAn = null;
      try {
        cur.tuChamDapAn = cur.dk.dapAnGocChoTuCham();
      } catch (e) {
        cur.tuChamDapAn = null;
      }
      cur.buoc = 'tu-cham';
      veTab(true);
    });
  }

  function xuLyXacNhanTuCham() {
    var L = trangThai.lamLai;
    if (!L || L.buoc !== 'tu-cham' || L.dangLuu) return;

    var pct = Math.max(0, Math.min(100, Math.round(Number(L.tuChamPhanTram) || 0)));
    var saiBC = !!L.tuChamSaiBanChat;
    var traLoi = String(L.traLoiTL || '').trim();
    L.tuChamPhanTram = pct;
    L.ketQuaCham = null;
    thucHienLuu('tra-loi-tu-cham', { traLoi: traLoi, tuCham: { phanTram: pct, saiBanChat: saiBC } });
  }

  function xuLyXemDapAn() {
    var L = trangThai.lamLai;
    if (!L || L.buoc !== 'lam' || L.dangLuu) return;

    moHopThoaiXacNhan({
      tieuDe: 'Xem đáp án?',
      noiDung: 'Lần làm lại này tính Đỏ, lỗi vẫn mở.',
      chuXacNhan: 'Xem đáp án',
      loaiNut: 'nut-nguy',
      onXacNhan: function () {
        var cur = trangThai.lamLai;
        if (!cur || cur.buoc !== 'lam' || cur.dangLuu) return;
        cur.ketQuaCham = null;
        thucHienLuu('xem-dap-an', { traLoiDangGo: String(cur.traLoiTL || '').trim() });
      }
    });
  }

  function xuLyGiaiThichChiTiet() {
    var L = trangThai.lamLai;
    if (!L || !L.info || !L.info.muc || L.dangLayGT) return;

    var tokenHienTai = L.token;
    L.dangLayGT = true;
    L.loiGT = '';
    veTab(true);

    goc.WebHocDuLieu.giaiThichChiTietMuc(L.info.muc.id).then(function (r) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.dangLayGT = false;
      trangThai.lamLai.giaiThichCT = r;
      veTab(true);
    }, function (loi) {
      if (!trangThai.lamLai || trangThai.lamLai.token !== tokenHienTai) return;
      trangThai.lamLai.dangLayGT = false;
      trangThai.lamLai.loiGT = giaiThichLoi(loi);
      veTab(true);
    });
  }

  /* ===================== Tiện ích vẽ phản hồi & giải thích ===================== */

  function veGiaiThichTheoDong(khung, vanBan) {
    var cacDong = String(vanBan || '').split(/\r?\n/);
    cacDong.forEach(function (dong) {
      var trimmed = dong.trim();
      if (!trimmed) return;
      if (trimmed.indexOf('## ') === 0) {
        khung.appendChild(tao('h5', 'sl-gt-tieu-de', trimmed.slice(3).trim()));
      } else {
        khung.appendChild(tao('p', 'sl-gt-dong', dong));
      }
    });
  }

  function veDanhSachYCham(tieuDe, ds, lop) {
    if (!Array.isArray(ds) || !ds.length) return null;
    var nhom = tao('div', 'sl-y-cham ' + lop);
    nhom.appendChild(tao('span', 'sl-y-cham-nhan', tieuDe));
    var ul = tao('ul', 'sl-y-cham-ds');
    ds.forEach(function (y) {
      ul.appendChild(tao('li', '', String(y)));
    });
    nhom.appendChild(ul);
    return nhom;
  }

  function veKhoiKetQuaChamGemini(cham) {
    var hopChamKQ = tao('div', 'sl-hop-cham-tu-luan');

    var hangDiem = tao('div', 'sl-hang-diem-cham');
    hangDiem.appendChild(tao('strong', 'sl-diem-pct', cham.phanTram + '%'));
    if (cham.nguoiCham === 'gemini-nhanh') {
      hangDiem.appendChild(tao('span', 'sl-nhan-phu', 'Chấm nhanh'));
    }
    if (cham.saiBanChat) {
      hangDiem.appendChild(tao('span', 'sl-nhan-loai-loi loai-sai-ban-chat', 'Sai bản chất'));
    }
    hopChamKQ.appendChild(hangDiem);

    if (cham.nhanXet) {
      hopChamKQ.appendChild(tao('p', 'sl-chu-giu-dong sl-nhan-xet-cham', cham.nhanXet));
    }

    var yDung = veDanhSachYCham('Ý đúng', cham.dung, 'y-dung');
    var yThieu = veDanhSachYCham('Ý thiếu', cham.thieu, 'y-thieu');
    var ySai = veDanhSachYCham('Ý sai', cham.sai, 'y-sai');
    if (yDung) hopChamKQ.appendChild(yDung);
    if (yThieu) hopChamKQ.appendChild(yThieu);
    if (ySai) hopChamKQ.appendChild(ySai);

    return hopChamKQ;
  }

  function veDaiLoiLuu(L) {
    if (!L.loiLuu) return null;
    var daiLoi = tao('div', 'dai-trang-thai loi sl-dai-loi-luu');
    daiLoi.setAttribute('role', 'alert');
    daiLoi.appendChild(tao('span', '', 'Chưa lưu được kết quả: ' + L.loiLuu));
    if (L.lenhLuuCuoi) {
      var nutThu = tao('button', 'nut nut-chinh nut-nho', L.dangLuu ? 'Đang lưu…' : 'Thử lưu lại');
      nutThu.type = 'button';
      nutThu.disabled = L.dangLuu;
      nutThu.addEventListener('click', thuLuuLai);
      daiLoi.appendChild(nutThu);
    }
    return daiLoi;
  }

  function veManLamLai() {
    var L = trangThai.lamLai;
    var boCuc = tao('div', 'sl-man-lam-lai');

    // Đầu màn Làm lại
    var dau = tao('div', 'the sl-dau-lam-lai');
    var thongTin = tao('div', 'sl-dau-lam-lai-thong-tin');
    thongTin.appendChild(tao('span', 'nhan-muc-nho', 'Làm lại lỗi'));
    var tenHien = L.info && L.info.loi ? L.info.loi.tenMon : 'Sổ lỗi';
    thongTin.appendChild(tao('h3', 'sl-dau-lam-lai-ten', tenHien));
    thongTin.appendChild(tao('p', 'sl-dau-lam-lai-ghi-chu',
      'Trả lời đạt Xanh sẽ đóng lỗi · không đổi lịch ôn của mục · rời màn giữa chừng không ghi gì.'
    ));

    var nutQuayLai = tao('button', 'nut nut-phu nut-nho', 'Quay lại Sổ lỗi');
    nutQuayLai.type = 'button';
    nutQuayLai.disabled = L.dangLuu;
    nutQuayLai.addEventListener('click', quayLaiSoLoi);

    dau.appendChild(thongTin);
    dau.appendChild(nutQuayLai);
    boCuc.appendChild(dau);

    // Dải lỗi lưu (nếu traLoi / xemDapAn bị từ chối)
    var daiLoi = veDaiLoiLuu(L);
    if (daiLoi) boCuc.appendChild(daiLoi);

    // Đang soạn câu
    if (L.buoc === 'dang-soan') {
      var khungSoan = tao('div', 'the sl-khung-giua');
      khungSoan.setAttribute('role', 'status');
      var btSoan = tao('span', 'bieu-tuong-cho');
      btSoan.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      khungSoan.appendChild(btSoan);
      khungSoan.appendChild(tao('h4', 'tieu-de-cho', 'Đang soạn câu…'));
      khungSoan.appendChild(tao('p', 'chu-cho', 'Đang soạn câu nhớ lại theo cách khác ở cấp hiện tại của mục.'));
      boCuc.appendChild(khungSoan);
      return boCuc;
    }

    // Lỗi soạn câu
    if (L.buoc === 'loi-soan' || !L.info) {
      var khungLoi = tao('div', 'the sl-khung-giua');
      khungLoi.setAttribute('role', 'alert');
      khungLoi.appendChild(tao('h4', 'tieu-de-cho', 'Chưa nạp được câu làm lại'));
      khungLoi.appendChild(tao('p', 'chu-cho', L.loiSoan || 'Không thể bắt đầu câu làm lại.'));
      var hangNutLoi = tao('div', 'sl-hang-nut-giua');
      var nutThu = tao('button', 'nut nut-chinh', 'Thử lại');
      nutThu.type = 'button';
      nutThu.addEventListener('click', napCauLamLai);
      var nutVe = tao('button', 'nut nut-phu', 'Quay lại Sổ lỗi');
      nutVe.type = 'button';
      nutVe.addEventListener('click', quayLaiSoLoi);
      hangNutLoi.appendChild(nutThu);
      hangNutLoi.appendChild(nutVe);
      khungLoi.appendChild(hangNutLoi);
      boCuc.appendChild(khungLoi);
      return boCuc;
    }

    var info = L.info;
    var cau = info.cau;
    var muc = info.muc;
    var loi = info.loi;
    var theCau = tao('article', 'the sl-the-lam-lai');

    // Nhãn đầu thẻ câu
    var hangNhan = tao('div', 'sl-hang-nhan');
    hangNhan.appendChild(tao('span', 'sl-nhan-cap', 'Cấp ' + cau.cap));
    if (muc && muc.mauHienTai) {
      var ttMau = thongTinMau(muc.mauHienTai);
      hangNhan.appendChild(tao('span', 'nhan-mau ' + ttMau.lop, ttMau.chu));
    }
    if (muc && muc.chuDe) {
      hangNhan.appendChild(tao('span', 'sl-nhan-phu', muc.chuDe));
    }
    if (loi && loi.uuTien) {
      hangNhan.appendChild(tao('span', 'sl-nhan-uu-tien', 'Chắc mà sai'));
    }
    if (loi && loi.loaiLoi && nhanLoaiLoi(loi.loaiLoi)) {
      hangNhan.appendChild(tao('span', 'sl-nhan-loai-loi loai-' + loi.loaiLoi, nhanLoaiLoi(loi.loaiLoi)));
    }
    if (loi && loi.soLanSai > 1) {
      hangNhan.appendChild(tao('span', 'sl-nhan-so-lan', 'Sai ' + loi.soLanSai + ' lần'));
    }
    theCau.appendChild(hangNhan);

    // Nhãn câu gốc dự phòng
    if (cau.nguon === 'cau-goc-du-phong') {
      var nhanDuPhong = tao('div', 'sl-ghi-chu-du-phong', 'Câu gốc (Gemini chưa soạn được câu mới)');
      nhanDuPhong.setAttribute('role', 'status');
      theCau.appendChild(nhanDuPhong);
    }

    // Đoạn đọc chung (boiCanh) nếu có
    if (info.boiCanh !== null && info.boiCanh !== undefined && String(info.boiCanh).trim() !== '') {
      var khungDoan = tao('div', 'sl-boi-canh');
      khungDoan.appendChild(tao('span', 'sl-boi-canh-nhan', 'Đoạn đọc'));
      khungDoan.appendChild(tao('div', 'sl-boi-canh-chu', info.boiCanh));
      theCau.appendChild(khungDoan);
    }

    // Câu hỏi
    theCau.appendChild(tao('div', 'sl-cau-hoi-chinh', cau.cauHoi));

    // Gợi ý (nếu đã bấm Xin gợi ý)
    if (L.daXinGoiY) {
      var khungGY = tao('div', 'sl-hop-goi-y');
      khungGY.appendChild(tao('strong', 'sl-goi-y-tieu-de', 'Gợi ý (lần làm lại này tối đa Vàng)'));
      if (L.dangLayGoiY) {
        khungGY.appendChild(tao('p', 'sl-chu-giu-dong sl-goi-y-chu', 'Đang xin gợi ý…'));
      } else if (L.goiY) {
        khungGY.appendChild(tao('p', 'sl-chu-giu-dong sl-goi-y-chu', L.goiY));
      } else {
        khungGY.appendChild(tao('p', 'sl-chu-giu-dong sl-goi-y-chu', 'Bạn đã dùng gợi ý: lần làm lại này tối đa Vàng.'));
      }
      theCau.appendChild(khungGY);
    }

    // Nhãn đã hỏi Góc hỏi (tối đa Vàng)
    if (L.daHoiGocHoiVang && (L.buoc === 'lam' || L.buoc === 'dang-cham' || L.buoc === 'tu-cham')) {
      var nhanGH = tao('div', 'gh-nhan-ha-vang', 'Đã hỏi Góc hỏi: tối đa Vàng');
      nhanGH.setAttribute('role', 'status');
      theCau.appendChild(nhanGH);
    }

    // ====== BƯỚC 1: ĐANG TRẢ LỜI ======
    if (L.buoc === 'lam') {
      var nhomTL = tao('div', 'nhom-truong');
      var nhanTL = tao('label', 'nhan-truong', 'Câu trả lời của bạn');
      nhanTL.setAttribute('for', 'oTraLoiLamLai');
      var oTL = tao('textarea', 'o-nhap sl-o-tra-loi');
      oTL.id = 'oTraLoiLamLai';
      oTL.rows = 5;
      oTL.value = L.traLoiTL;
      oTL.disabled = L.dangLuu;
      oTL.placeholder = 'Nhớ lại và diễn đạt bằng lời của bạn…';
      oTL.addEventListener('input', function () {
        L.traLoiTL = oTL.value;
        if (L.loiNhap) {
          L.loiNhap = '';
          var loiEl = taiLieu.getElementById('loiNhapLamLai');
          if (loiEl) loiEl.hidden = true;
        }
      });
      nhomTL.appendChild(nhanTL);
      nhomTL.appendChild(oTL);
      theCau.appendChild(nhomTL);

      if (L.loiNhap) {
        var loiNhap = tao('div', 'thong-bao-form loi', L.loiNhap);
        loiNhap.id = 'loiNhapLamLai';
        loiNhap.setAttribute('role', 'alert');
        theCau.appendChild(loiNhap);
      }

      var thanhHD = tao('div', 'sl-thanh-hanh-dong');

      var nhomTrai = tao('div', 'sl-nhom-nut-trai');
      var nutNop = tao('button', 'nut nut-chinh', L.dangLuu ? 'Đang lưu…' : 'Nộp');
      nutNop.type = 'button';
      nutNop.disabled = L.dangLuu;
      nutNop.addEventListener('click', xuLyNopLamLai);
      nhomTrai.appendChild(nutNop);

      var nhomPhai = tao('div', 'sl-nhom-nut-phai');
      if (!L.daXinGoiY) {
        var bocGY = tao('div', 'sl-boc-xin-goi-y');
        var nutGY = tao('button', 'nut nut-phu nut-nho', 'Xin gợi ý');
        nutGY.type = 'button';
        nutGY.disabled = L.dangLuu || L.dangLayGoiY;
        nutGY.addEventListener('click', xuLyXinGoiY);
        bocGY.appendChild(nutGY);
        bocGY.appendChild(tao('span', 'sl-chu-goi-y-luat', 'Dùng gợi ý: lần làm lại này tối đa Vàng'));
        nhomPhai.appendChild(bocGY);
      }

      var nutGocHoi = tao('button', 'nut nut-phu nut-nho', 'Hỏi ở Góc hỏi');
      nutGocHoi.type = 'button';
      nutGocHoi.disabled = L.dangLuu;
      nutGocHoi.addEventListener('click', chuyenSangGocHoi);
      nhomPhai.appendChild(nutGocHoi);

      var nutXemDA = tao('button', 'nut nut-nguy nut-nho', 'Xem đáp án');
      nutXemDA.type = 'button';
      nutXemDA.disabled = L.dangLuu;
      nutXemDA.addEventListener('click', xuLyXemDapAn);
      nhomPhai.appendChild(nutXemDA);

      thanhHD.appendChild(nhomTrai);
      thanhHD.appendChild(nhomPhai);
      theCau.appendChild(thanhHD);
    }

    // ====== BƯỚC 2: ĐANG CHẤM ======
    else if (L.buoc === 'dang-cham') {
      var hopCham = tao('div', 'sl-dang-xu-ly');
      hopCham.setAttribute('role', 'status');
      hopCham.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      hopCham.appendChild(tao('span', '', 'Đang chấm…'));
      theCau.appendChild(hopCham);
    }

    // ====== BƯỚC 3: GEMINI CHƯA CHẤM ĐƯỢC — TỰ CHẤM ======
    else if (L.buoc === 'tu-cham') {
      var hopTC = tao('div', 'sl-khung-tu-cham');

      var dauTC = tao('div', 'sl-canh-bao-tu-cham');
      dauTC.setAttribute('role', 'alert');
      dauTC.appendChild(tao('strong', '', L.laKhongCham ? 'Bài luận — bạn tự chọn mức' : 'Gemini chưa chấm được — tự chấm'));
      if (L.loiCham) {
        dauTC.appendChild(tao('p', 'sl-tu-cham-ly-do', L.loiCham));
      }
      hopTC.appendChild(dauTC);

      var doiChieu = tao('div', 'sl-doi-chieu');

      var oCuaBan = tao('div', 'sl-doi-chieu-khoi');
      oCuaBan.appendChild(tao('span', 'sl-nhan-khoi', 'Câu trả lời của bạn'));
      oCuaBan.appendChild(tao('p', 'sl-chu-giu-dong', L.traLoiTL));

      var dapAnTC = L.tuChamDapAn || {};
      var dapAnGoc = dapAnTC.dapAnGoc ? String(dapAnTC.dapAnGoc) : '';
      var nguonGoc = dapAnTC.nguonGoc !== null && dapAnTC.nguonGoc !== undefined && String(dapAnTC.nguonGoc).trim() !== ''
        ? String(dapAnTC.nguonGoc)
        : null;

      var oDapAnGoc = tao('div', 'sl-doi-chieu-khoi dap-an');
      oDapAnGoc.appendChild(tao('span', 'sl-nhan-khoi', 'Đáp án gốc'));
      oDapAnGoc.appendChild(tao('p', 'sl-chu-giu-dong', dapAnGoc || '(Không có đáp án gốc)'));

      doiChieu.appendChild(oCuaBan);
      doiChieu.appendChild(oDapAnGoc);
      hopTC.appendChild(doiChieu);

      if (nguonGoc !== null) {
        var oNguonGoc = tao('div', 'sl-nguon-goc');
        oNguonGoc.appendChild(tao('span', 'sl-nhan-khoi', 'Trích tài liệu gốc'));
        oNguonGoc.appendChild(tao('p', 'sl-chu-giu-dong sl-nguon-goc-chu', nguonGoc));
        hopTC.appendChild(oNguonGoc);
      }

      // Chọn 0–100%
      var nhomPct = tao('div', 'nhom-truong');
      var hangPctDau = tao('div', 'sl-dau-truong-nho');
      var nhanPct = tao('label', 'nhan-truong', 'Mức đúng về nội dung (0–100%)');
      nhanPct.setAttribute('for', 'oTuChamPctSoLoi');
      var hienPct = tao('strong', 'sl-so-pct-lon', L.tuChamPhanTram + '%');
      hangPctDau.appendChild(nhanPct);
      hangPctDau.appendChild(hienPct);
      nhomPct.appendChild(hangPctDau);

      var hangThanh = tao('div', 'sl-hang-tu-cham-so');
      var thanhTruot = tao('input', 'sl-thanh-truot');
      thanhTruot.type = 'range';
      thanhTruot.min = '0';
      thanhTruot.max = '100';
      thanhTruot.step = '5';
      thanhTruot.value = String(L.tuChamPhanTram);
      thanhTruot.disabled = L.dangLuu;
      thanhTruot.setAttribute('aria-label', 'Chọn phần trăm tự chấm');

      var oSoPct = tao('input', 'o-nhap sl-o-so-pct');
      oSoPct.id = 'oTuChamPctSoLoi';
      oSoPct.type = 'number';
      oSoPct.min = '0';
      oSoPct.max = '100';
      oSoPct.value = String(L.tuChamPhanTram);
      oSoPct.disabled = L.dangLuu;

      thanhTruot.addEventListener('input', function () {
        L.tuChamPhanTram = Number(thanhTruot.value);
        oSoPct.value = String(L.tuChamPhanTram);
        hienPct.textContent = L.tuChamPhanTram + '%';
      });
      oSoPct.addEventListener('input', function () {
        var v = Math.max(0, Math.min(100, Math.round(Number(oSoPct.value) || 0)));
        L.tuChamPhanTram = v;
        thanhTruot.value = String(v);
        hienPct.textContent = v + '%';
      });

      hangThanh.appendChild(thanhTruot);
      hangThanh.appendChild(oSoPct);
      nhomPct.appendChild(hangThanh);

      var nhomMoc = tao('div', 'sl-moc-tu-cham');
      MOC_TU_CHAM.forEach(function (moc) {
        var nutMoc = tao('button', 'sl-chip-nho' + (L.tuChamPhanTram === moc ? ' dang-chon' : ''), moc + '%');
        nutMoc.type = 'button';
        nutMoc.disabled = L.dangLuu;
        nutMoc.addEventListener('click', function () {
          L.tuChamPhanTram = moc;
          veTab(true);
        });
        nhomMoc.appendChild(nutMoc);
      });
      nhomPct.appendChild(nhomMoc);
      hopTC.appendChild(nhomPct);

      // Sai bản chất
      var bocSaiBC = tao('label', 'sl-checkbox-dong');
      var cbSaiBC = tao('input');
      cbSaiBC.type = 'checkbox';
      cbSaiBC.checked = !!L.tuChamSaiBanChat;
      cbSaiBC.disabled = L.dangLuu;
      cbSaiBC.addEventListener('change', function () {
        L.tuChamSaiBanChat = cbSaiBC.checked;
      });
      bocSaiBC.appendChild(cbSaiBC);
      bocSaiBC.appendChild(tao('span', '', 'Sai bản chất (hiểu ngược cơ chế hoặc nhầm khái niệm)'));
      hopTC.appendChild(bocSaiBC);

      var hangNutTC = tao('div', 'sl-thanh-hanh-dong');
      var nutXN = tao('button', 'nut nut-chinh', L.dangLuu ? 'Đang lưu…' : 'Xác nhận tự chấm');
      nutXN.type = 'button';
      nutXN.disabled = L.dangLuu;
      nutXN.addEventListener('click', xuLyXacNhanTuCham);
      hangNutTC.appendChild(nutXN);
      hopTC.appendChild(hangNutTC);

      theCau.appendChild(hopTC);
    }

    // ====== BƯỚC 4: ĐANG LƯU / CHỜ LƯU LẠI SAU KHI GEMINI CHẤM ======
    else if (L.buoc === 'cho-luu-lai') {
      if (L.ketQuaCham) {
        theCau.appendChild(veKhoiKetQuaChamGemini(L.ketQuaCham));
      }

      if (L.dangLuu) {
        var hopDangLuu = tao('div', 'sl-dang-xu-ly');
        hopDangLuu.setAttribute('role', 'status');
        hopDangLuu.appendChild(taoSvg([
          'M20 12a8 8 0 1 1-2.34-5.66',
          'M20 4v4.5h-4.5'
        ], 'dang-xoay'));
        hopDangLuu.appendChild(tao('span', '', 'Đang lưu kết quả làm lại…'));
        theCau.appendChild(hopDangLuu);
      } else {
        var hangThuLuu = tao('div', 'sl-thanh-hanh-dong');
        var nutThuLuu = tao('button', 'nut nut-chinh', 'Thử lưu lại');
        nutThuLuu.type = 'button';
        nutThuLuu.addEventListener('click', thuLuuLai);
        var nutBoVe = tao('button', 'nut nut-phu', 'Quay lại Sổ lỗi');
        nutBoVe.type = 'button';
        nutBoVe.addEventListener('click', quayLaiSoLoi);
        hangThuLuu.appendChild(nutThuLuu);
        hangThuLuu.appendChild(nutBoVe);
        theCau.appendChild(hangThuLuu);
      }
    }

    // ====== BƯỚC 5: KẾT QUẢ LÀM LẠI ======
    else if (L.buoc === 'ket-qua' && L.ketQuaLuu) {
      var kq = L.ketQuaLuu;
      var mauKQ = thongTinMau(kq.mau);

      // Banner màu + trạng thái đóng lỗi
      var daiKQ = tao('div', 'sl-ket-qua-banner ' + mauKQ.ma);
      daiKQ.setAttribute('role', 'status');
      daiKQ.appendChild(tao('strong', 'sl-ket-qua-chu', mauKQ.chu));
      var chuTrangThai = kq.dong
        ? 'Đã đóng lỗi'
        : ('Lỗi vẫn mở' + (kq.ngayLamLai ? ' · làm lại từ ' + dinhDangNgay(kq.ngayLamLai) : ''));
      daiKQ.appendChild(tao('span', 'sl-nhac-ket-qua', chuTrangThai));
      theCau.appendChild(daiKQ);

      // Chi tiết chấm (Gemini / Tự chấm / Xem đáp án)
      if (L.ketQuaCham) {
        var khoiCham = veKhoiKetQuaChamGemini(L.ketQuaCham);
        var nutVSS = taoNutViSaoSai(L);
        if (nutVSS) {
          var hangVSS = tao('div', 'sl-hang-vi-sao-sai');
          hangVSS.appendChild(nutVSS);
          khoiCham.appendChild(hangVSS);
        }
        theCau.appendChild(khoiCham);
      } else if (L.daTuCham) {
        var hopTCKQ = tao('div', 'sl-hop-cham-tu-luan');
        var hangTC = tao('div', 'sl-hang-diem-cham');
        hangTC.appendChild(tao('strong', 'sl-diem-pct', L.tuChamPhanTram + '%'));
        hangTC.appendChild(tao('span', 'sl-nhan-phu', 'Tự chấm'));
        if (L.tuChamSaiBanChat) {
          hangTC.appendChild(tao('span', 'sl-nhan-loai-loi loai-sai-ban-chat', 'Sai bản chất'));
        }
        hopTCKQ.appendChild(hangTC);
        var nutVSSTC = taoNutViSaoSai(L);
        if (nutVSSTC) {
          var hangVSSTC = tao('div', 'sl-hang-vi-sao-sai');
          hangVSSTC.appendChild(nutVSSTC);
          hopTCKQ.appendChild(hangVSSTC);
        }
        theCau.appendChild(hopTCKQ);
      } else if (L.daXemDapAn) {
        var hopXDA = tao('div', 'sl-hop-cham-tu-luan');
        hopXDA.appendChild(tao('span', 'sl-nhan-phu', L.dongBoiGocHoi ? 'Đã xem đáp án qua Góc hỏi' : 'Đã xem đáp án'));
        theCau.appendChild(hopXDA);
      }

      if (L.loiViSaoSai) {
        var loiVSS = tao('div', 'thong-bao-form loi', L.loiViSaoSai);
        loiVSS.setAttribute('role', 'alert');
        theCau.appendChild(loiVSS);
      }

      if (L.viSaoSaiId) {
        var tinVSS = timTinViSaoSai(L.viSaoSaiId);
        if (tinVSS && goc.WebHocUI && typeof goc.WebHocUI.veTheTraLoiGocHoi === 'function') {
          theCau.appendChild(goc.WebHocUI.veTheTraLoiGocHoi(tinVSS, { gonTrongKetQua: true }));
        }
      }

      // Đáp án & Trích tài liệu gốc (nếu có)
      var hopDA = tao('div', 'sl-hop-dap-an');
      var phanDaGo = String(L.traLoiTL || '').trim();
      if (phanDaGo) {
        hopDA.appendChild(tao('span', 'sl-nhan-khoi', 'Câu trả lời của bạn'));
        hopDA.appendChild(tao('p', 'sl-chu-giu-dong sl-ban-tra-loi-chu', phanDaGo));
      }
      hopDA.appendChild(tao('span', 'sl-nhan-khoi' + (phanDaGo ? ' sl-cach-tren' : ''), 'Đáp án'));
      hopDA.appendChild(tao('p', 'sl-chu-giu-dong sl-dap-an-chu', String(kq.dapAn || '')));
      theCau.appendChild(hopDA);

      if (kq.nguonGoc !== null && kq.nguonGoc !== undefined && String(kq.nguonGoc).trim() !== '') {
        var hopNG = tao('div', 'sl-nguon-goc');
        hopNG.appendChild(tao('span', 'sl-nhan-khoi', 'Trích tài liệu gốc'));
        hopNG.appendChild(tao('p', 'sl-chu-giu-dong sl-nguon-goc-chu', String(kq.nguonGoc)));
        theCau.appendChild(hopNG);
      }

      // Giải thích chi tiết hai tầng
      if (L.giaiThichCT) {
        var hopGT = tao('div', 'sl-hop-giai-thich-ct');
        var dauGT = tao('div', 'sl-dau-truong-nho');
        dauGT.appendChild(tao('span', 'sl-nhan-khoi', 'Giải thích chi tiết'));
        if (L.giaiThichCT.nguoiSoan === 'gemini-nhanh') {
          dauGT.appendChild(tao('span', 'sl-nhan-phu', 'Soạn nhanh'));
        }
        hopGT.appendChild(dauGT);

        var noiDungGT = tao('div', 'sl-gt-noi-dung');
        veGiaiThichTheoDong(noiDungGT, L.giaiThichCT.giaiThich);
        hopGT.appendChild(noiDungGT);

        if (Array.isArray(L.giaiThichCT.nguon) && L.giaiThichCT.nguon.length) {
          var dsNguon = tao('div', 'sl-gt-nguon');
          dsNguon.appendChild(tao('span', 'sl-nhan-khoi', 'Nguồn tham khảo'));
          var ulNguon = tao('ul', 'sl-gt-nguon-ds');
          L.giaiThichCT.nguon.forEach(function (n) {
            if (!n || !laUrlAnToan(n.url)) return;
            var liN = tao('li');
            var a = tao('a', 'sl-link-nguon', n.tieuDe || n.url);
            a.href = n.url;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            liN.appendChild(a);
            ulNguon.appendChild(liN);
          });
          if (ulNguon.childNodes.length) {
            dsNguon.appendChild(ulNguon);
            hopGT.appendChild(dsNguon);
          }
        }
        theCau.appendChild(hopGT);
      } else if (L.loiGT) {
        var loiGT = tao('div', 'thong-bao-form loi', 'Chưa tải được giải thích chi tiết: ' + L.loiGT);
        loiGT.setAttribute('role', 'alert');
        theCau.appendChild(loiGT);
      }

      // Thanh nút sau khi xong: Giải thích chi tiết · Quay lại Sổ lỗi
      var thanhSau = tao('div', 'sl-thanh-hanh-dong');
      var nhomTraiSau = tao('div', 'sl-nhom-nut-trai');
      if (!L.giaiThichCT && muc && muc.id) {
        var nutGT = tao('button', 'nut nut-phu', L.dangLayGT ? 'Đang soạn giải thích…' : 'Giải thích chi tiết');
        nutGT.type = 'button';
        nutGT.disabled = L.dangLayGT;
        nutGT.addEventListener('click', xuLyGiaiThichChiTiet);
        nhomTraiSau.appendChild(nutGT);
      }

      var nutVeSL = tao('button', 'nut nut-chinh', 'Quay lại Sổ lỗi');
      nutVeSL.type = 'button';
      nutVeSL.addEventListener('click', quayLaiSoLoi);

      thanhSau.appendChild(nhomTraiSau);
      thanhSau.appendChild(nutVeSL);
      theCau.appendChild(thanhSau);
    }

    boCuc.appendChild(theCau);
    return boCuc;
  }

  /* ===================== Vẽ toàn bộ tab Sổ lỗi ===================== */

  function veKhungDangTaiLanDau() {
    var khung = tao('div', 'khung-trang-thai-lon');
    khung.setAttribute('role', 'status');
    khung.setAttribute('aria-live', 'polite');

    var bieuTuong = tao('span', 'bieu-tuong-cho');
    bieuTuong.appendChild(taoSvg([
      'M20 12a8 8 0 1 1-2.34-5.66',
      'M20 4v4.5h-4.5'
    ], 'dang-xoay'));

    khung.appendChild(bieuTuong);
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Đang tải Sổ lỗi…'));
    khung.appendChild(tao('p', 'chu-cho', 'Đang lấy danh sách lỗi đang mở và lịch sử làm lại từ máy chủ.'));
    return khung;
  }

  function veKhungLoiLanDau(loi) {
    var khung = tao('div', 'khung-trang-thai-lon loi');
    khung.setAttribute('role', 'alert');

    var bieuTuong = tao('span', 'bieu-tuong-cho');
    bieuTuong.appendChild(taoSvg([
      'M12 8v5',
      'M12 16.5h.01',
      'M10.3 3.9 2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'
    ]));

    khung.appendChild(bieuTuong);
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Chưa tải được dữ liệu'));
    khung.appendChild(tao('p', 'chu-cho', giaiThichLoi(loi)));

    var hanhDong = tao('div', 'hanh-dong-khung-lon');
    var nutThuLai = tao('button', 'nut nut-chinh', 'Thử tải lại');
    nutThuLai.type = 'button';
    nutThuLai.addEventListener('click', function () {
      trangThai.loiTai = null;
      goc.WebHocDuLieu.taiLai().catch(function () {});
    });
    hanhDong.appendChild(nutThuLai);
    khung.appendChild(hanhDong);
    return khung;
  }

  function veTab(choPhepTrongLamLai) {
    if (!trangThai.daGanDOM) return;
    // Khi đang ở màn Làm lại, sự kiện nền (dang-tai / cap-nhat từ traLoi / xemDapAn / giaiThichChiTietMuc) không được xóa DOM
    if (trangThai.lamLai && !choPhepTrongLamLai) return;

    var vung = vungTab();
    if (!vung || !goc.WebHocDuLieu) return;

    var daTai = goc.WebHocDuLieu.daTai();
    var dangTai = goc.WebHocDuLieu.dangTai() || trangThai.dangTai;

    vung.textContent = '';

    if (!daTai) {
      if (dangTai) {
        vung.appendChild(veKhungDangTaiLanDau());
      } else if (trangThai.loiTai) {
        vung.appendChild(veKhungLoiLanDau(trangThai.loiTai));
      } else {
        var cho = tao('div', 'khung-trang-thai-lon');
        cho.appendChild(tao('h3', 'tieu-de-cho', 'Chưa có dữ liệu trên trang'));
        cho.appendChild(tao('p', 'chu-cho', 'Bấm tải dữ liệu để xem danh sách lỗi theo môn.'));
        var hanhDong = tao('div', 'hanh-dong-khung-lon');
        var nutTai = tao('button', 'nut nut-chinh', 'Tải dữ liệu');
        nutTai.type = 'button';
        nutTai.addEventListener('click', function () {
          goc.WebHocDuLieu.taiLai().catch(function () {});
        });
        hanhDong.appendChild(nutTai);
        cho.appendChild(hanhDong);
        vung.appendChild(cho);
      }
      return;
    }

    if (trangThai.lamLai) {
      vung.appendChild(veManLamLai());
      return;
    }

    var boCuc = tao('div', 'sl-bo-cuc');

    if (dangTai) {
      var daiTai = tao('div', 'dai-trang-thai dang-tai');
      daiTai.setAttribute('role', 'status');
      var nd = tao('span', 'dai-trang-thai-noi-dung');
      nd.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      nd.appendChild(tao('span', '', 'Đang đồng bộ dữ liệu từ máy chủ…'));
      daiTai.appendChild(nd);
      boCuc.appendChild(daiTai);
    }

    if (trangThai.loiTai) {
      var daiLoi = tao('div', 'dai-trang-thai loi');
      daiLoi.setAttribute('role', 'alert');
      daiLoi.appendChild(tao('span', '', 'Lỗi đồng bộ: ' + giaiThichLoi(trangThai.loiTai)));
      var nhomNutLoi = tao('div', 'nhom-nut-tac-vu');
      var nutThu = tao('button', 'nut nut-phu nut-nho', 'Thử tải lại');
      nutThu.type = 'button';
      nutThu.addEventListener('click', function () {
        trangThai.loiTai = null;
        goc.WebHocDuLieu.taiLai().catch(function () {});
      });
      var nutAn = tao('button', 'nut nut-phu nut-nho', 'Ẩn');
      nutAn.type = 'button';
      nutAn.addEventListener('click', function () {
        trangThai.loiTai = null;
        veTab(false);
      });
      nhomNutLoi.appendChild(nutThu);
      nhomNutLoi.appendChild(nutAn);
      daiLoi.appendChild(nhomNutLoi);
      boCuc.appendChild(daiLoi);
    }

    var dsMon = goc.WebHocDuLieu.danhSachMon();
    dongBoMonDangChon(dsMon);

    var monId = trangThai.monDangChonId || undefined;
    var dem = goc.WebHocDuLieu.demLoi(monId);
    var so = goc.WebHocDuLieu.soLoiCuaMon(monId);

    boCuc.appendChild(vePhanChonMonVaDem(dsMon, dem));
    boCuc.appendChild(vePhanDangMo(so.dangMo || []));
    boCuc.appendChild(vePhanDaDong(so.daDong || []));

    vung.appendChild(boCuc);
  }

  /* ===================== Gắn sự kiện & khởi chạy ===================== */

  if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
    goc.WebHocDuLieu.on('dang-tai', function (dang) {
      trangThai.dangTai = !!dang;
      if (dang) trangThai.loiTai = null;
      veTab(false);
    });

    goc.WebHocDuLieu.on('cap-nhat', function () {
      trangThai.dangTai = false;
      trangThai.loiTai = null;
      veTab(false);
    });

    goc.WebHocDuLieu.on('loi', function (loi) {
      trangThai.dangTai = false;
      trangThai.loiTai = loi;
      veTab(false);
    });

    goc.WebHocDuLieu.on('doi-mau-cau', function (ev) {
      if (!ev || ev.loai !== 'lam-lai') return;
      var L = trangThai.lamLai;
      if (!L || !L.info || !L.maCauDangLam || ev.ma !== L.maCauDangLam) return;
      if (L.buoc === 'ket-qua' || L.buoc === 'cho-luu-lai') return;
      if (ev.mau === 'vang') {
        L.daHoiGocHoiVang = true;
        if (L.buoc === 'lam' || L.buoc === 'tu-cham') veTabGiuConTro();
      } else if (ev.mau === 'do') {
        dongHopThoaiXacNhan();
        L.token += 1;
        L.dangLuu = false;
        L.loiLuu = '';
        L.lenhLuuCuoi = null;
        L.ketQuaCham = null;
        L.ketQuaLuu = ev.ketQua;
        L.daXemDapAn = true;
        L.daTuCham = false;
        L.dongBoiGocHoi = true;
        L.buoc = 'ket-qua';
        veTab(true);
      }
    });
  }

  if (goc.WebHocGocHoi && typeof goc.WebHocGocHoi.on === 'function') {
    goc.WebHocGocHoi.on('doi', function () {
      var L = trangThai.lamLai;
      if (L && L.buoc === 'ket-qua') {
        veTab(true);
      }
    });
  }

  function khoiTao() {
    trangThai.daGanDOM = true;
    if (goc.WebHocUI) {
      goc.WebHocUI.baiDangGo = goc.WebHocUI.baiDangGo || {};
      goc.WebHocUI.baiDangGo['lam-lai'] = function () {
        var L = trangThai.lamLai;
        return L ? String(L.traLoiTL || '').trim() : '';
      };
    }
    if (goc.WebHocDuLieu) {
      trangThai.dangTai = goc.WebHocDuLieu.dangTai();
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'so-loi') {
          veTab(!!(trangThai.lamLai && trangThai.lamLai.buoc === 'ket-qua'));
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.loiTai = null;
        trangThai.monDangChonId = null;
        trangThai.monTuUICuoi = undefined;
        trangThai.moDaDong = false;
        trangThai.lamLai = null;
        dongHopThoaiXacNhan();
      });
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (trangThai.hopThoaiXacNhan.dangMo && !trangThai.hopThoaiXacNhan.dangXuLy) {
        dongHopThoaiXacNhan();
      }
    });

    veTab(false);
  }

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
