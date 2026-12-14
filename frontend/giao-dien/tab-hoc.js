/**
 * Web học — Tab Học (T15, SPEC.md mục 2, 3.1, 4.1, 4.11–4.13, 6.3–6.4, 10).
 * Mọi đọc/ghi và mọi luật học đi qua WebHocDuLieu.
 * Không gọi fetch, không innerHTML, không alert/confirm/prompt, không tự tính đúng/sai/màu/hỏi lại.
 */
(function (goc, taiLieu) {
  'use strict';

  var MUC_CHAC_CHAN = [
    { ma: 'chac', nhan: 'Chắc' },
    { ma: 'khong-chac', nhan: 'Không chắc' },
    { ma: 'doan', nhan: 'Đoán' }
  ];

  var MOC_TU_CHAM = [0, 25, 50, 70, 85, 100];

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    monDangChonId: null,
    thongBaoChonMon: null, // { noiDung, loai }
    luot: null,            // trạng thái lượt Học đang chạy
    ketQuaLuot: null,      // { monId, tenMon, soCauXong, soMucMoi, canhBao }

    hopThoaiCau: {
      dangMo: false,
      cheDo: 'them', // 'them' | 'sua'
      monId: null,
      cauId: null,
      cauGoc: null,
      loai: 'trac-nghiem', // 'trac-nghiem' | 'tu-luan'
      luaChon: ['', '', '', ''],
      dapAnTN: 0,
      dangLuu: false,
      phanTuTruoc: null
    },

    hopThoaiNhieu: {
      dangMo: false,
      monId: null,
      chuDeChung: '',
      cumDocHieu: false,
      nhom: '',
      boiCanh: '',
      cacDong: [], // [{ loai, cauHoi, luaChon, dapAnTN, dapAnTL, giaiThich, nguonGoc, loi }]
      dangLuu: false,
      phanTuTruoc: null
    },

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

  function chuCaiLuaChon(chiSo) {
    var ma = 65 + (chiSo % 26);
    var hauTo = chiSo >= 26 ? String(Math.floor(chiSo / 26) + 1) : '';
    return String.fromCharCode(ma) + hauTo;
  }

  function laUrlAnToan(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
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
      return goc.WebHocUI.vungTab('hoc');
    }
    return taiLieu.querySelector('[data-vung-tab="hoc"]');
  }

  function chuyenSangGocHoi() {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab('goc-hoi');
    }
  }

  function veTabGiuConTro() {
    var o = taiLieu.getElementById('oTraLoiHoc');
    var dangFocus = !!(o && taiLieu.activeElement === o);
    var dau = dangFocus ? o.selectionStart : null;
    var cuoi = dangFocus ? o.selectionEnd : null;
    veTab(true);
    if (dangFocus) {
      var oMoi = taiLieu.getElementById('oTraLoiHoc');
      if (oMoi) {
        oMoi.focus();
        try { oMoi.setSelectionRange(dau, cuoi); } catch (e) { /* bỏ qua */ }
      }
    }
  }

  function xuLyHoiViSaoSai() {
    var L = trangThai.luot;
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

  function chuyenTab(tabId) {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab(tabId);
    }
  }

  function tenMonTheoId(monId) {
    if (!monId || !goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) return monId || '';
    var m = goc.WebHocDuLieu.layMon(monId);
    return m ? m.ten : monId;
  }

  function trangThaiCauHoc(cau) {
    if (cau.daHoc) return { chu: 'Đã học', lop: 'da-hoc' };
    if ((Number(cau.soLam) || 0) > 0) return { chu: 'Học dở', lop: 'hoc-do' };
    return { chu: 'Chưa học', lop: 'chua-hoc' };
  }

  function laCauTracNghiem(cau) {
    return !!(cau && Array.isArray(cau.luaChon) && cau.luaChon.length > 0);
  }

  function thuThapLuaChon(cacChuoi, chiSoChon) {
    var luaChon = [];
    var dapAnMoi = '';
    var chiSoHopLe = Number(chiSoChon);
    for (var i = 0; i < cacChuoi.length; i++) {
      var nd = String(cacChuoi[i] || '').trim();
      if (!nd) continue;
      if (i === chiSoHopLe) dapAnMoi = luaChon.length;
      luaChon.push(nd);
    }
    return { luaChon: luaChon, dapAn: dapAnMoi };
  }

  function dongBoMonDangChon(dsMon) {
    var tonTai = {};
    dsMon.forEach(function (m) { tonTai[m.id] = true; });

    if (goc.WebHocUI && goc.WebHocUI.monDangChon && tonTai[goc.WebHocUI.monDangChon]) {
      trangThai.monDangChonId = goc.WebHocUI.monDangChon;
    }

    if (trangThai.monDangChonId && !tonTai[trangThai.monDangChonId]) {
      trangThai.monDangChonId = null;
    }

    if (!trangThai.monDangChonId && dsMon.length === 1) {
      trangThai.monDangChonId = dsMon[0].id;
    }
  }

  /* ===================== Hộp thoại xác nhận dùng chung (trong trang) ===================== */

  function damBaoHopThoaiXacNhan() {
    var nen = taiLieu.getElementById('hopThoaiXacNhanHoc');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiXacNhanHoc';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeXacNhanHoc');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Xác nhận');
    tieuDe.id = 'tieuDeXacNhanHoc';

    var noiDung = tao('div', 'hop-thoai-noi-dung');
    var moTa = tao('p');
    moTa.id = 'moTaXacNhanHoc';
    var canhBao = tao('p', 'hop-thoai-canh-bao');
    canhBao.id = 'canhBaoXacNhanHoc';
    canhBao.hidden = true;
    var loi = tao('div', 'thong-bao-form loi');
    loi.id = 'loiXacNhanHoc';
    loi.setAttribute('role', 'alert');
    loi.hidden = true;

    noiDung.appendChild(moTa);
    noiDung.appendChild(canhBao);
    noiDung.appendChild(loi);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyXacNhanHoc';

    var nutOK = tao('button', 'nut nut-chinh', 'Xác nhận');
    nutOK.type = 'button';
    nutOK.id = 'nutDongYXacNhanHoc';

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
      var ketQua = ham();
      if (ketQua && typeof ketQua.then === 'function') {
        ht.dangXuLy = true;
        nutOK.disabled = true;
        nutHuy.disabled = true;
        var chuCu = nutOK.textContent;
        nutOK.textContent = 'Đang xử lý…';
        datLoiXacNhan('');
        ketQua.then(function () {
          ht.dangXuLy = false;
          nutOK.disabled = false;
          nutHuy.disabled = false;
          nutOK.textContent = chuCu;
          dongHopThoaiXacNhan();
        }, function (err) {
          ht.dangXuLy = false;
          nutOK.disabled = false;
          nutHuy.disabled = false;
          nutOK.textContent = chuCu;
          datLoiXacNhan(giaiThichLoi(err));
        });
      } else {
        dongHopThoaiXacNhan();
      }
    });

    return nen;
  }

  function datLoiXacNhan(chu) {
    var el = taiLieu.getElementById('loiXacNhanHoc');
    if (!el) return;
    el.textContent = chu || '';
    el.hidden = !chu;
  }

  function moHopThoaiXacNhan(tuyChon) {
    var nen = damBaoHopThoaiXacNhan();
    var ht = trangThai.hopThoaiXacNhan;
    ht.dangMo = true;
    ht.dangXuLy = false;
    ht.onXacNhan = tuyChon.onXacNhan || null;
    ht.phanTuTruoc = taiLieu.activeElement;

    var tieuDe = taiLieu.getElementById('tieuDeXacNhanHoc');
    var moTa = taiLieu.getElementById('moTaXacNhanHoc');
    var canhBao = taiLieu.getElementById('canhBaoXacNhanHoc');
    var nutHuy = taiLieu.getElementById('nutHuyXacNhanHoc');
    var nutOK = taiLieu.getElementById('nutDongYXacNhanHoc');

    if (tieuDe) tieuDe.textContent = tuyChon.tieuDe || 'Xác nhận';
    if (moTa) moTa.textContent = tuyChon.noiDung || '';
    if (canhBao) {
      canhBao.textContent = tuyChon.canhBao || '';
      canhBao.hidden = !tuyChon.canhBao;
    }
    if (nutHuy) {
      nutHuy.textContent = tuyChon.chuHuy || 'Hủy';
      nutHuy.disabled = false;
    }
    if (nutOK) {
      nutOK.textContent = tuyChon.chuXacNhan || 'Xác nhận';
      nutOK.className = 'nut ' + (tuyChon.loaiNut || 'nut-chinh');
      nutOK.disabled = false;
    }
    datLoiXacNhan('');

    nen.hidden = false;
    if (nutHuy) {
      setTimeout(function () { nutHuy.focus(); }, 20);
    }
  }

  function dongHopThoaiXacNhan() {
    var nen = taiLieu.getElementById('hopThoaiXacNhanHoc');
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

  /* ===================== Hộp thoại Thêm / Sửa một câu ===================== */

  function damBaoHopThoaiCau() {
    var nen = taiLieu.getElementById('hopThoaiCauHoc');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiCauHoc';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeHopThoaiCau');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai hoc-hop-thoai-vua');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Thêm câu hỏi');
    tieuDe.id = 'tieuDeHopThoaiCau';

    var ghiChuDaHoc = tao('p', 'hoc-ghi-chu-sua-da-hoc',
      'Mục ôn đi kèm đổi nội dung theo, giữ nguyên lịch ôn.'
    );
    ghiChuDaHoc.id = 'ghiChuSuaCauDaHoc';
    ghiChuDaHoc.hidden = true;

    var form = tao('form', 'form-hop-thoai');
    form.id = 'formCauHoc';
    form.setAttribute('novalidate', 'novalidate');

    // Chủ đề (có gợi ý từ cacChuDe)
    var nhomChuDe = tao('div', 'nhom-truong');
    var nhanChuDe = tao('label', 'nhan-truong', 'Chủ đề');
    nhanChuDe.setAttribute('for', 'oChuDeCau');
    var oChuDe = tao('input', 'o-nhap');
    oChuDe.id = 'oChuDeCau';
    oChuDe.type = 'text';
    oChuDe.placeholder = 'Mặc định: Chung';
    oChuDe.setAttribute('list', 'goiYChuDeCau');
    var dlChuDe = tao('datalist');
    dlChuDe.id = 'goiYChuDeCau';
    var chipChuDe = tao('div', 'hoc-goi-y-chip');
    chipChuDe.id = 'chipChuDeCau';
    nhomChuDe.appendChild(nhanChuDe);
    nhomChuDe.appendChild(oChuDe);
    nhomChuDe.appendChild(dlChuDe);
    nhomChuDe.appendChild(chipChuDe);

    // Loại câu
    var nhomLoai = tao('div', 'nhom-truong');
    nhomLoai.appendChild(tao('span', 'nhan-truong', 'Loại câu'));
    var thanhLoai = tao('div', 'hoc-chon-phan-doan');
    thanhLoai.setAttribute('role', 'radiogroup');
    thanhLoai.setAttribute('aria-label', 'Loại câu hỏi');

    var nutLoaiTN = tao('button', 'hoc-nut-phan-doan', 'Trắc nghiệm');
    nutLoaiTN.type = 'button';
    nutLoaiTN.id = 'nutLoaiCauTN';
    var nutLoaiTL = tao('button', 'hoc-nut-phan-doan', 'Tự luận');
    nutLoaiTL.type = 'button';
    nutLoaiTL.id = 'nutLoaiCauTL';

    thanhLoai.appendChild(nutLoaiTN);
    thanhLoai.appendChild(nutLoaiTL);
    nhomLoai.appendChild(thanhLoai);

    // Câu hỏi
    var nhomCauHoi = tao('div', 'nhom-truong');
    var nhanCauHoi = tao('label', 'nhan-truong', 'Câu hỏi *');
    nhanCauHoi.setAttribute('for', 'oNoiDungCauHoi');
    var oCauHoi = tao('textarea', 'o-nhap hoc-o-van-ban');
    oCauHoi.id = 'oNoiDungCauHoi';
    oCauHoi.rows = 3;
    oCauHoi.placeholder = 'Nhập nguyên văn câu hỏi…';
    nhomCauHoi.appendChild(nhanCauHoi);
    nhomCauHoi.appendChild(oCauHoi);

    // Vùng trắc nghiệm
    var vungTN = tao('div', 'nhom-truong hoc-vung-lua-chon');
    vungTN.id = 'vungCauTracNghiem';
    var dauTN = tao('div', 'hoc-dau-truong-nho');
    dauTN.appendChild(tao('span', 'nhan-truong', 'Các lựa chọn * (chọn nút tròn ở đáp án đúng)'));
    vungTN.appendChild(dauTN);

    var dsLuaChon = tao('div', 'hoc-ds-lua-chon');
    dsLuaChon.id = 'dsLuaChonCau';
    vungTN.appendChild(dsLuaChon);

    var nutThemLC = tao('button', 'nut nut-phu nut-nho', '+ Thêm lựa chọn');
    nutThemLC.type = 'button';
    nutThemLC.id = 'nutThemLuaChonCau';
    vungTN.appendChild(nutThemLC);

    // Vùng tự luận
    var vungTL = tao('div', 'nhom-truong');
    vungTL.id = 'vungCauTuLuan';
    vungTL.hidden = true;
    var nhanTL = tao('label', 'nhan-truong', 'Đáp án *');
    nhanTL.setAttribute('for', 'oDapAnTuLuan');
    var oDapAnTL = tao('textarea', 'o-nhap hoc-o-van-ban');
    oDapAnTL.id = 'oDapAnTuLuan';
    oDapAnTL.rows = 3;
    oDapAnTL.placeholder = 'Nhập đáp án gốc…';
    vungTL.appendChild(nhanTL);
    vungTL.appendChild(oDapAnTL);

    // Giải thích (không bắt buộc)
    var nhomGT = tao('div', 'nhom-truong');
    var nhanGT = tao('label', 'nhan-truong', 'Giải thích (không bắt buộc)');
    nhanGT.setAttribute('for', 'oGiaiThichCau');
    var oGT = tao('textarea', 'o-nhap hoc-o-van-ban');
    oGT.id = 'oGiaiThichCau';
    oGT.rows = 2;
    oGT.placeholder = 'Ghi chú giải thích của riêng bạn…';
    nhomGT.appendChild(nhanGT);
    nhomGT.appendChild(oGT);

    // Trích tài liệu gốc (không bắt buộc)
    var nhomNG = tao('div', 'nhom-truong');
    var nhanNG = tao('label', 'nhan-truong', 'Trích tài liệu gốc (không bắt buộc)');
    nhanNG.setAttribute('for', 'oNguonGocCau');
    var oNG = tao('textarea', 'o-nhap hoc-o-van-ban');
    oNG.id = 'oNguonGocCau';
    oNG.rows = 2;
    oNG.placeholder = 'Trích nguyên văn đoạn tài liệu liên quan (nếu có)…';
    nhomNG.appendChild(nhanNG);
    nhomNG.appendChild(oNG);

    // Nhóm & đoạn đọc chung (chỉ mở khi có hoặc người dùng muốn nhập thêm)
    var chiTietNhom = tao('details', 'hoc-chi-tiet-nhom');
    chiTietNhom.id = 'chiTietNhomCau';
    chiTietNhom.appendChild(tao('summary', 'hoc-tom-tat-nhom', 'Nhóm câu & đoạn đọc chung (không bắt buộc)'));

    var thanNhom = tao('div', 'hoc-than-nhom');
    var luoiNhom = tao('div', 'luoi-truong-2');

    var oNhomWrap = tao('div', 'nhom-truong');
    var nhanNhom = tao('label', 'nhan-truong', 'Tên nhóm');
    nhanNhom.setAttribute('for', 'oNhomCau');
    var oNhom = tao('input', 'o-nhap');
    oNhom.id = 'oNhomCau';
    oNhom.type = 'text';
    oNhom.placeholder = 'Ví dụ: Bài đọc 1';
    oNhomWrap.appendChild(nhanNhom);
    oNhomWrap.appendChild(oNhom);

    var oThuTuWrap = tao('div', 'nhom-truong');
    var nhanTT = tao('label', 'nhan-truong', 'Thứ tự trong nhóm');
    nhanTT.setAttribute('for', 'oThuTuNhomCau');
    var oThuTu = tao('input', 'o-nhap');
    oThuTu.id = 'oThuTuNhomCau';
    oThuTu.type = 'number';
    oThuTu.min = '1';
    oThuTu.placeholder = 'Ví dụ: 1';
    oThuTuWrap.appendChild(nhanTT);
    oThuTuWrap.appendChild(oThuTu);

    luoiNhom.appendChild(oNhomWrap);
    luoiNhom.appendChild(oThuTuWrap);

    var oBoiCanhWrap = tao('div', 'nhom-truong');
    var nhanBC = tao('label', 'nhan-truong', 'Đoạn đọc chung');
    nhanBC.setAttribute('for', 'oBoiCanhCau');
    var oBC = tao('textarea', 'o-nhap hoc-o-van-ban');
    oBC.id = 'oBoiCanhCau';
    oBC.rows = 3;
    oBC.placeholder = 'Đoạn văn chung của nhóm câu (nếu có)…';
    oBoiCanhWrap.appendChild(nhanBC);
    oBoiCanhWrap.appendChild(oBC);

    thanNhom.appendChild(luoiNhom);
    thanNhom.appendChild(oBoiCanhWrap);
    chiTietNhom.appendChild(thanNhom);

    // Thông báo lỗi
    var loiHop = tao('div', 'thong-bao-form loi');
    loiHop.id = 'loiFormCauHoc';
    loiHop.setAttribute('role', 'alert');
    loiHop.hidden = true;

    // Hàng nút
    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyCauHoc';

    var nutLuu = tao('button', 'nut nut-chinh', 'Lưu câu hỏi');
    nutLuu.type = 'submit';
    nutLuu.id = 'nutLuuCauHoc';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutLuu);

    form.appendChild(nhomChuDe);
    form.appendChild(nhomLoai);
    form.appendChild(nhomCauHoi);
    form.appendChild(vungTN);
    form.appendChild(vungTL);
    form.appendChild(nhomGT);
    form.appendChild(nhomNG);
    form.appendChild(chiTietNhom);
    form.appendChild(loiHop);
    form.appendChild(hangNut);

    hop.appendChild(tieuDe);
    hop.appendChild(ghiChuDaHoc);
    hop.appendChild(form);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    nutLoaiTN.addEventListener('click', function () {
      trangThai.hopThoaiCau.loai = 'trac-nghiem';
      if (trangThai.hopThoaiCau.luaChon.length < 2) {
        trangThai.hopThoaiCau.luaChon = ['', '', '', ''];
        trangThai.hopThoaiCau.dapAnTN = 0;
      }
      capNhatHienThiLoaiCau();
    });
    nutLoaiTL.addEventListener('click', function () {
      trangThai.hopThoaiCau.loai = 'tu-luan';
      capNhatHienThiLoaiCau();
    });
    nutThemLC.addEventListener('click', function () {
      trangThai.hopThoaiCau.luaChon.push('');
      veDanhSachLuaChonCau();
    });
    nutHuy.addEventListener('click', function () {
      if (!trangThai.hopThoaiCau.dangLuu) dongHopThoaiCau();
    });
    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiCau.dangLuu) dongHopThoaiCau();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      xuLyLuuMotCau();
    });

    return nen;
  }

  function datLoiFormCau(chu) {
    var el = taiLieu.getElementById('loiFormCauHoc');
    if (!el) return;
    el.textContent = chu || '';
    el.hidden = !chu;
  }

  function capNhatHienThiLoaiCau() {
    var laTN = trangThai.hopThoaiCau.loai === 'trac-nghiem';
    var nutTN = taiLieu.getElementById('nutLoaiCauTN');
    var nutTL = taiLieu.getElementById('nutLoaiCauTL');
    var vungTN = taiLieu.getElementById('vungCauTracNghiem');
    var vungTL = taiLieu.getElementById('vungCauTuLuan');

    if (nutTN) {
      nutTN.classList.toggle('dang-chon', laTN);
      nutTN.setAttribute('aria-pressed', laTN ? 'true' : 'false');
    }
    if (nutTL) {
      nutTL.classList.toggle('dang-chon', !laTN);
      nutTL.setAttribute('aria-pressed', !laTN ? 'true' : 'false');
    }
    if (vungTN) vungTN.hidden = !laTN;
    if (vungTL) vungTL.hidden = laTN;
    if (laTN) veDanhSachLuaChonCau();
  }

  function veDanhSachLuaChonCau() {
    var ds = taiLieu.getElementById('dsLuaChonCau');
    if (!ds) return;
    var ht = trangThai.hopThoaiCau;
    ds.textContent = '';

    ht.luaChon.forEach(function (gt, idx) {
      var dong = tao('div', 'hoc-dong-lua-chon');

      var bocRadio = tao('label', 'hoc-radio-dap-an');
      bocRadio.title = 'Chọn làm đáp án đúng';
      var radio = tao('input');
      radio.type = 'radio';
      radio.name = 'dapAnDungMotCau';
      radio.value = String(idx);
      radio.checked = ht.dapAnTN === idx;
      radio.setAttribute('aria-label', 'Đáp án đúng là lựa chọn ' + chuCaiLuaChon(idx));
      radio.addEventListener('change', function () {
        ht.dapAnTN = idx;
      });
      bocRadio.appendChild(radio);
      bocRadio.appendChild(tao('span', 'hoc-chu-cai-lc', chuCaiLuaChon(idx)));

      var o = tao('input', 'o-nhap hoc-o-lc');
      o.type = 'text';
      o.value = gt;
      o.placeholder = 'Lựa chọn ' + chuCaiLuaChon(idx);
      o.addEventListener('input', function () {
        ht.luaChon[idx] = o.value;
      });

      var nutBot = tao('button', 'nut nut-phu nut-nho hoc-nut-bot-lc', 'Bớt');
      nutBot.type = 'button';
      nutBot.disabled = ht.luaChon.length <= 2;
      nutBot.setAttribute('aria-label', 'Xóa lựa chọn ' + chuCaiLuaChon(idx));
      nutBot.addEventListener('click', function () {
        if (ht.luaChon.length <= 2) return;
        ht.luaChon.splice(idx, 1);
        if (ht.dapAnTN === idx) ht.dapAnTN = 0;
        else if (ht.dapAnTN > idx) ht.dapAnTN -= 1;
        veDanhSachLuaChonCau();
      });

      dong.appendChild(bocRadio);
      dong.appendChild(o);
      dong.appendChild(nutBot);
      ds.appendChild(dong);
    });
  }

  function napGoiYChuDe(monId, datalistId, chipContainerId, inputId, onChon) {
    var dsChuDe = goc.WebHocDuLieu.cacChuDe(monId);
    var dl = taiLieu.getElementById(datalistId);
    if (dl) {
      dl.textContent = '';
      dsChuDe.forEach(function (cd) {
        var opt = tao('option');
        opt.value = cd;
        dl.appendChild(opt);
      });
    }
    var chipBox = taiLieu.getElementById(chipContainerId);
    if (chipBox) {
      chipBox.textContent = '';
      chipBox.hidden = !dsChuDe.length;
      dsChuDe.forEach(function (cd) {
        var nut = tao('button', 'hoc-chip-nho', cd);
        nut.type = 'button';
        nut.addEventListener('click', function () {
          var o = taiLieu.getElementById(inputId);
          if (o) o.value = cd;
          if (typeof onChon === 'function') onChon(cd);
        });
        chipBox.appendChild(nut);
      });
    }
  }

  function moHopThoaiCau(monId, cauSua) {
    var nen = damBaoHopThoaiCau();
    var ht = trangThai.hopThoaiCau;
    ht.dangMo = true;
    ht.dangLuu = false;
    ht.cheDo = cauSua ? 'sua' : 'them';
    ht.monId = monId;
    ht.cauId = cauSua ? cauSua.id : null;
    ht.cauGoc = cauSua || null;
    ht.phanTuTruoc = taiLieu.activeElement;

    var laTN = cauSua ? laCauTracNghiem(cauSua) : true;
    ht.loai = laTN ? 'trac-nghiem' : 'tu-luan';
    if (cauSua && laTN) {
      ht.luaChon = cauSua.luaChon.slice();
      while (ht.luaChon.length < 2) ht.luaChon.push('');
      ht.dapAnTN = typeof cauSua.dapAn === 'number' ? cauSua.dapAn : 0;
    } else {
      ht.luaChon = ['', '', '', ''];
      ht.dapAnTN = 0;
    }

    var tieuDe = taiLieu.getElementById('tieuDeHopThoaiCau');
    var ghiChuDaHoc = taiLieu.getElementById('ghiChuSuaCauDaHoc');
    var oChuDe = taiLieu.getElementById('oChuDeCau');
    var oCauHoi = taiLieu.getElementById('oNoiDungCauHoi');
    var oDapAnTL = taiLieu.getElementById('oDapAnTuLuan');
    var oGT = taiLieu.getElementById('oGiaiThichCau');
    var oNG = taiLieu.getElementById('oNguonGocCau');
    var oNhom = taiLieu.getElementById('oNhomCau');
    var oThuTu = taiLieu.getElementById('oThuTuNhomCau');
    var oBC = taiLieu.getElementById('oBoiCanhCau');
    var chiTietNhom = taiLieu.getElementById('chiTietNhomCau');
    var nutLuu = taiLieu.getElementById('nutLuuCauHoc');
    var nutHuy = taiLieu.getElementById('nutHuyCauHoc');

    if (tieuDe) tieuDe.textContent = cauSua ? 'Sửa câu hỏi' : 'Thêm một câu hỏi';
    if (ghiChuDaHoc) ghiChuDaHoc.hidden = !(cauSua && cauSua.daHoc);
    if (oChuDe) oChuDe.value = cauSua ? (cauSua.chuDe || '') : '';
    if (oCauHoi) oCauHoi.value = cauSua ? (cauSua.cauHoi || '') : '';
    if (oDapAnTL) oDapAnTL.value = cauSua && !laTN ? String(cauSua.dapAn || '') : '';
    if (oGT) oGT.value = cauSua ? (cauSua.giaiThich || '') : '';
    if (oNG) oNG.value = cauSua ? (cauSua.nguonGoc || '') : '';
    if (oNhom) oNhom.value = cauSua && cauSua.nhom ? cauSua.nhom : '';
    if (oThuTu) oThuTu.value = cauSua && cauSua.thuTuNhom !== null && cauSua.thuTuNhom !== undefined ? String(cauSua.thuTuNhom) : '';
    if (oBC) oBC.value = cauSua && cauSua.boiCanh ? cauSua.boiCanh : '';
    if (chiTietNhom) chiTietNhom.open = !!(cauSua && (cauSua.nhom || cauSua.boiCanh));

    if (nutLuu) {
      nutLuu.disabled = false;
      nutLuu.textContent = cauSua ? 'Lưu thay đổi' : 'Thêm câu hỏi';
    }
    if (nutHuy) nutHuy.disabled = false;

    napGoiYChuDe(monId, 'goiYChuDeCau', 'chipChuDeCau', 'oChuDeCau');
    capNhatHienThiLoaiCau();
    datLoiFormCau('');

    nen.hidden = false;
    if (oCauHoi) {
      setTimeout(function () { oCauHoi.focus(); }, 20);
    }
  }

  function dongHopThoaiCau() {
    var nen = taiLieu.getElementById('hopThoaiCauHoc');
    var ht = trangThai.hopThoaiCau;
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    ht.dangMo = false;
    ht.dangLuu = false;
    if (ht.phanTuTruoc && typeof ht.phanTuTruoc.focus === 'function') {
      ht.phanTuTruoc.focus();
    }
    ht.phanTuTruoc = null;
  }

  function xuLyLuuMotCau() {
    var ht = trangThai.hopThoaiCau;
    if (ht.dangLuu || !goc.WebHocDuLieu) return;

    var oChuDe = taiLieu.getElementById('oChuDeCau');
    var oCauHoi = taiLieu.getElementById('oNoiDungCauHoi');
    var oDapAnTL = taiLieu.getElementById('oDapAnTuLuan');
    var oGT = taiLieu.getElementById('oGiaiThichCau');
    var oNG = taiLieu.getElementById('oNguonGocCau');
    var oNhom = taiLieu.getElementById('oNhomCau');
    var oThuTu = taiLieu.getElementById('oThuTuNhomCau');
    var oBC = taiLieu.getElementById('oBoiCanhCau');
    var nutLuu = taiLieu.getElementById('nutLuuCauHoc');
    var nutHuy = taiLieu.getElementById('nutHuyCauHoc');

    var payload = {
      monId: ht.monId,
      chuDe: oChuDe ? oChuDe.value.trim() : '',
      cauHoi: oCauHoi ? oCauHoi.value.trim() : '',
      giaiThich: oGT ? oGT.value.trim() : '',
      nguonGoc: oNG ? (oNG.value.trim() || null) : null,
      nhom: oNhom ? (oNhom.value.trim() || null) : null,
      thuTuNhom: oThuTu && oThuTu.value.trim() !== '' ? Number(oThuTu.value.trim()) : null,
      boiCanh: oBC ? (oBC.value.trim() || null) : null
    };

    if (ht.loai === 'trac-nghiem') {
      var lc = thuThapLuaChon(ht.luaChon, ht.dapAnTN);
      if (lc.luaChon.length < 2) {
        datLoiFormCau('Trắc nghiệm cần ít nhất 2 lựa chọn có nội dung.');
        return;
      }
      if (lc.dapAn === '') {
        datLoiFormCau('Lựa chọn đang đánh dấu là đáp án đúng không được để trống.');
        return;
      }
      payload.luaChon = lc.luaChon;
      payload.dapAn = lc.dapAn;
    } else {
      payload.luaChon = [];
      payload.dapAn = oDapAnTL ? oDapAnTL.value.trim() : '';
    }

    datLoiFormCau('');
    ht.dangLuu = true;
    var laSua = ht.cheDo === 'sua';
    if (nutLuu) {
      nutLuu.disabled = true;
      nutLuu.textContent = 'Đang lưu…';
    }
    if (nutHuy) nutHuy.disabled = true;

    var p = laSua
      ? goc.WebHocDuLieu.suaCauHoc(ht.cauId, payload)
      : goc.WebHocDuLieu.themCauHoc(payload);

    p.then(function () {
      ht.dangLuu = false;
      dongHopThoaiCau();
      thongBao(laSua ? 'Đã cập nhật câu hỏi.' : 'Đã thêm câu hỏi mới.', 'thanh-cong');
    }, function (loi) {
      ht.dangLuu = false;
      if (nutLuu) {
        nutLuu.disabled = false;
        nutLuu.textContent = laSua ? 'Lưu thay đổi' : 'Thêm câu hỏi';
      }
      if (nutHuy) nutHuy.disabled = false;
      datLoiFormCau(giaiThichLoi(loi));
    });
  }

  /* ===================== Hộp thoại Thêm nhiều câu (có Cụm đọc hiểu) ===================== */

  function taoDongNhieuCau(loaiMacDinh) {
    return {
      loai: loaiMacDinh || 'trac-nghiem',
      cauHoi: '',
      luaChon: ['', '', '', ''],
      dapAnTN: 0,
      dapAnTL: '',
      giaiThich: '',
      nguonGoc: '',
      loi: ''
    };
  }

  function damBaoHopThoaiNhieu() {
    var nen = taiLieu.getElementById('hopThoaiNhieuCauHoc');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiNhieuCauHoc';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeHopThoaiNhieu');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai hoc-hop-thoai-lon');
    var dauHop = tao('div', 'hoc-dau-hop-thoai');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Thêm nhiều câu hỏi');
    tieuDe.id = 'tieuDeHopThoaiNhieu';
    dauHop.appendChild(tieuDe);
    dauHop.appendChild(tao('p', 'mo-ta-phan',
      'Nhập nhiều câu cùng lúc, lưu một lần. Nếu có câu lỗi, đúng dòng đó sẽ được đánh dấu.'
    ));

    var form = tao('form', 'form-hop-thoai hoc-form-nhieu');
    form.id = 'formNhieuCauHoc';
    form.setAttribute('novalidate', 'novalidate');

    // Khối thiết lập chung (chủ đề + Cụm đọc hiểu)
    var khoiChung = tao('div', 'hoc-khoi-chung-nhieu');

    var nhomCD = tao('div', 'nhom-truong');
    var nhanCD = tao('label', 'nhan-truong', 'Chủ đề chung');
    nhanCD.setAttribute('for', 'oChuDeNhieu');
    var oCD = tao('input', 'o-nhap');
    oCD.id = 'oChuDeNhieu';
    oCD.type = 'text';
    oCD.placeholder = 'Mặc định: Chung';
    oCD.setAttribute('list', 'goiYChuDeNhieu');
    var dlCD = tao('datalist');
    dlCD.id = 'goiYChuDeNhieu';
    var chipCD = tao('div', 'hoc-goi-y-chip');
    chipCD.id = 'chipChuDeNhieu';
    nhomCD.appendChild(nhanCD);
    nhomCD.appendChild(oCD);
    nhomCD.appendChild(dlCD);
    nhomCD.appendChild(chipCD);

    var oChonCum = tao('label', 'hoc-checkbox-dong');
    var cbCum = tao('input');
    cbCum.type = 'checkbox';
    cbCum.id = 'cbCumDocHieu';
    oChonCum.appendChild(cbCum);
    oChonCum.appendChild(tao('span', '', 'Cụm đọc hiểu (các câu dùng chung một đoạn văn và đi liền theo thứ tự nhập)'));

    var vungCum = tao('div', 'hoc-vung-cum-doc');
    vungCum.id = 'vungCumDocHieu';
    vungCum.hidden = true;

    var nhomTenCum = tao('div', 'nhom-truong');
    var nhanTenCum = tao('label', 'nhan-truong', 'Tên nhóm *');
    nhanTenCum.setAttribute('for', 'oTenNhomCum');
    var oTenCum = tao('input', 'o-nhap');
    oTenCum.id = 'oTenNhomCum';
    oTenCum.type = 'text';
    oTenCum.placeholder = 'Ví dụ: Bài đọc 1';
    var chipNhom = tao('div', 'hoc-goi-y-chip');
    chipNhom.id = 'chipNhomCum';
    nhomTenCum.appendChild(nhanTenCum);
    nhomTenCum.appendChild(oTenCum);
    nhomTenCum.appendChild(chipNhom);

    var nhomDoan = tao('div', 'nhom-truong');
    var nhanDoan = tao('label', 'nhan-truong', 'Đoạn văn chung');
    nhanDoan.setAttribute('for', 'oDoanVanCum');
    var oDoan = tao('textarea', 'o-nhap hoc-o-van-ban');
    oDoan.id = 'oDoanVanCum';
    oDoan.rows = 4;
    oDoan.placeholder = 'Dán đoạn văn chung cho cả cụm câu hỏi…';
    nhomDoan.appendChild(nhanDoan);
    nhomDoan.appendChild(oDoan);

    vungCum.appendChild(nhomTenCum);
    vungCum.appendChild(nhomDoan);

    khoiChung.appendChild(nhomCD);
    khoiChung.appendChild(oChonCum);
    khoiChung.appendChild(vungCum);

    // Bảng nhiều dòng
    var dsDong = tao('div', 'hoc-ds-dong-nhieu');
    dsDong.id = 'dsDongNhieuCau';

    var thanhThemDong = tao('div', 'hoc-thanh-them-dong');
    var nutThemDong = tao('button', 'nut nut-phu nut-nho', '+ Thêm dòng');
    nutThemDong.type = 'button';
    nutThemDong.id = 'nutThemDongNhieu';
    thanhThemDong.appendChild(nutThemDong);

    var loiHop = tao('div', 'thong-bao-form loi');
    loiHop.id = 'loiFormNhieuCau';
    loiHop.setAttribute('role', 'alert');
    loiHop.hidden = true;

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyNhieuCau';

    var nutLuu = tao('button', 'nut nut-chinh', 'Lưu tất cả');
    nutLuu.type = 'submit';
    nutLuu.id = 'nutLuuNhieuCau';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutLuu);

    form.appendChild(khoiChung);
    form.appendChild(dsDong);
    form.appendChild(thanhThemDong);
    form.appendChild(loiHop);
    form.appendChild(hangNut);

    hop.appendChild(dauHop);
    hop.appendChild(form);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    oCD.addEventListener('input', function () {
      trangThai.hopThoaiNhieu.chuDeChung = oCD.value;
    });
    cbCum.addEventListener('change', function () {
      trangThai.hopThoaiNhieu.cumDocHieu = cbCum.checked;
      vungCum.hidden = !cbCum.checked;
    });
    oTenCum.addEventListener('input', function () {
      trangThai.hopThoaiNhieu.nhom = oTenCum.value;
    });
    oDoan.addEventListener('input', function () {
      trangThai.hopThoaiNhieu.boiCanh = oDoan.value;
    });
    nutThemDong.addEventListener('click', function () {
      var ds = trangThai.hopThoaiNhieu.cacDong;
      var loaiTruoc = ds.length ? ds[ds.length - 1].loai : 'trac-nghiem';
      ds.push(taoDongNhieuCau(loaiTruoc));
      veCacDongNhieuCau();
    });
    nutHuy.addEventListener('click', function () {
      if (!trangThai.hopThoaiNhieu.dangLuu) dongHopThoaiNhieu();
    });
    nen.addEventListener('click', function (e) {
      if (e.target === nen && !trangThai.hopThoaiNhieu.dangLuu) dongHopThoaiNhieu();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      xuLyLuuNhieuCau();
    });

    return nen;
  }

  function datLoiFormNhieu(chu) {
    var el = taiLieu.getElementById('loiFormNhieuCau');
    if (!el) return;
    el.textContent = chu || '';
    el.hidden = !chu;
  }

  function veCacDongNhieuCau() {
    var khung = taiLieu.getElementById('dsDongNhieuCau');
    if (!khung) return;
    var ht = trangThai.hopThoaiNhieu;
    khung.textContent = '';

    ht.cacDong.forEach(function (dong, idx) {
      var the = tao('div', 'hoc-dong-nhieu' + (dong.loi ? ' co-loi' : ''));
      the.setAttribute('data-dong-nhieu', String(idx));

      var dau = tao('div', 'hoc-dong-nhieu-dau');
      dau.appendChild(tao('strong', 'hoc-so-cau-nhieu', 'Câu ' + (idx + 1)));

      var nhomPhai = tao('div', 'hoc-dong-nhieu-dieu-khien');
      var chonLoai = tao('select', 'o-nhap hoc-chon-loai-nho');
      chonLoai.setAttribute('aria-label', 'Loại câu ' + (idx + 1));
      var optTN = tao('option', '', 'Trắc nghiệm');
      optTN.value = 'trac-nghiem';
      var optTL = tao('option', '', 'Tự luận');
      optTL.value = 'tu-luan';
      chonLoai.appendChild(optTN);
      chonLoai.appendChild(optTL);
      chonLoai.value = dong.loai;
      chonLoai.addEventListener('change', function () {
        dong.loai = chonLoai.value;
        dong.loi = '';
        veCacDongNhieuCau();
      });

      var nutXoaDong = tao('button', 'nut nut-phu nut-nho', 'Xóa dòng');
      nutXoaDong.type = 'button';
      nutXoaDong.disabled = ht.cacDong.length <= 1;
      nutXoaDong.addEventListener('click', function () {
        if (ht.cacDong.length <= 1) return;
        ht.cacDong.splice(idx, 1);
        veCacDongNhieuCau();
      });

      nhomPhai.appendChild(chonLoai);
      nhomPhai.appendChild(nutXoaDong);
      dau.appendChild(nhomPhai);
      the.appendChild(dau);

      if (dong.loi) {
        var hopLoiDong = tao('div', 'hoc-loi-dong-nhieu', dong.loi);
        hopLoiDong.setAttribute('role', 'alert');
        the.appendChild(hopLoiDong);
      }

      // Câu hỏi
      var oCH = tao('textarea', 'o-nhap hoc-o-van-ban');
      oCH.rows = 2;
      oCH.value = dong.cauHoi;
      oCH.placeholder = 'Nội dung câu ' + (idx + 1) + '…';
      oCH.setAttribute('aria-label', 'Câu hỏi dòng ' + (idx + 1));
      oCH.addEventListener('input', function () {
        dong.cauHoi = oCH.value;
        if (dong.loi) {
          dong.loi = '';
          the.classList.remove('co-loi');
        }
      });
      the.appendChild(oCH);

      if (dong.loai === 'trac-nghiem') {
        var dsLC = tao('div', 'hoc-ds-lua-chon hoc-ds-lua-chon-gon');
        dong.luaChon.forEach(function (gt, lcIdx) {
          var hangLC = tao('div', 'hoc-dong-lua-chon');
          var bocRadio = tao('label', 'hoc-radio-dap-an');
          var radio = tao('input');
          radio.type = 'radio';
          radio.name = 'dapAnNhieu_' + idx;
          radio.value = String(lcIdx);
          radio.checked = dong.dapAnTN === lcIdx;
          radio.setAttribute('aria-label', 'Câu ' + (idx + 1) + ' đáp án đúng ' + chuCaiLuaChon(lcIdx));
          radio.addEventListener('change', function () {
            dong.dapAnTN = lcIdx;
          });
          bocRadio.appendChild(radio);
          bocRadio.appendChild(tao('span', 'hoc-chu-cai-lc', chuCaiLuaChon(lcIdx)));

          var oLC = tao('input', 'o-nhap hoc-o-lc');
          oLC.type = 'text';
          oLC.value = gt;
          oLC.placeholder = 'Lựa chọn ' + chuCaiLuaChon(lcIdx);
          oLC.addEventListener('input', function () {
            dong.luaChon[lcIdx] = oLC.value;
          });

          var nutBotLC = tao('button', 'nut nut-phu nut-nho hoc-nut-bot-lc', 'Bớt');
          nutBotLC.type = 'button';
          nutBotLC.disabled = dong.luaChon.length <= 2;
          nutBotLC.addEventListener('click', function () {
            if (dong.luaChon.length <= 2) return;
            dong.luaChon.splice(lcIdx, 1);
            if (dong.dapAnTN === lcIdx) dong.dapAnTN = 0;
            else if (dong.dapAnTN > lcIdx) dong.dapAnTN -= 1;
            veCacDongNhieuCau();
          });

          hangLC.appendChild(bocRadio);
          hangLC.appendChild(oLC);
          hangLC.appendChild(nutBotLC);
          dsLC.appendChild(hangLC);
        });
        the.appendChild(dsLC);

        var nutThemLC = tao('button', 'nut-link-nho hoc-link-them-lc', '+ Thêm lựa chọn');
        nutThemLC.type = 'button';
        nutThemLC.addEventListener('click', function () {
          dong.luaChon.push('');
          veCacDongNhieuCau();
        });
        the.appendChild(nutThemLC);
      } else {
        var oDA = tao('textarea', 'o-nhap hoc-o-van-ban');
        oDA.rows = 2;
        oDA.value = dong.dapAnTL;
        oDA.placeholder = 'Đáp án câu ' + (idx + 1) + '…';
        oDA.setAttribute('aria-label', 'Đáp án dòng ' + (idx + 1));
        oDA.addEventListener('input', function () {
          dong.dapAnTL = oDA.value;
        });
        the.appendChild(oDA);
      }

      // Giải thích & nguồn gốc tùy chọn (gọn)
      var chiTietPhu = tao('details', 'hoc-chi-tiet-phu-dong');
      chiTietPhu.appendChild(tao('summary', 'hoc-tom-tat-nhom', 'Giải thích & trích tài liệu gốc (không bắt buộc)'));
      var luoiPhu = tao('div', 'luoi-truong-2 hoc-luoi-phu-dong');

      var oGT = tao('input', 'o-nhap');
      oGT.type = 'text';
      oGT.value = dong.giaiThich;
      oGT.placeholder = 'Giải thích…';
      oGT.addEventListener('input', function () { dong.giaiThich = oGT.value; });

      var oNG = tao('input', 'o-nhap');
      oNG.type = 'text';
      oNG.value = dong.nguonGoc;
      oNG.placeholder = 'Trích tài liệu gốc…';
      oNG.addEventListener('input', function () { dong.nguonGoc = oNG.value; });

      luoiPhu.appendChild(oGT);
      luoiPhu.appendChild(oNG);
      chiTietPhu.appendChild(luoiPhu);
      the.appendChild(chiTietPhu);

      khung.appendChild(the);
    });
  }

  function moHopThoaiNhieu(monId) {
    var nen = damBaoHopThoaiNhieu();
    var ht = trangThai.hopThoaiNhieu;
    ht.dangMo = true;
    ht.dangLuu = false;
    ht.monId = monId;
    ht.chuDeChung = '';
    ht.cumDocHieu = false;
    ht.nhom = '';
    ht.boiCanh = '';
    ht.cacDong = [taoDongNhieuCau('trac-nghiem'), taoDongNhieuCau('trac-nghiem')];
    ht.phanTuTruoc = taiLieu.activeElement;

    var oCD = taiLieu.getElementById('oChuDeNhieu');
    var cbCum = taiLieu.getElementById('cbCumDocHieu');
    var vungCum = taiLieu.getElementById('vungCumDocHieu');
    var oTenCum = taiLieu.getElementById('oTenNhomCum');
    var oDoan = taiLieu.getElementById('oDoanVanCum');
    var nutLuu = taiLieu.getElementById('nutLuuNhieuCau');
    var nutHuy = taiLieu.getElementById('nutHuyNhieuCau');

    if (oCD) oCD.value = '';
    if (cbCum) cbCum.checked = false;
    if (vungCum) vungCum.hidden = true;
    if (oTenCum) oTenCum.value = '';
    if (oDoan) oDoan.value = '';
    if (nutLuu) {
      nutLuu.disabled = false;
      nutLuu.textContent = 'Lưu tất cả';
    }
    if (nutHuy) nutHuy.disabled = false;

    napGoiYChuDe(monId, 'goiYChuDeNhieu', 'chipChuDeNhieu', 'oChuDeNhieu', function (cd) {
      ht.chuDeChung = cd;
    });

    // Gợi ý nhóm có sẵn nếu muốn thêm vào nhóm cũ
    var chipNhom = taiLieu.getElementById('chipNhomCum');
    if (chipNhom) {
      chipNhom.textContent = '';
      var dsNhom = goc.WebHocDuLieu.cacNhom(monId);
      chipNhom.hidden = !dsNhom.length;
      dsNhom.forEach(function (n) {
        var nut = tao('button', 'hoc-chip-nho', n.nhom);
        nut.type = 'button';
        nut.addEventListener('click', function () {
          ht.nhom = n.nhom;
          if (oTenCum) oTenCum.value = n.nhom;
          if (n.boiCanh && !ht.boiCanh) {
            ht.boiCanh = n.boiCanh;
            if (oDoan) oDoan.value = n.boiCanh;
          }
        });
        chipNhom.appendChild(nut);
      });
    }

    datLoiFormNhieu('');
    veCacDongNhieuCau();
    nen.hidden = false;
  }

  function dongHopThoaiNhieu() {
    var nen = taiLieu.getElementById('hopThoaiNhieuCauHoc');
    var ht = trangThai.hopThoaiNhieu;
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    ht.dangMo = false;
    ht.dangLuu = false;
    if (ht.phanTuTruoc && typeof ht.phanTuTruoc.focus === 'function') {
      ht.phanTuTruoc.focus();
    }
    ht.phanTuTruoc = null;
  }

  function xuLyLuuNhieuCau() {
    var ht = trangThai.hopThoaiNhieu;
    if (ht.dangLuu || !goc.WebHocDuLieu) return;

    ht.cacDong.forEach(function (d) { d.loi = ''; });

    var nhomTrim = ht.cumDocHieu ? ht.nhom.trim() : '';
    var boiCanhTrim = ht.cumDocHieu ? ht.boiCanh.trim() : '';

    if (ht.cumDocHieu && !nhomTrim) {
      datLoiFormNhieu('Hãy nhập tên nhóm cho cụm đọc hiểu.');
      var oTen = taiLieu.getElementById('oTenNhomCum');
      if (oTen) oTen.focus();
      return;
    }

    var dsGui = ht.cacDong.map(function (dong) {
      var o = {
        monId: ht.monId,
        chuDe: ht.chuDeChung.trim(),
        nhom: nhomTrim || null,
        boiCanh: boiCanhTrim || null,
        cauHoi: dong.cauHoi.trim(),
        giaiThich: dong.giaiThich.trim(),
        nguonGoc: dong.nguonGoc.trim() || null
      };
      if (dong.loai === 'trac-nghiem') {
        var lc = thuThapLuaChon(dong.luaChon, dong.dapAnTN);
        o.luaChon = lc.luaChon;
        o.dapAn = lc.dapAn;
        // Giữ nguyên tín hiệu trắc nghiệm nếu người dùng chưa nhập lựa chọn nào để du-lieu.js báo lỗi rõ
        if (lc.luaChon.length === 0) {
          o.luaChon = [];
          o.dapAn = '';
        }
      } else {
        o.luaChon = [];
        o.dapAn = dong.dapAnTL.trim();
      }
      return o;
    });

    datLoiFormNhieu('');
    ht.dangLuu = true;
    var nutLuu = taiLieu.getElementById('nutLuuNhieuCau');
    var nutHuy = taiLieu.getElementById('nutHuyNhieuCau');
    if (nutLuu) {
      nutLuu.disabled = true;
      nutLuu.textContent = 'Đang lưu…';
    }
    if (nutHuy) nutHuy.disabled = true;

    goc.WebHocDuLieu.themNhieuCauHoc(dsGui).then(function (kq) {
      ht.dangLuu = false;
      var soCau = (kq && kq.cauHoiIds && kq.cauHoiIds.length) || dsGui.length;
      dongHopThoaiNhieu();
      thongBao('Đã thêm ' + soCau + ' câu hỏi.', 'thanh-cong');
    }, function (loi) {
      ht.dangLuu = false;
      if (nutLuu) {
        nutLuu.disabled = false;
        nutLuu.textContent = 'Lưu tất cả';
      }
      if (nutHuy) nutHuy.disabled = false;

      var chuLoi = giaiThichLoi(loi);
      datLoiFormNhieu(chuLoi);

      // Lỗi trả về dạng "Câu N: …" → đánh dấu đúng dòng N
      var khop = String(chuLoi).match(/^Câu\s+(\d+)\s*:\s*(.*)$/i);
      if (khop) {
        var chiSo = Number(khop[1]) - 1;
        if (chiSo >= 0 && chiSo < ht.cacDong.length) {
          ht.cacDong[chiSo].loi = chuLoi;
          veCacDongNhieuCau();
          var dongEl = taiLieu.querySelector('[data-dong-nhieu="' + chiSo + '"]');
          if (dongEl && typeof dongEl.scrollIntoView === 'function') {
            dongEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    });
  }

  /* ===================== 1. Khung lượt dở & Chọn môn ===================== */

  function veKhungLuotDo() {
    var luotDo = goc.WebHocDuLieu.luotDangDo();
    if (!luotDo) return null;

    var khung = tao('section', 'the hoc-khung-luot-do');
    khung.id = 'khungLuotDangDo';
    khung.setAttribute('aria-label', 'Lượt học đang dở');

    var thongTin = tao('div', 'hoc-luot-do-thong-tin');
    var laHoc = luotDo.loai === 'hoc';
    var chuChinh = laHoc
      ? 'Đang học dở ' + luotDo.tenMon + ': ' + luotDo.daLam + '/' + luotDo.tong + ' câu'
      : 'Đang có lượt ôn dở ' + luotDo.tenMon + ': ' + luotDo.daLam + '/' + luotDo.tong + ' câu';

    thongTin.appendChild(tao('span', 'hoc-nhan-luot-do', laHoc ? 'Lượt Học dở' : 'Lượt đang dở'));
    thongTin.appendChild(tao('p', 'hoc-chu-luot-do', chuChinh));

    var hanhDong = tao('div', 'hoc-luot-do-nut');
    if (laHoc) {
      var nutTiep = tao('button', 'nut nut-chinh nut-nho', 'Tiếp tục');
      nutTiep.type = 'button';
      nutTiep.addEventListener('click', function () {
        var dk = goc.WebHocDuLieu.tiepTucLuotHoc();
        if (!dk) {
          thongBao('Không mở lại được lượt học dở này.', 'canh-bao');
          veTab();
          return;
        }
        moLuotHoc(dk);
      });
      hanhDong.appendChild(nutTiep);
    } else {
      var nutSangOn = tao('button', 'nut nut-chinh nut-nho', 'Sang tab Ôn tập');
      nutSangOn.type = 'button';
      nutSangOn.addEventListener('click', function () {
        chuyenTab('on-tap');
      });
      hanhDong.appendChild(nutSangOn);
    }

    var nutBo = tao('button', 'nut nut-nguy nut-nho', 'Bỏ lượt');
    nutBo.type = 'button';
    nutBo.addEventListener('click', function () {
      moHopThoaiXacNhan({
        tieuDe: 'Bỏ lượt đang dở?',
        noiDung: 'Bạn muốn bỏ lượt "' + luotDo.tenMon + '" (' + luotDo.daLam + '/' + luotDo.tong + ' câu)?',
        canhBao: 'Các câu đã làm trong lượt dở này sẽ không được lưu.',
        chuXacNhan: 'Bỏ lượt',
        loaiNut: 'nut-nguy',
        onXacNhan: function () {
          goc.WebHocDuLieu.boLuotDangDo();
          thongBao('Đã bỏ lượt đang dở.', 'thuong');
          veTab();
        }
      });
    });
    hanhDong.appendChild(nutBo);

    khung.appendChild(thongTin);
    khung.appendChild(hanhDong);
    return khung;
  }

  function vePhanChonMon(dsMon) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Chọn môn học');

    var nhomTD = tao('div', 'nhom-tieu-de-phan');
    nhomTD.appendChild(tao('h3', 'tieu-de-phan', 'Chọn môn'));
    nhomTD.appendChild(tao('p', 'mo-ta-phan', 'Mỗi lượt Học chỉ chạy trên một môn, không trộn môn.'));
    phan.appendChild(nhomTD);

    if (!dsMon.length) {
      var trong = tao('div', 'the tq-khung-trong');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Chưa có môn học nào'));
      trong.appendChild(tao('p', 'tq-trong-chu', 'Hãy tạo môn học ở tab Môn học trước khi thêm câu và bắt đầu học.'));
      var nutDi = tao('button', 'nut nut-chinh nut-nho', 'Sang tab Môn học');
      nutDi.type = 'button';
      nutDi.addEventListener('click', function () { chuyenTab('mon-hoc'); });
      trong.appendChild(nutDi);
      phan.appendChild(trong);
      return phan;
    }

    var luoi = tao('div', 'hoc-luoi-mon');
    dsMon.forEach(function (mon) {
      var dangChon = trangThai.monDangChonId === mon.id;
      var nut = tao('button', 'the hoc-the-mon' + (dangChon ? ' dang-chon' : ''));
      nut.type = 'button';
      nut.setAttribute('aria-pressed', dangChon ? 'true' : 'false');

      var ten = tao('span', 'hoc-ten-mon', mon.ten);
      var chiSo = tao('div', 'hoc-chi-so-mon');
      chiSo.appendChild(tao('span', 'hoc-chi-so-tong', (mon.soCauHoc || 0) + ' câu'));
      chiSo.appendChild(tao('span', 'cham-ngan', '·'));
      chiSo.appendChild(tao(
        'span',
        'hoc-chi-so-chua' + ((mon.soCauChuaHoc || 0) > 0 ? ' con-cau' : ''),
        (mon.soCauChuaHoc || 0) + ' chưa học xong'
      ));

      nut.appendChild(ten);
      nut.appendChild(chiSo);

      nut.addEventListener('click', function () {
        trangThai.monDangChonId = mon.id;
        trangThai.thongBaoChonMon = null;
        if (goc.WebHocUI) goc.WebHocUI.monDangChon = mon.id;
        veTab();
      });

      luoi.appendChild(nut);
    });

    phan.appendChild(luoi);
    return phan;
  }

  /* ===================== 2. Quản lý câu của môn ===================== */

  function batDauHocChoMon(monId) {
    trangThai.thongBaoChonMon = null;
    var dk;
    try {
      dk = goc.WebHocDuLieu.batDauLuotHoc(monId);
    } catch (loi) {
      // Lỗi lượt dở → hiện khung lượt dở ở mục 1 và cuộn lên
      var chu = giaiThichLoi(loi);
      thongBao(chu, 'canh-bao');
      trangThai.thongBaoChonMon = { noiDung: chu, loai: 'canh-bao' };
      veTab();
      var khungDo = taiLieu.getElementById('khungLuotDangDo');
      if (khungDo && typeof khungDo.scrollIntoView === 'function') {
        khungDo.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (!dk) {
      var tb = 'Môn này không còn câu chưa học xong.';
      thongBao(tb, 'thuong');
      trangThai.thongBaoChonMon = { noiDung: tb, loai: 'thuong' };
      veTab();
      return;
    }

    moLuotHoc(dk);
  }

  function moXacNhanXoaCau(cau) {
    var dem = goc.WebHocDuLieu.demKhiXoaCauHoc(cau.id);
    var phan = ['Sẽ xóa câu này'];
    if (dem.muc > 0) phan.push(dem.muc + ' mục ôn');
    if (dem.soLoi > 0) phan.push(dem.soLoi + ' dòng sổ lỗi');
    var noiDung = phan.join(', ') + '. Không hoàn tác được.';

    moHopThoaiXacNhan({
      tieuDe: 'Xóa câu hỏi?',
      noiDung: noiDung,
      canhBao: cau.cauHoi,
      chuXacNhan: 'Xóa câu hỏi',
      loaiNut: 'nut-nguy',
      onXacNhan: function () {
        return goc.WebHocDuLieu.xoaCauHoc(cau.id).then(function () {
          thongBao('Đã xóa câu hỏi.', 'thanh-cong');
        });
      }
    });
  }

  function gomCauTheoChuDeVaNhom(dsCau) {
    var theoChuDe = {};
    dsCau.forEach(function (c) {
      var cd = (c.chuDe && String(c.chuDe).trim()) || 'Chung';
      if (!theoChuDe[cd]) theoChuDe[cd] = [];
      theoChuDe[cd].push(c);
    });

    return Object.keys(theoChuDe).sort(function (a, b) {
      return a.localeCompare(b, 'vi');
    }).map(function (chuDe) {
      var cacCau = theoChuDe[chuDe];
      var nhomMap = {};
      var thuTuNhomTen = [];
      var cauLe = [];

      cacCau.forEach(function (c) {
        if (c.nhom) {
          if (!nhomMap[c.nhom]) {
            nhomMap[c.nhom] = { ten: c.nhom, boiCanh: null, cau: [] };
            thuTuNhomTen.push(c.nhom);
          }
          if (!nhomMap[c.nhom].boiCanh && c.boiCanh) {
            nhomMap[c.nhom].boiCanh = c.boiCanh;
          }
          nhomMap[c.nhom].cau.push(c);
        } else {
          cauLe.push(c);
        }
      });

      var cacNhom = thuTuNhomTen.sort(function (a, b) {
        return a.localeCompare(b, 'vi');
      }).map(function (tenNhom) {
        var n = nhomMap[tenNhom];
        n.cau.sort(function (a, b) {
          var ta = a.thuTuNhom === null || a.thuTuNhom === undefined ? 999999 : Number(a.thuTuNhom);
          var tb = b.thuTuNhom === null || b.thuTuNhom === undefined ? 999999 : Number(b.thuTuNhom);
          return ta - tb;
        });
        return n;
      });

      return { chuDe: chuDe, tong: cacCau.length, cacNhom: cacNhom, cauLe: cauLe };
    });
  }

  function veDongCauQuanLy(cau, coThuTu) {
    var li = tao('li', 'hoc-dong-cau');

    var cotNoiDung = tao('div', 'hoc-dong-cau-noi-dung');

    var hangNhan = tao('div', 'hoc-hang-nhan-cau');
    if (coThuTu && cau.thuTuNhom !== null && cau.thuTuNhom !== undefined) {
      hangNhan.appendChild(tao('span', 'hoc-nhan-nho thu-tu', '#' + cau.thuTuNhom));
    }
    hangNhan.appendChild(tao(
      'span',
      'hoc-nhan-nho loai',
      laCauTracNghiem(cau) ? 'Trắc nghiệm' : 'Tự luận'
    ));
    var tt = trangThaiCauHoc(cau);
    hangNhan.appendChild(tao('span', 'hoc-nhan-trang-thai ' + tt.lop, tt.chu));

    var noiDungCH = tao('p', 'hoc-cau-hoi-ds', cau.cauHoi);

    cotNoiDung.appendChild(hangNhan);
    cotNoiDung.appendChild(noiDungCH);

    var cotNut = tao('div', 'hoc-dong-cau-nut');
    var nutSua = tao('button', 'nut nut-phu nut-nho', 'Sửa');
    nutSua.type = 'button';
    nutSua.addEventListener('click', function () {
      moHopThoaiCau(cau.monId, cau);
    });

    var nutXoa = tao('button', 'nut nut-nguy nut-nho', 'Xóa');
    nutXoa.type = 'button';
    nutXoa.addEventListener('click', function () {
      moXacNhanXoaCau(cau);
    });

    cotNut.appendChild(nutSua);
    cotNut.appendChild(nutXoa);

    li.appendChild(cotNoiDung);
    li.appendChild(cotNut);
    return li;
  }

  function vePhanQuanLyCau(mon) {
    var phan = tao('section', 'phan-muc hoc-quan-ly-mon');
    phan.setAttribute('aria-label', 'Câu học của môn ' + mon.ten);

    // Thanh hành động của môn đang chọn
    var theDau = tao('div', 'the hoc-thanh-mon-chon');

    var thongTin = tao('div', 'hoc-thanh-mon-thong-tin');
    thongTin.appendChild(tao('h3', 'tieu-de-phan', mon.ten));
    var soDaHoc = Math.max(0, (mon.soCauHoc || 0) - (mon.soCauChuaHoc || 0));
    thongTin.appendChild(tao('p', 'mo-ta-phan',
      (mon.soCauHoc || 0) + ' câu hỏi · ' + (mon.soCauChuaHoc || 0) + ' chưa học xong · ' + soDaHoc + ' đã học'
    ));

    var nhomNut = tao('div', 'hoc-thanh-mon-nut');

    var nutBatDau = tao('button', 'nut nut-chinh', 'Bắt đầu học');
    nutBatDau.type = 'button';
    nutBatDau.addEventListener('click', function () {
      batDauHocChoMon(mon.id);
    });

    var nutThem1 = tao('button', 'nut nut-phu', '+ Thêm một câu');
    nutThem1.type = 'button';
    nutThem1.addEventListener('click', function () {
      moHopThoaiCau(mon.id, null);
    });

    var nutThemNhieu = tao('button', 'nut nut-phu', '+ Thêm nhiều câu');
    nutThemNhieu.type = 'button';
    nutThemNhieu.addEventListener('click', function () {
      moHopThoaiNhieu(mon.id);
    });

    var nutNhapTaiLieu = tao('button', 'nut nut-phu', 'Nhập từ tài liệu');
    nutNhapTaiLieu.type = 'button';
    nutNhapTaiLieu.addEventListener('click', function () {
      if (goc.WebHocUI && typeof goc.WebHocUI.moTaiLieu === 'function') {
        goc.WebHocUI.moTaiLieu(mon.id);
      }
    });

    nhomNut.appendChild(nutBatDau);
    nhomNut.appendChild(nutThem1);
    nhomNut.appendChild(nutThemNhieu);
    nhomNut.appendChild(nutNhapTaiLieu);

    theDau.appendChild(thongTin);
    theDau.appendChild(nhomNut);
    phan.appendChild(theDau);

    if (trangThai.thongBaoChonMon) {
      var daiTB = tao('div', 'hoc-thong-bao-tinh ' + (trangThai.thongBaoChonMon.loai || 'thuong'));
      daiTB.setAttribute('role', 'status');
      daiTB.textContent = trangThai.thongBaoChonMon.noiDung;
      phan.appendChild(daiTB);
    }

    var dsCau = goc.WebHocDuLieu.cauHocCuaMon(mon.id);
    if (!dsCau.length) {
      var trong = tao('div', 'the tq-khung-trong');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Môn này chưa có câu Học nào'));
      trong.appendChild(tao('p', 'tq-trong-chu',
        'Thêm từng câu hoặc nhập nhiều câu (kể cả cụm đọc hiểu) để bắt đầu học.'
      ));
      phan.appendChild(trong);
      return phan;
    }

    var cacChuDe = gomCauTheoChuDeVaNhom(dsCau);
    var dsBox = tao('div', 'danh-sach-chu-de');

    cacChuDe.forEach(function (cd) {
      var khoiCD = tao('div', 'nhom-chu-de');
      var dauCD = tao('div', 'dau-chu-de');
      dauCD.appendChild(tao('h4', 'ten-chu-de', cd.chuDe));
      dauCD.appendChild(tao('span', 'so-luong-chu-de', cd.tong + ' câu'));
      khoiCD.appendChild(dauCD);

      // Các nhóm có tên (thứ tự thuTuNhom)
      cd.cacNhom.forEach(function (nhom) {
        var khoiNhom = tao('div', 'hoc-khoi-nhom');
        var dauNhom = tao('div', 'hoc-dau-nhom');
        dauNhom.appendChild(tao('span', 'hoc-ten-nhom', 'Nhóm: ' + nhom.ten));
        dauNhom.appendChild(tao('span', 'hoc-so-cau-nhom', nhom.cau.length + ' câu'));
        khoiNhom.appendChild(dauNhom);

        if (nhom.boiCanh) {
          var chiTietDoan = tao('details', 'hoc-xem-doan-doc');
          chiTietDoan.appendChild(tao('summary', '', 'Xem đoạn đọc chung'));
          chiTietDoan.appendChild(tao('div', 'hoc-doan-doc-noi-dung', nhom.boiCanh));
          khoiNhom.appendChild(chiTietDoan);
        }

        var ulNhom = tao('ul', 'hoc-ds-cau');
        nhom.cau.forEach(function (cau) {
          ulNhom.appendChild(veDongCauQuanLy(cau, true));
        });
        khoiNhom.appendChild(ulNhom);
        khoiCD.appendChild(khoiNhom);
      });

      // Các câu lẻ (không thuộc nhóm)
      if (cd.cauLe.length) {
        var ulLe = tao('ul', 'hoc-ds-cau');
        cd.cauLe.forEach(function (cau) {
          ulLe.appendChild(veDongCauQuanLy(cau, false));
        });
        khoiCD.appendChild(ulLe);
      }

      dsBox.appendChild(khoiCD);
    });

    phan.appendChild(dsBox);
    return phan;
  }

  /* ===================== 3. Chạy lượt Học ===================== */

  function moLuotHoc(dk) {
    trangThai.ketQuaLuot = null;
    trangThai.thongBaoChonMon = null;
    trangThai.monDangChonId = dk.monId;
    if (goc.WebHocUI) goc.WebHocUI.monDangChon = dk.monId;

    trangThai.luot = {
      dk: dk,
      tenMon: tenMonTheoId(dk.monId),
      token: 0,
      buoc: 'lam',        // 'lam' | 'dang-cham' | 'tu-cham' | 'phan-hoi' | 'dang-luu' | 'cho-luu-lai'
      cauInfo: null,      // kết quả dk.cauHienTai()
      batDauCauLuc: 0,
      chacChan: null,     // 'chac' | 'khong-chac' | 'doan'
      chonTN: null,       // chỉ số trắc nghiệm đang chọn
      traLoiTL: '',       // nội dung tự luận đang nhập
      giayDaLam: 1,
      goiY: '',
      dangLayGoiY: false,
      goiYNho: '',
      dangLayGoiYNho: false,
      loiChamTuLuan: '',
      laKhongCham: false,
      tuChamPhanTram: 50,
      tuChamSaiBanChat: false,
      ketQuaCham: null,   // kết quả chamTuLuan
      ketQuaTraLoi: null, // kết quả dk.traLoi / dk.xemDapAn
      daTuCham: false,
      daXemDapAn: false,
      dongBoiGocHoi: false,
      daHoiGocHoiVang: false,
      maCauDangLam: null,
      viSaoSaiId: null,
      loiViSaoSai: '',
      daKhongDongY: false,
      giaiThichCT: null,  // { giaiThich, nguon, nguoiSoan }
      dangLayGT: false,
      loiGT: '',
      loiLuuLuot: '',
      loiNhapCau: ''
    };

    napCauKeTiep();
  }

  function napCauKeTiep() {
    var L = trangThai.luot;
    if (!L) return;

    var info = L.dk.cauHienTai();
    L.token += 1;
    var tokenHienTai = L.token;

    if (!info) {
      thucHienKetThucLuot();
      return;
    }

    L.cauInfo = info;
    var dangLam = goc.WebHocDuLieu.cauDangLam();
    L.maCauDangLam = (dangLam && dangLam.loai === 'hoc' && dangLam.ma) ? dangLam.ma : null;
    L.buoc = 'lam';
    L.batDauCauLuc = Date.now();
    L.chacChan = null;
    L.chonTN = null;
    L.traLoiTL = '';
    L.giayDaLam = 1;
    L.goiY = '';
    L.dangLayGoiY = false;
    L.goiYNho = '';
    L.dangLayGoiYNho = false;
    L.loiChamTuLuan = '';
    L.laKhongCham = false;
    L.tuChamPhanTram = 50;
    L.tuChamSaiBanChat = false;
    L.ketQuaCham = null;
    L.ketQuaTraLoi = null;
    L.daTuCham = false;
    L.daXemDapAn = false;
    L.dongBoiGocHoi = false;
    L.daHoiGocHoiVang = false;
    L.viSaoSaiId = null;
    L.loiViSaoSai = '';
    L.daKhongDongY = false;
    L.giaiThichCT = null;
    L.dangLayGT = false;
    L.loiGT = '';
    L.loiLuuLuot = '';
    L.loiNhapCau = '';

    // Hỏi lại câu đã bỏ: tự gọi dk.goiYNho()
    if (info.goiYNho) {
      L.dangLayGoiYNho = true;
      veTab(true);
      L.dk.goiYNho().then(function (chu) {
        if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
        trangThai.luot.dangLayGoiYNho = false;
        trangThai.luot.goiYNho = chu || '';
        veTab(true);
      }, function () {
        if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
        trangThai.luot.dangLayGoiYNho = false;
        trangThai.luot.goiYNho = '';
        veTab(true);
      });
      return;
    }

    veTab(true);
  }

  function tinhGiayLamCau() {
    var L = trangThai.luot;
    if (!L || !L.batDauCauLuc) return 1;
    return Math.max(1, Math.round((Date.now() - L.batDauCauLuc) / 1000));
  }

  function xuLyXinGoiY() {
    var L = trangThai.luot;
    if (!L || L.dangLayGoiY || !L.cauInfo || L.cauInfo.lan !== 1 || L.cauInfo.daXinGoiY) return;
    var tokenHienTai = L.token;
    L.dangLayGoiY = true;
    L.cauInfo.daXinGoiY = true;
    veTab(true);

    L.dk.xinGoiY().then(function (chu) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.dangLayGoiY = false;
      trangThai.luot.goiY = chu || '';
      veTab(true);
    }, function (loi) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.dangLayGoiY = false;
      thongBao(giaiThichLoi(loi), 'loi');
      veTab(true);
    });
  }

  function xuLyNopCau() {
    var L = trangThai.luot;
    if (!L || !L.cauInfo || L.buoc !== 'lam') return;

    if (!L.chacChan) {
      L.loiNhapCau = 'Hãy chọn mức chắc chắn (Chắc / Không chắc / Đoán) trước khi nộp.';
      veTab(true);
      return;
    }

    var giay = tinhGiayLamCau();
    L.giayDaLam = giay;
    L.loiNhapCau = '';

    if (L.cauInfo.laTracNghiem) {
      if (L.chonTN === null || L.chonTN === undefined) {
        L.loiNhapCau = 'Hãy chọn một phương án trước khi nộp.';
        veTab(true);
        return;
      }
      var kqTN = L.dk.traLoi({ chon: L.chonTN, chacChan: L.chacChan, giay: giay });
      L.ketQuaTraLoi = kqTN;
      L.buoc = 'phan-hoi';
      veTab(true);
      return;
    }

    // Tự luận
    var traLoi = String(L.traLoiTL || '').trim();
    if (!traLoi) {
      L.loiNhapCau = 'Hãy nhập câu trả lời của bạn hoặc bấm "Xem đáp án".';
      veTab(true);
      return;
    }

    var tokenHienTai = L.token;
    L.buoc = 'dang-cham';
    veTab(true);

    L.dk.chamTuLuan(traLoi).then(function (cham) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      var kqTL = trangThai.luot.dk.traLoi({
        traLoi: traLoi,
        chacChan: trangThai.luot.chacChan,
        giay: trangThai.luot.giayDaLam,
        cham: cham
      });
      trangThai.luot.ketQuaCham = cham;
      trangThai.luot.ketQuaTraLoi = kqTL;
      trangThai.luot.daTuCham = false;
      trangThai.luot.buoc = 'phan-hoi';
      veTab(true);
    }, function (loi) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.laKhongCham = !!(loi && loi.ma === 'KHONG_CHAM');
      trangThai.luot.loiChamTuLuan = giaiThichLoi(loi);
      trangThai.luot.tuChamPhanTram = 50;
      trangThai.luot.tuChamSaiBanChat = false;
      trangThai.luot.buoc = 'tu-cham';
      veTab(true);
    });
  }

  function xuLyXacNhanTuCham() {
    var L = trangThai.luot;
    if (!L || L.buoc !== 'tu-cham') return;
    var pct = Math.max(0, Math.min(100, Math.round(Number(L.tuChamPhanTram) || 0)));
    var saiBC = !!L.tuChamSaiBanChat;
    var traLoi = String(L.traLoiTL || '').trim();

    var kq = L.dk.traLoi({
      traLoi: traLoi,
      chacChan: L.chacChan,
      giay: L.giayDaLam,
      tuCham: { phanTram: pct, saiBanChat: saiBC }
    });
    L.tuChamPhanTram = pct;
    L.ketQuaCham = null;
    L.ketQuaTraLoi = kq;
    L.daTuCham = true;
    L.buoc = 'phan-hoi';
    veTab(true);
  }

  function xuLyXemDapAn() {
    var L = trangThai.luot;
    if (!L || !L.cauInfo || L.buoc !== 'lam') return;

    moHopThoaiXacNhan({
      tieuDe: 'Xem đáp án?',
      noiDung: 'Xem đáp án sẽ tính câu này là sai.',
      chuXacNhan: 'Xem đáp án',
      loaiNut: 'nut-nguy',
      onXacNhan: function () {
        var cur = trangThai.luot;
        if (!cur || cur.buoc !== 'lam') return;
        var phanDaGo = cur.cauInfo.laTracNghiem ? '' : String(cur.traLoiTL || '').trim();
        cur.chonTN = null;
        var kq = cur.dk.xemDapAn(phanDaGo, cur.chacChan);
        cur.ketQuaCham = null;
        cur.ketQuaTraLoi = kq;
        cur.daTuCham = false;
        cur.daXemDapAn = true;
        cur.dongBoiGocHoi = false;
        cur.buoc = 'phan-hoi';
        veTab(true);
      }
    });
  }

  function xuLyGiaiThichChiTiet() {
    var L = trangThai.luot;
    if (!L || !L.cauInfo || L.dangLayGT) return;
    var tokenHienTai = L.token;
    L.dangLayGT = true;
    L.loiGT = '';
    veTab(true);

    goc.WebHocDuLieu.giaiThichChiTiet(L.cauInfo.cau.id).then(function (r) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.dangLayGT = false;
      trangThai.luot.giaiThichCT = r;
      veTab(true);
    }, function (loi) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.dangLayGT = false;
      trangThai.luot.loiGT = giaiThichLoi(loi);
      veTab(true);
    });
  }

  function thucHienKetThucLuot() {
    var L = trangThai.luot;
    if (!L || L.buoc === 'dang-luu') return;

    var buocTruoc = L.buoc;
    L.buoc = 'dang-luu';
    L.loiLuuLuot = '';
    veTab(true);

    L.dk.ketThuc().then(function (kq) {
      var monId = L.dk.monId;
      var tenMon = L.tenMon;
      trangThai.luot = null;
      trangThai.ketQuaLuot = {
        monId: monId,
        tenMon: tenMon,
        soCauXong: kq.soCauXong || 0,
        soMucMoi: kq.soMucMoi || 0,
        canhBao: Array.isArray(kq.canhBao) ? kq.canhBao : []
      };
      thongBao('Đã lưu kết quả lượt học.', 'thanh-cong');
      veTab(true);
    }, function (loi) {
      // Lỗi lưu (XUNG_DOT, mất mạng): hiện qua WebHocUI.thongBao, giữ nguyên lượt để thử lại
      var chuLoi = giaiThichLoi(loi);
      thongBao(chuLoi, 'loi');
      if (trangThai.luot) {
        trangThai.luot.loiLuuLuot = chuLoi;
        // Nếu đã hết câu thì giữ màn chờ lưu lại; còn câu thì giữ đúng bước trước đó
        trangThai.luot.buoc = trangThai.luot.dk.tienDo().conLai > 0 ? buocTruoc : 'cho-luu-lai';
        veTab(true);
      }
    });
  }

  function veGiaiThichTheoDong(khung, vanBan) {
    var cacDong = String(vanBan || '').split(/\r?\n/);
    cacDong.forEach(function (dong) {
      var trimmed = dong.trim();
      if (!trimmed) return;
      if (trimmed.indexOf('## ') === 0) {
        khung.appendChild(tao('h5', 'hoc-gt-tieu-de', trimmed.slice(3).trim()));
      } else {
        khung.appendChild(tao('p', 'hoc-gt-dong', dong));
      }
    });
  }

  function veDanhSachYCham(tieuDe, ds, lop) {
    if (!Array.isArray(ds) || !ds.length) return null;
    var nhom = tao('div', 'hoc-y-cham ' + lop);
    nhom.appendChild(tao('span', 'hoc-y-cham-nhan', tieuDe));
    var ul = tao('ul', 'hoc-y-cham-ds');
    ds.forEach(function (y) {
      ul.appendChild(tao('li', '', String(y)));
    });
    nhom.appendChild(ul);
    return nhom;
  }

  function veManLuotHoc() {
    var L = trangThai.luot;
    var boCuc = tao('div', 'hoc-phien');

    // Đầu phiên: tên môn, tiến độ, nút Dừng sớm
    var td = L.dk.tienDo();
    var dauPhien = tao('div', 'the hoc-dau-phien');

    var hangTren = tao('div', 'hoc-dau-phien-tren');
    var benTrai = tao('div', 'hoc-dau-phien-thong-tin');
    benTrai.appendChild(tao('span', 'nhan-muc-nho', 'Đang học'));
    benTrai.appendChild(tao('h3', 'hoc-ten-mon-phien', L.tenMon));

    var nutDung = tao('button', 'nut nut-phu nut-nho', 'Dừng sớm');
    nutDung.type = 'button';
    nutDung.disabled = L.buoc === 'dang-luu' || L.buoc === 'dang-cham';
    nutDung.addEventListener('click', function () {
      moHopThoaiXacNhan({
        tieuDe: 'Dừng lượt học sớm?',
        noiDung: 'Lưu các câu đã làm; câu chưa làm giữ nguyên.',
        chuXacNhan: 'Dừng và lưu',
        loaiNut: 'nut-chinh',
        onXacNhan: function () {
          thucHienKetThucLuot();
        }
      });
    });

    hangTren.appendChild(benTrai);
    hangTren.appendChild(nutDung);
    dauPhien.appendChild(hangTren);

    var tiLe = td.tong > 0 ? Math.min(100, Math.round((td.daLam / td.tong) * 100)) : 0;
    var bocTD = tao('div', 'boc-tien-do');
    var chuTD = tao('div', 'chu-tien-do');
    var chuTrai = L.cauInfo
      ? 'Câu ' + L.cauInfo.thuTu + '/' + L.cauInfo.tong + (L.cauInfo.laHoiLai ? ' · Hỏi lại' : '')
      : 'Đã hoàn thành ' + td.daLam + '/' + td.tong + ' câu';
    chuTD.appendChild(tao('span', '', chuTrai));
    chuTD.appendChild(tao('span', '', 'Đã làm ' + td.daLam + '/' + td.tong + ' · Học xong ' + td.xong));
    var thanhTD = tao('div', 'thanh-tien-do');
    var lap = tao('div', 'thanh-tien-do-lap');
    lap.style.width = tiLe + '%';
    thanhTD.appendChild(lap);
    bocTD.appendChild(chuTD);
    bocTD.appendChild(thanhTD);
    dauPhien.appendChild(bocTD);

    boCuc.appendChild(dauPhien);

    // Dải lỗi lưu lượt (giữ nguyên lượt để thử lại)
    if (L.loiLuuLuot) {
      var daiLoi = tao('div', 'dai-trang-thai loi');
      daiLoi.setAttribute('role', 'alert');
      daiLoi.appendChild(tao('span', '', 'Chưa lưu được lượt học: ' + L.loiLuuLuot));
      var nutThuLuu = tao('button', 'nut nut-chinh nut-nho', 'Thử lưu lại');
      nutThuLuu.type = 'button';
      nutThuLuu.addEventListener('click', thucHienKetThucLuot);
      daiLoi.appendChild(nutThuLuu);
      boCuc.appendChild(daiLoi);
    }

    // Trạng thái đang lưu lượt
    if (L.buoc === 'dang-luu') {
      var khungLuu = tao('div', 'the hoc-khung-giua');
      khungLuu.setAttribute('role', 'status');
      var bt = tao('span', 'bieu-tuong-cho');
      bt.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      khungLuu.appendChild(bt);
      khungLuu.appendChild(tao('h4', 'tieu-de-cho', 'Đang lưu kết quả lượt học…'));
      khungLuu.appendChild(tao('p', 'chu-cho', 'Đang cập nhật câu đã học, tạo mục ôn mới và đồng bộ máy chủ.'));
      boCuc.appendChild(khungLuu);
      return boCuc;
    }

    // Trạng thái hết câu nhưng vừa lỗi lưu → cho thử lưu lại
    if (L.buoc === 'cho-luu-lai' || !L.cauInfo) {
      var khungCho = tao('div', 'the hoc-khung-giua');
      khungCho.appendChild(tao('h4', 'tieu-de-cho', 'Đã xong các câu trong lượt'));
      khungCho.appendChild(tao('p', 'chu-cho',
        'Lượt học vẫn đang được giữ an toàn trên máy. Hãy bấm "Thử lưu lại" khi kết nối ổn định.'
      ));
      var nutLuuLai = tao('button', 'nut nut-chinh', 'Thử lưu lại');
      nutLuuLai.type = 'button';
      nutLuuLai.addEventListener('click', thucHienKetThucLuot);
      khungCho.appendChild(nutLuuLai);
      boCuc.appendChild(khungCho);
      return boCuc;
    }

    var info = L.cauInfo;
    var cau = info.cau;
    var theCau = tao('article', 'the hoc-the-cau');

    // Nhãn đầu câu: chủ đề, nhóm, Hỏi lại
    var nhanDau = tao('div', 'hoc-cau-nhan-dau');
    nhanDau.appendChild(tao('span', 'hoc-nhan-chu-de', cau.chuDe || 'Chung'));
    if (cau.nhom) {
      nhanDau.appendChild(tao('span', 'hoc-nhan-nho', 'Nhóm: ' + cau.nhom));
    }
    if (info.laHoiLai) {
      nhanDau.appendChild(tao('span', 'hoc-nhan-hoi-lai', 'Hỏi lại'));
    }
    nhanDau.appendChild(tao('span', 'hoc-nhan-nho loai', info.laTracNghiem ? 'Trắc nghiệm' : 'Tự luận'));
    theCau.appendChild(nhanDau);

    // Đoạn đọc chung (boiCanh) nếu có
    if (cau.boiCanh) {
      var khungDoan = tao('div', 'hoc-boi-canh');
      khungDoan.appendChild(tao('span', 'hoc-boi-canh-nhan', 'Đoạn đọc chung'));
      khungDoan.appendChild(tao('div', 'hoc-boi-canh-chu', cau.boiCanh));
      theCau.appendChild(khungDoan);
    }

    // Câu hỏi NGUYÊN VĂN
    theCau.appendChild(tao('div', 'hoc-cau-hoi-chinh', cau.cauHoi));

    // Gợi ý nhỏ khi hỏi lại câu đã bỏ
    if (info.goiYNho) {
      var khungGYN = tao('div', 'hoc-hop-goi-y goi-y-nho');
      khungGYN.appendChild(tao('strong', 'hoc-goi-y-tieu-de', 'Gợi ý nhỏ'));
      if (L.dangLayGoiYNho) {
        khungGYN.appendChild(tao('p', 'hoc-goi-y-chu', 'Đang lấy gợi ý nhỏ…'));
      } else if (L.goiYNho) {
        khungGYN.appendChild(tao('p', 'hoc-goi-y-chu', L.goiYNho));
      } else {
        khungGYN.appendChild(tao('p', 'hoc-goi-y-chu', 'Hãy nhớ lại từ khóa chính của đáp án.'));
      }
      theCau.appendChild(khungGYN);
    }

    // Gợi ý chủ động (khi người dùng đã xin ở lần 1 hoặc câu đã bị hạ tối đa Vàng)
    if (L.goiY || L.dangLayGoiY || (info.lan === 1 && info.daXinGoiY)) {
      var khungGY = tao('div', 'hoc-hop-goi-y');
      if (L.dangLayGoiY) {
        khungGY.appendChild(tao('strong', 'hoc-goi-y-tieu-de', 'Gợi ý (tối đa Vàng)'));
        khungGY.appendChild(tao('p', 'hoc-goi-y-chu', 'Đang xin gợi ý…'));
      } else if (L.goiY) {
        khungGY.appendChild(tao('strong', 'hoc-goi-y-tieu-de', 'Gợi ý (tối đa Vàng)'));
        khungGY.appendChild(tao('p', 'hoc-goi-y-chu', L.goiY));
      } else {
        khungGY.appendChild(tao('strong', 'hoc-goi-y-tieu-de', 'Tối đa Vàng'));
        khungGY.appendChild(tao('p', 'hoc-goi-y-chu', 'Câu này đã dùng gợi ý hoặc đã hỏi Góc hỏi.'));
      }
      theCau.appendChild(khungGY);
    }

    // Nhãn đã hỏi Góc hỏi (tối đa Vàng)
    if (L.daHoiGocHoiVang && (L.buoc === 'lam' || L.buoc === 'dang-cham' || L.buoc === 'tu-cham')) {
      var nhanGH = tao('div', 'gh-nhan-ha-vang', 'Đã hỏi Góc hỏi: tối đa Vàng');
      nhanGH.setAttribute('role', 'status');
      theCau.appendChild(nhanGH);
    }

    // ====== BƯỚC 1: ĐANG LÀM CÂU ======
    if (L.buoc === 'lam') {
      if (info.laTracNghiem) {
        var dsPA = tao('div', 'hoc-ds-phuong-an');
        dsPA.setAttribute('role', 'radiogroup');
        dsPA.setAttribute('aria-label', 'Các phương án trả lời');

        cau.luaChon.forEach(function (nd, idx) {
          var daChon = L.chonTN === idx;
          var nutPA = tao('button', 'hoc-phuong-an' + (daChon ? ' dang-chon' : ''));
          nutPA.type = 'button';
          nutPA.setAttribute('role', 'radio');
          nutPA.setAttribute('aria-checked', daChon ? 'true' : 'false');
          nutPA.appendChild(tao('span', 'hoc-pa-chu-cai', chuCaiLuaChon(idx)));
          nutPA.appendChild(tao('span', 'hoc-pa-noi-dung', nd));
          nutPA.addEventListener('click', function () {
            L.chonTN = idx;
            L.loiNhapCau = '';
            veTab(true);
          });
          dsPA.appendChild(nutPA);
        });
        theCau.appendChild(dsPA);
      } else {
        var nhomTL = tao('div', 'nhom-truong');
        var nhanTL = tao('label', 'nhan-truong', 'Câu trả lời của bạn');
        nhanTL.setAttribute('for', 'oTraLoiHoc');
        var oTL = tao('textarea', 'o-nhap hoc-o-tra-loi');
        oTL.id = 'oTraLoiHoc';
        oTL.rows = 5;
        oTL.value = L.traLoiTL;
        oTL.placeholder = 'Nhập câu trả lời bằng lời của bạn…';
        oTL.addEventListener('input', function () {
          L.traLoiTL = oTL.value;
          if (L.loiNhapCau) {
            L.loiNhapCau = '';
            var loiEl = taiLieu.getElementById('loiNhapCauHoc');
            if (loiEl) loiEl.hidden = true;
          }
        });
        nhomTL.appendChild(nhanTL);
        nhomTL.appendChild(oTL);
        theCau.appendChild(nhomTL);
      }

      // Mức chắc chắn bắt buộc chọn TRƯỚC khi nộp
      var khoiCC = tao('div', 'hoc-khoi-chac-chan');
      khoiCC.appendChild(tao('span', 'nhan-truong', 'Mức chắc chắn * (chọn trước khi nộp)'));
      var nhomCC = tao('div', 'hoc-nhom-chac-chan');
      nhomCC.setAttribute('role', 'radiogroup');
      nhomCC.setAttribute('aria-label', 'Mức chắc chắn');

      MUC_CHAC_CHAN.forEach(function (m) {
        var chon = L.chacChan === m.ma;
        var nutCC = tao('button', 'hoc-nut-chac-chan' + (chon ? ' dang-chon' : ''), m.nhan);
        nutCC.type = 'button';
        nutCC.setAttribute('role', 'radio');
        nutCC.setAttribute('aria-checked', chon ? 'true' : 'false');
        nutCC.addEventListener('click', function () {
          L.chacChan = m.ma;
          L.loiNhapCau = '';
          veTab(true);
        });
        nhomCC.appendChild(nutCC);
      });
      khoiCC.appendChild(nhomCC);
      theCau.appendChild(khoiCC);

      if (L.loiNhapCau) {
        var loiNhap = tao('div', 'thong-bao-form loi', L.loiNhapCau);
        loiNhap.id = 'loiNhapCauHoc';
        loiNhap.setAttribute('role', 'alert');
        theCau.appendChild(loiNhap);
      }

      // Thanh hành động: Nộp · Xin gợi ý (chỉ khi lan === 1 và chưa xin) · Xem đáp án (riêng)
      var thanhHD = tao('div', 'hoc-thanh-hanh-dong-cau');

      var nhomChinh = tao('div', 'hoc-nhom-nut-trai');
      var nutNop = tao('button', 'nut nut-chinh', 'Nộp câu trả lời');
      nutNop.type = 'button';
      nutNop.addEventListener('click', xuLyNopCau);
      nhomChinh.appendChild(nutNop);

      var nhomPhu = tao('div', 'hoc-nhom-nut-phai');
      if (info.lan === 1 && !info.daXinGoiY) {
        var bocGoiY = tao('div', 'hoc-boc-xin-goi-y');
        var nutGoiY = tao('button', 'nut nut-phu nut-nho', 'Xin gợi ý');
        nutGoiY.type = 'button';
        nutGoiY.disabled = L.dangLayGoiY;
        nutGoiY.addEventListener('click', xuLyXinGoiY);
        bocGoiY.appendChild(nutGoiY);
        bocGoiY.appendChild(tao('span', 'hoc-chu-goi-y-luat', 'Dùng gợi ý: câu này tối đa Vàng'));
        nhomPhu.appendChild(bocGoiY);
      }

      var nutGocHoi = tao('button', 'nut nut-phu nut-nho', 'Hỏi ở Góc hỏi');
      nutGocHoi.type = 'button';
      nutGocHoi.addEventListener('click', chuyenSangGocHoi);
      nhomPhu.appendChild(nutGocHoi);

      var nutXemDA = tao('button', 'nut nut-nguy nut-nho', 'Xem đáp án');
      nutXemDA.type = 'button';
      nutXemDA.addEventListener('click', xuLyXemDapAn);
      nhomPhu.appendChild(nutXemDA);

      thanhHD.appendChild(nhomChinh);
      thanhHD.appendChild(nhomPhu);
      theCau.appendChild(thanhHD);
    }

    // ====== BƯỚC 2: ĐANG CHẤM TỰ LUẬN ======
    else if (L.buoc === 'dang-cham') {
      var hopCham = tao('div', 'hoc-dang-cham');
      hopCham.setAttribute('role', 'status');
      hopCham.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      hopCham.appendChild(tao('span', '', 'Đang chấm…'));
      theCau.appendChild(hopCham);
    }

    // ====== BƯỚC 3: GEMINI LỖI → TỰ CHẤM ======
    else if (L.buoc === 'tu-cham') {
      var hopTC = tao('div', 'hoc-khung-tu-cham');

      var dauTC = tao('div', 'hoc-canh-bao-tu-cham');
      dauTC.setAttribute('role', 'alert');
      dauTC.appendChild(tao('strong', '', L.laKhongCham ? 'Bài luận — bạn tự chọn mức' : 'Gemini chưa chấm được — tự chấm'));
      if (L.loiChamTuLuan) {
        dauTC.appendChild(tao('p', 'hoc-tu-cham-ly-do', L.loiChamTuLuan));
      }
      hopTC.appendChild(dauTC);

      // Hiện câu trả lời của người dùng & đáp án gốc để đối chiếu
      var doiChieu = tao('div', 'hoc-doi-chieu');

      var oCuaBan = tao('div', 'hoc-doi-chieu-khoi');
      oCuaBan.appendChild(tao('span', 'hoc-nhan-khoi', 'Câu trả lời của bạn'));
      oCuaBan.appendChild(tao('p', 'hoc-noi-dung-giu-dong', L.traLoiTL));

      var oDapAnGoc = tao('div', 'hoc-doi-chieu-khoi dap-an');
      oDapAnGoc.appendChild(tao('span', 'hoc-nhan-khoi', 'Đáp án gốc'));
      oDapAnGoc.appendChild(tao('p', 'hoc-noi-dung-giu-dong', String(goc.WebHocDuLieu.dapAnCauHoc(cau))));
      if (cau.giaiThich) {
        oDapAnGoc.appendChild(tao('p', 'hoc-giai-thich-nho', cau.giaiThich));
      }

      doiChieu.appendChild(oCuaBan);
      doiChieu.appendChild(oDapAnGoc);
      hopTC.appendChild(doiChieu);

      // Chọn % (0–100)
      var nhomPct = tao('div', 'nhom-truong');
      var hangPctDau = tao('div', 'hoc-dau-truong-nho');
      var nhanPct = tao('label', 'nhan-truong', 'Mức đúng về nội dung (0–100%)');
      nhanPct.setAttribute('for', 'oTuChamPct');
      var hienPct = tao('strong', 'hoc-so-pct-lon', L.tuChamPhanTram + '%');
      hangPctDau.appendChild(nhanPct);
      hangPctDau.appendChild(hienPct);
      nhomPct.appendChild(hangPctDau);

      var hangThanh = tao('div', 'hoc-hang-tu-cham-so');
      var thanhTruot = tao('input', 'hoc-thanh-truot');
      thanhTruot.type = 'range';
      thanhTruot.min = '0';
      thanhTruot.max = '100';
      thanhTruot.step = '5';
      thanhTruot.value = String(L.tuChamPhanTram);
      thanhTruot.setAttribute('aria-label', 'Chọn phần trăm tự chấm');

      var oSoPct = tao('input', 'o-nhap hoc-o-so-pct');
      oSoPct.id = 'oTuChamPct';
      oSoPct.type = 'number';
      oSoPct.min = '0';
      oSoPct.max = '100';
      oSoPct.value = String(L.tuChamPhanTram);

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

      var nhomMoc = tao('div', 'hoc-moc-tu-cham');
      MOC_TU_CHAM.forEach(function (moc) {
        var nutMoc = tao('button', 'hoc-chip-nho' + (L.tuChamPhanTram === moc ? ' dang-chon' : ''), moc + '%');
        nutMoc.type = 'button';
        nutMoc.addEventListener('click', function () {
          L.tuChamPhanTram = moc;
          veTab(true);
        });
        nhomMoc.appendChild(nutMoc);
      });
      nhomPct.appendChild(nhomMoc);
      hopTC.appendChild(nhomPct);

      // Ô "Sai bản chất"
      var bocSaiBC = tao('label', 'hoc-checkbox-dong');
      var cbSaiBC = tao('input');
      cbSaiBC.type = 'checkbox';
      cbSaiBC.checked = !!L.tuChamSaiBanChat;
      cbSaiBC.addEventListener('change', function () {
        L.tuChamSaiBanChat = cbSaiBC.checked;
      });
      bocSaiBC.appendChild(cbSaiBC);
      bocSaiBC.appendChild(tao('span', '', 'Sai bản chất (hiểu ngược cơ chế hoặc nhầm khái niệm)'));
      hopTC.appendChild(bocSaiBC);

      var hangNutTC = tao('div', 'hoc-thanh-hanh-dong-cau');
      var nutXN = tao('button', 'nut nut-chinh', 'Xác nhận tự chấm');
      nutXN.type = 'button';
      nutXN.addEventListener('click', xuLyXacNhanTuCham);
      hangNutTC.appendChild(nutXN);
      hopTC.appendChild(hangNutTC);

      theCau.appendChild(hopTC);
    }

    // ====== BƯỚC 4: SAU KHI TRẢ LỜI (PHẢN HỒI) ======
    else if (L.buoc === 'phan-hoi' && L.ketQuaTraLoi) {
      var kq = L.ketQuaTraLoi;

      // Kết quả Đúng / Sai
      var daiKQ = tao('div', 'hoc-ket-qua-banner ' + (kq.dung ? 'dung' : 'sai'));
      daiKQ.setAttribute('role', 'status');
      daiKQ.appendChild(tao('strong', 'hoc-ket-qua-chu', kq.dung ? 'Đúng' : 'Sai'));
      if (kq.hoiLai) {
        daiKQ.appendChild(tao('span', 'hoc-hoi-lai-nhac', 'Câu này sẽ được hỏi lại ở cuối lượt'));
      }
      if (L.dongBoiGocHoi) {
        daiKQ.appendChild(tao('span', 'hoc-hoi-lai-nhac', 'Đã xem đáp án qua Góc hỏi'));
      }
      theCau.appendChild(daiKQ);

      // Kết quả chấm tự luận của Gemini (nếu có)
      if (L.ketQuaCham) {
        var cham = L.ketQuaCham;
        var hopChamKQ = tao('div', 'hoc-hop-cham-tu-luan');

        var hangDiem = tao('div', 'hoc-hang-diem-cham');
        hangDiem.appendChild(tao('strong', 'hoc-diem-pct', cham.phanTram + '%'));
        if (cham.nguoiCham === 'gemini-nhanh') {
          hangDiem.appendChild(tao('span', 'hoc-nhan-nho', 'Chấm nhanh'));
        }
        if (cham.saiBanChat) {
          hangDiem.appendChild(tao('span', 'hoc-nhan-canh-bao-do', 'Sai bản chất'));
        }
        if (cham.nenChuyenClaude) {
          hangDiem.appendChild(tao('span', 'hoc-nhan-cho-claude', 'Chờ hai bên chấm lại'));
        }
        hopChamKQ.appendChild(hangDiem);

        if (cham.nhanXet) {
          hopChamKQ.appendChild(tao('p', 'hoc-nhan-xet-cham', cham.nhanXet));
        }

        var yDung = veDanhSachYCham('Ý đúng', cham.dung, 'y-dung');
        var yThieu = veDanhSachYCham('Ý thiếu', cham.thieu, 'y-thieu');
        var ySai = veDanhSachYCham('Ý sai', cham.sai, 'y-sai');
        if (yDung) hopChamKQ.appendChild(yDung);
        if (yThieu) hopChamKQ.appendChild(yThieu);
        if (ySai) hopChamKQ.appendChild(ySai);

        // Nút "Không đồng ý điểm" + "Chưa hiểu vì sao sai"
        var hangKDY = tao('div', 'hoc-hang-khong-dong-y');
        if (L.daKhongDongY) {
          hangKDY.appendChild(tao('span', 'hoc-da-gui-claude', 'Đã gửi hai bên chấm lại khi kết thúc lượt'));
        } else {
          var nutKDY = tao('button', 'nut nut-phu nut-nho', 'Không đồng ý điểm');
          nutKDY.type = 'button';
          nutKDY.addEventListener('click', function () {
            if (L.dk.khongDongY(cau.id)) {
              L.daKhongDongY = true;
              thongBao('Đã gửi hai bên chấm lại khi kết thúc lượt', 'thuong');
              veTab(true);
            }
          });
          hangKDY.appendChild(nutKDY);
        }
        var nutVSS = taoNutViSaoSai(L);
        if (nutVSS) hangKDY.appendChild(nutVSS);
        hopChamKQ.appendChild(hangKDY);
        theCau.appendChild(hopChamKQ);
      } else if (L.daTuCham) {
        var hopTCKQ = tao('div', 'hoc-hop-cham-tu-luan');
        var hangTC = tao('div', 'hoc-hang-diem-cham');
        hangTC.appendChild(tao('strong', 'hoc-diem-pct', L.tuChamPhanTram + '%'));
        hangTC.appendChild(tao('span', 'hoc-nhan-nho', 'Tự chấm'));
        if (L.tuChamSaiBanChat) {
          hangTC.appendChild(tao('span', 'hoc-nhan-canh-bao-do', 'Sai bản chất'));
        }
        if (!L.laKhongCham) {
          hangTC.appendChild(tao('span', 'hoc-nhan-cho-claude', 'Chờ hai bên chấm lại khi kết thúc lượt'));
        }
        hopTCKQ.appendChild(hangTC);
        var nutVSSTC = taoNutViSaoSai(L);
        if (nutVSSTC) {
          var hangTCNut = tao('div', 'hoc-hang-khong-dong-y');
          hangTCNut.appendChild(nutVSSTC);
          hopTCKQ.appendChild(hangTCNut);
        }
        theCau.appendChild(hopTCKQ);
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

      // Đáp án & giải thích của người dùng
      var hopDA = tao('div', 'hoc-hop-dap-an');
      if (info.laTracNghiem && L.chonTN !== null && cau.luaChon && cau.luaChon[L.chonTN] !== undefined) {
        hopDA.appendChild(tao('span', 'hoc-nhan-khoi', 'Bạn đã chọn'));
        hopDA.appendChild(tao(
          'p',
          'hoc-noi-dung-giu-dong hoc-ban-chon-chu',
          chuCaiLuaChon(L.chonTN) + '. ' + cau.luaChon[L.chonTN]
        ));
      } else if (!info.laTracNghiem && String(L.traLoiTL || '').trim()) {
        hopDA.appendChild(tao('span', 'hoc-nhan-khoi', 'Câu trả lời của bạn'));
        hopDA.appendChild(tao('p', 'hoc-noi-dung-giu-dong hoc-ban-chon-chu', String(L.traLoiTL || '').trim()));
      }
      hopDA.appendChild(tao('span', 'hoc-nhan-khoi' + (hopDA.childNodes.length ? ' hoc-cach-tren' : ''), 'Đáp án'));
      hopDA.appendChild(tao('p', 'hoc-noi-dung-giu-dong hoc-dap-an-chu', String(kq.dapAn)));

      if (kq.giaiThich) {
        hopDA.appendChild(tao('span', 'hoc-nhan-khoi hoc-cach-tren', 'Giải thích của bạn'));
        hopDA.appendChild(tao('p', 'hoc-noi-dung-giu-dong', kq.giaiThich));
      }
      theCau.appendChild(hopDA);

      // Giải thích chi tiết hai tầng (tải theo yêu cầu)
      if (L.giaiThichCT) {
        var hopGT = tao('div', 'hoc-hop-giai-thich-ct');
        var dauGT = tao('div', 'hoc-dau-truong-nho');
        dauGT.appendChild(tao('span', 'hoc-nhan-khoi', 'Giải thích chi tiết'));
        if (L.giaiThichCT.nguoiSoan === 'gemini-nhanh') {
          dauGT.appendChild(tao('span', 'hoc-nhan-nho', 'Soạn nhanh'));
        }
        hopGT.appendChild(dauGT);

        var noiDungGT = tao('div', 'hoc-gt-noi-dung');
        veGiaiThichTheoDong(noiDungGT, L.giaiThichCT.giaiThich);
        hopGT.appendChild(noiDungGT);

        if (Array.isArray(L.giaiThichCT.nguon) && L.giaiThichCT.nguon.length) {
          var dsNguon = tao('div', 'hoc-gt-nguon');
          dsNguon.appendChild(tao('span', 'hoc-nhan-khoi', 'Nguồn tham khảo'));
          var ulNguon = tao('ul', 'hoc-gt-nguon-ds');
          L.giaiThichCT.nguon.forEach(function (n) {
            if (!n || !laUrlAnToan(n.url)) return;
            var liN = tao('li');
            var a = tao('a', 'hoc-link-nguon', n.tieuDe || n.url);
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

      // Thanh nút sau khi trả lời: Giải thích chi tiết · Câu tiếp
      var thanhSau = tao('div', 'hoc-thanh-hanh-dong-cau');
      var nhomTraiSau = tao('div', 'hoc-nhom-nut-trai');

      if (!L.giaiThichCT) {
        var nutGT = tao('button', 'nut nut-phu', L.dangLayGT ? 'Đang soạn giải thích…' : 'Giải thích chi tiết');
        nutGT.type = 'button';
        nutGT.disabled = L.dangLayGT;
        nutGT.addEventListener('click', xuLyGiaiThichChiTiet);
        nhomTraiSau.appendChild(nutGT);
      }

      var nutTiep = tao('button', 'nut nut-chinh', kq.conCau ? 'Câu tiếp' : 'Hoàn thành lượt');
      nutTiep.type = 'button';
      nutTiep.addEventListener('click', napCauKeTiep);

      thanhSau.appendChild(nhomTraiSau);
      thanhSau.appendChild(nutTiep);
      theCau.appendChild(thanhSau);
    }

    boCuc.appendChild(theCau);
    return boCuc;
  }

  /* ===================== Màn kết lượt Học ===================== */

  function veManKetLuot() {
    var kq = trangThai.ketQuaLuot;
    var khung = tao('div', 'the hoc-man-ket');

    khung.appendChild(tao('span', 'nhan-muc-nho', 'Kết thúc lượt Học'));
    khung.appendChild(tao('h3', 'tieu-de-phan', kq.tenMon));

    var luoiSo = tao('div', 'hoc-luoi-ket-qua');

    var oXong = tao('div', 'hoc-o-ket-qua');
    oXong.appendChild(tao('span', 'nhan-chi-so', 'Câu học xong'));
    oXong.appendChild(tao('strong', 'hoc-so-ket-qua', String(kq.soCauXong)));

    var oMuc = tao('div', 'hoc-o-ket-qua');
    oMuc.appendChild(tao('span', 'nhan-chi-so', 'Mục ôn mới'));
    oMuc.appendChild(tao('strong', 'hoc-so-ket-qua', String(kq.soMucMoi)));

    luoiSo.appendChild(oXong);
    luoiSo.appendChild(oMuc);
    khung.appendChild(luoiSo);

    if (kq.canhBao && kq.canhBao.length) {
      var hopCB = tao('div', 'hoc-canh-bao-ket');
      hopCB.setAttribute('role', 'status');
      hopCB.appendChild(tao('strong', '', 'Lưu ý'));
      var ulCB = tao('ul', 'hoc-ds-canh-bao');
      kq.canhBao.forEach(function (cb) {
        ulCB.appendChild(tao('li', '', String(cb)));
      });
      hopCB.appendChild(ulCB);
      khung.appendChild(hopCB);
    }

    var hangNut = tao('div', 'hoc-nut-man-ket');
    var nutHocTiep = tao('button', 'nut nut-chinh', 'Học tiếp');
    nutHocTiep.type = 'button';
    nutHocTiep.addEventListener('click', function () {
      var monId = kq.monId;
      trangThai.ketQuaLuot = null;
      batDauHocChoMon(monId);
    });

    var nutVeDS = tao('button', 'nut nut-phu', 'Về danh sách');
    nutVeDS.type = 'button';
    nutVeDS.addEventListener('click', function () {
      trangThai.ketQuaLuot = null;
      veTab(true);
    });

    hangNut.appendChild(nutHocTiep);
    hangNut.appendChild(nutVeDS);
    khung.appendChild(hangNut);

    return khung;
  }

  /* ===================== Vẽ toàn bộ tab Học ===================== */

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
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Đang tải dữ liệu học tập…'));
    khung.appendChild(tao('p', 'chu-cho', 'Đang lấy danh sách môn và câu hỏi Học từ máy chủ.'));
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

  function veTab(choPhepTrongLuot) {
    if (!trangThai.daGanDOM) return;
    // Khi đang trong lượt Học, sự kiện nền (dang-tai/cap-nhat từ giaiThichChiTiet…) không được xóa DOM lượt
    if (trangThai.luot && !choPhepTrongLuot) return;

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
        cho.appendChild(tao('p', 'chu-cho', 'Bấm tải dữ liệu để chọn môn và bắt đầu học.'));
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

    // Chế độ đang chạy lượt Học
    if (trangThai.luot) {
      vung.appendChild(veManLuotHoc());
      return;
    }

    // Màn kết lượt Học
    if (trangThai.ketQuaLuot) {
      vung.appendChild(veManKetLuot());
      return;
    }

    var boCuc = tao('div', 'hoc-bo-cuc');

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
        veTab();
      });
      nhomNutLoi.appendChild(nutThu);
      nhomNutLoi.appendChild(nutAn);
      daiLoi.appendChild(nhomNutLoi);
      boCuc.appendChild(daiLoi);
    }

    // 1a. Khung lượt dở trên đầu (nếu có)
    var khungLuotDo = veKhungLuotDo();
    if (khungLuotDo) boCuc.appendChild(khungLuotDo);

    // 1b. Chọn môn
    var dsMon = goc.WebHocDuLieu.danhSachMon();
    dongBoMonDangChon(dsMon);
    boCuc.appendChild(vePhanChonMon(dsMon));

    // 2. Quản lý câu của môn đang chọn
    if (trangThai.monDangChonId) {
      var monChon = dsMon.filter(function (m) { return m.id === trangThai.monDangChonId; })[0] || null;
      if (monChon) {
        boCuc.appendChild(vePhanQuanLyCau(monChon));
      }
    }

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
      if (!ev || ev.loai !== 'hoc') return;
      var L = trangThai.luot;
      if (!L || !L.cauInfo || !L.maCauDangLam || ev.ma !== L.maCauDangLam) return;
      if (L.buoc === 'phan-hoi' || L.buoc === 'dang-luu' || L.buoc === 'cho-luu-lai') return;
      if (ev.mau === 'vang') {
        L.daHoiGocHoiVang = true;
        if (L.buoc === 'lam' || L.buoc === 'tu-cham') veTabGiuConTro();
      } else if (ev.mau === 'do') {
        dongHopThoaiXacNhan();
        L.token += 1;
        L.ketQuaCham = null;
        L.ketQuaTraLoi = ev.ketQua;
        L.daTuCham = false;
        L.daXemDapAn = true;
        L.dongBoiGocHoi = true;
        L.chonTN = null;
        L.buoc = 'phan-hoi';
        veTab(true);
      }
    });
  }

  if (goc.WebHocGocHoi && typeof goc.WebHocGocHoi.on === 'function') {
    goc.WebHocGocHoi.on('doi', function () {
      var L = trangThai.luot;
      if (L && L.buoc === 'phan-hoi') {
        veTab(true);
      }
    });
  }

  function khoiTao() {
    trangThai.daGanDOM = true;
    if (goc.WebHocUI) {
      goc.WebHocUI.baiDangGo = goc.WebHocUI.baiDangGo || {};
      goc.WebHocUI.baiDangGo.hoc = function () {
        var L = trangThai.luot;
        return L && L.cauInfo && !L.cauInfo.laTracNghiem ? String(L.traLoiTL || '').trim() : '';
      };
    }
    if (goc.WebHocDuLieu) {
      trangThai.dangTai = goc.WebHocDuLieu.dangTai();
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'hoc') {
          if (!trangThai.luot && trangThai.ketQuaLuot && goc.WebHocUI.monDangChon &&
              goc.WebHocUI.monDangChon !== trangThai.ketQuaLuot.monId) {
            trangThai.ketQuaLuot = null;
          }
          veTab(!!(trangThai.luot && trangThai.luot.buoc === 'phan-hoi'));
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.loiTai = null;
        trangThai.monDangChonId = null;
        trangThai.thongBaoChonMon = null;
        trangThai.luot = null;
        trangThai.ketQuaLuot = null;
        dongHopThoaiCau();
        dongHopThoaiNhieu();
        dongHopThoaiXacNhan();
      });
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (trangThai.hopThoaiXacNhan.dangMo && !trangThai.hopThoaiXacNhan.dangXuLy) {
        dongHopThoaiXacNhan();
      } else if (trangThai.hopThoaiCau.dangMo && !trangThai.hopThoaiCau.dangLuu) {
        dongHopThoaiCau();
      } else if (trangThai.hopThoaiNhieu.dangMo && !trangThai.hopThoaiNhieu.dangLuu) {
        dongHopThoaiNhieu();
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
