/**
 * Web học — Khung giao diện chung (T11, SPEC.md mục 10).
 * Chỉ gọi WebHocAPI và ThuatToan; không gọi fetch trực tiếp, không tự thêm luật học.
 */
(function (goc, taiLieu) {
  'use strict';

  var KHOA_CHU_DE = 'webhoc.giaoDien.chuDe';

  var DANH_SACH_TAB = [
    { id: 'tong-quat', ten: 'Tổng quát' },
    { id: 'hoc', ten: 'Học' },
    { id: 'on-tap', ten: 'Ôn tập' },
    { id: 'rep', ten: 'Rep' },
    { id: 'mon-hoc', ten: 'Môn học' },
    { id: 'so-loi', ten: 'Sổ lỗi' },
    { id: 'goc-hoi', ten: 'Góc hỏi' }
  ];

  var TAB_HOP_LE = {};
  DANH_SACH_TAB.forEach(function (t) { TAB_HOP_LE[t.id] = true; });

  var trangThai = {
    tab: 'tong-quat',
    ketNoi: 'chua-kiem-tra', // 'chua-kiem-tra' | 'dang-kiem-tra' | 'da-ket-noi' | 'mat-ket-noi' | 'sai-ma'
    dangPing: false,
    dangGuiLai: false,
    lanKiemTraCuoi: null
  };

  var boLangNghe = {};
  var phanTuTruocHopThoai = null;

  /* ===================== Tiện ích nhỏ ===================== */

  function $(id) {
    return taiLieu.getElementById(id);
  }

  function docLuuTru(khoa) {
    try { return localStorage.getItem(khoa); } catch (e) { return null; }
  }

  function ghiLuuTru(khoa, giaTri) {
    try { localStorage.setItem(khoa, giaTri); } catch (e) { /* bỏ qua khi trình duyệt chặn */ }
  }

  function phatSuKien(ten, duLieu) {
    var ds = boLangNghe[ten];
    if (!ds) return;
    ds.forEach(function (ham) {
      try { ham(duLieu); } catch (e) { /* không để lỗi một tab làm hỏng khung */ }
    });
  }

  function dangKySuKien(ten, ham) {
    if (typeof ham !== 'function') return function () {};
    if (!boLangNghe[ten]) boLangNghe[ten] = [];
    boLangNghe[ten].push(ham);
    return function () {
      boLangNghe[ten] = (boLangNghe[ten] || []).filter(function (f) { return f !== ham; });
    };
  }

  function gioHienTai() {
    if (goc.ThuatToan && typeof goc.ThuatToan.bayGio === 'function') {
      return goc.ThuatToan.bayGio().gio;
    }
    var d = new Date();
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    return h + ':' + m;
  }

  function coGiamChuyenDong() {
    return !!(goc.matchMedia && goc.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* ===================== Thông báo nổi ===================== */

  function thongBao(noiDung, loai) {
    var vung = $('vungThongBao');
    if (!vung || !noiDung) return;
    var the = taiLieu.createElement('div');
    the.className = 'thong-bao-noi' + (loai ? ' ' + loai : '');
    the.setAttribute('role', loai === 'loi' ? 'alert' : 'status');
    the.textContent = noiDung;
    vung.appendChild(the);

    setTimeout(function () {
      if (the.parentNode === vung) {
        vung.removeChild(the);
      }
    }, 4200);
  }

  /* ===================== Chế độ sáng / tối ===================== */

  function chuDeHeThong() {
    if (goc.matchMedia && goc.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'toi';
    }
    return 'sang';
  }

  function chuDeHienTai() {
    return taiLieu.documentElement.getAttribute('data-chu-de') === 'toi' ? 'toi' : 'sang';
  }

  function apChuDe(chuDe, luuLai) {
    var chuan = chuDe === 'toi' ? 'toi' : 'sang';
    taiLieu.documentElement.setAttribute('data-chu-de', chuan);
    if (luuLai) ghiLuuTru(KHOA_CHU_DE, chuan);

    var laToi = chuan === 'toi';
    var cacNut = taiLieu.querySelectorAll('[data-nut-chu-de]');
    cacNut.forEach(function (nut) {
      nut.setAttribute('aria-pressed', laToi ? 'true' : 'false');
      nut.setAttribute('aria-label', laToi ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối');
      nut.setAttribute('title', laToi ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối');

      var bieuTuongSang = nut.querySelector('[data-bieu-tuong-sang]');
      var bieuTuongToi = nut.querySelector('[data-bieu-tuong-toi]');
      var nhan = nut.querySelector('[data-nhan-chu-de]');
      if (bieuTuongSang) bieuTuongSang.hidden = !laToi;
      if (bieuTuongToi) bieuTuongToi.hidden = laToi;
      if (nhan) nhan.textContent = laToi ? 'Sáng' : 'Tối';
    });
  }

  function khoiTaoChuDe() {
    var daLuu = docLuuTru(KHOA_CHU_DE);
    apChuDe(daLuu || chuDeHeThong(), false);

    taiLieu.querySelectorAll('[data-nut-chu-de]').forEach(function (nut) {
      nut.addEventListener('click', function () {
        apChuDe(chuDeHienTai() === 'toi' ? 'sang' : 'toi', true);
      });
    });

    if (goc.matchMedia) {
      var mq = goc.matchMedia('(prefers-color-scheme: dark)');
      var xuLyDoiHeThong = function (e) {
        if (!docLuuTru(KHOA_CHU_DE)) {
          apChuDe(e.matches ? 'toi' : 'sang', false);
        }
      };
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', xuLyDoiHeThong);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(xuLyDoiHeThong);
      }
    }
  }

  /* ===================== Thanh trạng thái ===================== */

  function veTrangThaiKetNoi(loai, nhan, chiTiet) {
    trangThai.ketNoi = loai;
    var vien = $('vienKetNoi');
    var chu = $('chuKetNoi');
    var phu = $('chiTietKetNoi');
    if (vien) vien.setAttribute('data-trang-thai', loai);
    if (chu) chu.textContent = nhan;
    if (phu) {
      phu.textContent = chiTiet || '';
      phu.hidden = !chiTiet;
    }
  }

  function kiemTraKetNoi(coThongBao) {
    if (!goc.WebHocAPI || !goc.WebHocAPI.coMaBiMat()) {
      veTrangThaiKetNoi('mat-ket-noi', 'Chưa có mã bí mật', '');
      return Promise.resolve(false);
    }
    if (trangThai.dangPing) return Promise.resolve(false);

    trangThai.dangPing = true;
    var nut = $('nutKiemTraKetNoi');
    var bieuTuong = nut ? nut.querySelector('.bieu-tuong') : null;
    if (nut) nut.disabled = true;
    if (bieuTuong) bieuTuong.classList.add('dang-xoay');

    veTrangThaiKetNoi('dang-kiem-tra', 'Đang kiểm tra kết nối…', '');

    return goc.WebHocAPI.ping().then(function (ketQua) {
      trangThai.dangPing = false;
      trangThai.lanKiemTraCuoi = gioHienTai();
      if (nut) nut.disabled = false;
      if (bieuTuong) bieuTuong.classList.remove('dang-xoay');

      veTrangThaiKetNoi('da-ket-noi', 'Đã kết nối', 'Lúc ' + trangThai.lanKiemTraCuoi);
      if (coThongBao) thongBao('Kết nối máy chủ ổn định.', 'thanh-cong');
      phatSuKien('ket-noi', { ok: true, ketQua: ketQua });
      return true;
    }, function (loi) {
      trangThai.dangPing = false;
      if (nut) nut.disabled = false;
      if (bieuTuong) bieuTuong.classList.remove('dang-xoay');

      var ma = loi && loi.ma ? loi.ma : 'MAT_KET_NOI';
      if (ma === 'SAI_MA') {
        veTrangThaiKetNoi('sai-ma', 'Sai mã bí mật', 'Bấm "Đăng xuất mã" để nhập lại');
        if (coThongBao) thongBao('Mã bí mật không khớp với máy chủ.', 'loi');
      } else if (ma === 'CHUA_CAU_HINH') {
        veTrangThaiKetNoi('mat-ket-noi', 'Chưa cấu hình máy chủ', '');
        if (coThongBao) thongBao(loi.thongBao || 'Chưa cấu hình link máy chủ.', 'loi');
      } else {
        veTrangThaiKetNoi('mat-ket-noi', 'Chưa kết nối', 'Kiểm tra mạng rồi thử lại');
        if (coThongBao) thongBao((loi && loi.thongBao) || 'Không kết nối được máy chủ.', 'loi');
      }
      phatSuKien('ket-noi', { ok: false, loi: loi });
      return false;
    });
  }

  function capNhatTrangThaiChoGui() {
    if (!goc.WebHocAPI) return false;
    var coCho = !!goc.WebHocAPI.coLuotChoGui();
    var nhan = $('nhanLuotCho');
    var nut = $('nutGuiLaiLuotCho');

    if (nhan) {
      nhan.classList.toggle('co-luot', coCho);
      nhan.textContent = coCho ? 'Có lượt chưa gửi lên máy chủ' : 'Không có lượt chờ gửi';
    }
    if (nut) {
      nut.hidden = !coCho;
      if (!trangThai.dangGuiLai) {
        nut.disabled = false;
      }
    }
    return coCho;
  }

  function guiLaiLuotCho() {
    if (!goc.WebHocAPI || trangThai.dangGuiLai) return;
    if (!goc.WebHocAPI.coLuotChoGui()) {
      capNhatTrangThaiChoGui();
      thongBao('Không còn lượt chờ nào cần gửi.', 'thuong');
      return;
    }

    trangThai.dangGuiLai = true;
    var nut = $('nutGuiLaiLuotCho');
    var chuNut = $('chuNutGuiLai');
    if (nut) nut.disabled = true;
    if (chuNut) chuNut.textContent = 'Đang gửi lại…';

    goc.WebHocAPI.guiLaiLuotCho().then(function (ketQua) {
      trangThai.dangGuiLai = false;
      if (chuNut) chuNut.textContent = 'Gửi lại lượt chờ';
      capNhatTrangThaiChoGui();
      veTrangThaiKetNoi('da-ket-noi', 'Đã kết nối', 'Lúc ' + gioHienTai());
      thongBao(ketQua ? 'Đã gửi lại lượt chờ lên máy chủ.' : 'Không còn lượt chờ nào.', 'thanh-cong');
      phatSuKien('gui-lai-xong', { ok: true, ketQua: ketQua });
      if (goc.WebHocDuLieu) {
        goc.WebHocDuLieu.taiLai().catch(function () {});
      }
    }, function (loi) {
      trangThai.dangGuiLai = false;
      if (chuNut) chuNut.textContent = 'Gửi lại lượt chờ';
      capNhatTrangThaiChoGui();
      var thongDiep = (loi && loi.thongBao) || 'Chưa gửi được lượt chờ. Lượt vẫn được giữ an toàn trên máy.';
      thongBao(thongDiep, 'loi');
      if (loi && loi.ma === 'SAI_MA') {
        veTrangThaiKetNoi('sai-ma', 'Sai mã bí mật', 'Bấm "Đăng xuất mã" để nhập lại');
      }
      phatSuKien('gui-lai-xong', { ok: false, loi: loi });
    });
  }

  /* ===================== Điều hướng 7 tab ===================== */

  function tabTuHash() {
    var h = (goc.location.hash || '').replace(/^#/, '').trim();
    return TAB_HOP_LE[h] ? h : null;
  }

  function chuyenTab(tabId, tuyChon) {
    if (!TAB_HOP_LE[tabId]) tabId = 'tong-quat';
    var opts = tuyChon || {};
    trangThai.tab = tabId;

    var cacNut = taiLieu.querySelectorAll('.nut-tab[data-tab]');
    cacNut.forEach(function (nut) {
      var laChon = nut.getAttribute('data-tab') === tabId;
      nut.setAttribute('aria-selected', laChon ? 'true' : 'false');
      nut.setAttribute('tabindex', laChon ? '0' : '-1');
      if (laChon && !opts.boCuon) {
        try {
          nut.scrollIntoView({
            behavior: coGiamChuyenDong() ? 'auto' : 'smooth',
            inline: 'nearest',
            block: 'nearest'
          });
        } catch (e) { /* trình duyệt cũ bỏ qua */ }
      }
    });

    var cacBang = taiLieu.querySelectorAll('.bang-tab[data-bang-tab]');
    cacBang.forEach(function (bang) {
      var hien = bang.getAttribute('data-bang-tab') === tabId;
      bang.hidden = !hien;
    });

    if (!opts.boHash && goc.history && typeof goc.history.replaceState === 'function') {
      goc.history.replaceState(null, '', '#' + tabId);
    }

    phatSuKien('tab-doi', { tabId: tabId });
  }

  function khoiTaoThanhTab() {
    var thanh = $('thanhTab');
    if (!thanh) return;

    var cacNut = Array.prototype.slice.call(thanh.querySelectorAll('.nut-tab[data-tab]'));

    cacNut.forEach(function (nut, chiSo) {
      nut.addEventListener('click', function () {
        chuyenTab(nut.getAttribute('data-tab'));
      });

      nut.addEventListener('keydown', function (e) {
        var moi = null;
        if (e.key === 'ArrowRight') moi = (chiSo + 1) % cacNut.length;
        else if (e.key === 'ArrowLeft') moi = (chiSo - 1 + cacNut.length) % cacNut.length;
        else if (e.key === 'Home') moi = 0;
        else if (e.key === 'End') moi = cacNut.length - 1;

        if (moi !== null) {
          e.preventDefault();
          var mucTieu = cacNut[moi];
          chuyenTab(mucTieu.getAttribute('data-tab'));
          mucTieu.focus();
        }
      });
    });

    goc.addEventListener('hashchange', function () {
      var tuHash = tabTuHash();
      if (tuHash && tuHash !== trangThai.tab) {
        chuyenTab(tuHash, { boHash: true });
      }
    });
  }

  /* ===================== Màn hình nhập mã & Đăng xuất mã ===================== */

  function datThongBaoCong(noiDung, loai) {
    var hop = $('thongBaoCong');
    if (!hop) return;
    if (!noiDung) {
      hop.hidden = true;
      hop.textContent = '';
      hop.className = 'thong-bao-form';
      return;
    }
    hop.textContent = noiDung;
    hop.className = 'thong-bao-form ' + (loai || 'loi');
    hop.hidden = false;
  }

  function hienCongXacThuc() {
    var cong = $('congXacThuc');
    var ungDung = $('ungDung');
    var nutTam = $('nutVaoChoKetNoi');
    if (ungDung) ungDung.hidden = true;
    if (cong) cong.hidden = false;
    if (nutTam) nutTam.hidden = true;
    datThongBaoCong('');

    var oMa = $('oMaBiMat');
    if (oMa) {
      oMa.value = '';
      oMa.type = 'password';
      capNhatNutAnHienMa(false);
      setTimeout(function () { oMa.focus(); }, 30);
    }
  }

  function taiDuLieuBanDau() {
    if (!goc.WebHocDuLieu || !goc.WebHocAPI || !goc.WebHocAPI.coMaBiMat()) return;
    if (goc.WebHocDuLieu.dangTai()) return;
    goc.WebHocDuLieu.taiLai().catch(function () {
      /* Lỗi tải đã được phát qua sự kiện 'loi' của WebHocDuLieu để từng tab hiển thị */
    });
  }

  function hienUngDung(boPing) {
    var cong = $('congXacThuc');
    var ungDung = $('ungDung');
    if (cong) cong.hidden = true;
    if (ungDung) ungDung.hidden = false;

    chuyenTab(tabTuHash() || trangThai.tab || 'tong-quat', { boCuon: true, boHash: !tabTuHash() });
    capNhatTrangThaiChoGui();

    if (!boPing) {
      kiemTraKetNoi(false);
    }

    taiDuLieuBanDau();
  }

  function capNhatNutAnHienMa(dangHien) {
    var nut = $('nutAnHienMa');
    if (!nut) return;
    nut.setAttribute('aria-pressed', dangHien ? 'true' : 'false');
    nut.setAttribute('aria-label', dangHien ? 'Ẩn mã bí mật' : 'Hiện mã bí mật');
    var mo = nut.querySelector('[data-mat-mo]');
    var dong = nut.querySelector('[data-mat-dong]');
    if (mo) mo.hidden = dangHien;
    if (dong) dong.hidden = !dangHien;
  }

  function khoiTaoCongXacThuc() {
    var form = $('formMaBiMat');
    var oMa = $('oMaBiMat');
    var nutAnHien = $('nutAnHienMa');
    var nutVao = $('nutVaoWeb');
    var nutVaoTam = $('nutVaoChoKetNoi');

    if (nutAnHien && oMa) {
      nutAnHien.addEventListener('click', function () {
        var seHien = oMa.type === 'password';
        oMa.type = seHien ? 'text' : 'password';
        capNhatNutAnHienMa(seHien);
        oMa.focus();
      });
    }

    if (nutVaoTam) {
      nutVaoTam.addEventListener('click', function () {
        if (!goc.WebHocAPI || !goc.WebHocAPI.coMaBiMat()) return;
        veTrangThaiKetNoi('mat-ket-noi', 'Chưa kết nối', 'Bấm "Kiểm tra" khi có mạng');
        hienUngDung(true);
      });
    }

    if (form && oMa) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ma = (oMa.value || '').trim();
        if (!ma) {
          datThongBaoCong('Vui lòng nhập mã bí mật để tiếp tục.', 'loi');
          oMa.focus();
          return;
        }

        datThongBaoCong('');
        if (nutVaoTam) nutVaoTam.hidden = true;
        if (nutVao) {
          nutVao.disabled = true;
          nutVao.textContent = 'Đang kiểm tra kết nối…';
        }

        goc.WebHocAPI.datMaBiMat(ma);

        goc.WebHocAPI.ping().then(function (ketQua) {
          if (nutVao) {
            nutVao.disabled = false;
            nutVao.textContent = 'Vào Web học';
          }
          oMa.value = '';
          oMa.type = 'password';
          capNhatNutAnHienMa(false);

          trangThai.lanKiemTraCuoi = gioHienTai();
          veTrangThaiKetNoi('da-ket-noi', 'Đã kết nối', 'Lúc ' + trangThai.lanKiemTraCuoi);
          hienUngDung(true);
          thongBao('Đã kết nối với máy chủ Web học.', 'thanh-cong');
          phatSuKien('dang-nhap', { ketQua: ketQua });
          phatSuKien('ket-noi', { ok: true, ketQua: ketQua });
        }, function (loi) {
          if (nutVao) {
            nutVao.disabled = false;
            nutVao.textContent = 'Vào Web học';
          }
          var maLoi = loi && loi.ma ? loi.ma : 'MAT_KET_NOI';

          if (maLoi === 'SAI_MA') {
            // Xóa ngay mã sai khỏi trình duyệt
            goc.WebHocAPI.xoaMaBiMat();
            datThongBaoCong((loi && loi.thongBao) || 'Mã bí mật không đúng. Vui lòng kiểm tra lại.', 'loi');
            oMa.focus();
            oMa.select();
          } else {
            datThongBaoCong(
              ((loi && loi.thongBao) || 'Chưa kết nối được máy chủ.') +
              ' Mã đã được giữ tạm — bạn có thể thử lại hoặc vào khung chờ kết nối.',
              'canh-bao'
            );
            if (nutVaoTam) nutVaoTam.hidden = false;
          }
        });
      });
    }
  }

  /* ===================== Hộp thoại đăng xuất mã ===================== */

  function moHopThoaiDangXuat() {
    var nen = $('hopThoaiDangXuat');
    if (!nen) return;
    phanTuTruocHopThoai = taiLieu.activeElement;

    var canhBao = $('canhBaoDangXuatCho');
    if (canhBao && goc.WebHocAPI) {
      canhBao.hidden = !goc.WebHocAPI.coLuotChoGui();
    }

    nen.hidden = false;
    var nutHuy = $('nutHuyDangXuat');
    if (nutHuy) nutHuy.focus();
  }

  function dongHopThoaiDangXuat() {
    var nen = $('hopThoaiDangXuat');
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    if (phanTuTruocHopThoai && typeof phanTuTruocHopThoai.focus === 'function') {
      phanTuTruocHopThoai.focus();
    }
    phanTuTruocHopThoai = null;
  }

  function thucHienDangXuat() {
    dongHopThoaiDangXuat();
    if (goc.WebHocAPI) goc.WebHocAPI.xoaMaBiMat();
    if (goc.WebHocUI) goc.WebHocUI.monDangChon = null;
    trangThai.ketNoi = 'chua-kiem-tra';
    trangThai.lanKiemTraCuoi = null;
    hienCongXacThuc();
    thongBao('Đã đăng xuất mã bí mật khỏi trình duyệt này.', 'thuong');
    phatSuKien('dang-xuat', {});
  }

  function khoiTaoDangXuat() {
    var nutMo = $('nutDangXuat');
    var nutHuy = $('nutHuyDangXuat');
    var nutXacNhan = $('nutXacNhanDangXuat');
    var nen = $('hopThoaiDangXuat');

    if (nutMo) nutMo.addEventListener('click', moHopThoaiDangXuat);
    if (nutHuy) nutHuy.addEventListener('click', dongHopThoaiDangXuat);
    if (nutXacNhan) nutXacNhan.addEventListener('click', thucHienDangXuat);

    if (nen) {
      nen.addEventListener('click', function (e) {
        if (e.target === nen) dongHopThoaiDangXuat();
      });
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nen && !nen.hidden) {
        dongHopThoaiDangXuat();
      }
    });
  }

  /* ===================== Khởi chạy ===================== */

  function khoiTao() {
    khoiTaoChuDe();
    khoiTaoThanhTab();
    khoiTaoCongXacThuc();
    khoiTaoDangXuat();

    var nutPing = $('nutKiemTraKetNoi');
    if (nutPing) {
      nutPing.addEventListener('click', function () {
        kiemTraKetNoi(true);
      });
    }

    var nutGuiLai = $('nutGuiLaiLuotCho');
    if (nutGuiLai) {
      nutGuiLai.addEventListener('click', guiLaiLuotCho);
    }

    goc.addEventListener('storage', function () {
      capNhatTrangThaiChoGui();
    });

    taiLieu.addEventListener('visibilitychange', function () {
      if (!taiLieu.hidden && goc.WebHocAPI && goc.WebHocAPI.coMaBiMat()) {
        capNhatTrangThaiChoGui();
      }
    });

    if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
      goc.WebHocDuLieu.on('cap-nhat', function () {
        capNhatTrangThaiChoGui();
        if (trangThai.ketNoi !== 'da-ket-noi') {
          trangThai.lanKiemTraCuoi = gioHienTai();
          veTrangThaiKetNoi('da-ket-noi', 'Đã kết nối', 'Lúc ' + trangThai.lanKiemTraCuoi);
        }
      });
      goc.WebHocDuLieu.on('loi', function (loi) {
        capNhatTrangThaiChoGui();
        if (loi && loi.ma === 'SAI_MA') {
          veTrangThaiKetNoi('sai-ma', 'Sai mã bí mật', 'Bấm "Đăng xuất mã" để nhập lại');
        }
      });
    }

    if (goc.WebHocAPI && goc.WebHocAPI.coMaBiMat()) {
      hienUngDung(false);
    } else {
      hienCongXacThuc();
    }
  }

  /* ===================== Giao diện mở rộng cho các tab sau (T12–T19) ===================== */

  goc.WebHocUI = {
    TABS: DANH_SACH_TAB.slice(),
    monDangChon: null,
    chuyenTab: chuyenTab,
    tabHienTai: function () { return trangThai.tab; },
    vungTab: function (tabId) {
      return taiLieu.querySelector('[data-vung-tab="' + tabId + '"]');
    },
    kiemTraKetNoi: function () { return kiemTraKetNoi(false); },
    capNhatTrangThaiChoGui: capNhatTrangThaiChoGui,
    chuDeHienTai: chuDeHienTai,
    datChuDe: function (chuDe) { apChuDe(chuDe, true); },
    thongBao: thongBao,
    on: dangKySuKien
  };

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
