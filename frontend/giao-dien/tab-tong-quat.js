/**
 * Web học — Tab Tổng quát (T14, SPEC.md mục 4.6, 4.7, 7, 10).
 * Chỉ đọc dữ liệu qua WebHocDuLieu; chỉ dùng ThuatToan.demNguocThi để tính đếm ngược.
 * Không gọi fetch trực tiếp, không tự tính màu/lịch/cấp/R, không dùng alert/confirm/prompt.
 */
(function (goc, taiLieu) {
  'use strict';

  var CHU_KY_CAP_NHAT_MS = 60000;

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    boDemPhut: null,
    dsLichThiHienTai: [] // [{ mon, daQua, phanTuDemNguoc }]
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

  function dinhDangNgayNgan(chuoiNgay) {
    if (!chuoiNgay) return '';
    var p = String(chuoiNgay).split('-');
    if (p.length !== 3) return String(chuoiNgay);
    return p[2] + '/' + p[1];
  }

  function layNgayTrongThang(chuoiNgay) {
    if (!chuoiNgay) return '';
    var p = String(chuoiNgay).split('-');
    return p.length === 3 ? p[2] : String(chuoiNgay);
  }

  function dinhDangPhut(soPhut) {
    var p = Math.max(0, Math.round(Number(soPhut) || 0));
    if (p < 60) return p + ' phút';
    var g = Math.floor(p / 60);
    var du = p % 60;
    return du > 0 ? g + ' giờ ' + du + ' phút' : g + ' giờ';
  }

  function dinhDangDemNguocDayDu(demNguoc) {
    if (!demNguoc) return null;
    if (demNguoc.daQua) {
      return { chu: 'Đã thi', lop: 'da-qua', daQua: true };
    }
    var ngay = Number(demNguoc.ngay) || 0;
    var gio = Number(demNguoc.gio) || 0;
    var phut = Number(demNguoc.phut) || 0;
    var chu;
    if (ngay > 0) {
      chu = 'Còn ' + ngay + ' ngày ' + gio + ' giờ ' + phut + ' phút';
    } else if (gio > 0) {
      chu = 'Còn ' + gio + ' giờ ' + phut + ' phút';
    } else {
      chu = 'Còn ' + phut + ' phút';
    }
    return { chu: chu, lop: ngay <= 7 ? 'gan-thi' : '', daQua: false };
  }

  function giaiThichLoi(loi) {
    if (!loi) return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
    if (loi.ma === 'XUNG_DOT') {
      return 'Dữ liệu trên máy chủ vừa thay đổi từ nơi khác. Đã tải lại bản mới nhất.';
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

  function vungTab() {
    if (goc.WebHocUI && typeof goc.WebHocUI.vungTab === 'function') {
      return goc.WebHocUI.vungTab('tong-quat');
    }
    return taiLieu.querySelector('[data-vung-tab="tong-quat"]');
  }

  function chuyenTab(tabId) {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab(tabId);
    }
  }

  function tinhDemNguoc(mon) {
    if (goc.ThuatToan && typeof goc.ThuatToan.demNguocThi === 'function') {
      return goc.ThuatToan.demNguocThi(mon);
    }
    return mon ? mon.demNguoc : null;
  }

  function layNgayHomNay(nhip14) {
    if (Array.isArray(nhip14) && nhip14.length) {
      return nhip14[nhip14.length - 1].ngay;
    }
    if (goc.ThuatToan && typeof goc.ThuatToan.bayGio === 'function') {
      return goc.ThuatToan.bayGio().ngay;
    }
    return '';
  }

  /* ===================== Tự cập nhật đếm ngược mỗi phút ===================== */

  function dungBoDemPhut() {
    if (trangThai.boDemPhut !== null) {
      clearInterval(trangThai.boDemPhut);
      trangThai.boDemPhut = null;
    }
  }

  function capNhatDemNguocHienTai() {
    if (!trangThai.dsLichThiHienTai.length) return;
    if (!goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) return;

    var canVeLai = false;
    for (var i = 0; i < trangThai.dsLichThiHienTai.length; i++) {
      var muc = trangThai.dsLichThiHienTai[i];
      var dnMoi = tinhDemNguoc(muc.mon);
      var daQuaMoi = !!(dnMoi && dnMoi.daQua);
      if (daQuaMoi !== muc.daQua) {
        canVeLai = true;
        break;
      }
      var ketQua = dinhDangDemNguocDayDu(dnMoi);
      if (ketQua && muc.phanTuDemNguoc) {
        muc.phanTuDemNguoc.textContent = ketQua.chu;
        muc.phanTuDemNguoc.className = 'dem-nguoc-thi tq-dem-nguoc' + (ketQua.lop ? ' ' + ketQua.lop : '');
      }
    }

    if (canVeLai) {
      veTab();
    }
  }

  function damBaoBoDemPhut() {
    var coMonSapThi = trangThai.dsLichThiHienTai.some(function (m) { return !m.daQua; });
    if (!coMonSapThi) {
      dungBoDemPhut();
      return;
    }
    if (trangThai.boDemPhut === null) {
      trangThai.boDemPhut = setInterval(capNhatDemNguocHienTai, CHU_KY_CAP_NHAT_MS);
    }
  }

  /* ===================== Phần 0: Dải thông báo Chấm lại (T43) ===================== */

  function veDaiThongBaoChamLai() {
    if (!goc.WebHocGocHoi || typeof goc.WebHocGocHoi.dsChamLai !== 'function') return null;
    var ds = goc.WebHocGocHoi.dsChamLai();
    if (!Array.isArray(ds) || !ds.length) return null;

    var soChoChon = 0;
    var soXong = 0;
    var soDoiMau = 0;

    ds.forEach(function (m) {
      if (!m) return;
      if (m.trangThai === 'cho-chon') {
        soChoChon += 1;
      } else if (m.trangThai === 'xong') {
        soXong += 1;
        if (m.doiMau) soDoiMau += 1;
      }
    });

    if (soChoChon === 0 && soXong === 0) return null;

    var cacPhan = [];
    if (soChoChon > 0) {
      cacPhan.push(soChoChon + ' mục chờ bạn chọn điểm');
    }
    if (soXong > 0) {
      cacPhan.push(soXong + ' mục đã chấm lại, ' + soDoiMau + ' mục đổi màu');
    }

    var dai = tao('div', 'tq-dai-cham-lai' + (soChoChon > 0 ? ' cho-chon' : ''));
    dai.setAttribute('role', 'status');

    var noiDung = tao('div', 'tq-dai-cham-lai-noi-dung');
    noiDung.appendChild(tao('span', 'tq-dai-cham-lai-nhan', 'Chấm lại'));
    noiDung.appendChild(tao('span', 'tq-dai-cham-lai-chu', cacPhan.join(' · ')));

    var nutXem = tao('button', 'nut nut-chinh tq-nut-xem-cham-lai', 'Xem');
    nutXem.type = 'button';
    nutXem.addEventListener('click', function () {
      chuyenTab('goc-hoi');
      if (goc.WebHocUI && typeof goc.WebHocUI.cuonToiChamLai === 'function') {
        goc.WebHocUI.cuonToiChamLai();
      }
    });

    dai.appendChild(noiDung);
    dai.appendChild(nutXem);
    return dai;
  }

  /* ===================== Phần 1: Lịch thi ===================== */

  function vePhanLichThi() {
    var phan = tao('section', 'phan-muc tq-phan-lich-thi');
    phan.setAttribute('aria-label', 'Lịch thi các môn');

    var dsGoc = goc.WebHocDuLieu.lichThi();
    var dsVoiDemNguoc = dsGoc.map(function (mon) {
      return { mon: mon, demNguoc: tinhDemNguoc(mon) };
    });

    // Đảm bảo môn chưa thi ở trước, môn đã thi xếp cuối ngay cả khi vừa qua giờ thi giữa chừng
    var sapThi = dsVoiDemNguoc.filter(function (x) { return !(x.demNguoc && x.demNguoc.daQua); });
    var daThi = dsVoiDemNguoc.filter(function (x) { return !!(x.demNguoc && x.demNguoc.daQua); });
    var dsSapXep = sapThi.concat(daThi);

    var thanh = tao('div', 'thanh-tac-vu');
    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    var tieuDe = tao('h3', 'tieu-de-phan', 'Lịch thi');
    nhomTieuDe.appendChild(tieuDe);
    if (dsSapXep.length) {
      var tomTat = sapThi.length > 0
        ? sapThi.length + ' môn sắp thi' + (daThi.length ? ' · ' + daThi.length + ' môn đã thi' : '')
        : daThi.length + ' môn đã thi';
      nhomTieuDe.appendChild(tao('p', 'mo-ta-phan', tomTat + ' · Tự cập nhật đếm ngược mỗi phút.'));
    } else {
      nhomTieuDe.appendChild(tao('p', 'mo-ta-phan', 'Theo dõi ngày thi, giờ thi, hình thức thi và thời gian đếm ngược.'));
    }

    var nhomNut = tao('div', 'nhom-nut-tac-vu');
    var nutTaiLai = tao('button', 'nut nut-phu nut-nho');
    nutTaiLai.type = 'button';
    nutTaiLai.disabled = trangThai.dangTai;
    nutTaiLai.appendChild(taoSvg([
      'M20 12a8 8 0 1 1-2.34-5.66',
      'M20 4v4.5h-4.5'
    ], trangThai.dangTai ? 'dang-xoay' : ''));
    nutTaiLai.appendChild(tao('span', '', 'Tải lại'));
    nutTaiLai.addEventListener('click', function () {
      goc.WebHocDuLieu.taiLai().catch(function () {});
    });

    var nutSangMon = tao('button', 'nut nut-phu nut-nho', 'Môn học →');
    nutSangMon.type = 'button';
    nutSangMon.addEventListener('click', function () {
      chuyenTab('mon-hoc');
    });

    nhomNut.appendChild(nutTaiLai);
    nhomNut.appendChild(nutSangMon);
    thanh.appendChild(nhomTieuDe);
    thanh.appendChild(nhomNut);
    phan.appendChild(thanh);

    trangThai.dsLichThiHienTai = [];

    if (!dsSapXep.length) {
      var trong = tao('div', 'the tq-khung-trong');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Chưa có môn nào có lịch thi'));
      trong.appendChild(tao('p', 'tq-trong-chu',
        'Sang tab Môn học để thêm môn hoặc bổ sung ngày, giờ và hình thức thi.'
      ));
      var nutDi = tao('button', 'nut nut-chinh nut-nho', 'Sang tab Môn học');
      nutDi.type = 'button';
      nutDi.addEventListener('click', function () {
        chuyenTab('mon-hoc');
      });
      trong.appendChild(nutDi);
      phan.appendChild(trong);
      return phan;
    }

    var danhSach = tao('div', 'tq-ds-lich-thi');
    dsSapXep.forEach(function (item) {
      var mon = item.mon;
      var dn = dinhDangDemNguocDayDu(item.demNguoc);
      var laDaThi = !!(dn && dn.daQua);

      var the = tao('article', 'the tq-dong-lich-thi' + (laDaThi ? ' da-thi' : ''));

      var cotTrai = tao('div', 'tq-lich-thi-thong-tin');
      var hangTen = tao('div', 'tq-lich-thi-hang-ten');
      hangTen.appendChild(tao('h4', 'tq-lich-thi-ten', mon.ten));
      if (mon.hinhThuc) {
        hangTen.appendChild(tao('span', 'nhan-hinh-thuc', mon.hinhThuc));
      } else {
        hangTen.appendChild(tao('span', 'nhan-hinh-thuc chua-co', 'Chưa rõ hình thức'));
      }

      var hangGio = tao('div', 'tq-lich-thi-ngay-gio');
      hangGio.appendChild(taoSvg([
        'M7 3v3M17 3v3M4 9h16',
        'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5Z'
      ]));
      var chuNgayGio = dinhDangNgay(mon.ngayThi) + (mon.gioThi ? ' · ' + mon.gioThi : '');
      hangGio.appendChild(tao('span', '', chuNgayGio));

      cotTrai.appendChild(hangTen);
      cotTrai.appendChild(hangGio);

      var cotPhai = tao('div', 'tq-lich-thi-dem-nguoc');
      var nhanDem = tao(
        'span',
        'dem-nguoc-thi tq-dem-nguoc' + (dn && dn.lop ? ' ' + dn.lop : ''),
        dn ? dn.chu : ''
      );
      cotPhai.appendChild(nhanDem);

      the.appendChild(cotTrai);
      the.appendChild(cotPhai);
      danhSach.appendChild(the);

      trangThai.dsLichThiHienTai.push({
        mon: mon,
        daQua: laDaThi,
        phanTuDemNguoc: nhanDem
      });
    });

    phan.appendChild(danhSach);
    return phan;
  }

  /* ===================== Phần 2: Đến hạn hôm nay theo môn ===================== */

  function vePhanDenHan(dsMon) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Đến hạn hôm nay theo môn');

    var monDenHan = dsMon.filter(function (m) { return (m.soDenHan || 0) > 0; });
    var tongMuc = monDenHan.reduce(function (s, m) { return s + (m.soDenHan || 0); }, 0);
    var tongPhut = monDenHan.reduce(function (s, m) { return s + (m.phutDenHan || 0); }, 0);

    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan', 'Đến hạn hôm nay'));
    if (monDenHan.length) {
      nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
        monDenHan.length + ' môn · ' + tongMuc + ' mục · ước ' + dinhDangPhut(tongPhut) + '.'
      ));
    } else {
      nhomTieuDe.appendChild(tao('p', 'mo-ta-phan', 'Mỗi lượt ôn tập trung một môn, không trộn môn.'));
    }
    phan.appendChild(nhomTieuDe);

    if (!monDenHan.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Hôm nay không có mục đến hạn'));
      trong.appendChild(tao('p', 'tq-trong-chu',
        'Bạn có thể học thêm câu mới ở tab Học hoặc ôn lại các lỗi trong Sổ lỗi.'
      ));
      phan.appendChild(trong);
      return phan;
    }

    var danhSach = tao('div', 'tq-ds-den-han');
    monDenHan.forEach(function (mon) {
      var the = tao('article', 'the tq-dong-den-han');

      var thongTin = tao('div', 'tq-den-han-thong-tin');
      thongTin.appendChild(tao('h4', 'tq-den-han-ten', mon.ten));

      var chiTiet = tao('div', 'tq-den-han-chi-tiet');
      chiTiet.appendChild(tao('span', 'tq-chi-so-noi', mon.soDenHan + ' mục đến hạn'));
      chiTiet.appendChild(tao('span', 'cham-ngan', '·'));
      chiTiet.appendChild(tao('span', '', 'Ước ' + dinhDangPhut(mon.phutDenHan)));
      if ((mon.soDoiSau || 0) > 0) {
        chiTiet.appendChild(tao('span', 'cham-ngan', '·'));
        chiTiet.appendChild(tao('span', 'tq-doi-sau', 'Dời sang ngày sau: ' + mon.soDoiSau + ' mục'));
      }
      thongTin.appendChild(chiTiet);

      var nutOn = tao('button', 'nut nut-chinh nut-nho tq-nut-on-mon', 'Ôn môn này');
      nutOn.type = 'button';
      nutOn.setAttribute('aria-label', 'Ôn môn ' + mon.ten);
      nutOn.addEventListener('click', function () {
        if (goc.WebHocUI) {
          goc.WebHocUI.monDangChon = mon.id;
        }
        chuyenTab('on-tap');
      });

      the.appendChild(thongTin);
      the.appendChild(nutOn);
      danhSach.appendChild(the);
    });

    phan.appendChild(danhSach);
    return phan;
  }

  /* ===================== Phần 3: Lỗi cần làm lại ===================== */

  function vePhanLoiCanLamLai(monTheoId) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Lỗi cần làm lại');

    var dsLoi = goc.WebHocDuLieu.loiCanLamLai();
    var toiDa5 = dsLoi.slice(0, 5);

    var thanh = tao('div', 'thanh-tac-vu');
    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan',
      'Lỗi cần làm lại' + (dsLoi.length ? ' (' + dsLoi.length + ')' : '')
    ));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
      'Hiển thị tối đa 5 lỗi đến hạn làm lại; các câu "Chắc mà sai" luôn ở đầu.'
    ));

    var nutSoLoi = tao('button', 'nut nut-phu nut-nho', 'Sang Sổ lỗi →');
    nutSoLoi.type = 'button';
    nutSoLoi.addEventListener('click', function () {
      chuyenTab('so-loi');
    });

    thanh.appendChild(nhomTieuDe);
    thanh.appendChild(nutSoLoi);
    phan.appendChild(thanh);

    if (!toiDa5.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-chu', 'Không có lỗi cần làm lại hôm nay.'));
      phan.appendChild(trong);
      return phan;
    }

    var theBao = tao('div', 'the tq-the-danh-sach');
    var ul = tao('ul', 'tq-ds-loi');

    toiDa5.forEach(function (loi) {
      var li = tao('li', 'tq-dong-loi' + (loi.uuTien ? ' uu-tien' : ''));

      var hangNhan = tao('div', 'tq-loi-nhan');
      if (loi.uuTien) {
        hangNhan.appendChild(tao('span', 'tq-nhan-uu-tien', 'Chắc mà sai'));
      }
      var tenMon = (monTheoId[loi.monId] && monTheoId[loi.monId].ten) || loi.monId || 'Không rõ môn';
      hangNhan.appendChild(tao('span', 'tq-nhan-mon', tenMon));
      if (loi.ngayLamLai) {
        hangNhan.appendChild(tao('span', 'tq-ngay-phu', 'Làm lại ' + dinhDangNgayNgan(loi.ngayLamLai)));
      }

      var tieuDe = tao('div', 'tq-loi-tieu-de', loi.tieuDe || loi.cauHoi || '(Chưa có tiêu đề)');

      li.appendChild(hangNhan);
      li.appendChild(tieuDe);

      if (loi.saiGi) {
        li.appendChild(tao('p', 'tq-loi-sai-gi', loi.saiGi));
      }

      ul.appendChild(li);
    });

    theBao.appendChild(ul);

    if (dsLoi.length > 5) {
      var chan = tao('div', 'tq-chan-the');
      chan.appendChild(tao('span', 'tq-chan-chu', 'Còn ' + (dsLoi.length - 5) + ' lỗi khác cần làm lại.'));
      var linkThem = tao('button', 'goi-y-mo-ho-so', 'Xem tất cả trong Sổ lỗi →');
      linkThem.type = 'button';
      linkThem.addEventListener('click', function () {
        chuyenTab('so-loi');
      });
      chan.appendChild(linkThem);
      theBao.appendChild(chan);
    }

    phan.appendChild(theBao);
    return phan;
  }

  /* ===================== Phần 4: Tập trung hôm nay ===================== */

  function vePhanTapTrung() {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Tập trung hôm nay');

    var tt = goc.WebHocDuLieu.tapTrungHomNay();
    var repMo = goc.WebHocDuLieu.repDangMo();

    var thanh = tao('div', 'thanh-tac-vu');
    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan', 'Tập trung hôm nay'));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan', 'Tổng phút học sâu đã ghi nhận so với trần ngày.'));

    var nutRep = tao('button', 'nut nut-phu nut-nho', repMo ? 'Về rep đang mở →' : 'Mở tab Rep →');
    nutRep.type = 'button';
    nutRep.addEventListener('click', function () {
      chuyenTab('rep');
    });

    thanh.appendChild(nhomTieuDe);
    thanh.appendChild(nutRep);
    phan.appendChild(thanh);

    var tiLeHienThi = tt.tran > 0 ? Math.round((tt.phut / tt.tran) * 100) : 0;
    var tiLeThanh = Math.min(100, tiLeHienThi);
    var the = tao('div', 'the tq-the-tap-trung' + (tt.vuotTran ? ' vuot-tran' : ''));

    var hangSo = tao('div', 'tq-tap-trung-so');
    var benTrai = tao('div', 'tq-tap-trung-chinh');
    benTrai.appendChild(tao('strong', 'tq-so-lon', tt.phut + ' / ' + tt.tran + ' phút'));
    if (tt.phut >= 60 || tt.tran >= 60) {
      benTrai.appendChild(tao('span', 'tq-so-phu',
        '(' + dinhDangPhut(tt.phut) + ' / ' + dinhDangPhut(tt.tran) + ')'
      ));
    }

    var benPhai = tao('span', 'tq-tap-trung-con-lai',
      tt.vuotTran ? tiLeHienThi + '%' : 'Còn ' + dinhDangPhut(tt.conLai) + ' (' + tiLeHienThi + '%)'
    );

    hangSo.appendChild(benTrai);
    hangSo.appendChild(benPhai);
    the.appendChild(hangSo);

    var thanhTD = tao('div', 'thanh-tien-do tq-thanh-tap-trung');
    thanhTD.setAttribute('role', 'progressbar');
    thanhTD.setAttribute('aria-valuenow', String(tt.phut));
    thanhTD.setAttribute('aria-valuemin', '0');
    thanhTD.setAttribute('aria-valuemax', String(tt.tran));
    thanhTD.setAttribute('aria-label', 'Tập trung hôm nay ' + tt.phut + ' trên ' + tt.tran + ' phút');

    var lap = tao('div', 'thanh-tien-do-lap' + (tt.vuotTran ? ' cham-tran' : ''));
    lap.style.width = tiLeThanh + '%';
    thanhTD.appendChild(lap);
    the.appendChild(thanhTD);

    if (tt.vuotTran) {
      var canhBao = tao('div', 'tq-canh-bao-tran');
      canhBao.setAttribute('role', 'status');
      canhBao.appendChild(taoSvg([
        'M12 8v5',
        'M12 16.5h.01',
        'M10.3 3.9 2.6 17.5a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'
      ]));
      canhBao.appendChild(tao('span', '', 'Đã chạm trần tập trung hôm nay'));
      the.appendChild(canhBao);
    }

    if (repMo) {
      var ghiChuRep = tao('p', 'tq-ghi-chu-rep',
        'Đang có rep mở: ' + (repMo.tenMon || repMo.monId || 'Phiên học') +
        (repMo.mucTieu ? ' · ' + repMo.mucTieu : '')
      );
      the.appendChild(ghiChuRep);
    }

    phan.appendChild(the);
    return phan;
  }

  /* ===================== Phần 5: Lịch [Ôn] hôm nay ===================== */

  function vePhanLichOnHomNay(monTheoId, ngayHomNay) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Lịch Ôn hôm nay');

    var dsLich = goc.WebHocDuLieu.lichOn()
      .filter(function (sk) { return sk.ngay === ngayHomNay; })
      .sort(function (a, b) {
        var cmpGio = String(a.gio || '').localeCompare(String(b.gio || ''));
        if (cmpGio !== 0) return cmpGio;
        return (Number(a.phien) || 0) - (Number(b.phien) || 0);
      });

    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan',
      'Lịch [Ôn] hôm nay' + (dsLich.length ? ' (' + dsLich.length + ')' : '')
    ));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
      'Các khung ôn dự kiến đồng bộ lên Google Calendar, đã tránh giờ lớp và giờ ngưng.'
    ));
    phan.appendChild(nhomTieuDe);

    if (!dsLich.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-chu', 'Hôm nay không có khung lịch [Ôn] nào.'));
      phan.appendChild(trong);
      return phan;
    }

    var theBao = tao('div', 'the tq-the-danh-sach');
    var ul = tao('ul', 'tq-ds-lich-on');

    dsLich.forEach(function (sk) {
      var li = tao('li', 'tq-dong-lich-on');
      var tenMon = (monTheoId[sk.monId] && monTheoId[sk.monId].ten) || sk.monId || 'Môn học';
      var soMuc = Array.isArray(sk.ids) ? sk.ids.length : 0;

      li.appendChild(tao('span', 'tq-gio-on', sk.gio || '--:--'));

      var giua = tao('div', 'tq-lich-on-noi-dung');
      var nhomTen = tao('div', 'tq-lich-on-ten-nhom');
      nhomTen.appendChild(tao('span', 'tq-lich-on-mon', tenMon));
      if (sk.phien !== null && sk.phien !== undefined) {
        nhomTen.appendChild(tao('span', 'tq-nhan-phien', 'Phiên ' + sk.phien));
      }
      giua.appendChild(nhomTen);
      giua.appendChild(tao('span', 'tq-lich-on-chi-tiet',
        soMuc + ' mục · ' + (sk.phut || 0) + ' phút'
      ));
      li.appendChild(giua);

      ul.appendChild(li);
    });

    theBao.appendChild(ul);
    phan.appendChild(theBao);
    return phan;
  }

  /* ===================== Phần 6: Nhịp ôn 14 ngày ===================== */

  function vePhanNhipOn(nhip14) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Nhịp ôn 14 ngày');

    var tongLuot = 0;
    var tongXanh = 0;
    var tongVang = 0;
    var tongDo = 0;
    var soNgayCoOn = 0;
    var maxLuot = 0;

    nhip14.forEach(function (d) {
      var xanh = Number(d.xanh) || 0;
      var vang = Number(d.vang) || 0;
      var doL = Number(d.do) || 0;
      var tong = Math.max(Number(d.luot) || 0, xanh + vang + doL);
      tongLuot += tong;
      tongXanh += xanh;
      tongVang += vang;
      tongDo += doL;
      if (tong > 0) soNgayCoOn += 1;
      if (tong > maxLuot) maxLuot = tong;
    });

    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan', 'Nhịp ôn 14 ngày'));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
      tongLuot > 0
        ? tongLuot + ' lượt trong ' + soNgayCoOn + '/14 ngày gần nhất · Hôm nay ở bên phải.'
        : 'Chưa có lượt ôn nào trong 14 ngày gần nhất · Hôm nay ở bên phải.'
    ));
    phan.appendChild(nhomTieuDe);

    var the = tao('div', 'the tq-the-nhip-on');

    // Chú thích màu dịu
    var chuThich = tao('div', 'tq-chu-thich-nhip');
    var mucChuThich = [
      { lop: 'xanh', nhan: 'Xanh', so: tongXanh },
      { lop: 'vang', nhan: 'Vàng', so: tongVang },
      { lop: 'do', nhan: 'Đỏ', so: tongDo }
    ];
    mucChuThich.forEach(function (m) {
      var o = tao('span', 'tq-muc-chu-thich');
      o.appendChild(tao('span', 'tq-cham-mau ' + m.lop));
      o.appendChild(tao('span', '', m.nhan + ' (' + m.so + ')'));
      chuThich.appendChild(o);
    });
    the.appendChild(chuThich);

    // Biểu đồ cột HTML/CSS thuần (hôm nay ở bên phải)
    var bieuDo = tao('div', 'tq-bieu-do-nhip');
    bieuDo.setAttribute('role', 'img');
    bieuDo.setAttribute('aria-label',
      'Biểu đồ nhịp ôn 14 ngày: tổng ' + tongLuot + ' lượt (' +
      tongXanh + ' Xanh, ' + tongVang + ' Vàng, ' + tongDo + ' Đỏ).'
    );

    nhip14.forEach(function (d, idx) {
      var laHomNay = idx === nhip14.length - 1;
      var xanh = Number(d.xanh) || 0;
      var vang = Number(d.vang) || 0;
      var doL = Number(d.do) || 0;
      var tongMau = xanh + vang + doL;
      var tong = Math.max(Number(d.luot) || 0, tongMau);
      var khac = Math.max(0, tong - tongMau);

      var cot = tao('div', 'tq-cot-nhip' + (laHomNay ? ' hom-nay' : ''));
      var moTaCot = dinhDangNgay(d.ngay) + (laHomNay ? ' (Hôm nay)' : '') + ': ' +
        (tong > 0
          ? tong + ' lượt (' + xanh + ' Xanh, ' + vang + ' Vàng, ' + doL + ' Đỏ)'
          : 'Chưa ôn');
      cot.title = moTaCot;
      cot.setAttribute('aria-label', moTaCot);

      var soTren = tao('span', 'tq-so-cot', tong > 0 ? String(tong) : '');
      cot.appendChild(soTren);

      var khungCot = tao('div', 'tq-khung-cot');
      if (tong > 0 && maxLuot > 0) {
        var caoPct = Math.round((tong / maxLuot) * 100);
        var thanCot = tao('div', 'tq-than-cot');
        thanCot.style.height = Math.max(caoPct, 6) + '%';

        // Xếp từ trên xuống: Khác (nếu có) -> Đỏ -> Vàng -> Xanh (đáy)
        if (khac > 0) {
          var doanKhac = tao('span', 'tq-doan-mau khac');
          doanKhac.style.flexGrow = String(khac);
          thanCot.appendChild(doanKhac);
        }
        if (doL > 0) {
          var doanDo = tao('span', 'tq-doan-mau do');
          doanDo.style.flexGrow = String(doL);
          thanCot.appendChild(doanDo);
        }
        if (vang > 0) {
          var doanVang = tao('span', 'tq-doan-mau vang');
          doanVang.style.flexGrow = String(vang);
          thanCot.appendChild(doanVang);
        }
        if (xanh > 0) {
          var doanXanh = tao('span', 'tq-doan-mau xanh');
          doanXanh.style.flexGrow = String(xanh);
          thanCot.appendChild(doanXanh);
        }
        khungCot.appendChild(thanCot);
      } else {
        khungCot.appendChild(tao('div', 'tq-cot-rong'));
      }
      cot.appendChild(khungCot);

      var nhanNgay = tao('span', 'tq-nhan-ngay', laHomNay ? 'Nay' : layNgayTrongThang(d.ngay));
      cot.appendChild(nhanNgay);

      bieuDo.appendChild(cot);
    });

    the.appendChild(bieuDo);

    if (nhip14.length) {
      var trucChan = tao('div', 'tq-chan-nhip');
      trucChan.appendChild(tao('span', '', dinhDangNgayNgan(nhip14[0].ngay)));
      trucChan.appendChild(tao('span', 'tq-chan-nhip-hom-nay',
        'Hôm nay · ' + dinhDangNgayNgan(nhip14[nhip14.length - 1].ngay)
      ));
      the.appendChild(trucChan);
    }

    phan.appendChild(the);
    return phan;
  }

  /* ===================== Vẽ trạng thái tải & toàn bộ tab ===================== */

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
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Đang tải dữ liệu tổng quát…'));
    khung.appendChild(tao('p', 'chu-cho',
      'Đang lấy lịch thi, mục đến hạn hôm nay, sổ lỗi và nhịp ôn từ máy chủ.'
    ));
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

  function veTab() {
    if (!trangThai.daGanDOM) return;
    var vung = vungTab();
    if (!vung || !goc.WebHocDuLieu) return;

    var daTai = goc.WebHocDuLieu.daTai();
    var dangTai = goc.WebHocDuLieu.dangTai() || trangThai.dangTai;

    vung.textContent = '';

    if (!daTai) {
      trangThai.dsLichThiHienTai = [];
      dungBoDemPhut();

      if (dangTai) {
        vung.appendChild(veKhungDangTaiLanDau());
      } else if (trangThai.loiTai) {
        vung.appendChild(veKhungLoiLanDau(trangThai.loiTai));
      } else {
        var cho = tao('div', 'khung-trang-thai-lon');
        cho.appendChild(tao('h3', 'tieu-de-cho', 'Chưa có dữ liệu trên trang'));
        cho.appendChild(tao('p', 'chu-cho', 'Bấm tải dữ liệu để xem lịch thi, mục đến hạn và nhịp ôn hôm nay.'));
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

    var boCuc = tao('div', 'tq-bo-cuc');

    // Dải đang đồng bộ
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

    // Dải lỗi tải khi vẫn còn dữ liệu cũ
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
        veTab();
      });

      nhomNutLoi.appendChild(nutThu);
      nhomNutLoi.appendChild(nutAn);
      daiLoi.appendChild(nhomNutLoi);
      boCuc.appendChild(daiLoi);
    }

    // Dữ liệu dùng chung cho các mục trên tab
    var dsMon = goc.WebHocDuLieu.danhSachMon();
    var monTheoId = {};
    dsMon.forEach(function (m) { monTheoId[m.id] = m; });
    var nhip14 = goc.WebHocDuLieu.nhipOn(14);
    var ngayHomNay = layNgayHomNay(nhip14);

    // 0. Dải thông báo Chấm lại (nếu có mục chờ chọn điểm hoặc đã có kết quả)
    var daiChamLai = veDaiThongBaoChamLai();
    if (daiChamLai) {
      boCuc.appendChild(daiChamLai);
    }

    // Thứ tự chuẩn từ trên xuống (T14, SPEC 10.1):
    // 1. Lịch thi
    boCuc.appendChild(vePhanLichThi());
    // 2. Đến hạn hôm nay theo môn
    boCuc.appendChild(vePhanDenHan(dsMon));
    // 3. Lỗi cần làm lại
    boCuc.appendChild(vePhanLoiCanLamLai(monTheoId));
    // 4. Tập trung hôm nay
    boCuc.appendChild(vePhanTapTrung());
    // 5. Lịch [Ôn] hôm nay
    boCuc.appendChild(vePhanLichOnHomNay(monTheoId, ngayHomNay));
    // 6. Nhịp ôn 14 ngày
    boCuc.appendChild(vePhanNhipOn(nhip14));

    vung.appendChild(boCuc);
    damBaoBoDemPhut();
  }

  /* ===================== Gắn sự kiện dữ liệu & khởi chạy ===================== */

  if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
    goc.WebHocDuLieu.on('dang-tai', function (dang) {
      trangThai.dangTai = !!dang;
      if (dang) trangThai.loiTai = null;
      veTab();
    });

    goc.WebHocDuLieu.on('cap-nhat', function () {
      trangThai.dangTai = false;
      trangThai.loiTai = null;
      veTab();
    });

    goc.WebHocDuLieu.on('loi', function (loi) {
      trangThai.dangTai = false;
      trangThai.loiTai = loi;
      veTab();
    });
  }

  function khoiTao() {
    trangThai.daGanDOM = true;
    if (goc.WebHocDuLieu) {
      trangThai.dangTai = goc.WebHocDuLieu.dangTai();
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'tong-quat') {
          veTab();
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.loiTai = null;
        trangThai.dsLichThiHienTai = [];
        dungBoDemPhut();
      });
    }

    taiLieu.addEventListener('visibilitychange', function () {
      if (!taiLieu.hidden) {
        capNhatDemNguocHienTai();
      }
    });

    veTab();
  }

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
