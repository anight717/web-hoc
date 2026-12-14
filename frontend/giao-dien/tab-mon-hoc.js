/**
 * Web học — Tab Môn học (T13, SPEC.md mục 3.1, 4.7, 10).
 * Chỉ đọc/ghi dữ liệu qua WebHocDuLieu; không gọi fetch trực tiếp, không tự tính màu/lịch/cấp/R.
 */
(function (goc, taiLieu) {
  'use strict';

  var CAC_THU = [
    { ma: '1', ten: 'Thứ Hai' },
    { ma: '2', ten: 'Thứ Ba' },
    { ma: '3', ten: 'Thứ Tư' },
    { ma: '4', ten: 'Thứ Năm' },
    { ma: '5', ten: 'Thứ Sáu' },
    { ma: '6', ten: 'Thứ Bảy' },
    { ma: '7', ten: 'Chủ Nhật' }
  ];

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    monDangXemId: null,
    banNhapCauHinh: null,
    daSuaCauHinh: false,
    dangLuuCauHinh: false,
    loiCauHinh: '',
    hopThoaiMon: {
      dangMo: false,
      cheDo: 'them', // 'them' | 'sua'
      monId: null,
      dangLuu: false,
      phanTuTruoc: null
    },
    hopThoaiXoa: {
      dangMo: false,
      monId: null,
      tenMon: '',
      dangXoa: false,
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

  function dinhDangDemNguoc(demNguoc) {
    if (!demNguoc) return null;
    if (demNguoc.daQua) {
      return { chu: 'Đã qua giờ thi', lop: 'da-qua' };
    }
    var ngay = Number(demNguoc.ngay) || 0;
    var gio = Number(demNguoc.gio) || 0;
    var phut = Number(demNguoc.phut) || 0;
    var chu;
    if (ngay > 0) {
      chu = 'Còn ' + ngay + ' ngày ' + gio + ' giờ';
    } else if (gio > 0) {
      chu = 'Còn ' + gio + ' giờ ' + phut + ' phút';
    } else {
      chu = 'Còn ' + phut + ' phút';
    }
    return { chu: chu, lop: ngay <= 7 ? 'gan-thi' : '' };
  }

  function nhanMauMuc(mau) {
    if (mau === 'xanh') return { chu: 'Xanh', lop: 'mau-xanh' };
    if (mau === 'vang') return { chu: 'Vàng', lop: 'mau-vang' };
    if (mau === 'do') return { chu: 'Đỏ', lop: 'mau-do' };
    return { chu: 'Mới', lop: 'mau-moi' };
  }

  function giaiThichLoi(loi) {
    if (!loi) return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
    if (loi.ma === 'XUNG_DOT') {
      return 'Dữ liệu trên máy chủ vừa thay đổi từ nơi khác. Đã tải lại bản mới nhất — vui lòng kiểm tra rồi thử lại.';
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
      return goc.WebHocUI.vungTab('mon-hoc');
    }
    return taiLieu.querySelector('[data-vung-tab="mon-hoc"]');
  }

  /* ===================== Chuẩn hóa bản nhập Cài đặt học tập ===================== */

  function chuanHoaCaMotThu(giaTri) {
    if (!Array.isArray(giaTri) || !giaTri.length) return [];
    var ds = typeof giaTri[0] === 'string' ? [giaTri] : giaTri;
    return ds
      .filter(function (c) { return Array.isArray(c); })
      .map(function (c) { return [String(c[0] || ''), String(c[1] || '')]; });
  }

  function taoBanNhapCauHinhTuDuLieu() {
    var ch = goc.WebHocDuLieu.cauHinh();
    var lopGoc = ch.lop || {};
    var lop = {};
    CAC_THU.forEach(function (thu) {
      lop[thu.ma] = chuanHoaCaMotThu(lopGoc[thu.ma]);
    });
    return {
      nganSach: String(ch.nganSach !== undefined && ch.nganSach !== null ? ch.nganSach : 60),
      tran: String(ch.tran !== undefined && ch.tran !== null ? ch.tran : 240),
      gioNgung: String(ch.gioNgung || '22:30'),
      lop: lop
    };
  }

  function caMacDinhKeTiep(cacCa) {
    if (!cacCa || !cacCa.length) return ['07:00', '11:30'];
    var cuoi = cacCa[cacCa.length - 1];
    var gioRa = cuoi && cuoi[1] ? cuoi[1] : '';
    if (gioRa && gioRa <= '12:30') return ['13:00', '17:00'];
    if (gioRa && gioRa <= '17:30') return ['18:00', '20:30'];
    return ['', ''];
  }

  /* ===================== Hộp thoại Thêm / Sửa môn ===================== */

  function damBaoHopThoaiMon() {
    var nen = taiLieu.getElementById('hopThoaiMonHoc');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiMonHoc';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeHopThoaiMon');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai hop-thoai-rong');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Thêm môn học');
    tieuDe.id = 'tieuDeHopThoaiMon';

    var form = tao('form', 'form-hop-thoai');
    form.id = 'formMonHoc';
    form.setAttribute('novalidate', 'novalidate');

    // Tên môn
    var nhomTen = tao('div', 'nhom-truong');
    var nhanTen = tao('label', 'nhan-truong', 'Tên môn *');
    nhanTen.setAttribute('for', 'oTenMon');
    var oTen = tao('input', 'o-nhap');
    oTen.id = 'oTenMon';
    oTen.type = 'text';
    oTen.name = 'ten';
    oTen.placeholder = 'Ví dụ: Tiếng Anh chuyên ngành';
    oTen.required = true;
    nhomTen.appendChild(nhanTen);
    nhomTen.appendChild(oTen);

    // Ngày thi & Giờ thi
    var luoiNgayGio = tao('div', 'luoi-truong-2');

    var nhomNgay = tao('div', 'nhom-truong');
    var nhanNgay = tao('label', 'nhan-truong', 'Ngày thi');
    nhanNgay.setAttribute('for', 'oNgayThi');
    var oNgay = tao('input', 'o-nhap');
    oNgay.id = 'oNgayThi';
    oNgay.type = 'date';
    oNgay.name = 'ngayThi';
    nhomNgay.appendChild(nhanNgay);
    nhomNgay.appendChild(oNgay);

    var nhomGio = tao('div', 'nhom-truong');
    var nhanGio = tao('label', 'nhan-truong', 'Giờ thi');
    nhanGio.setAttribute('for', 'oGioThi');
    var oGio = tao('input', 'o-nhap');
    oGio.id = 'oGioThi';
    oGio.type = 'time';
    oGio.name = 'gioThi';
    nhomGio.appendChild(nhanGio);
    nhomGio.appendChild(oGio);

    luoiNgayGio.appendChild(nhomNgay);
    luoiNgayGio.appendChild(nhomGio);

    // Hình thức thi
    var nhomHinhThuc = tao('div', 'nhom-truong');
    var nhanHT = tao('label', 'nhan-truong', 'Hình thức thi');
    nhanHT.setAttribute('for', 'oHinhThucThi');
    var oHT = tao('select', 'o-nhap');
    oHT.id = 'oHinhThucThi';
    oHT.name = 'hinhThuc';

    var tuyChonRong = tao('option', '', '— Để trống —');
    tuyChonRong.value = '';
    oHT.appendChild(tuyChonRong);

    var dsHinhThuc = (goc.WebHocDuLieu && goc.WebHocDuLieu.HINH_THUC) || [];
    dsHinhThuc.forEach(function (ht) {
      var opt = tao('option', '', ht);
      opt.value = ht;
      oHT.appendChild(opt);
    });
    nhomHinhThuc.appendChild(nhanHT);
    nhomHinhThuc.appendChild(oHT);

    // Thông báo lỗi
    var loiHop = tao('div', 'thong-bao-form loi');
    loiHop.id = 'loiFormMonHoc';
    loiHop.setAttribute('role', 'alert');
    loiHop.hidden = true;

    // Hàng nút
    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyMonHoc';

    var nutLuu = tao('button', 'nut nut-chinh', 'Lưu môn');
    nutLuu.type = 'submit';
    nutLuu.id = 'nutLuuMonHoc';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutLuu);

    form.appendChild(nhomTen);
    form.appendChild(luoiNgayGio);
    form.appendChild(nhomHinhThuc);
    form.appendChild(loiHop);
    form.appendChild(hangNut);

    hop.appendChild(tieuDe);
    hop.appendChild(form);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    nutHuy.addEventListener('click', dongHopThoaiMon);
    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiMon.dangLuu) dongHopThoaiMon();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      xuLyLuuMon();
    });

    return nen;
  }

  function datLoiFormMon(noiDung) {
    var hop = taiLieu.getElementById('loiFormMonHoc');
    if (!hop) return;
    hop.textContent = noiDung || '';
    hop.hidden = !noiDung;
  }

  function moHopThoaiMon(monSua) {
    var nen = damBaoHopThoaiMon();
    var ht = trangThai.hopThoaiMon;
    ht.dangMo = true;
    ht.dangLuu = false;
    ht.cheDo = monSua ? 'sua' : 'them';
    ht.monId = monSua ? monSua.id : null;
    ht.phanTuTruoc = taiLieu.activeElement;

    var tieuDe = taiLieu.getElementById('tieuDeHopThoaiMon');
    var oTen = taiLieu.getElementById('oTenMon');
    var oNgay = taiLieu.getElementById('oNgayThi');
    var oGio = taiLieu.getElementById('oGioThi');
    var oHT = taiLieu.getElementById('oHinhThucThi');
    var nutLuu = taiLieu.getElementById('nutLuuMonHoc');
    var nutHuy = taiLieu.getElementById('nutHuyMonHoc');

    if (tieuDe) tieuDe.textContent = monSua ? 'Sửa môn học' : 'Thêm môn học';
    if (oTen) oTen.value = monSua ? (monSua.ten || '') : '';
    if (oNgay) oNgay.value = monSua ? (monSua.ngayThi || '') : '';
    if (oGio) oGio.value = monSua ? (monSua.gioThi || '') : '';
    if (oHT) oHT.value = monSua ? (monSua.hinhThuc || '') : '';
    if (nutLuu) {
      nutLuu.disabled = false;
      nutLuu.textContent = monSua ? 'Lưu thay đổi' : 'Thêm môn';
    }
    if (nutHuy) nutHuy.disabled = false;
    datLoiFormMon('');

    nen.hidden = false;
    if (oTen) {
      setTimeout(function () { oTen.focus(); }, 20);
    }
  }

  function dongHopThoaiMon() {
    var nen = taiLieu.getElementById('hopThoaiMonHoc');
    var ht = trangThai.hopThoaiMon;
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    ht.dangMo = false;
    ht.dangLuu = false;
    if (ht.phanTuTruoc && typeof ht.phanTuTruoc.focus === 'function') {
      ht.phanTuTruoc.focus();
    }
    ht.phanTuTruoc = null;
  }

  function xuLyLuuMon() {
    var ht = trangThai.hopThoaiMon;
    if (ht.dangLuu || !goc.WebHocDuLieu) return;

    var oTen = taiLieu.getElementById('oTenMon');
    var oNgay = taiLieu.getElementById('oNgayThi');
    var oGio = taiLieu.getElementById('oGioThi');
    var oHT = taiLieu.getElementById('oHinhThucThi');
    var nutLuu = taiLieu.getElementById('nutLuuMonHoc');
    var nutHuy = taiLieu.getElementById('nutHuyMonHoc');

    var ten = oTen ? oTen.value.trim() : '';
    var ngayThi = oNgay ? oNgay.value.trim() : '';
    var gioThi = oGio ? oGio.value.trim() : '';
    var hinhThuc = oHT ? oHT.value.trim() : '';

    if (!ten) {
      datLoiFormMon('Vui lòng nhập tên môn học.');
      if (oTen) oTen.focus();
      return;
    }

    datLoiFormMon('');
    ht.dangLuu = true;
    if (nutLuu) {
      nutLuu.disabled = true;
      nutLuu.textContent = 'Đang lưu…';
    }
    if (nutHuy) nutHuy.disabled = true;

    var duLieuGui = {
      ten: ten,
      ngayThi: ngayThi || null,
      gioThi: gioThi || null,
      hinhThuc: hinhThuc || null
    };
    if (ht.cheDo === 'sua' && ht.monId) {
      duLieuGui.id = ht.monId;
    }

    var laSua = ht.cheDo === 'sua';
    goc.WebHocDuLieu.luuMon(duLieuGui).then(function () {
      ht.dangLuu = false;
      dongHopThoaiMon();
      thongBao(laSua ? 'Đã cập nhật môn "' + ten + '".' : 'Đã thêm môn "' + ten + '".', 'thanh-cong');
    }, function (loi) {
      ht.dangLuu = false;
      if (nutLuu) {
        nutLuu.disabled = false;
        nutLuu.textContent = laSua ? 'Lưu thay đổi' : 'Thêm môn';
      }
      if (nutHuy) nutHuy.disabled = false;
      datLoiFormMon(giaiThichLoi(loi));
    });
  }

  /* ===================== Hộp thoại xác nhận xóa môn (trên trang, không dùng confirm) ===================== */

  function damBaoHopThoaiXoa() {
    var nen = taiLieu.getElementById('hopThoaiXoaMon');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiXoaMon';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeHopThoaiXoaMon');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai hop-thoai-rong');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Xóa môn học?');
    tieuDe.id = 'tieuDeHopThoaiXoaMon';

    var noiDung = tao('div', 'hop-thoai-noi-dung');

    var moTa = tao('p');
    moTa.id = 'moTaXoaMon';

    var dsMat = tao('ul', 'danh-sach-mat');
    dsMat.id = 'danhSachMatKhiXoa';

    var canhBao = tao('p', 'hop-thoai-canh-bao',
      'Không hoàn tác được trên web; có thể khôi phục từ bản sao lưu hằng ngày.'
    );

    var loiHop = tao('div', 'thong-bao-form loi');
    loiHop.id = 'loiXoaMon';
    loiHop.setAttribute('role', 'alert');
    loiHop.hidden = true;
    loiHop.style.marginTop = '12px';

    noiDung.appendChild(moTa);
    noiDung.appendChild(dsMat);
    noiDung.appendChild(canhBao);
    noiDung.appendChild(loiHop);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyXoaMon';

    var nutXacNhan = tao('button', 'nut nut-nguy', 'Xác nhận xóa môn');
    nutXacNhan.type = 'button';
    nutXacNhan.id = 'nutXacNhanXoaMon';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutXacNhan);

    hop.appendChild(tieuDe);
    hop.appendChild(noiDung);
    hop.appendChild(hangNut);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    nutHuy.addEventListener('click', dongHopThoaiXoa);
    nutXacNhan.addEventListener('click', xuLyXacNhanXoaMon);
    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiXoa.dangXoa) dongHopThoaiXoa();
    });

    return nen;
  }

  function moHopThoaiXoa(mon) {
    if (!mon || !goc.WebHocDuLieu) return;
    var nen = damBaoHopThoaiXoa();
    var hx = trangThai.hopThoaiXoa;
    hx.dangMo = true;
    hx.monId = mon.id;
    hx.tenMon = mon.ten || mon.id;
    hx.dangXoa = false;
    hx.phanTuTruoc = taiLieu.activeElement;

    var dem = goc.WebHocDuLieu.demKhiXoaMon(mon.id);

    var tieuDe = taiLieu.getElementById('tieuDeHopThoaiXoaMon');
    var moTa = taiLieu.getElementById('moTaXoaMon');
    var dsMat = taiLieu.getElementById('danhSachMatKhiXoa');
    var loiHop = taiLieu.getElementById('loiXoaMon');
    var nutHuy = taiLieu.getElementById('nutHuyXoaMon');
    var nutXacNhan = taiLieu.getElementById('nutXacNhanXoaMon');

    if (tieuDe) tieuDe.textContent = 'Xóa môn "' + hx.tenMon + '"?';
    if (moTa) {
      moTa.textContent = 'Xóa môn này sẽ xóa kèm toàn bộ dữ liệu liên quan:';
    }
    if (dsMat) {
      dsMat.textContent = '';
      var cacDong = [
        { nhan: 'Mục ôn sẽ mất', so: dem.muc || 0, donVi: 'mục' },
        { nhan: 'Câu Học sẽ mất', so: dem.cauHoi || 0, donVi: 'câu' },
        { nhan: 'Lỗi trong sổ lỗi sẽ mất', so: dem.soLoi || 0, donVi: 'lỗi' }
      ];
      cacDong.forEach(function (d) {
        var li = tao('li');
        li.appendChild(tao('span', '', d.nhan));
        li.appendChild(tao('strong', '', d.so + ' ' + d.donVi));
        dsMat.appendChild(li);
      });
    }
    if (loiHop) {
      loiHop.textContent = '';
      loiHop.hidden = true;
    }
    if (nutHuy) nutHuy.disabled = false;
    if (nutXacNhan) {
      nutXacNhan.disabled = false;
      nutXacNhan.textContent = 'Xác nhận xóa môn';
    }

    nen.hidden = false;
    if (nutHuy) {
      setTimeout(function () { nutHuy.focus(); }, 20);
    }
  }

  function dongHopThoaiXoa() {
    var nen = taiLieu.getElementById('hopThoaiXoaMon');
    var hx = trangThai.hopThoaiXoa;
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    hx.dangMo = false;
    hx.dangXoa = false;
    if (hx.phanTuTruoc && typeof hx.phanTuTruoc.focus === 'function') {
      hx.phanTuTruoc.focus();
    }
    hx.phanTuTruoc = null;
  }

  function xuLyXacNhanXoaMon() {
    var hx = trangThai.hopThoaiXoa;
    if (hx.dangXoa || !hx.monId || !goc.WebHocDuLieu) return;

    var monIdXoa = hx.monId;
    var tenMonXoa = hx.tenMon;
    var nutHuy = taiLieu.getElementById('nutHuyXoaMon');
    var nutXacNhan = taiLieu.getElementById('nutXacNhanXoaMon');
    var loiHop = taiLieu.getElementById('loiXoaMon');

    hx.dangXoa = true;
    if (nutHuy) nutHuy.disabled = true;
    if (nutXacNhan) {
      nutXacNhan.disabled = true;
      nutXacNhan.textContent = 'Đang xóa…';
    }
    if (loiHop) {
      loiHop.textContent = '';
      loiHop.hidden = true;
    }

    goc.WebHocDuLieu.xoaMon(monIdXoa).then(function () {
      hx.dangXoa = false;
      if (trangThai.monDangXemId === monIdXoa) {
        trangThai.monDangXemId = null;
      }
      dongHopThoaiXoa();
      thongBao('Đã xóa môn "' + tenMonXoa + '".', 'thuong');
    }, function (loi) {
      hx.dangXoa = false;
      if (nutHuy) nutHuy.disabled = false;
      if (nutXacNhan) {
        nutXacNhan.disabled = false;
        nutXacNhan.textContent = 'Xác nhận xóa môn';
      }
      if (loiHop) {
        loiHop.textContent = giaiThichLoi(loi);
        loiHop.hidden = false;
      }
    });
  }

  /* ===================== Vẽ khối dùng chung (Lịch thi, Chỉ số, Tiến độ) ===================== */

  function taoKhoiLichThi(mon) {
    var kh = tao('div', 'lich-thi-mon' + (mon.ngayThi ? '' : ' chua-co-lich'));

    var ngayGio = tao('span', 'ngay-gio-thi');
    ngayGio.appendChild(taoSvg([
      'M7 3v3M17 3v3M4 9h16',
      'M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5Z'
    ]));

    if (mon.ngayThi) {
      var chuLich = dinhDangNgay(mon.ngayThi) + (mon.gioThi ? ' · ' + mon.gioThi : '');
      ngayGio.appendChild(tao('span', '', chuLich));
      kh.appendChild(ngayGio);

      var dn = dinhDangDemNguoc(mon.demNguoc);
      if (dn) {
        kh.appendChild(tao('span', 'dem-nguoc-thi' + (dn.lop ? ' ' + dn.lop : ''), dn.chu));
      }
    } else {
      ngayGio.appendChild(tao('span', '', 'Chưa có lịch thi'));
      kh.appendChild(ngayGio);
    }

    return kh;
  }

  function taoOChiSo(nhan, giaTri, lopGiaTri) {
    var o = tao('div', 'o-chi-so');
    o.appendChild(tao('span', 'nhan-chi-so', nhan));
    o.appendChild(tao('span', 'gia-tri-chi-so' + (lopGiaTri ? ' ' + lopGiaTri : ''), giaTri));
    return o;
  }

  function taoThanhTienDo(soMucChac, soMuc) {
    var tiLe = soMuc > 0 ? Math.round((soMucChac / soMuc) * 100) : 0;
    var boc = tao('div', 'boc-tien-do');

    var chu = tao('div', 'chu-tien-do');
    chu.appendChild(tao('span', '', 'Tiến độ mục chắc'));
    chu.appendChild(tao('span', '', soMucChac + '/' + soMuc + ' (' + tiLe + '%)'));

    var thanh = tao('div', 'thanh-tien-do');
    thanh.setAttribute('role', 'progressbar');
    thanh.setAttribute('aria-valuenow', String(tiLe));
    thanh.setAttribute('aria-valuemin', '0');
    thanh.setAttribute('aria-valuemax', '100');
    thanh.setAttribute('aria-label', 'Tiến độ mục chắc ' + tiLe + '%');

    var lap = tao('div', 'thanh-tien-do-lap');
    lap.style.width = tiLe + '%';
    thanh.appendChild(lap);

    boc.appendChild(chu);
    boc.appendChild(thanh);
    return boc;
  }

  /* ===================== Phần 1: Danh sách môn ===================== */

  function veTheMon(mon) {
    var the = tao('article', 'the-mon');

    // Phần bấm mở Hồ sơ môn
    var than = tao('button', 'than-the-mon');
    than.type = 'button';
    than.setAttribute('aria-label', 'Mở hồ sơ môn ' + mon.ten);
    than.addEventListener('click', function () {
      moHoSoMon(mon.id);
    });

    var dau = tao('div', 'dau-the-mon');
    dau.appendChild(tao('h3', 'ten-mon', mon.ten));
    if (mon.hinhThuc) {
      dau.appendChild(tao('span', 'nhan-hinh-thuc', mon.hinhThuc));
    } else {
      dau.appendChild(tao('span', 'nhan-hinh-thuc chua-co', 'Chưa rõ hình thức'));
    }

    var chiSo = tao('div', 'chi-so-mon');
    chiSo.appendChild(taoOChiSo('Số mục', String(mon.soMuc)));
    chiSo.appendChild(taoOChiSo('Mục chắc', String(mon.soMucChac)));
    chiSo.appendChild(taoOChiSo(
      'Đến hạn hôm nay',
      String(mon.soDenHan),
      mon.soDenHan > 0 ? 'co-den-han' : ''
    ));
    chiSo.appendChild(taoOChiSo(
      'Ước còn nhớ',
      mon.uocConNho !== null && mon.uocConNho !== undefined ? mon.uocConNho + '%' : '—'
    ));

    than.appendChild(dau);
    than.appendChild(taoKhoiLichThi(mon));
    than.appendChild(chiSo);
    than.appendChild(taoThanhTienDo(mon.soMucChac, mon.soMuc));

    // Chân thẻ: Xem hồ sơ + Sửa + Xóa
    var chan = tao('div', 'chan-the-mon');

    var nutHoSo = tao('button', 'goi-y-mo-ho-so', 'Xem hồ sơ →');
    nutHoSo.type = 'button';
    nutHoSo.addEventListener('click', function () {
      moHoSoMon(mon.id);
    });

    var hanhDong = tao('div', 'hanh-dong-the-mon');
    var nutSua = tao('button', 'nut nut-phu nut-nho', 'Sửa');
    nutSua.type = 'button';
    nutSua.setAttribute('aria-label', 'Sửa môn ' + mon.ten);
    nutSua.addEventListener('click', function (e) {
      e.stopPropagation();
      moHopThoaiMon(mon);
    });

    var nutXoa = tao('button', 'nut nut-nguy nut-nho', 'Xóa');
    nutXoa.type = 'button';
    nutXoa.setAttribute('aria-label', 'Xóa môn ' + mon.ten);
    nutXoa.addEventListener('click', function (e) {
      e.stopPropagation();
      moHopThoaiXoa(mon);
    });

    hanhDong.appendChild(nutSua);
    hanhDong.appendChild(nutXoa);

    chan.appendChild(nutHoSo);
    chan.appendChild(hanhDong);

    the.appendChild(than);
    the.appendChild(chan);
    return the;
  }

  function vePhanDanhSachMon() {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Danh sách môn học');

    var dsMon = goc.WebHocDuLieu.danhSachMon();

    var thanh = tao('div', 'thanh-tac-vu');
    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan', 'Danh sách môn (' + dsMon.length + ')'));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
      'Xếp theo lịch thi gần nhất. Bấm vào một môn để xem hồ sơ chi tiết theo chủ đề.'
    ));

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

    var nutThem = tao('button', 'nut nut-chinh');
    nutThem.type = 'button';
    nutThem.appendChild(taoSvg(['M12 5v14M5 12h14']));
    nutThem.appendChild(tao('span', '', 'Thêm môn'));
    nutThem.addEventListener('click', function () {
      moHopThoaiMon(null);
    });

    nhomNut.appendChild(nutTaiLai);
    nhomNut.appendChild(nutThem);

    thanh.appendChild(nhomTieuDe);
    thanh.appendChild(nhomNut);
    phan.appendChild(thanh);

    if (!dsMon.length) {
      var trong = tao('div', 'khung-cho');
      var bieuTuong = tao('span', 'bieu-tuong-cho');
      bieuTuong.appendChild(taoSvg([
        'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z',
        'M4 19.5A2.5 2.5 0 0 1 6.5 17H20'
      ]));
      trong.appendChild(bieuTuong);
      trong.appendChild(tao('h4', 'tieu-de-cho', 'Chưa có môn học nào'));
      trong.appendChild(tao('p', 'chu-cho',
        'Thêm môn học đầu tiên kèm ngày thi, giờ thi và hình thức thi để bắt đầu theo dõi lịch ôn.'
      ));
      var vungNut = tao('div', 'hanh-dong-khung-lon');
      var nutThemDau = tao('button', 'nut nut-chinh', 'Thêm môn đầu tiên');
      nutThemDau.type = 'button';
      nutThemDau.addEventListener('click', function () {
        moHopThoaiMon(null);
      });
      vungNut.appendChild(nutThemDau);
      trong.appendChild(vungNut);
      phan.appendChild(trong);
      return phan;
    }

    var luoi = tao('div', 'luoi-mon');
    dsMon.forEach(function (mon) {
      luoi.appendChild(veTheMon(mon));
    });
    phan.appendChild(luoi);
    return phan;
  }

  /* ===================== Phần 2: Hồ sơ môn (chỉ hiển thị, không sửa mục) ===================== */

  function moHoSoMon(monId) {
    trangThai.monDangXemId = monId;
    veTab();
    var bang = taiLieu.getElementById('bang-mon-hoc');
    if (bang && typeof bang.scrollIntoView === 'function') {
      try { bang.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (e) {}
    }
  }

  function veDongMuc(muc) {
    var li = tao('li', 'dong-muc');
    var tt = muc.thongTin || {};

    var tren = tao('div', 'dong-muc-tren');
    tren.appendChild(tao('div', 'tieu-de-muc', muc.tieuDe || '(Chưa có tiêu đề)'));

    var nhomNhan = tao('div', 'nhan-muc-nhom');
    var mau = nhanMauMuc(tt.mauHienTai);
    nhomNhan.appendChild(tao('span', 'nhan-mau ' + mau.lop, mau.chu));

    if (tt.quaHan && tt.quaHan > 0) {
      nhomNhan.appendChild(tao('span', 'nhan-qua-han', 'Quá hạn ' + tt.quaHan + ' ngày'));
    }

    tren.appendChild(nhomNhan);
    li.appendChild(tren);

    // Hàng thông tin chi tiết: Ước còn nhớ R%, rơi dưới 50%, ngày ôn kế, cấp
    var chiTiet = tao('div', 'chi-tiet-muc');
    var cacPhan = [];

    if (tt.R !== null && tt.R !== undefined) {
      cacPhan.push({ chu: 'Ước còn nhớ ' + tt.R + '%', mo: false });
    } else {
      cacPhan.push({ chu: 'Chưa ôn', mo: true });
    }

    if (tt.soNgayDenDuoi50 !== null && tt.soNgayDenDuoi50 !== undefined) {
      cacPhan.push({
        chu: tt.soNgayDenDuoi50 > 0
          ? 'Rơi dưới 50% sau ' + tt.soNgayDenDuoi50 + ' ngày'
          : 'Đã dưới 50%',
        mo: true
      });
    }

    cacPhan.push({
      chu: 'Ngày ôn kế: ' + (muc.ngayOnKe ? dinhDangNgay(muc.ngayOnKe) : 'Chưa xếp'),
      mo: !muc.ngayOnKe
    });

    cacPhan.push({ chu: 'Cấp ' + (muc.cap || 1), mo: false });

    if (muc.trangThai === 'chac') {
      cacPhan.push({ chu: 'Chắc', mo: false });
    } else if (muc.trangThai === 'roi-vong') {
      cacPhan.push({ chu: 'Rời vòng', mo: true });
    }

    cacPhan.forEach(function (p, idx) {
      if (idx > 0) chiTiet.appendChild(tao('span', 'cham-ngan', '·'));
      chiTiet.appendChild(tao('span', 'chi-tiet-muc-o' + (p.mo ? ' mo' : ''), p.chu));
    });

    li.appendChild(chiTiet);
    return li;
  }

  function veHoSoMon(mon) {
    var phan = tao('section', 'ho-so-mon');
    phan.setAttribute('aria-label', 'Hồ sơ môn ' + mon.ten);

    // Thanh quay lại + sửa/xóa môn
    var thanh = tao('div', 'thanh-quay-lai');

    var nutQuayLai = tao('button', 'nut nut-phu nut-nho');
    nutQuayLai.type = 'button';
    nutQuayLai.appendChild(taoSvg(['M19 12H5', 'M11 6l-6 6 6 6']));
    nutQuayLai.appendChild(tao('span', '', 'Quay lại danh sách môn'));
    nutQuayLai.addEventListener('click', function () {
      trangThai.monDangXemId = null;
      veTab();
    });

    var nhomNut = tao('div', 'nhom-nut-tac-vu');
    var nutSua = tao('button', 'nut nut-phu nut-nho', 'Sửa môn');
    nutSua.type = 'button';
    nutSua.addEventListener('click', function () {
      moHopThoaiMon(mon);
    });

    var nutXoa = tao('button', 'nut nut-nguy nut-nho', 'Xóa môn');
    nutXoa.type = 'button';
    nutXoa.addEventListener('click', function () {
      moHopThoaiXoa(mon);
    });

    nhomNut.appendChild(nutSua);
    nhomNut.appendChild(nutXoa);

    thanh.appendChild(nutQuayLai);
    thanh.appendChild(nhomNut);
    phan.appendChild(thanh);

    // Thẻ đầu hồ sơ
    var cauChuaHoc = goc.WebHocDuLieu.cauHocCuaMon(mon.id, true);
    var tatCaCauHoc = goc.WebHocDuLieu.cauHocCuaMon(mon.id, false);
    var dauHoSo = tao('div', 'the dau-ho-so');

    var dauTren = tao('div', 'dau-ho-so-tren');
    dauTren.appendChild(tao('h3', 'tieu-de-ho-so', mon.ten));
    if (mon.hinhThuc) {
      dauTren.appendChild(tao('span', 'nhan-hinh-thuc', mon.hinhThuc));
    } else {
      dauTren.appendChild(tao('span', 'nhan-hinh-thuc chua-co', 'Chưa rõ hình thức'));
    }

    var chiSo = tao('div', 'chi-so-ho-so');
    chiSo.appendChild(taoOChiSo('Mục ôn', String(mon.soMuc)));
    chiSo.appendChild(taoOChiSo('Mục chắc', String(mon.soMucChac)));
    chiSo.appendChild(taoOChiSo(
      'Đến hạn hôm nay',
      String(mon.soDenHan),
      mon.soDenHan > 0 ? 'co-den-han' : ''
    ));
    chiSo.appendChild(taoOChiSo(
      'Ước còn nhớ',
      mon.uocConNho !== null && mon.uocConNho !== undefined ? mon.uocConNho + '%' : '—'
    ));
    chiSo.appendChild(taoOChiSo(
      'Câu Học chưa học xong',
      tatCaCauHoc.length > 0
        ? cauChuaHoc.length + ' / ' + tatCaCauHoc.length + ' câu'
        : cauChuaHoc.length + ' câu',
      cauChuaHoc.length > 0 ? 'co-den-han' : ''
    ));

    dauHoSo.appendChild(dauTren);
    dauHoSo.appendChild(taoKhoiLichThi(mon));
    dauHoSo.appendChild(chiSo);
    dauHoSo.appendChild(taoThanhTienDo(mon.soMucChac, mon.soMuc));
    phan.appendChild(dauHoSo);

    // Danh sách mục ôn nhóm theo chủ đề
    var cacMuc = goc.WebHocDuLieu.cacMucCuaMon(mon.id);

    var tieuDeMuc = tao('div', 'nhom-tieu-de-phan');
    tieuDeMuc.appendChild(tao('h4', 'tieu-de-phan', 'Mục ôn theo chủ đề (' + cacMuc.length + ')'));
    tieuDeMuc.appendChild(tao('p', 'mo-ta-phan',
      'Chỉ hiển thị trạng thái hiện tại của từng mục. Chưa có mục nào bị chỉnh sửa ở đây.'
    ));
    phan.appendChild(tieuDeMuc);

    if (!cacMuc.length) {
      var trong = tao('div', 'khung-cho');
      trong.appendChild(tao('h4', 'tieu-de-cho', 'Chưa có mục ôn nào trong môn này'));
      trong.appendChild(tao('p', 'chu-cho',
        cauChuaHoc.length > 0
          ? 'Môn hiện có ' + cauChuaHoc.length + ' câu Học chưa học xong. Học xong ở tab Học để tạo mục ôn.'
          : 'Mục ôn sẽ xuất hiện tại đây khi bạn học xong câu mới hoặc thêm mục ôn cho môn.'
      ));
      phan.appendChild(trong);
      return phan;
    }

    var NHAN_KHONG_CHU_DE = 'Chưa phân chủ đề';
    var nhomTheoChuDe = {};
    cacMuc.forEach(function (m) {
      var cd = String(m.chuDe || '').trim() || NHAN_KHONG_CHU_DE;
      if (!nhomTheoChuDe[cd]) nhomTheoChuDe[cd] = [];
      nhomTheoChuDe[cd].push(m);
    });

    var danhSachChuDe = Object.keys(nhomTheoChuDe).sort(function (a, b) {
      if (a === NHAN_KHONG_CHU_DE) return 1;
      if (b === NHAN_KHONG_CHU_DE) return -1;
      return a.localeCompare(b, 'vi');
    });

    var vungChuDe = tao('div', 'danh-sach-chu-de');
    danhSachChuDe.forEach(function (tenChuDe) {
      var mucTrongNhom = nhomTheoChuDe[tenChuDe];
      var nhom = tao('div', 'nhom-chu-de');

      var dauNhom = tao('div', 'dau-chu-de');
      dauNhom.appendChild(tao('h4', 'ten-chu-de', tenChuDe));
      dauNhom.appendChild(tao('span', 'so-luong-chu-de', mucTrongNhom.length + ' mục'));

      var ul = tao('ul', 'danh-sach-muc');
      mucTrongNhom.forEach(function (m) {
        ul.appendChild(veDongMuc(m));
      });

      nhom.appendChild(dauNhom);
      nhom.appendChild(ul);
      vungChuDe.appendChild(nhom);
    });

    phan.appendChild(vungChuDe);
    return phan;
  }

  /* ===================== Phần 3: Cài đặt học tập (cuối tab) ===================== */

  function capNhatNutLuuCauHinh(formEl) {
    var form = formEl || taiLieu.getElementById('formCaiDatHocTap');
    if (!form) return;
    var nutHuy = form.querySelector('[data-nut-huy-cau-hinh]');
    var nutLuu = form.querySelector('[data-nut-luu-cau-hinh]');
    if (nutHuy) {
      nutHuy.hidden = !trangThai.daSuaCauHinh;
      nutHuy.disabled = trangThai.dangLuuCauHinh;
    }
    if (nutLuu) {
      nutLuu.disabled = trangThai.dangLuuCauHinh;
      nutLuu.textContent = trangThai.dangLuuCauHinh ? 'Đang lưu…' : 'Lưu cài đặt';
    }
  }

  function datLoiCauHinh(noiDung) {
    trangThai.loiCauHinh = noiDung || '';
    var hop = taiLieu.getElementById('loiCaiDatHocTap');
    if (!hop) return;
    hop.textContent = trangThai.loiCauHinh;
    hop.hidden = !trangThai.loiCauHinh;
  }

  function veDanhSachCaChoThu(vungCa, maThu, tenThu) {
    vungCa.textContent = '';
    var dsCa = trangThai.banNhapCauHinh.lop[maThu] || [];

    if (!dsCa.length) {
      vungCa.appendChild(tao('span', 'khong-co-ca', 'Không có lớp'));
      return;
    }

    dsCa.forEach(function (ca, chiSo) {
      var bocCa = tao('div', 'ca-hoc');

      var oVao = tao('input', 'o-nhap o-nhap-nho');
      oVao.type = 'time';
      oVao.value = ca[0] || '';
      oVao.setAttribute('data-cai-dat-truong', 'lop-' + maThu + '-' + chiSo + '-vao');
      oVao.setAttribute('aria-label', tenThu + ', ca ' + (chiSo + 1) + ', giờ vào');
      oVao.addEventListener('input', function () {
        dsCa[chiSo][0] = oVao.value;
        trangThai.daSuaCauHinh = true;
        datLoiCauHinh('');
        capNhatNutLuuCauHinh();
      });

      var gach = tao('span', 'gach-gio', '–');

      var oRa = tao('input', 'o-nhap o-nhap-nho');
      oRa.type = 'time';
      oRa.value = ca[1] || '';
      oRa.setAttribute('data-cai-dat-truong', 'lop-' + maThu + '-' + chiSo + '-ra');
      oRa.setAttribute('aria-label', tenThu + ', ca ' + (chiSo + 1) + ', giờ ra');
      oRa.addEventListener('input', function () {
        dsCa[chiSo][1] = oRa.value;
        trangThai.daSuaCauHinh = true;
        datLoiCauHinh('');
        capNhatNutLuuCauHinh();
      });

      var nutXoa = tao('button', 'nut-xoa-ca', '×');
      nutXoa.type = 'button';
      nutXoa.setAttribute('data-cai-dat-truong', 'lop-' + maThu + '-' + chiSo + '-xoa');
      nutXoa.title = 'Xóa ca này';
      nutXoa.setAttribute('aria-label', 'Xóa ca ' + (chiSo + 1) + ' của ' + tenThu);
      nutXoa.addEventListener('click', function () {
        dsCa.splice(chiSo, 1);
        trangThai.daSuaCauHinh = true;
        datLoiCauHinh('');
        veDanhSachCaChoThu(vungCa, maThu, tenThu);
        capNhatNutLuuCauHinh();
      });

      bocCa.appendChild(oVao);
      bocCa.appendChild(gach);
      bocCa.appendChild(oRa);
      bocCa.appendChild(nutXoa);
      vungCa.appendChild(bocCa);
    });
  }

  function xuLyLuuCauHinh() {
    if (trangThai.dangLuuCauHinh || !goc.WebHocDuLieu || !trangThai.banNhapCauHinh) return;

    var nhap = trangThai.banNhapCauHinh;
    var nganSach = Number(nhap.nganSach);
    var tran = Number(nhap.tran);
    var gioNgung = String(nhap.gioNgung || '').trim();

    if (!(nganSach >= 1) || !isFinite(nganSach)) {
      datLoiCauHinh('Ngân sách ôn phải là số phút từ 1 trở lên.');
      return;
    }
    if (!(tran >= 1) || !isFinite(tran)) {
      datLoiCauHinh('Trần tập trung phải là số phút từ 1 trở lên.');
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(gioNgung)) {
      datLoiCauHinh('Giờ ngưng không hợp lệ (dạng HH:MM).');
      return;
    }

    var lopGui = {};
    for (var i = 0; i < CAC_THU.length; i++) {
      var thu = CAC_THU[i];
      var ds = nhap.lop[thu.ma] || [];
      var sach = [];
      for (var j = 0; j < ds.length; j++) {
        var vao = String(ds[j][0] || '').trim();
        var ra = String(ds[j][1] || '').trim();
        if (!vao || !ra) {
          datLoiCauHinh(thu.ten + ', ca ' + (j + 1) + ': vui lòng nhập đủ giờ vào và giờ ra (hoặc xóa ca trống).');
          return;
        }
        if (!/^\d{2}:\d{2}$/.test(vao) || !/^\d{2}:\d{2}$/.test(ra)) {
          datLoiCauHinh(thu.ten + ', ca ' + (j + 1) + ': giờ học phải theo dạng HH:MM.');
          return;
        }
        if (vao >= ra) {
          datLoiCauHinh(thu.ten + ', ca ' + (j + 1) + ': giờ vào phải trước giờ ra.');
          return;
        }
        sach.push([vao, ra]);
      }
      sach.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
      lopGui[thu.ma] = sach;
    }

    datLoiCauHinh('');
    trangThai.dangLuuCauHinh = true;
    capNhatNutLuuCauHinh();

    goc.WebHocDuLieu.luuCauHinh({
      nganSach: Math.round(nganSach),
      tran: Math.round(tran),
      gioNgung: gioNgung,
      lop: lopGui
    }).then(function (kq) {
      trangThai.dangLuuCauHinh = false;
      trangThai.daSuaCauHinh = false;
      trangThai.banNhapCauHinh = taoBanNhapCauHinhTuDuLieu();
      thongBao('Đã lưu cài đặt học tập.', 'thanh-cong');
      if (kq && kq.canhBao && kq.canhBao.length) {
        thongBao('Lưu ý đồng bộ: ' + kq.canhBao.join(' · '), 'canh-bao');
      }
      veTab();
    }, function (loi) {
      trangThai.dangLuuCauHinh = false;
      capNhatNutLuuCauHinh();
      datLoiCauHinh(giaiThichLoi(loi));
    });
  }

  function vePhanCaiDatHocTap() {
    if (!trangThai.banNhapCauHinh || !trangThai.daSuaCauHinh) {
      trangThai.banNhapCauHinh = taoBanNhapCauHinhTuDuLieu();
    }
    var nhap = trangThai.banNhapCauHinh;

    var phan = tao('section', 'phan-muc phan-cai-dat');
    phan.setAttribute('aria-label', 'Cài đặt học tập');

    var nhomTieuDe = tao('div', 'nhom-tieu-de-phan');
    nhomTieuDe.appendChild(tao('h3', 'tieu-de-phan', 'Cài đặt học tập'));
    nhomTieuDe.appendChild(tao('p', 'mo-ta-phan',
      'Dùng cho giới hạn ôn hằng ngày, trần tập trung sâu và xếp lịch [Ôn] tránh giờ học trên lớp.'
    ));
    phan.appendChild(nhomTieuDe);

    var form = tao('form', 'the the-cai-dat');
    form.id = 'formCaiDatHocTap';
    form.setAttribute('novalidate', 'novalidate');

    // 3 ô số & giờ ngưng
    var luoi3 = tao('div', 'luoi-truong-3');

    // Ngân sách ôn
    var nhomNS = tao('div', 'nhom-truong');
    var nhanNS = tao('label', 'nhan-truong', 'Ngân sách ôn (phút/ngày)');
    nhanNS.setAttribute('for', 'oNganSach');
    var oNS = tao('input', 'o-nhap');
    oNS.id = 'oNganSach';
    oNS.type = 'number';
    oNS.min = '1';
    oNS.step = '5';
    oNS.value = nhap.nganSach;
    oNS.setAttribute('data-cai-dat-truong', 'ngan-sach');
    oNS.addEventListener('input', function () {
      nhap.nganSach = oNS.value;
      trangThai.daSuaCauHinh = true;
      datLoiCauHinh('');
      capNhatNutLuuCauHinh(form);
    });
    nhomNS.appendChild(nhanNS);
    nhomNS.appendChild(oNS);
    nhomNS.appendChild(tao('p', 'ghi-chu-truong', 'Tối đa mỗi ngày (mục Đỏ luôn giữ lại).'));

    // Trần tập trung
    var nhomTran = tao('div', 'nhom-truong');
    var nhanTran = tao('label', 'nhan-truong', 'Trần tập trung (phút/ngày)');
    nhanTran.setAttribute('for', 'oTranTapTrung');
    var oTran = tao('input', 'o-nhap');
    oTran.id = 'oTranTapTrung';
    oTran.type = 'number';
    oTran.min = '1';
    oTran.step = '15';
    oTran.value = nhap.tran;
    oTran.setAttribute('data-cai-dat-truong', 'tran');
    oTran.addEventListener('input', function () {
      nhap.tran = oTran.value;
      trangThai.daSuaCauHinh = true;
      datLoiCauHinh('');
      capNhatNutLuuCauHinh(form);
    });
    nhomTran.appendChild(nhanTran);
    nhomTran.appendChild(oTran);
    nhomTran.appendChild(tao('p', 'ghi-chu-truong', 'Tổng phút học sâu tối đa trong ngày.'));

    // Giờ ngưng
    var nhomGio = tao('div', 'nhom-truong');
    var nhanGio = tao('label', 'nhan-truong', 'Giờ ngưng');
    nhanGio.setAttribute('for', 'oGioNgung');
    var oGio = tao('input', 'o-nhap');
    oGio.id = 'oGioNgung';
    oGio.type = 'time';
    oGio.value = nhap.gioNgung;
    oGio.setAttribute('data-cai-dat-truong', 'gio-ngung');
    oGio.addEventListener('input', function () {
      nhap.gioNgung = oGio.value;
      trangThai.daSuaCauHinh = true;
      datLoiCauHinh('');
      capNhatNutLuuCauHinh(form);
    });
    nhomGio.appendChild(nhanGio);
    nhomGio.appendChild(oGio);
    nhomGio.appendChild(tao('p', 'ghi-chu-truong', 'Sau giờ này không xếp lịch [Ôn], dời sang hôm sau.'));

    luoi3.appendChild(nhomNS);
    luoi3.appendChild(nhomTran);
    luoi3.appendChild(nhomGio);
    form.appendChild(luoi3);

    // Giờ học trên lớp theo thứ
    var khungLop = tao('div', 'khung-lich-lop');
    var dauLop = tao('div', 'nhom-tieu-de-phan');
    dauLop.appendChild(tao('h4', 'tieu-de-lich-lop', 'Giờ học trên lớp theo thứ'));
    dauLop.appendChild(tao('p', 'mo-ta-phan',
      'Mỗi ngày có thể thêm nhiều ca vào – ra. Lịch ôn sẽ tự tránh giờ lớp và 30 phút trước giờ vào.'
    ));
    khungLop.appendChild(dauLop);

    var dsThu = tao('div', 'danh-sach-thu');
    CAC_THU.forEach(function (thu) {
      var hang = tao('div', 'hang-thu');
      hang.appendChild(tao('div', 'ten-thu', thu.ten));

      var vungCa = tao('div', 'danh-sach-ca');
      veDanhSachCaChoThu(vungCa, thu.ma, thu.ten);

      var nutThemCa = tao('button', 'nut nut-phu nut-nho', '+ Thêm ca');
      nutThemCa.type = 'button';
      nutThemCa.setAttribute('data-cai-dat-truong', 'lop-' + thu.ma + '-them');
      nutThemCa.setAttribute('aria-label', 'Thêm ca học cho ' + thu.ten);
      nutThemCa.addEventListener('click', function () {
        if (!nhap.lop[thu.ma]) nhap.lop[thu.ma] = [];
        nhap.lop[thu.ma].push(caMacDinhKeTiep(nhap.lop[thu.ma]));
        trangThai.daSuaCauHinh = true;
        datLoiCauHinh('');
        veDanhSachCaChoThu(vungCa, thu.ma, thu.ten);
        capNhatNutLuuCauHinh(form);
      });

      hang.appendChild(vungCa);
      hang.appendChild(nutThemCa);
      dsThu.appendChild(hang);
    });

    khungLop.appendChild(dsThu);
    form.appendChild(khungLop);

    // Thông báo lỗi cài đặt
    var loiHop = tao('div', 'thong-bao-form loi');
    loiHop.id = 'loiCaiDatHocTap';
    loiHop.setAttribute('role', 'alert');
    loiHop.textContent = trangThai.loiCauHinh;
    loiHop.hidden = !trangThai.loiCauHinh;
    form.appendChild(loiHop);

    // Chân form cài đặt
    var chan = tao('div', 'chan-cai-dat');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy thay đổi');
    nutHuy.type = 'button';
    nutHuy.setAttribute('data-nut-huy-cau-hinh', '1');
    nutHuy.setAttribute('data-cai-dat-truong', 'huy');
    nutHuy.hidden = !trangThai.daSuaCauHinh;
    nutHuy.addEventListener('click', function () {
      trangThai.daSuaCauHinh = false;
      trangThai.loiCauHinh = '';
      trangThai.banNhapCauHinh = taoBanNhapCauHinhTuDuLieu();
      veTab();
    });

    var nutLuu = tao('button', 'nut nut-chinh', 'Lưu cài đặt');
    nutLuu.type = 'submit';
    nutLuu.setAttribute('data-nut-luu-cau-hinh', '1');
    nutLuu.setAttribute('data-cai-dat-truong', 'luu');

    chan.appendChild(nutHuy);
    chan.appendChild(nutLuu);
    form.appendChild(chan);

    capNhatNutLuuCauHinh(form);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      xuLyLuuCauHinh();
    });

    phan.appendChild(form);
    return phan;
  }

  /* ===================== Vẽ toàn bộ tab Môn học ===================== */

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
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Đang tải dữ liệu môn học…'));
    khung.appendChild(tao('p', 'chu-cho',
      'Đang lấy danh sách môn, lịch thi và cài đặt học tập từ máy chủ.'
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

  function luuViTriConTroCaiDat(vung) {
    if (!vung) return null;
    var form = vung.querySelector('#formCaiDatHocTap');
    var dangDung = taiLieu.activeElement;
    if (!form || !dangDung || !form.contains(dangDung)) return null;

    var khoa = dangDung.getAttribute('data-cai-dat-truong') || '';
    var id = dangDung.id || '';
    if (!khoa && !id) return null;

    var dau = null;
    var cuoi = null;
    var loai = String(dangDung.type || '').toLowerCase();
    if (loai !== 'number' && loai !== 'time' && loai !== 'date') {
      try {
        if (typeof dangDung.selectionStart === 'number') dau = dangDung.selectionStart;
        if (typeof dangDung.selectionEnd === 'number') cuoi = dangDung.selectionEnd;
      } catch (e) { /* ô không hỗ trợ selectionStart/End */ }
    }

    return { khoa: khoa, id: id, dau: dau, cuoi: cuoi };
  }

  function khoiPhucConTroCaiDat(vung, viTri) {
    if (!vung || !viTri) return;
    var form = vung.querySelector('#formCaiDatHocTap');
    if (!form) return;

    var mucTieu = null;
    if (viTri.khoa) {
      var ds = form.querySelectorAll('[data-cai-dat-truong]');
      for (var i = 0; i < ds.length; i += 1) {
        if (ds[i].getAttribute('data-cai-dat-truong') === viTri.khoa) {
          mucTieu = ds[i];
          break;
        }
      }
    }
    if (!mucTieu && viTri.id) {
      mucTieu = taiLieu.getElementById(viTri.id);
      if (mucTieu && !form.contains(mucTieu)) mucTieu = null;
    }
    if (!mucTieu || mucTieu.hidden || mucTieu.disabled) return;

    try {
      mucTieu.focus({ preventScroll: true });
    } catch (e) {
      try { mucTieu.focus(); } catch (e2) { /* bỏ qua */ }
    }

    var loai = String(mucTieu.type || '').toLowerCase();
    if (loai !== 'number' && loai !== 'time' && loai !== 'date' &&
        viTri.dau !== null && viTri.cuoi !== null &&
        typeof mucTieu.setSelectionRange === 'function') {
      try {
        mucTieu.setSelectionRange(viTri.dau, viTri.cuoi);
      } catch (e) { /* bỏ qua nếu trình duyệt không hỗ trợ */ }
    }
  }

  function veTab() {
    if (!trangThai.daGanDOM) return;
    var vung = vungTab();
    if (!vung || !goc.WebHocDuLieu) return;

    var viTriConTro = luuViTriConTroCaiDat(vung);
    var daTai = goc.WebHocDuLieu.daTai();
    var dangTai = goc.WebHocDuLieu.dangTai() || trangThai.dangTai;

    vung.textContent = '';

    // Chưa có dữ liệu
    if (!daTai) {
      if (dangTai) {
        vung.appendChild(veKhungDangTaiLanDau());
      } else if (trangThai.loiTai) {
        vung.appendChild(veKhungLoiLanDau(trangThai.loiTai));
      } else {
        var cho = tao('div', 'khung-trang-thai-lon');
        cho.appendChild(tao('h3', 'tieu-de-cho', 'Chưa có dữ liệu trên trang'));
        cho.appendChild(tao('p', 'chu-cho', 'Bấm tải dữ liệu để hiển thị danh sách môn và cài đặt học tập.'));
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

    // Đã có dữ liệu
    var boCuc = tao('div', 'mon-bo-cuc');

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

    // Dải lỗi tải/đồng bộ khi vẫn còn dữ liệu cũ để xem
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

    // Phần chính: Hồ sơ môn hoặc Danh sách môn
    var monDangXem = trangThai.monDangXemId ? goc.WebHocDuLieu.layMon(trangThai.monDangXemId) : null;
    if (trangThai.monDangXemId && !monDangXem) {
      trangThai.monDangXemId = null;
    }

    if (monDangXem) {
      boCuc.appendChild(veHoSoMon(monDangXem));
    } else {
      boCuc.appendChild(vePhanDanhSachMon());
    }

    // Cuối tab: Cài đặt học tập
    boCuc.appendChild(vePhanCaiDatHocTap());

    vung.appendChild(boCuc);
    khoiPhucConTroCaiDat(vung, viTriConTro);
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
      if (!trangThai.daSuaCauHinh) {
        trangThai.banNhapCauHinh = taoBanNhapCauHinhTuDuLieu();
      }
      veTab();
    });

    goc.WebHocDuLieu.on('loi', function (loi) {
      trangThai.dangTai = false;
      var dangXuLyCucBo = trangThai.hopThoaiMon.dangLuu ||
        trangThai.hopThoaiXoa.dangXoa ||
        trangThai.dangLuuCauHinh;
      if (!dangXuLyCucBo || !goc.WebHocDuLieu.daTai()) {
        trangThai.loiTai = loi;
      }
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
        if (sk && sk.tabId === 'mon-hoc') {
          veTab();
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.monDangXemId = null;
        trangThai.loiTai = null;
        trangThai.banNhapCauHinh = null;
        trangThai.daSuaCauHinh = false;
        trangThai.loiCauHinh = '';
        dongHopThoaiMon();
        dongHopThoaiXoa();
      });
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (trangThai.hopThoaiXoa.dangMo && !trangThai.hopThoaiXoa.dangXoa) {
        dongHopThoaiXoa();
      } else if (trangThai.hopThoaiMon.dangMo && !trangThai.hopThoaiMon.dangLuu) {
        dongHopThoaiMon();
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
