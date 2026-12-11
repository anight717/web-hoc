/**
 * Web học — Tab Rep (T18; SPEC.md mục 3.1 rep, 4.15, 10.1, 10.3).
 * Chỉ gọi WebHocDuLieu, bộ điều khiển rep và WebHocUI.
 * Không tự tính độ dài, giờ nghỉ, trần, gia hạn, giờ vượt hay phút học; chỉ gán chữ bằng textContent.
 */
(function (goc, taiLieu) {
  'use strict';

  var DANH_SACH_TRANG_THAI = [
    { ma: 'cao', ten: 'Cao', dauHieu: 'Tỉnh, muốn làm' },
    { ma: 'binh-thuong', ten: 'Bình thường', dauHieu: 'Cần vài phút nhập cuộc' },
    { ma: 'yeu', ten: 'Yếu', dauHieu: 'Khó khởi động, dễ xao nhãng' },
    { ma: 'can', ten: 'Cạn', dauHieu: 'Đọc mà không vào' }
  ];

  var TEN_TRANG_THAI = {
    'cao': 'Cao',
    'binh-thuong': 'Bình thường',
    'yeu': 'Yếu',
    'can': 'Cạn'
  };

  var TEN_PHA = {
    'hoc': 'Đang học',
    'vuot': 'Vượt giờ',
    'nghi': 'Đang nghỉ',
    'xong': 'Đã xong'
  };

  var LOI_NHAC_MO_REP = [
    'Đọc lại điểm dừng và bước đầu tiên',
    'Chốt mục tiêu có con số cụ thể',
    'Dọn gọn mặt bàn',
    'Để điện thoại ra xa tầm tay',
    'Chọn sẵn âm thanh trước khi bắt đầu'
  ];

  var LOI_KHUYEN_NGHI_NEN = [
    'Rời khỏi chỗ ngồi, duỗi người',
    'Đi bộ nhẹ vài phút',
    'Nhìn ra xa để thư giãn mắt',
    'Uống một ngụm nước'
  ];

  var LOI_KHUYEN_NGHI_TRANH = [
    'Không lướt mạng xã hội hay đọc tin ngắn',
    'Không bắt đầu việc khó hay mở bài mới'
  ];

  var PHEP_THU_GIAY = 120;

  var amThanhCtx = null;
  var boDemId = null;
  var chuongDaKeu = {};

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    dangGuiLenh: false,
    loiLenh: null,          // { thongBao, thuLai }

    dk: null,               // bộ điều khiển rep hiện tại (giữ xuyên 'cap-nhat' để không mất choDong)
    snapshotBuoc: null,     // { id, buoc, coTheGiaHan, qua90, hetGioNghi, phepThuHet }
    elDongHo: null,         // phần tử hiển thị đồng hồ để cập nhật mượt mỗi giây
    elPhepThuDongHo: null,  // phần tử hiển thị đếm ngược 2 phút phép thử
    elNutLamTiep: null,     // nút "Làm tiếp" ở bước đóng (ẩn khi quá giờ dự kiến)

    phepThu: null,          // { ketThucLuc, daHet } | null
    nhacPhepThuKhong: false,
    giaHanMo: false,
    giaHanPhut: null,

    formMo: {
      trangThai: null,
      kieuViec: 'mon',      // 'mon' | 'khac'
      monId: '',
      monTuUICuoi: undefined,
      viecKhac: '',
      mucTieu: '',
      soMucTieu: '',
      doDai: null
    },

    formDong: {
      repId: null,
      diemDung: '',
      buocSau: '',
      dat: '',
      phutNghi: null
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

  function xoaCon(el) {
    while (el && el.firstChild) el.removeChild(el.firstChild);
  }

  function gioVietNam(ms) {
    if (ms === null || ms === undefined || !isFinite(Number(ms))) return '—';
    var d = new Date(Number(ms) + 7 * 3600000);
    var h = String(d.getUTCHours()).padStart(2, '0');
    var m = String(d.getUTCMinutes()).padStart(2, '0');
    return h + ':' + m;
  }

  function dinhDangNgay(chuoiNgay) {
    if (!chuoiNgay) return '';
    var p = String(chuoiNgay).split('-');
    if (p.length !== 3) return String(chuoiNgay);
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function dinhDangGiay(tongGiay) {
    var s = Math.max(0, Math.floor(Number(tongGiay) || 0));
    var phut = Math.floor(s / 60);
    var giay = s % 60;
    return String(phut).padStart(2, '0') + ':' + String(giay).padStart(2, '0');
  }

  function nhanTrangThai(ma) {
    return (ma && TEN_TRANG_THAI[ma]) || String(ma || '');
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

  /* ===================== Chuông Web Audio API ===================== */

  function keuChuong() {
    try {
      var Ctx = goc.AudioContext || goc.webkitAudioContext;
      if (!Ctx) return;
      if (!amThanhCtx) amThanhCtx = new Ctx();
      if (amThanhCtx.state === 'suspended' && typeof amThanhCtx.resume === 'function') {
        var r = amThanhCtx.resume();
        if (r && typeof r.catch === 'function') r.catch(function () {});
      }
      var t0 = amThanhCtx.currentTime;
      var cacNot = [
        { tanSo: 880, tre: 0 },
        { tanSo: 660, tre: 0.32 }
      ];
      cacNot.forEach(function (n) {
        var bd = t0 + n.tre;
        var osc = amThanhCtx.createOscillator();
        var gain = amThanhCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.tanSo, bd);
        gain.gain.setValueAtTime(0.0001, bd);
        gain.gain.exponentialRampToValueAtTime(0.35, bd + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, bd + 0.9);
        osc.connect(gain);
        gain.connect(amThanhCtx.destination);
        osc.start(bd);
        osc.stop(bd + 1);
      });
    } catch (e) {
      /* Trình duyệt chặn âm thanh hoặc không hỗ trợ — bỏ qua, không báo */
    }
  }

  function keuChuongMotLan(repId, moc) {
    if (!repId || !moc) return;
    var khoa = repId + ':' + moc;
    if (chuongDaKeu[khoa]) return;
    chuongDaKeu[khoa] = true;
    keuChuong();
  }

  /**
   * Đánh dấu các mốc đã đi qua khi gắn vào một rep sẵn có từ máy chủ (sau khi tải lại trang)
   * để không kêu lại mốc đã qua.
   */
  function danhDauMocDaQua(repId, st) {
    if (!repId || !st) return;
    if (st.buoc === 'hoi-den-gio' || st.buoc === 'vuot' || st.buoc === 'dong' || st.buoc === 'nghi' || st.buoc === 'xong') {
      chuongDaKeu[repId + ':hoi-den-gio'] = true;
    }
    if (st.buoc === 'xong' || (st.buoc === 'nghi' && st.nghi && st.nghi.hetGio)) {
      chuongDaKeu[repId + ':het-nghi'] = true;
    }
  }

  /* ===================== Quản lý bộ đếm & điều khiển rep ===================== */

  function dungBoDem() {
    if (boDemId !== null) {
      goc.clearInterval(boDemId);
      boDemId = null;
    }
  }

  function datLaiTrangThaiRepCucBo() {
    trangThai.phepThu = null;
    trangThai.nhacPhepThuKhong = false;
    trangThai.giaHanMo = false;
    trangThai.giaHanPhut = null;
    trangThai.formDong = { repId: null, diemDung: '', buocSau: '', dat: '', phutNghi: null };
    trangThai.snapshotBuoc = null;
    trangThai.elDongHo = null;
    trangThai.elPhepThuDongHo = null;
    trangThai.elNutLamTiep = null;
  }

  function batBoDem() {
    dungBoDem();
    boDemId = goc.setInterval(nhipDem, 1000);
  }

  function kiemTraVaKeuChuong(repId, st) {
    if (!repId || !st) return;
    if (st.buoc === 'hoi-den-gio') {
      keuChuongMotLan(repId, 'hoi-den-gio');
    } else if (st.buoc === 'nghi' && st.nghi && st.nghi.hetGio) {
      keuChuongMotLan(repId, 'het-nghi');
    }
  }

  function taoSnapshot(repId, st) {
    return {
      id: repId,
      buoc: st.buoc,
      coTheGiaHan: !!st.coTheGiaHan,
      qua90: !!st.qua90,
      hetGioNghi: !!(st.nghi && st.nghi.hetGio),
      phepThuHet: !!(trangThai.phepThu && trangThai.phepThu.daHet)
    };
  }

  function khacSnapshot(a, b) {
    if (!a || !b) return true;
    return a.id !== b.id || a.buoc !== b.buoc || a.coTheGiaHan !== b.coTheGiaHan ||
      a.qua90 !== b.qua90 || a.hetGioNghi !== b.hetGioNghi || a.phepThuHet !== b.phepThuHet;
  }

  /**
   * Đồng bộ bộ điều khiển rep hiện tại với WebHocDuLieu.
   * Giữ nguyên instance dk hiện có nếu rep vẫn chưa xong (bảo toàn bước 'dong').
   * Trả về trạng thái st từ dk.trangThai(), hoặc null nếu không có rep chưa xong.
   */
  function dongBoDieuKhien() {
    if (!goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) {
      dungBoDem();
      trangThai.dk = null;
      return null;
    }

    if (trangThai.dk) {
      try {
        var stCu = trangThai.dk.trangThai();
        if (stCu && stCu.buoc !== 'xong') {
          kiemTraVaKeuChuong(trangThai.dk.id, stCu);
          if (boDemId === null) batBoDem();
          return stCu;
        }
      } catch (e) {
        /* Rep không còn trong dữ liệu hoặc đã bị xóa */
      }
      trangThai.dk = null;
      trangThai.loiLenh = null;
      datLaiTrangThaiRepCucBo();
    }

    var dkMoi = null;
    try {
      dkMoi = goc.WebHocDuLieu.repHienTai();
    } catch (e) {
      dkMoi = null;
    }

    if (dkMoi) {
      try {
        var stMoi = dkMoi.trangThai();
        if (stMoi && stMoi.buoc !== 'xong') {
          trangThai.dk = dkMoi;
          danhDauMocDaQua(dkMoi.id, stMoi);
          batBoDem();
          return stMoi;
        }
      } catch (e) {
        /* Bỏ qua nếu không đọc được trạng thái */
      }
    }

    dungBoDem();
    trangThai.dk = null;
    return null;
  }

  /** Nhịp 1 giây duy nhất cho rep đang chạy (và đồng hồ phép thử 2 phút nếu đang mở). */
  function nhipDem() {
    if (!trangThai.dk || !goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) {
      dungBoDem();
      return;
    }

    var st;
    try {
      st = trangThai.dk.trangThai();
    } catch (e) {
      dungBoDem();
      trangThai.dk = null;
      trangThai.loiLenh = null;
      datLaiTrangThaiRepCucBo();
      veTab();
      return;
    }

    if (!st || st.buoc === 'xong') {
      dungBoDem();
      trangThai.dk = null;
      trangThai.loiLenh = null;
      datLaiTrangThaiRepCucBo();
      veTab();
      return;
    }

    kiemTraVaKeuChuong(trangThai.dk.id, st);

    // Nếu đang mở phép thử 2 phút mà đã hết giờ rep (rời khỏi 'hoc') thì thoát phép thử
    if (trangThai.phepThu && st.buoc !== 'hoc') {
      trangThai.phepThu = null;
    }

    // Cập nhật đồng hồ phép thử 2 phút (nếu đang chạy)
    if (trangThai.phepThu && !trangThai.phepThu.daHet) {
      var conPhepThu = Math.max(0, Math.ceil((trangThai.phepThu.ketThucLuc - Date.now()) / 1000));
      if (conPhepThu <= 0) {
        trangThai.phepThu.daHet = true;
      } else if (trangThai.elPhepThuDongHo) {
        trangThai.elPhepThuDongHo.textContent = dinhDangGiay(conPhepThu);
      }
    }

    var snapMoi = taoSnapshot(trangThai.dk.id, st);
    if (khacSnapshot(trangThai.snapshotBuoc, snapMoi)) {
      veTab();
      return;
    }

    // Cùng bước: chỉ cập nhật chữ đồng hồ để không làm mất focus khi người dùng đang gõ
    if (trangThai.elDongHo) {
      if (st.buoc === 'hoc') {
        trangThai.elDongHo.textContent = dinhDangGiay(st.conLaiGiay);
      } else if (st.buoc === 'vuot') {
        trangThai.elDongHo.textContent = 'Vượt giờ +' + dinhDangGiay(st.vuotGiay);
      } else if (st.buoc === 'nghi' && st.nghi) {
        trangThai.elDongHo.textContent = dinhDangGiay(st.nghi.conLaiGiay);
      }
    }

    if (st.buoc === 'dong' && trangThai.elNutLamTiep && st.rep && Date.now() >= st.rep.ketThucDuKien) {
      trangThai.elNutLamTiep.hidden = true;
    }
  }

  /* ===================== Chạy lệnh bất đồng bộ & Thử lại ===================== */

  function chayLenh(taoPromise, khiThanhCong) {
    if (trangThai.dangGuiLenh) return;
    trangThai.dangGuiLenh = true;
    trangThai.loiLenh = null;

    var hua;
    try {
      hua = Promise.resolve(taoPromise());
    } catch (e) {
      hua = Promise.reject(e);
    }
    veTab();

    hua.then(function (kq) {
      trangThai.dangGuiLenh = false;
      trangThai.loiLenh = null;
      if (typeof khiThanhCong === 'function') khiThanhCong(kq);
      veTab();
    }, function (loi) {
      trangThai.dangGuiLenh = false;
      var msg = giaiThichLoi(loi);
      thongBao(msg, 'loi');
      trangThai.loiLenh = {
        thongBao: msg,
        thuLai: function () { chayLenh(taoPromise, khiThanhCong); }
      };
      veTab();
    });
  }

  function veDaiLoiLenh() {
    if (!trangThai.loiLenh) return null;
    var dai = tao('div', 'rep-loi-lenh');
    dai.setAttribute('role', 'alert');
    dai.appendChild(tao('span', 'rep-loi-lenh-chu', trangThai.loiLenh.thongBao));

    var nhom = tao('div', 'rep-loi-lenh-nut');
    var nutThu = tao('button', 'nut nut-chinh nut-nho', 'Thử lại');
    nutThu.type = 'button';
    nutThu.disabled = trangThai.dangGuiLenh;
    nutThu.addEventListener('click', function () {
      if (trangThai.loiLenh && typeof trangThai.loiLenh.thuLai === 'function') {
        trangThai.loiLenh.thuLai();
      }
    });

    var nutAn = tao('button', 'nut nut-phu nut-nho', 'Ẩn');
    nutAn.type = 'button';
    nutAn.disabled = trangThai.dangGuiLenh;
    nutAn.addEventListener('click', function () {
      trangThai.loiLenh = null;
      veTab();
    });

    nhom.appendChild(nutThu);
    nhom.appendChild(nutAn);
    dai.appendChild(nhom);
    return dai;
  }

  /* ===================== Phần 1: Đầu tab (Tập trung hôm nay + Rep hôm nay) ===================== */

  function veDauTab() {
    var cum = tao('div', 'rep-dau-cum');

    // 1A. Tập trung hôm nay
    var tt = goc.WebHocDuLieu.tapTrungHomNay();
    var theTapTrung = tao('section', 'the rep-the-tap-trung');
    theTapTrung.setAttribute('aria-label', 'Tập trung hôm nay');

    var hangTren = tao('div', 'rep-tap-trung-tren');
    var benTrai = tao('div', 'rep-tap-trung-tieu-de-nhom');
    benTrai.appendChild(tao('span', 'rep-nhan-nho', 'Tập trung hôm nay'));

    var soChinh = tao('div', 'rep-tap-trung-so');
    var soPhut = tao('strong', 'rep-so-dam', String(tt.phut));
    soChinh.appendChild(soPhut);
    soChinh.appendChild(tao('span', 'rep-so-tran', ' / ' + tt.tran + ' phút'));
    benTrai.appendChild(soChinh);
    hangTren.appendChild(benTrai);

    var conLaiText = tt.vuotTran || tt.conLai <= 0
      ? 'Đã chạm trần hôm nay'
      : 'Còn lại ' + tt.conLai + ' phút';
    var nhanConLai = tao('span', 'rep-nhan-con-lai' + (tt.vuotTran ? ' cham-tran' : ''), conLaiText);
    hangTren.appendChild(nhanConLai);
    theTapTrung.appendChild(hangTren);

    var tiLe = tt.tran > 0 ? Math.min(100, Math.round((tt.phut / tt.tran) * 100)) : 0;
    var ranh = tao('div', 'rep-thanh-nen');
    ranh.setAttribute('role', 'progressbar');
    ranh.setAttribute('aria-valuemin', '0');
    ranh.setAttribute('aria-valuemax', String(tt.tran));
    ranh.setAttribute('aria-valuenow', String(tt.phut));
    ranh.setAttribute('aria-label', 'Phút tập trung hôm nay so với trần');
    var thanh = tao('div', 'rep-thanh-lap' + (tt.vuotTran ? ' cham-tran' : ''));
    thanh.style.width = tiLe + '%';
    ranh.appendChild(thanh);
    theTapTrung.appendChild(ranh);

    cum.appendChild(theTapTrung);

    // 1B. Danh sách rep hôm nay
    var dsRep = goc.WebHocDuLieu.repHomNay();
    var theHomNay = tao('section', 'the rep-the-hom-nay');
    theHomNay.setAttribute('aria-label', 'Rep hôm nay');

    var dauDs = tao('div', 'rep-ds-dau');
    dauDs.appendChild(tao('h3', 'rep-tieu-de-muc', 'Rep hôm nay'));
    dauDs.appendChild(tao('span', 'rep-ds-dem', dsRep.length + ' rep'));
    theHomNay.appendChild(dauDs);

    if (!dsRep.length) {
      theHomNay.appendChild(tao('p', 'rep-ds-trong', 'Chưa có rep nào hôm nay.'));
    } else {
      var dsEl = tao('ul', 'rep-ds-list');
      dsRep.forEach(function (r) {
        var muc = tao('li', 'rep-dong-item' + (r.pha !== 'xong' ? ' dang-chay' : ''));

        var dongTren = tao('div', 'rep-dong-tren');
        dongTren.appendChild(tao('span', 'rep-dong-gio', gioVietNam(r.batDau)));
        dongTren.appendChild(tao('span', 'rep-dong-mon', r.tenMon || r.viecKhac || 'Không rõ việc'));
        dongTren.appendChild(tao('span', 'rep-nhan-trang-thai tt-' + (r.trangThai || 'binh-thuong'), nhanTrangThai(r.trangThai)));

        if (r.pha && r.pha !== 'xong') {
          dongTren.appendChild(tao('span', 'rep-nhan-pha', TEN_PHA[r.pha] || r.pha));
        }
        muc.appendChild(dongTren);

        var dongDuoi = tao('div', 'rep-dong-duoi');
        if (r.mucTieu) {
          dongDuoi.appendChild(tao('span', 'rep-dong-muc-tieu', r.mucTieu));
        }

        var chiSo = tao('div', 'rep-dong-chi-so');
        if (r.soMucTieu !== null && r.soMucTieu !== undefined) {
          var datChu = (r.dat !== null && r.dat !== undefined) ? String(r.dat) : '—';
          chiSo.appendChild(tao('span', 'rep-chi-so-dat', 'Đạt ' + datChu + ' / ' + r.soMucTieu));
        }

        if (r.phutHoc !== null && r.phutHoc !== undefined) {
          chiSo.appendChild(tao('span', 'rep-chi-so-phut', r.phutHoc + ' phút'));
        } else if (r.doDai) {
          chiSo.appendChild(tao('span', 'rep-chi-so-phut', 'Dự kiến ' + r.doDai + ' phút'));
        }

        if (Number(r.phutVuot) > 0) {
          chiSo.appendChild(tao('span', 'rep-the-nhan nhan-vuot', 'vượt ' + r.phutVuot + ' phút'));
        }
        if (r.dungSom) {
          chiSo.appendChild(tao('span', 'rep-the-nhan nhan-dung-som', 'dừng sớm'));
        }
        dongDuoi.appendChild(chiSo);
        muc.appendChild(dongDuoi);
        dsEl.appendChild(muc);
      });
      theHomNay.appendChild(dsEl);
    }

    cum.appendChild(theHomNay);
    return cum;
  }

  /* ===================== Phần 2: Khung mở rep (khi không có rep chưa xong) ===================== */

  function dongBoChonMonMacDinh(dsMon) {
    var fm = trangThai.formMo;
    var monTuUI = goc.WebHocUI ? goc.WebHocUI.monDangChon : null;

    if (!dsMon.length) {
      fm.kieuViec = 'khac';
      fm.monId = '';
      return;
    }

    var hopLeHienTai = fm.monId && dsMon.some(function (m) { return m.id === fm.monId; });
    if (monTuUI && monTuUI !== fm.monTuUICuoi && dsMon.some(function (m) { return m.id === monTuUI; })) {
      fm.monTuUICuoi = monTuUI;
      if (fm.kieuViec === 'mon' || !fm.viecKhac) {
        fm.kieuViec = 'mon';
        fm.monId = monTuUI;
      }
    } else if (!hopLeHienTai) {
      fm.monId = dsMon[0].id;
    }
  }

  function veKhoiThongTinMoRep(vung) {
    xoaCon(vung);
    var fm = trangThai.formMo;
    var thamSo = null;
    if (fm.kieuViec === 'mon' && fm.monId) {
      thamSo = { monId: fm.monId };
    } else if (fm.kieuViec === 'khac' && String(fm.viecKhac || '').trim()) {
      thamSo = { viecKhac: String(fm.viecKhac).trim() };
    }
    if (!thamSo) return;

    var info;
    try {
      info = goc.WebHocDuLieu.thongTinMoRep(thamSo);
    } catch (e) {
      return;
    }
    if (!info) return;

    if (info.repTruoc) {
      var rt = info.repTruoc;
      var khungTruoc = tao('div', 'rep-truoc-khung');
      var dauTruoc = tao('div', 'rep-truoc-dau');
      dauTruoc.appendChild(tao('span', 'rep-truoc-tieu-de', 'Rep trước'));
      var phu = [];
      if (rt.ngay) phu.push(dinhDangNgay(rt.ngay));
      if (rt.soMucTieu !== null && rt.soMucTieu !== undefined) {
        phu.push('Đạt ' + (rt.dat !== null && rt.dat !== undefined ? rt.dat : '—') + ' / ' + rt.soMucTieu);
      }
      if (phu.length) dauTruoc.appendChild(tao('span', 'rep-truoc-phu', phu.join(' · ')));
      khungTruoc.appendChild(dauTruoc);

      var danhMuc = tao('dl', 'rep-truoc-dl');
      var d1 = tao('div', 'rep-truoc-dong');
      d1.appendChild(tao('dt', '', 'Điểm dừng'));
      d1.appendChild(tao('dd', '', rt.diemDung || '—'));
      danhMuc.appendChild(d1);

      var d2 = tao('div', 'rep-truoc-dong');
      d2.appendChild(tao('dt', '', 'Bước sau'));
      d2.appendChild(tao('dd', '', rt.buocSau || '—'));
      danhMuc.appendChild(d2);

      khungTruoc.appendChild(danhMuc);
      vung.appendChild(khungTruoc);
    }

    if (info.nhacDo3Rep && info.loiNhac) {
      var khungNhac = tao('div', 'rep-nhac-3rep');
      khungNhac.setAttribute('role', 'status');
      khungNhac.appendChild(tao('strong', 'rep-nhac-3rep-tieu-de', 'Gợi ý đổi cách (không chặn mở rep)'));
      khungNhac.appendChild(tao('p', 'rep-nhac-3rep-chu', info.loiNhac));
      vung.appendChild(khungNhac);
    }
  }

  function guiMoRep() {
    chayLenh(
      function () {
        var fm = trangThai.formMo;
        var g = goc.WebHocDuLieu.goiYRep(fm.trangThai);
        var payload = {
          trangThai: fm.trangThai,
          mucTieu: String(fm.mucTieu || '').trim(),
          soMucTieu: fm.soMucTieu === '' ? NaN : Number(fm.soMucTieu)
        };
        if (fm.kieuViec === 'mon' && fm.monId) {
          payload.monId = fm.monId;
        } else {
          payload.viecKhac = String(fm.viecKhac || '').trim();
        }
        if (g && g.moDuoc) {
          payload.doDai = g.min === g.max
            ? g.doDai
            : (fm.doDai === null || fm.doDai === undefined || fm.doDai === '' ? g.doDai : Number(fm.doDai));
        }
        return goc.WebHocDuLieu.moRep(payload);
      },
      function (dkMoi) {
        trangThai.dk = dkMoi;
        datLaiTrangThaiRepCucBo();
        trangThai.formMo.mucTieu = '';
        trangThai.formMo.soMucTieu = '';
        trangThai.formMo.doDai = null;
        keuChuongMotLan(dkMoi.id, 'mo');
        batBoDem();
      }
    );
  }

  function veKhungMoRep() {
    var the = tao('section', 'the rep-the-chinh');
    the.setAttribute('aria-label', 'Mở rep mới');

    var dau = tao('div', 'rep-the-dau');
    dau.appendChild(tao('h3', 'rep-tieu-de-lon', 'Mở rep mới'));
    dau.appendChild(tao('p', 'rep-mo-ta-nho', 'Chọn trạng thái hiện tại để lấy độ dài tập trung và giờ nghỉ phù hợp.'));
    the.appendChild(dau);

    var fm = trangThai.formMo;
    var dsMon = goc.WebHocDuLieu.danhSachMon();
    dongBoChonMonMacDinh(dsMon);

    // 4 nút trạng thái
    var luoiTT = tao('div', 'rep-luoi-trang-thai');
    luoiTT.setAttribute('role', 'group');
    luoiTT.setAttribute('aria-label', 'Chọn trạng thái năng lượng');

    DANH_SACH_TRANG_THAI.forEach(function (item) {
      var dangChon = fm.trangThai === item.ma;
      var nut = tao('button', 'rep-nut-tt tt-' + item.ma + (dangChon ? ' dang-chon' : ''));
      nut.type = 'button';
      nut.setAttribute('aria-pressed', dangChon ? 'true' : 'false');
      nut.disabled = trangThai.dangGuiLenh;

      nut.appendChild(tao('span', 'rep-nut-tt-ten', item.ten));
      nut.appendChild(tao('span', 'rep-nut-tt-dau-hieu', item.dauHieu));

      nut.addEventListener('click', function () {
        if (fm.trangThai === item.ma) return;
        fm.trangThai = item.ma;
        trangThai.loiLenh = null;
        try {
          var goiY = goc.WebHocDuLieu.goiYRep(item.ma);
          fm.doDai = goiY && goiY.moDuoc ? String(goiY.doDai) : null;
        } catch (e) {
          fm.doDai = null;
        }
        veTab();
      });
      luoiTT.appendChild(nut);
    });
    the.appendChild(luoiTT);

    if (!fm.trangThai) {
      the.appendChild(tao('p', 'rep-goi-y-chon', 'Hãy chọn một trong bốn trạng thái ở trên để xem gợi ý mở rep.'));
      return the;
    }

    var g;
    try {
      g = goc.WebHocDuLieu.goiYRep(fm.trangThai);
    } catch (e) {
      the.appendChild(tao('p', 'rep-loi-inline', giaiThichLoi(e)));
      return the;
    }

    if (!g.moDuoc) {
      var khungChan = tao('div', 'rep-khung-loi-khuyen');
      khungChan.setAttribute('role', 'status');
      khungChan.appendChild(tao('h4', 'rep-loi-khuyen-tieu-de', g.lyDo === 'can' ? 'Không mở rep khi đang Cạn' : 'Không mở thêm rep hôm nay'));
      khungChan.appendChild(tao('p', 'rep-loi-khuyen-chu', g.loiKhuyen || 'Chưa thể mở rep lúc này.'));
      the.appendChild(khungChan);
      return the;
    }

    // Khởi tạo giá trị mặc định độ dài khi chưa có
    if (g.min === g.max || fm.doDai === null || fm.doDai === undefined) {
      fm.doDai = String(g.doDai);
    }

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    var form = tao('form', 'rep-form-mo');
    form.noValidate = true;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      guiMoRep();
    });

    // Chọn Môn hoặc Việc khác
    var nhomViec = tao('div', 'nhom-truong');
    nhomViec.appendChild(tao('span', 'nhan-truong', 'Môn học hoặc việc khác'));

    var chuyenKieu = tao('div', 'rep-chuyen-kieu');
    var nutKieuMon = tao('button', 'rep-nut-kieu' + (fm.kieuViec === 'mon' ? ' dang-chon' : ''), 'Môn học');
    nutKieuMon.type = 'button';
    nutKieuMon.disabled = !dsMon.length || trangThai.dangGuiLenh;
    nutKieuMon.setAttribute('aria-pressed', fm.kieuViec === 'mon' ? 'true' : 'false');

    var nutKieuKhac = tao('button', 'rep-nut-kieu' + (fm.kieuViec === 'khac' ? ' dang-chon' : ''), 'Việc khác');
    nutKieuKhac.type = 'button';
    nutKieuKhac.disabled = trangThai.dangGuiLenh;
    nutKieuKhac.setAttribute('aria-pressed', fm.kieuViec === 'khac' ? 'true' : 'false');

    chuyenKieu.appendChild(nutKieuMon);
    chuyenKieu.appendChild(nutKieuKhac);
    nhomViec.appendChild(chuyenKieu);

    var vungThongTinTruoc = tao('div', 'rep-vung-truoc');

    if (fm.kieuViec === 'mon' && dsMon.length) {
      var selMon = tao('select', 'o-nhap');
      selMon.id = 'repChonMon';
      selMon.disabled = trangThai.dangGuiLenh;
      dsMon.forEach(function (m) {
        var opt = tao('option', '', m.ten);
        opt.value = m.id;
        if (m.id === fm.monId) opt.selected = true;
        selMon.appendChild(opt);
      });
      selMon.addEventListener('change', function () {
        fm.monId = selMon.value;
        veKhoiThongTinMoRep(vungThongTinTruoc);
      });
      nhomViec.appendChild(selMon);
    } else {
      var inpViec = tao('input', 'o-nhap');
      inpViec.id = 'repViecKhac';
      inpViec.type = 'text';
      inpViec.placeholder = 'Nhập tên việc (ví dụ: Viết bài nghiên cứu, đọc tài liệu…)';
      inpViec.value = fm.viecKhac;
      inpViec.disabled = trangThai.dangGuiLenh;
      inpViec.addEventListener('input', function () {
        fm.viecKhac = inpViec.value;
        veKhoiThongTinMoRep(vungThongTinTruoc);
      });
      nhomViec.appendChild(inpViec);
      if (!dsMon.length) {
        nhomViec.appendChild(tao('p', 'rep-ghi-chu-nho', 'Chưa có môn học nào trên web — bạn có thể nhập trực tiếp việc khác.'));
      }
    }

    nutKieuMon.addEventListener('click', function () {
      if (!dsMon.length || fm.kieuViec === 'mon') return;
      fm.kieuViec = 'mon';
      if (!fm.monId && dsMon.length) fm.monId = dsMon[0].id;
      veTab();
    });
    nutKieuKhac.addEventListener('click', function () {
      if (fm.kieuViec === 'khac') return;
      fm.kieuViec = 'khac';
      veTab();
    });

    form.appendChild(nhomViec);
    veKhoiThongTinMoRep(vungThongTinTruoc);
    form.appendChild(vungThongTinTruoc);

    // Mục tiêu bằng chữ + Số mục tiêu
    var hangMucTieu = tao('div', 'rep-luoi-2cot');

    var nhomMT = tao('div', 'nhom-truong');
    var lblMT = tao('label', 'nhan-truong', 'Mục tiêu rep');
    lblMT.setAttribute('for', 'repMucTieu');
    var inpMT = tao('input', 'o-nhap');
    inpMT.id = 'repMucTieu';
    inpMT.type = 'text';
    inpMT.required = true;
    inpMT.placeholder = 'Ví dụ: Làm 8 bài dạng A, ôn 15 thẻ…';
    inpMT.value = fm.mucTieu;
    inpMT.disabled = trangThai.dangGuiLenh;
    inpMT.addEventListener('input', function () { fm.mucTieu = inpMT.value; });
    nhomMT.appendChild(lblMT);
    nhomMT.appendChild(inpMT);
    hangMucTieu.appendChild(nhomMT);

    var nhomSoMT = tao('div', 'nhom-truong');
    var lblSoMT = tao('label', 'nhan-truong', 'Số mục tiêu (> 0)');
    lblSoMT.setAttribute('for', 'repSoMucTieu');
    var inpSoMT = tao('input', 'o-nhap');
    inpSoMT.id = 'repSoMucTieu';
    inpSoMT.type = 'number';
    inpSoMT.min = '1';
    inpSoMT.step = 'any';
    inpSoMT.inputMode = 'decimal';
    inpSoMT.required = true;
    inpSoMT.placeholder = 'Ví dụ: 8';
    inpSoMT.value = fm.soMucTieu;
    inpSoMT.disabled = trangThai.dangGuiLenh;
    inpSoMT.addEventListener('input', function () { fm.soMucTieu = inpSoMT.value; });
    nhomSoMT.appendChild(lblSoMT);
    nhomSoMT.appendChild(inpSoMT);
    hangMucTieu.appendChild(nhomSoMT);

    form.appendChild(hangMucTieu);

    // Độ dài & Giờ nghỉ dự kiến
    var khungThoiLuong = tao('div', 'rep-khung-thoi-luong');

    var oDoDai = tao('div', 'rep-o-thoi-luong');
    oDoDai.appendChild(tao('span', 'rep-nhan-nho', 'Độ dài rep'));
    if (g.min === g.max) {
      oDoDai.appendChild(tao('strong', 'rep-gia-tri-tl', g.doDai + ' phút'));
    } else {
      var bocDoDai = tao('div', 'rep-boc-nhap-phut');
      var inpDoDai = tao('input', 'o-nhap rep-o-phut');
      inpDoDai.id = 'repDoDai';
      inpDoDai.type = 'number';
      inpDoDai.min = String(g.min);
      inpDoDai.max = String(g.max);
      inpDoDai.step = '1';
      inpDoDai.inputMode = 'numeric';
      inpDoDai.value = fm.doDai;
      inpDoDai.disabled = trangThai.dangGuiLenh;
      inpDoDai.addEventListener('input', function () { fm.doDai = inpDoDai.value; });
      bocDoDai.appendChild(inpDoDai);
      bocDoDai.appendChild(tao('span', 'rep-don-vi-phut', 'phút (' + g.min + '–' + g.max + ')'));
      oDoDai.appendChild(bocDoDai);
    }
    if (g.rutNgan) {
      oDoDai.appendChild(tao('p', 'rep-ghi-chu-rut-ngan', 'Rút ngắn theo trần còn ' + g.conLaiTran + ' phút'));
    }
    khungThoiLuong.appendChild(oDoDai);

    if (g.nghi) {
      var oNghi = tao('div', 'rep-o-thoi-luong');
      oNghi.appendChild(tao('span', 'rep-nhan-nho', 'Giờ nghỉ dự kiến'));
      var chuNghi = g.nghi.phut + ' phút';
      if (g.nghi.min < g.nghi.max) {
        chuNghi += ' (khoảng ' + g.nghi.min + '–' + g.nghi.max + ' phút)';
      }
      oNghi.appendChild(tao('strong', 'rep-gia-tri-tl', chuNghi));
      khungThoiLuong.appendChild(oNghi);
    }

    form.appendChild(khungThoiLuong);

    // Lời nhắc mở rep ngắn
    var khungNhacMo = tao('div', 'rep-nhac-mo');
    khungNhacMo.appendChild(tao('span', 'rep-nhac-mo-tieu-de', 'Trước khi bấm Mở rep'));
    var dsNhac = tao('ul', 'rep-nhac-mo-ds');
    LOI_NHAC_MO_REP.forEach(function (dong) {
      dsNhac.appendChild(tao('li', '', dong));
    });
    khungNhacMo.appendChild(dsNhac);
    form.appendChild(khungNhacMo);

    var hangNut = tao('div', 'rep-hang-nut');
    var nutMo = tao('button', 'nut nut-chinh rep-nut-lon', trangThai.dangGuiLenh ? 'Đang mở rep…' : 'Mở rep');
    nutMo.type = 'submit';
    nutMo.disabled = trangThai.dangGuiLenh;
    hangNut.appendChild(nutMo);
    form.appendChild(hangNut);

    the.appendChild(form);
    return the;
  }

  /* ===================== Phần 3: Màn rep đang chạy ===================== */

  function veThongTinRepTren(rep) {
    var khung = tao('div', 'rep-active-dau');

    var hangNhan = tao('div', 'rep-active-nhan');
    hangNhan.appendChild(tao('span', 'rep-nhan-trang-thai tt-' + (rep.trangThai || 'binh-thuong'), nhanTrangThai(rep.trangThai)));
    hangNhan.appendChild(tao('span', 'rep-active-phut', 'Dự kiến ' + rep.doDai + ' phút'));
    if (rep.giaHan) {
      hangNhan.appendChild(tao('span', 'rep-the-nhan nhan-gia-han', 'Đã gia hạn'));
    }
    hangNhan.appendChild(tao('span', 'rep-active-gio-bd', 'Mở lúc ' + gioVietNam(rep.batDau)));
    khung.appendChild(hangNhan);

    khung.appendChild(tao('h3', 'rep-active-ten', rep.tenMon || rep.viecKhac || 'Rep tập trung'));

    var dongMT = tao('p', 'rep-active-muc-tieu');
    dongMT.appendChild(tao('span', '', 'Mục tiêu: ' + (rep.mucTieu || '—')));
    if (rep.soMucTieu !== null && rep.soMucTieu !== undefined) {
      dongMT.appendChild(tao('span', 'rep-active-so-mt', ' (' + rep.soMucTieu + ')'));
    }
    khung.appendChild(dongMT);

    return khung;
  }

  /** Bước "hoc": đồng hồ đếm ngược, gia hạn (khi đủ điều kiện), phép thử 2 phút. */
  function veBuocHoc(dk, st) {
    var the = tao('section', 'the rep-the-chinh rep-buoc-hoc');
    the.setAttribute('aria-label', 'Rep đang học');
    the.appendChild(veThongTinRepTren(st.rep));

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    // Màn phép thử 2 phút
    if (trangThai.phepThu) {
      var pt = trangThai.phepThu;
      var khungPT = tao('div', 'rep-phep-thu');
      khungPT.appendChild(tao('span', 'rep-nhan-nho', 'Phép thử 2 phút'));
      khungPT.appendChild(tao('h4', 'rep-phep-thu-tieu-de', 'Gấp tài liệu, nói lại phần vừa làm'));

      if (!pt.daHet) {
        var conPT = Math.max(0, Math.ceil((pt.ketThucLuc - Date.now()) / 1000));
        var dhPT = tao('div', 'rep-dong-ho rep-dong-ho-phep-thu', dinhDangGiay(conPT));
        dhPT.setAttribute('aria-live', 'off');
        trangThai.elPhepThuDongHo = dhPT;
        khungPT.appendChild(dhPT);

        khungPT.appendChild(tao('p', 'rep-phep-thu-phu', 'Chờ hết 2 phút rồi tự đánh giá xem bạn có nói lại trôi chảy không.'));

        var nutHuyPT = tao('button', 'nut nut-phu', 'Quay lại học');
        nutHuyPT.type = 'button';
        nutHuyPT.disabled = trangThai.dangGuiLenh;
        nutHuyPT.addEventListener('click', function () {
          trangThai.phepThu = null;
          trangThai.elPhepThuDongHo = null;
          trangThai.loiLenh = null;
          veTab();
        });
        khungPT.appendChild(nutHuyPT);
      } else {
        khungPT.appendChild(tao('p', 'rep-phep-thu-cau-hoi', 'Nói trôi chảy?'));
        var hangPT = tao('div', 'rep-hang-nut giua');

        var nutCo = tao('button', 'nut nut-chinh', trangThai.dangGuiLenh ? 'Đang lưu…' : 'Có — sang đóng rep');
        nutCo.type = 'button';
        nutCo.disabled = trangThai.dangGuiLenh;
        nutCo.addEventListener('click', function () {
          chayLenh(
            function () { return dk.ghiPhepThu(true); },
            function (kq) {
              trangThai.phepThu = null;
              trangThai.elPhepThuDongHo = null;
              trangThai.nhacPhepThuKhong = false;
              if (kq && kq.dong) {
                trangThai.formDong = { repId: dk.id, diemDung: '', buocSau: '', dat: '', phutNghi: null };
              }
            }
          );
        });

        var nutKhong = tao('button', 'nut nut-phu', trangThai.dangGuiLenh ? 'Đang lưu…' : 'Không — làm tiếp');
        nutKhong.type = 'button';
        nutKhong.disabled = trangThai.dangGuiLenh;
        nutKhong.addEventListener('click', function () {
          chayLenh(
            function () { return dk.ghiPhepThu(false); },
            function () {
              trangThai.phepThu = null;
              trangThai.elPhepThuDongHo = null;
              trangThai.nhacPhepThuKhong = true;
            }
          );
        });

        hangPT.appendChild(nutCo);
        hangPT.appendChild(nutKhong);
        khungPT.appendChild(hangPT);
      }

      // Hiện nhỏ thời gian còn lại của rep ở góc dưới phép thử
      var dongConRep = tao('p', 'rep-phep-thu-con-rep');
      dongConRep.appendChild(tao('span', '', 'Thời gian rep còn lại: '));
      var spanCon = tao('strong', '', dinhDangGiay(st.conLaiGiay));
      trangThai.elDongHo = spanCon;
      dongConRep.appendChild(spanCon);
      khungPT.appendChild(dongConRep);

      the.appendChild(khungPT);
      return the;
    }

    // Màn học bình thường
    var vungDH = tao('div', 'rep-vung-dong-ho');
    vungDH.appendChild(tao('span', 'rep-nhan-dong-ho', 'Còn lại'));
    var dh = tao('div', 'rep-dong-ho', dinhDangGiay(st.conLaiGiay));
    dh.setAttribute('aria-live', 'off');
    trangThai.elDongHo = dh;
    vungDH.appendChild(dh);
    the.appendChild(vungDH);

    if (trangThai.nhacPhepThuKhong) {
      var nhacGia = tao('div', 'rep-nhac-gia');
      nhacGia.setAttribute('role', 'status');
      nhacGia.appendChild(tao('span', '', "Cảm giác 'đủ rồi' là giả — làm tiếp đến hết rep"));
      var nutTatNhac = tao('button', 'nut nut-phu nut-nho', 'Đã hiểu');
      nutTatNhac.type = 'button';
      nutTatNhac.addEventListener('click', function () {
        trangThai.nhacPhepThuKhong = false;
        veTab();
      });
      nhacGia.appendChild(nutTatNhac);
      the.appendChild(nhacGia);
    }

    // Khung gia hạn (chỉ khi st.coTheGiaHan)
    if (st.coTheGiaHan && trangThai.giaHanMo) {
      var khungGH = tao('form', 'rep-khung-gia-han');
      khungGH.noValidate = true;
      var toiThieuGH = Math.min(st.giaHanToiDa, (st.rep.doDai || 60) + 1);
      if (trangThai.giaHanPhut === null || trangThai.giaHanPhut === undefined) {
        trangThai.giaHanPhut = String(st.giaHanToiDa);
      }

      var lblGH = tao('label', 'nhan-truong', 'Độ dài mới tính từ lúc bắt đầu (tối đa ' + st.giaHanToiDa + ' phút)');
      lblGH.setAttribute('for', 'repGiaHanPhut');
      khungGH.appendChild(lblGH);

      var hangGH = tao('div', 'rep-gia-han-hang');
      var inpGH = tao('input', 'o-nhap rep-o-phut');
      inpGH.id = 'repGiaHanPhut';
      inpGH.type = 'number';
      inpGH.min = String(toiThieuGH);
      inpGH.max = String(st.giaHanToiDa);
      inpGH.step = '1';
      inpGH.inputMode = 'numeric';
      inpGH.value = trangThai.giaHanPhut;
      inpGH.disabled = trangThai.dangGuiLenh;
      inpGH.addEventListener('input', function () { trangThai.giaHanPhut = inpGH.value; });
      hangGH.appendChild(inpGH);
      hangGH.appendChild(tao('span', 'rep-don-vi-phut', 'phút'));

      var nutXacNhanGH = tao('button', 'nut nut-chinh', trangThai.dangGuiLenh ? 'Đang gia hạn…' : 'Xác nhận gia hạn');
      nutXacNhanGH.type = 'submit';
      nutXacNhanGH.disabled = trangThai.dangGuiLenh;
      hangGH.appendChild(nutXacNhanGH);

      var nutHuyGH = tao('button', 'nut nut-phu', 'Hủy');
      nutHuyGH.type = 'button';
      nutHuyGH.disabled = trangThai.dangGuiLenh;
      nutHuyGH.addEventListener('click', function () {
        trangThai.giaHanMo = false;
        trangThai.loiLenh = null;
        veTab();
      });
      hangGH.appendChild(nutHuyGH);

      khungGH.appendChild(hangGH);
      khungGH.addEventListener('submit', function (e) {
        e.preventDefault();
        chayLenh(
          function () {
            var val = trangThai.giaHanPhut === null || trangThai.giaHanPhut === undefined || trangThai.giaHanPhut === ''
              ? st.giaHanToiDa
              : Number(trangThai.giaHanPhut);
            return dk.giaHan(val);
          },
          function () {
            trangThai.giaHanMo = false;
            trangThai.giaHanPhut = null;
            thongBao('Đã gia hạn rep.', 'thanh-cong');
          }
        );
      });
      the.appendChild(khungGH);
    }

    // Các nút hành động
    var hangNut = tao('div', 'rep-hang-nut giua');
    if (st.coTheGiaHan && !trangThai.giaHanMo) {
      var nutGiaHan = tao('button', 'nut nut-chinh', 'Gia hạn');
      nutGiaHan.type = 'button';
      nutGiaHan.disabled = trangThai.dangGuiLenh;
      nutGiaHan.addEventListener('click', function () {
        trangThai.giaHanMo = true;
        trangThai.giaHanPhut = String(st.giaHanToiDa || 90);
        trangThai.loiLenh = null;
        veTab();
      });
      hangNut.appendChild(nutGiaHan);
    }

    var nutDungSom = tao('button', 'nut nut-phu', 'Muốn dừng sớm');
    nutDungSom.type = 'button';
    nutDungSom.disabled = trangThai.dangGuiLenh;
    nutDungSom.addEventListener('click', function () {
      trangThai.giaHanMo = false;
      trangThai.loiLenh = null;
      trangThai.phepThu = { ketThucLuc: Date.now() + PHEP_THU_GIAY * 1000, daHet: false };
      veTab();
    });
    hangNut.appendChild(nutDungSom);

    the.appendChild(hangNut);
    return the;
  }

  /** Bước "hoi-den-gio": đã hết giờ dự kiến → chọn dừng đúng giờ hoặc vẫn đang làm. */
  function veBuocHoiDenGio(dk, st) {
    var the = tao('section', 'the rep-the-chinh rep-buoc-den-gio');
    the.setAttribute('aria-label', 'Đã hết giờ dự kiến');
    the.appendChild(veThongTinRepTren(st.rep));

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    var khungHoi = tao('div', 'rep-khung-thong-bao-moc');
    khungHoi.appendChild(tao('h4', 'rep-moc-tieu-de', 'Đã hết giờ dự kiến'));
    khungHoi.appendChild(tao('p', 'rep-moc-mo-ta', 'Chọn đúng trạng thái hiện tại để tính phút học chính xác.'));

    var hangNut = tao('div', 'rep-hang-nut giua');
    var nutDungGio = tao('button', 'nut nut-chinh', trangThai.dangGuiLenh ? 'Đang xử lý…' : 'Đã dừng đúng giờ');
    nutDungGio.type = 'button';
    nutDungGio.disabled = trangThai.dangGuiLenh;
    nutDungGio.addEventListener('click', function () {
      chayLenh(
        function () { return dk.denGio(true); },
        function () {
          trangThai.formDong = { repId: dk.id, diemDung: '', buocSau: '', dat: '', phutNghi: null };
        }
      );
    });

    var nutDangLam = tao('button', 'nut nut-phu', trangThai.dangGuiLenh ? 'Đang xử lý…' : 'Vẫn đang làm');
    nutDangLam.type = 'button';
    nutDangLam.disabled = trangThai.dangGuiLenh;
    nutDangLam.addEventListener('click', function () {
      chayLenh(
        function () { return dk.denGio(false); },
        function () {}
      );
    });

    hangNut.appendChild(nutDungGio);
    hangNut.appendChild(nutDangLam);
    khungHoi.appendChild(hangNut);
    the.appendChild(khungHoi);

    return the;
  }

  /** Bước "vuot": đếm lên giờ vượt, nhắc quá 90 phút, nút Xong / Dừng. */
  function veBuocVuot(dk, st) {
    var the = tao('section', 'the rep-the-chinh rep-buoc-vuot');
    the.setAttribute('aria-label', 'Rep đang vượt giờ');
    the.appendChild(veThongTinRepTren(st.rep));

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    var vungDH = tao('div', 'rep-vung-dong-ho');
    vungDH.appendChild(tao('span', 'rep-nhan-dong-ho nhan-canh-bao', 'Đang vượt giờ dự kiến'));
    var dh = tao('div', 'rep-dong-ho rep-dong-ho-vuot', 'Vượt giờ +' + dinhDangGiay(st.vuotGiay));
    dh.setAttribute('aria-live', 'off');
    trangThai.elDongHo = dh;
    vungDH.appendChild(dh);
    the.appendChild(vungDH);

    if (st.qua90) {
      var nhac90 = tao('div', 'rep-canh-bao-90');
      nhac90.setAttribute('role', 'status');
      nhac90.textContent = 'Rep đã quá 90 phút';
      the.appendChild(nhac90);
    }

    var hangNut = tao('div', 'rep-hang-nut giua');
    var nutXong = tao('button', 'nut nut-chinh rep-nut-lon', 'Xong / Dừng');
    nutXong.type = 'button';
    nutXong.disabled = trangThai.dangGuiLenh;
    nutXong.addEventListener('click', function () {
      try {
        dk.xongVuot();
        trangThai.loiLenh = null;
        trangThai.formDong = { repId: dk.id, diemDung: '', buocSau: '', dat: '', phutNghi: null };
        veTab();
      } catch (e) {
        thongBao(giaiThichLoi(e), 'loi');
      }
    });
    hangNut.appendChild(nutXong);
    the.appendChild(hangNut);

    return the;
  }

  /** Bước "dong": xem trước phút học/vượt/dừng sớm/nghỉ, nhập điểm dừng, bước sau, số đạt, giờ nghỉ. */
  function veBuocDong(dk, st) {
    var the = tao('section', 'the rep-the-chinh rep-buoc-dong');
    the.setAttribute('aria-label', 'Đóng rep');
    the.appendChild(veThongTinRepTren(st.rep));

    var x;
    try {
      x = dk.xemTruocDong();
    } catch (e) {
      the.appendChild(tao('p', 'rep-loi-inline', giaiThichLoi(e)));
      return the;
    }

    var fd = trangThai.formDong;
    if (fd.repId !== dk.id) {
      fd.repId = dk.id;
      fd.diemDung = '';
      fd.buocSau = '';
      fd.dat = '';
      fd.phutNghi = String(x.nghi.phut);
    } else if (fd.phutNghi === null || fd.phutNghi === undefined) {
      fd.phutNghi = String(x.nghi.phut);
    }

    // Tóm tắt phút học / vượt / dừng sớm
    var tomTat = tao('div', 'rep-dong-tom-tat');
    var oPhut = tao('div', 'rep-dong-stat');
    oPhut.appendChild(tao('span', 'rep-nhan-nho', 'Phút học'));
    oPhut.appendChild(tao('strong', 'rep-stat-so', x.phutHoc + ' phút'));
    tomTat.appendChild(oPhut);

    if (x.phutVuot > 0) {
      var oVuot = tao('div', 'rep-dong-stat');
      oVuot.appendChild(tao('span', 'rep-nhan-nho', 'Phút vượt'));
      oVuot.appendChild(tao('strong', 'rep-stat-so nhan-vuot-chu', 'Vượt ' + x.phutVuot + ' phút'));
      tomTat.appendChild(oVuot);
    }

    if (x.dungSom) {
      var oSom = tao('div', 'rep-dong-stat');
      oSom.appendChild(tao('span', 'rep-nhan-nho', 'Ghi chú'));
      oSom.appendChild(tao('span', 'rep-the-nhan nhan-dung-som', 'dừng sớm'));
      tomTat.appendChild(oSom);
    }
    the.appendChild(tomTat);

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    var form = tao('form', 'rep-form-dong');
    form.noValidate = true;

    // Điểm dừng
    var nhomDD = tao('div', 'nhom-truong');
    var lblDD = tao('label', 'nhan-truong', 'Điểm dừng (bắt buộc)');
    lblDD.setAttribute('for', 'repDiemDung');
    var inpDD = tao('textarea', 'o-nhap rep-textarea');
    inpDD.id = 'repDiemDung';
    inpDD.rows = 2;
    inpDD.required = true;
    inpDD.placeholder = 'Đang làm tới đâu? (ví dụ: Xong bài 6, còn phần cuối bài 7)';
    inpDD.value = fd.diemDung;
    inpDD.disabled = trangThai.dangGuiLenh;
    inpDD.addEventListener('input', function () { fd.diemDung = inpDD.value; });
    nhomDD.appendChild(lblDD);
    nhomDD.appendChild(inpDD);
    form.appendChild(nhomDD);

    // Bước đầu tiên của rep sau
    var nhomBS = tao('div', 'nhom-truong');
    var lblBS = tao('label', 'nhan-truong', 'Bước đầu tiên của rep sau (bắt buộc)');
    lblBS.setAttribute('for', 'repBuocSau');
    var inpBS = tao('textarea', 'o-nhap rep-textarea');
    inpBS.id = 'repBuocSau';
    inpBS.rows = 2;
    inpBS.required = true;
    inpBS.placeholder = 'Rep sau mở ra sẽ làm hành động cụ thể nào đầu tiên?';
    inpBS.value = fd.buocSau;
    inpBS.disabled = trangThai.dangGuiLenh;
    inpBS.addEventListener('input', function () { fd.buocSau = inpBS.value; });
    nhomBS.appendChild(lblBS);
    nhomBS.appendChild(inpBS);
    form.appendChild(nhomBS);

    // Số đạt + Giờ nghỉ
    var hang2 = tao('div', 'rep-luoi-2cot');

    var nhomDat = tao('div', 'nhom-truong');
    var lblDat = tao('label', 'nhan-truong', 'Số đạt');
    lblDat.setAttribute('for', 'repSoDat');
    var bocDat = tao('div', 'rep-boc-nhap-phut');
    var inpDat = tao('input', 'o-nhap rep-o-phut');
    inpDat.id = 'repSoDat';
    inpDat.type = 'number';
    inpDat.min = '0';
    inpDat.step = 'any';
    inpDat.inputMode = 'decimal';
    inpDat.required = true;
    inpDat.placeholder = '0';
    inpDat.value = fd.dat;
    inpDat.disabled = trangThai.dangGuiLenh;
    inpDat.addEventListener('input', function () { fd.dat = inpDat.value; });
    bocDat.appendChild(inpDat);
    bocDat.appendChild(tao('span', 'rep-don-vi-phut', '/ ' + st.rep.soMucTieu));
    nhomDat.appendChild(lblDat);
    nhomDat.appendChild(bocDat);
    hang2.appendChild(nhomDat);

    var nhomNghi = tao('div', 'nhom-truong');
    var dauNghi = tao('div', 'rep-nhan-hang');
    var lblNghi = x.nghi.min === x.nghi.max
      ? tao('span', 'nhan-truong', 'Giờ nghỉ')
      : tao('label', 'nhan-truong', 'Giờ nghỉ');
    if (x.nghi.min < x.nghi.max) lblNghi.setAttribute('for', 'repPhutNghi');
    dauNghi.appendChild(lblNghi);
    if (x.nghi.dai) {
      dauNghi.appendChild(tao('span', 'rep-the-nhan nhan-nghi-dai', 'nghỉ dài'));
    }
    nhomNghi.appendChild(dauNghi);

    if (x.nghi.min === x.nghi.max) {
      nhomNghi.appendChild(tao('div', 'rep-gia-tri-tinh', x.nghi.phut + ' phút'));
    } else {
      var bocNghi = tao('div', 'rep-boc-nhap-phut');
      var inpNghi = tao('input', 'o-nhap rep-o-phut');
      inpNghi.id = 'repPhutNghi';
      inpNghi.type = 'number';
      inpNghi.min = String(x.nghi.min);
      inpNghi.max = String(x.nghi.max);
      inpNghi.step = '1';
      inpNghi.inputMode = 'numeric';
      inpNghi.value = fd.phutNghi;
      inpNghi.disabled = trangThai.dangGuiLenh;
      inpNghi.addEventListener('input', function () { fd.phutNghi = inpNghi.value; });
      bocNghi.appendChild(inpNghi);
      bocNghi.appendChild(tao('span', 'rep-don-vi-phut', 'phút (' + x.nghi.min + '–' + x.nghi.max + ')'));
      nhomNghi.appendChild(bocNghi);
    }
    hang2.appendChild(nhomNghi);
    form.appendChild(hang2);

    var hangNut = tao('div', 'rep-hang-nut');
    var nutDong = tao('button', 'nut nut-chinh rep-nut-lon', trangThai.dangGuiLenh ? 'Đang đóng rep…' : 'Đóng rep');
    nutDong.type = 'submit';
    nutDong.disabled = trangThai.dangGuiLenh;
    hangNut.appendChild(nutDong);

    // Nếu vào bước này từ phép thử mà chưa đến giờ: nút "Làm tiếp" → dk.boDong()
    if (x.dungSom && Date.now() < st.rep.ketThucDuKien) {
      var nutLamTiep = tao('button', 'nut nut-phu', 'Làm tiếp');
      nutLamTiep.type = 'button';
      nutLamTiep.disabled = trangThai.dangGuiLenh;
      nutLamTiep.addEventListener('click', function () {
        var ok = false;
        try {
          ok = dk.boDong();
        } catch (e) {
          thongBao(giaiThichLoi(e), 'loi');
          return;
        }
        if (ok) {
          trangThai.loiLenh = null;
          trangThai.formDong = { repId: null, diemDung: '', buocSau: '', dat: '', phutNghi: null };
          veTab();
        } else {
          thongBao('Đã đến giờ kết thúc dự kiến, hãy hoàn tất đóng rep.', 'thuong');
          nutLamTiep.hidden = true;
        }
      });
      trangThai.elNutLamTiep = nutLamTiep;
      hangNut.appendChild(nutLamTiep);
    }

    form.appendChild(hangNut);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      chayLenh(
        function () {
          var phutNghiVal = x.nghi.min === x.nghi.max
            ? x.nghi.phut
            : (fd.phutNghi === null || fd.phutNghi === undefined || fd.phutNghi === '' ? x.nghi.phut : Number(fd.phutNghi));
          return dk.dong({
            diemDung: fd.diemDung,
            buocSau: fd.buocSau,
            dat: fd.dat === '' ? '' : Number(fd.dat),
            phutNghi: phutNghiVal
          });
        },
        function () {
          trangThai.formDong = { repId: null, diemDung: '', buocSau: '', dat: '', phutNghi: null };
          thongBao('Đã đóng rep. Bắt đầu giờ nghỉ.', 'thanh-cong');
        }
      );
    });

    the.appendChild(form);
    return the;
  }

  /** Bước "nghi": đếm ngược giờ nghỉ, lời khuyên nghỉ thật, hết giờ + nút Xong nghỉ. */
  function veBuocNghi(dk, st) {
    var the = tao('section', 'the rep-the-chinh rep-buoc-nghi');
    the.setAttribute('aria-label', 'Giờ nghỉ sau rep');

    var dau = tao('div', 'rep-active-dau');
    var hangNhan = tao('div', 'rep-active-nhan');
    hangNhan.appendChild(tao('span', 'rep-nhan-pha', 'Giờ nghỉ'));
    if (st.nghi && st.nghi.phutNghi) {
      hangNhan.appendChild(tao('span', 'rep-active-phut', st.nghi.phutNghi + ' phút'));
    }
    dau.appendChild(hangNhan);
    dau.appendChild(tao('h3', 'rep-active-ten', 'Nghỉ thật sau rep · ' + (st.rep.tenMon || st.rep.viecKhac || '')));
    the.appendChild(dau);

    var daiLoi = veDaiLoiLenh();
    if (daiLoi) the.appendChild(daiLoi);

    var hetGio = !!(st.nghi && st.nghi.hetGio);
    var vungDH = tao('div', 'rep-vung-dong-ho');
    if (hetGio) {
      vungDH.appendChild(tao('div', 'rep-het-gio-nghi', 'Hết giờ nghỉ'));
    } else {
      vungDH.appendChild(tao('span', 'rep-nhan-dong-ho', 'Nghỉ còn lại'));
    }
    var dh = tao('div', 'rep-dong-ho' + (hetGio ? ' het-gio' : ''), dinhDangGiay(st.nghi ? st.nghi.conLaiGiay : 0));
    dh.setAttribute('aria-live', 'off');
    trangThai.elDongHo = dh;
    vungDH.appendChild(dh);
    the.appendChild(vungDH);

    // Lời khuyên nghỉ thật
    var luoiNghi = tao('div', 'rep-luoi-nghi');

    var cotNen = tao('div', 'rep-cot-nghi nen');
    cotNen.appendChild(tao('h4', 'rep-cot-nghi-tieu-de', 'Nên làm khi nghỉ'));
    var dsNen = tao('ul', 'rep-cot-nghi-ds');
    LOI_KHUYEN_NGHI_NEN.forEach(function (d) { dsNen.appendChild(tao('li', '', d)); });
    cotNen.appendChild(dsNen);
    luoiNghi.appendChild(cotNen);

    var cotTranh = tao('div', 'rep-cot-nghi tranh');
    cotTranh.appendChild(tao('h4', 'rep-cot-nghi-tieu-de', 'Nên tránh'));
    var dsTranh = tao('ul', 'rep-cot-nghi-ds');
    LOI_KHUYEN_NGHI_TRANH.forEach(function (d) { dsTranh.appendChild(tao('li', '', d)); });
    cotTranh.appendChild(dsTranh);
    luoiNghi.appendChild(cotTranh);

    the.appendChild(luoiNghi);

    var hangNut = tao('div', 'rep-hang-nut giua');
    var nutXongNghi = tao('button', 'nut nut-chinh rep-nut-lon', trangThai.dangGuiLenh ? 'Đang kết thúc nghỉ…' : 'Xong nghỉ');
    nutXongNghi.type = 'button';
    nutXongNghi.disabled = trangThai.dangGuiLenh;
    nutXongNghi.addEventListener('click', function () {
      chayLenh(
        function () { return dk.xongNghi(); },
        function () {
          dungBoDem();
          trangThai.dk = null;
          datLaiTrangThaiRepCucBo();
          thongBao('Đã xong giờ nghỉ. Sẵn sàng cho rep kế tiếp.', 'thanh-cong');
        }
      );
    });
    hangNut.appendChild(nutXongNghi);
    the.appendChild(hangNut);

    return the;
  }

  /* ===================== Vẽ toàn bộ tab Rep ===================== */

  function veTrangThaiChoTai(vung) {
    var the = tao('div', 'the rep-the-trang-thai');
    if (trangThai.loiTai) {
      the.setAttribute('role', 'alert');
      the.appendChild(tao('h3', 'rep-tieu-de-muc', 'Chưa tải được dữ liệu Rep'));
      the.appendChild(tao('p', 'rep-mo-ta-nho', giaiThichLoi(trangThai.loiTai)));
      var nutThu = tao('button', 'nut nut-chinh', 'Thử tải lại');
      nutThu.type = 'button';
      nutThu.addEventListener('click', function () {
        trangThai.loiTai = null;
        if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.taiLai === 'function') {
          goc.WebHocDuLieu.taiLai().catch(function () {});
        }
      });
      the.appendChild(nutThu);
    } else {
      the.setAttribute('role', 'status');
      var hang = tao('div', 'rep-dang-tai-hang');
      hang.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      hang.appendChild(tao('span', '', 'Đang tải dữ liệu tập trung từ máy chủ…'));
      the.appendChild(hang);
    }
    vung.appendChild(the);
  }

  function veTab() {
    if (!trangThai.daGanDOM || !goc.WebHocUI) return;
    var vung = goc.WebHocUI.vungTab('rep');
    if (!vung) return;

    trangThai.elDongHo = null;
    trangThai.elPhepThuDongHo = null;
    trangThai.elNutLamTiep = null;
    xoaCon(vung);

    if (!goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) {
      dungBoDem();
      veTrangThaiChoTai(vung);
      return;
    }

    var boCuc = tao('div', 'rep-bo-cuc');

    if (trangThai.dangTai && !trangThai.dangGuiLenh) {
      var daiTai = tao('div', 'dai-trang-thai');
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

    if (trangThai.loiTai && !trangThai.loiLenh) {
      var daiLoiTai = tao('div', 'dai-trang-thai loi');
      daiLoiTai.setAttribute('role', 'alert');
      daiLoiTai.appendChild(tao('span', '', 'Lỗi đồng bộ: ' + giaiThichLoi(trangThai.loiTai)));
      var nhomLoi = tao('div', 'nhom-nut-tac-vu');
      var nutTaiLai = tao('button', 'nut nut-phu nut-nho', 'Thử tải lại');
      nutTaiLai.type = 'button';
      nutTaiLai.addEventListener('click', function () {
        trangThai.loiTai = null;
        goc.WebHocDuLieu.taiLai().catch(function () {});
      });
      var nutAn = tao('button', 'nut nut-phu nut-nho', 'Ẩn');
      nutAn.type = 'button';
      nutAn.addEventListener('click', function () {
        trangThai.loiTai = null;
        veTab();
      });
      nhomLoi.appendChild(nutTaiLai);
      nhomLoi.appendChild(nutAn);
      daiLoiTai.appendChild(nhomLoi);
      boCuc.appendChild(daiLoiTai);
    }

    // 1. Đầu tab: tập trung hôm nay + danh sách rep hôm nay
    boCuc.appendChild(veDauTab());

    // 2 hoặc 3: khung mở rep hoặc màn rep đang chạy
    var st = dongBoDieuKhien();
    if (!st || !trangThai.dk) {
      trangThai.snapshotBuoc = null;
      boCuc.appendChild(veKhungMoRep());
    } else {
      trangThai.snapshotBuoc = taoSnapshot(trangThai.dk.id, st);
      if (st.buoc === 'hoc') {
        boCuc.appendChild(veBuocHoc(trangThai.dk, st));
      } else if (st.buoc === 'hoi-den-gio') {
        boCuc.appendChild(veBuocHoiDenGio(trangThai.dk, st));
      } else if (st.buoc === 'vuot') {
        boCuc.appendChild(veBuocVuot(trangThai.dk, st));
      } else if (st.buoc === 'dong') {
        boCuc.appendChild(veBuocDong(trangThai.dk, st));
      } else if (st.buoc === 'nghi') {
        boCuc.appendChild(veBuocNghi(trangThai.dk, st));
      } else {
        dungBoDem();
        trangThai.dk = null;
        datLaiTrangThaiRepCucBo();
        boCuc.appendChild(veKhungMoRep());
      }
    }

    vung.appendChild(boCuc);
  }

  /* ===================== Gắn sự kiện & khởi chạy ===================== */

  if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
    goc.WebHocDuLieu.on('dang-tai', function (dang) {
      trangThai.dangTai = !!dang;
      if (dang) trangThai.loiTai = null;
      if (!trangThai.dangGuiLenh) veTab();
    });

    goc.WebHocDuLieu.on('cap-nhat', function () {
      trangThai.dangTai = false;
      trangThai.loiTai = null;
      veTab();
    });

    goc.WebHocDuLieu.on('loi', function (loi) {
      trangThai.dangTai = false;
      if (!trangThai.dangGuiLenh) {
        trangThai.loiTai = loi;
        veTab();
      }
    });
  }

  function khoiTao() {
    trangThai.daGanDOM = true;
    if (goc.WebHocDuLieu) {
      trangThai.dangTai = goc.WebHocDuLieu.dangTai();
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'rep') {
          veTab();
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        dungBoDem();
        trangThai.loiTai = null;
        trangThai.loiLenh = null;
        trangThai.dangGuiLenh = false;
        trangThai.dk = null;
        datLaiTrangThaiRepCucBo();
        trangThai.formMo = {
          trangThai: null,
          kieuViec: 'mon',
          monId: '',
          monTuUICuoi: undefined,
          viecKhac: '',
          mucTieu: '',
          soMucTieu: '',
          doDai: null
        };
      });
    }

    veTab();
  }

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
