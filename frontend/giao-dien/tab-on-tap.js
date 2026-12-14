/**
 * Web học — Tab Ôn tập (T16, T29; SPEC.md mục 2, 3.1, 4.1–4.7, 4.11–4.13, 6.1, 6.3–6.5, 10.1, 10.3).
 * Mọi đọc/ghi và mọi luật ôn đi qua WebHocDuLieu và bộ điều khiển lượt Ôn.
 * Không gọi fetch, không innerHTML, không alert/confirm/prompt, không tự tính màu/cấp/hỏi lại/chia phần.
 */
(function (goc, taiLieu) {
  'use strict';

  var MUC_CHAC_CHAN = [
    { ma: 'chac', nhan: 'Chắc' },
    { ma: 'khong-chac', nhan: 'Không chắc' },
    { ma: 'doan', nhan: 'Đoán' }
  ];

  var MOC_TU_CHAM = [0, 25, 50, 70, 85, 100];

  var NHAN_CHE_DO = {
    'nho-lai': 'Ở nhà · Nhớ lại',
    'trac-nghiem': 'Ở ngoài · Trắc nghiệm'
  };

  var trangThai = {
    daGanDOM: false,
    dangTai: false,
    loiTai: null,
    monDangChonId: null,
    cheDo: 'nho-lai',       // 'nho-lai' | 'trac-nghiem'
    thongBaoChonMon: null,  // { noiDung, loai }
    luot: null,             // trạng thái phần Ôn đang chạy
    ketQuaPhan: null,       // { dk, monId, tenMon, cheDo, soPhan, tongPhan, chuDe, dungSom, kq }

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

  function thongTinMau(mau) {
    if (mau === 'xanh') return { chu: 'Xanh', lop: 'mau-xanh', ma: 'xanh' };
    if (mau === 'vang') return { chu: 'Vàng', lop: 'mau-vang', ma: 'vang' };
    if (mau === 'do') return { chu: 'Đỏ', lop: 'mau-do', ma: 'do' };
    return { chu: 'Mới', lop: 'mau-moi', ma: 'moi' };
  }

  function dinhDangPhut(soPhut) {
    var p = Math.max(0, Math.round(Number(soPhut) || 0));
    if (p < 60) return p + ' phút';
    var g = Math.floor(p / 60);
    var du = p % 60;
    return du > 0 ? g + ' giờ ' + du + ' phút' : g + ' giờ';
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
      return goc.WebHocUI.vungTab('on-tap');
    }
    return taiLieu.querySelector('[data-vung-tab="on-tap"]');
  }

  function chuyenTab(tabId) {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab(tabId);
    }
  }

  function veTabGiuConTro() {
    var o = taiLieu.getElementById('oTraLoiOn');
    var dangFocus = !!(o && taiLieu.activeElement === o);
    var dau = dangFocus ? o.selectionStart : null;
    var cuoi = dangFocus ? o.selectionEnd : null;
    veTab(true);
    if (dangFocus) {
      var oMoi = taiLieu.getElementById('oTraLoiOn');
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

  function tenMonTheoId(monId) {
    if (!monId || !goc.WebHocDuLieu || !goc.WebHocDuLieu.daTai()) return monId || '';
    var m = goc.WebHocDuLieu.layMon(monId);
    return m ? m.ten : monId;
  }

  function dongBoMonDangChon(dsMon) {
    var tonTai = {};
    dsMon.forEach(function (m) { tonTai[m.id] = true; });

    var monCu = trangThai.monDangChonId;

    if (goc.WebHocUI && goc.WebHocUI.monDangChon && tonTai[goc.WebHocUI.monDangChon]) {
      trangThai.monDangChonId = goc.WebHocUI.monDangChon;
    }

    if (trangThai.monDangChonId && !tonTai[trangThai.monDangChonId]) {
      trangThai.monDangChonId = null;
    }

    if (!trangThai.monDangChonId && dsMon.length === 1) {
      trangThai.monDangChonId = dsMon[0].id;
    }

    if (trangThai.monDangChonId && trangThai.monDangChonId !== monCu) {
      var dem = goc.WebHocDuLieu.demOnHomNay(trangThai.monDangChonId);
      if (trangThai.cheDo === 'trac-nghiem' && dem.tracNghiem === 0) {
        trangThai.cheDo = 'nho-lai';
      }
    }
  }

  /* ===================== Hộp thoại xác nhận dùng chung (trong trang) ===================== */

  function damBaoHopThoaiXacNhan() {
    var nen = taiLieu.getElementById('hopThoaiXacNhanOn');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiXacNhanOn';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeXacNhanOn');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai');
    var tieuDe = tao('h2', 'hop-thoai-tieu-de', 'Xác nhận');
    tieuDe.id = 'tieuDeXacNhanOn';

    var noiDung = tao('div', 'hop-thoai-noi-dung');
    var moTa = tao('p');
    moTa.id = 'moTaXacNhanOn';
    var canhBao = tao('p', 'hop-thoai-canh-bao');
    canhBao.id = 'canhBaoXacNhanOn';
    canhBao.hidden = true;
    var loi = tao('div', 'thong-bao-form loi');
    loi.id = 'loiXacNhanOn';
    loi.setAttribute('role', 'alert');
    loi.hidden = true;

    noiDung.appendChild(moTa);
    noiDung.appendChild(canhBao);
    noiDung.appendChild(loi);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyXacNhanOn';

    var nutOK = tao('button', 'nut nut-chinh', 'Xác nhận');
    nutOK.type = 'button';
    nutOK.id = 'nutDongYXacNhanOn';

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
    var el = taiLieu.getElementById('loiXacNhanOn');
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

    var tieuDe = taiLieu.getElementById('tieuDeXacNhanOn');
    var moTa = taiLieu.getElementById('moTaXacNhanOn');
    var canhBao = taiLieu.getElementById('canhBaoXacNhanOn');
    var nutHuy = taiLieu.getElementById('nutHuyXacNhanOn');
    var nutOK = taiLieu.getElementById('nutDongYXacNhanOn');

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
    var nen = taiLieu.getElementById('hopThoaiXacNhanOn');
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

  /* ===================== 1. Khung lượt dở, Chọn môn & Chế độ ===================== */

  function veKhungLuotDo() {
    var luotDo = goc.WebHocDuLieu.luotDangDo();
    if (!luotDo) return null;

    var khung = tao('section', 'the on-khung-luot-do');
    khung.id = 'khungLuotDangDoOn';
    khung.setAttribute('aria-label', 'Lượt đang dở');

    var thongTin = tao('div', 'on-luot-do-thong-tin');
    var laOn = luotDo.loai === 'on';

    var hangNhan = tao('div', 'on-luot-do-hang-nhan');
    hangNhan.appendChild(tao('span', 'on-nhan-luot-do', laOn ? 'Lượt Ôn dở' : 'Lượt Học dở'));
    if (laOn && luotDo.cheDo && NHAN_CHE_DO[luotDo.cheDo]) {
      hangNhan.appendChild(tao('span', 'on-nhan-nho', NHAN_CHE_DO[luotDo.cheDo]));
    }
    thongTin.appendChild(hangNhan);

    var chuChinh;
    if (laOn) {
      var phanStr = luotDo.soPhan && luotDo.tongPhan
        ? ' · phần ' + luotDo.soPhan + '/' + luotDo.tongPhan
        : '';
      chuChinh = 'Đang ôn dở ' + luotDo.tenMon + phanStr + ': ' + luotDo.daLam + '/' + luotDo.tong + ' mục';
    } else {
      chuChinh = 'Đang có lượt Học dở ' + luotDo.tenMon + ': ' + luotDo.daLam + '/' + luotDo.tong + ' câu';
    }
    thongTin.appendChild(tao('p', 'on-chu-luot-do', chuChinh));

    var hanhDong = tao('div', 'on-luot-do-nut');
    if (laOn) {
      var nutTiep = tao('button', 'nut nut-chinh nut-nho', 'Tiếp tục');
      nutTiep.type = 'button';
      nutTiep.addEventListener('click', function () {
        var dk = goc.WebHocDuLieu.tiepTucLuotOn();
        if (!dk) {
          thongBao('Không mở lại được lượt ôn dở này.', 'canh-bao');
          veTab();
          return;
        }
        moLuotOn(dk);
      });
      hanhDong.appendChild(nutTiep);

      var nutBo = tao('button', 'nut nut-nguy nut-nho', 'Bỏ lượt');
      nutBo.type = 'button';
      nutBo.addEventListener('click', function () {
        moHopThoaiXacNhan({
          tieuDe: 'Bỏ lượt ôn dở?',
          noiDung: 'Bạn muốn bỏ lượt ôn "' + luotDo.tenMon + '" (' + luotDo.daLam + '/' + luotDo.tong + ' mục trong phần hiện tại)?',
          canhBao: 'Các mục chưa lưu trong phần đang dở sẽ không được ghi nhận và vẫn đến hạn.',
          chuXacNhan: 'Bỏ lượt',
          loaiNut: 'nut-nguy',
          onXacNhan: function () {
            goc.WebHocDuLieu.boLuotDangDo();
            thongBao('Đã bỏ lượt ôn đang dở.', 'thuong');
            veTab();
          }
        });
      });
      hanhDong.appendChild(nutBo);
    } else {
      var nutSangHoc = tao('button', 'nut nut-chinh nut-nho', 'Sang tab Học');
      nutSangHoc.type = 'button';
      nutSangHoc.addEventListener('click', function () {
        chuyenTab('hoc');
      });
      hanhDong.appendChild(nutSangHoc);
    }

    khung.appendChild(thongTin);
    khung.appendChild(hanhDong);
    return khung;
  }

  function vePhanChonMon(dsMon) {
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Chọn môn ôn tập');

    var nhomTD = tao('div', 'nhom-tieu-de-phan');
    nhomTD.appendChild(tao('h3', 'tieu-de-phan', 'Chọn môn'));
    nhomTD.appendChild(tao('p', 'mo-ta-phan', 'Mỗi lượt Ôn chỉ chạy trên một môn, chia phần theo chủ đề theo ngân sách ngày.'));
    phan.appendChild(nhomTD);

    if (!dsMon.length) {
      var trong = tao('div', 'the tq-khung-trong');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Chưa có môn học nào'));
      trong.appendChild(tao('p', 'tq-trong-chu', 'Hãy tạo môn học ở tab Môn học và học câu mới để có mục đến hạn ôn tập.'));
      var nutDi = tao('button', 'nut nut-chinh nut-nho', 'Sang tab Môn học');
      nutDi.type = 'button';
      nutDi.addEventListener('click', function () { chuyenTab('mon-hoc'); });
      trong.appendChild(nutDi);
      phan.appendChild(trong);
      return phan;
    }

    var luoi = tao('div', 'on-luoi-mon');
    dsMon.forEach(function (mon) {
      var dem = goc.WebHocDuLieu.demOnHomNay(mon.id);
      var dangChon = trangThai.monDangChonId === mon.id;
      var nut = tao('button', 'the on-the-mon' + (dangChon ? ' dang-chon' : ''));
      nut.type = 'button';
      nut.setAttribute('aria-pressed', dangChon ? 'true' : 'false');

      var hangDau = tao('div', 'on-the-mon-dau');
      hangDau.appendChild(tao('span', 'on-ten-mon', mon.ten));
      if (dem.phut > 0) {
        hangDau.appendChild(tao('span', 'on-phut-uoc', '~' + dinhDangPhut(dem.phut)));
      }
      nut.appendChild(hangDau);

      var chiSo = tao('div', 'on-chi-so-mon');
      chiSo.appendChild(tao(
        'span',
        'on-chi-so-chinh' + (dem.nhoLai > 0 ? ' co-muc' : ''),
        dem.nhoLai + ' nhớ lại'
      ));
      chiSo.appendChild(tao('span', 'cham-ngan', '·'));
      chiSo.appendChild(tao(
        'span',
        'on-chi-so-phu' + (dem.tracNghiem === 0 ? ' khong-co' : ''),
        dem.tracNghiem + ' trắc nghiệm'
      ));
      if (dem.doiSau > 0) {
        chiSo.appendChild(tao('span', 'cham-ngan', '·'));
        chiSo.appendChild(tao('span', 'on-chi-so-doi', dem.doiSau + ' dời sang mai'));
      }
      nut.appendChild(chiSo);

      nut.addEventListener('click', function () {
        trangThai.monDangChonId = mon.id;
        trangThai.thongBaoChonMon = null;
        if (goc.WebHocUI) goc.WebHocUI.monDangChon = mon.id;
        var dMoi = goc.WebHocDuLieu.demOnHomNay(mon.id);
        if (trangThai.cheDo === 'trac-nghiem' && dMoi.tracNghiem === 0) {
          trangThai.cheDo = 'nho-lai';
        }
        veTab();
      });

      luoi.appendChild(nut);
    });

    phan.appendChild(luoi);
    return phan;
  }

  function vePhanChonCheDo(mon) {
    var dem = goc.WebHocDuLieu.demOnHomNay(mon.id);
    var phan = tao('section', 'phan-muc');
    phan.setAttribute('aria-label', 'Chọn chế độ ôn cho môn ' + mon.ten);

    var the = tao('div', 'the on-the-che-do');

    var dauThe = tao('div', 'on-che-do-dau');
    var benTrai = tao('div', 'on-che-do-thong-tin');
    benTrai.appendChild(tao('span', 'nhan-muc-nho', 'Môn đang chọn'));
    benTrai.appendChild(tao('h3', 'tieu-de-phan', mon.ten));

    var tomTat = dem.nhoLai + ' mục nhớ lại · ' + dem.tracNghiem + ' mục trắc nghiệm' +
      (dem.phut > 0 ? ' · ước lượng ~' + dinhDangPhut(dem.phut) : '') +
      (dem.doiSau > 0 ? ' · ' + dem.doiSau + ' mục dời sang mai (quá ngân sách)' : '');
    benTrai.appendChild(tao('p', 'mo-ta-phan', tomTat));
    dauThe.appendChild(benTrai);
    the.appendChild(dauThe);

    // Hai nút chế độ
    var nhomCheDo = tao('div', 'on-nhom-che-do');
    nhomCheDo.setAttribute('role', 'radiogroup');
    nhomCheDo.setAttribute('aria-label', 'Chế độ ôn tập');

    var laNhoLai = trangThai.cheDo === 'nho-lai';
    var laTN = trangThai.cheDo === 'trac-nghiem';
    var tnMo = dem.tracNghiem === 0;

    var nutNhoLai = tao('button', 'on-nut-che-do' + (laNhoLai ? ' dang-chon' : ''));
    nutNhoLai.type = 'button';
    nutNhoLai.setAttribute('role', 'radio');
    nutNhoLai.setAttribute('aria-checked', laNhoLai ? 'true' : 'false');
    nutNhoLai.appendChild(tao('span', 'on-che-do-tieu-de', 'Ở nhà · Nhớ lại'));
    nutNhoLai.appendChild(tao('span', 'on-che-do-mo-ta',
      dem.nhoLai > 0
        ? dem.nhoLai + ' mục đến hạn hôm nay — tự viết câu trả lời theo cấp độ.'
        : 'Hôm nay chưa có mục đến hạn.'
    ));
    nutNhoLai.addEventListener('click', function () {
      trangThai.cheDo = 'nho-lai';
      trangThai.thongBaoChonMon = null;
      veTab();
    });

    var nutTN = tao('button', 'on-nut-che-do' + (laTN ? ' dang-chon' : '') + (tnMo ? ' mo' : ''));
    nutTN.type = 'button';
    nutTN.setAttribute('role', 'radio');
    nutTN.setAttribute('aria-checked', laTN ? 'true' : 'false');
    nutTN.appendChild(tao('span', 'on-che-do-tieu-de', 'Ở ngoài · Trắc nghiệm'));
    nutTN.appendChild(tao('span', 'on-che-do-mo-ta',
      dem.tracNghiem > 0
        ? dem.tracNghiem + ' mục đủ điều kiện trắc nghiệm (không khóa nhớ lại, Cấp 1–2).'
        : '0 mục đủ điều kiện trắc nghiệm hôm nay.'
    ));
    nutTN.addEventListener('click', function () {
      trangThai.cheDo = 'trac-nghiem';
      trangThai.thongBaoChonMon = null;
      veTab();
    });

    nhomCheDo.appendChild(nutNhoLai);
    nhomCheDo.appendChild(nutTN);
    the.appendChild(nhomCheDo);

    var hangBatDau = tao('div', 'on-hang-bat-dau');
    var nutBatDau = tao('button', 'nut nut-chinh', 'Bắt đầu ôn');
    nutBatDau.type = 'button';
    nutBatDau.addEventListener('click', function () {
      batDauOnChoMon(mon.id, trangThai.cheDo);
    });
    hangBatDau.appendChild(nutBatDau);

    var soMucCheDo = trangThai.cheDo === 'trac-nghiem' ? dem.tracNghiem : dem.nhoLai;
    hangBatDau.appendChild(tao('span', 'on-ghi-chu-bat-dau',
      NHAN_CHE_DO[trangThai.cheDo] + ' · ' + soMucCheDo + ' mục'
    ));
    the.appendChild(hangBatDau);

    if (trangThai.thongBaoChonMon) {
      var daiTB = tao('div', 'on-thong-bao-tinh ' + (trangThai.thongBaoChonMon.loai || 'thuong'));
      daiTB.setAttribute('role', 'status');
      daiTB.textContent = trangThai.thongBaoChonMon.noiDung;
      the.appendChild(daiTB);
    }

    phan.appendChild(the);
    return phan;
  }

  /* ===================== 2. Chạy lượt Ôn ===================== */

  function batDauOnChoMon(monId, cheDo) {
    trangThai.thongBaoChonMon = null;
    var dk;
    try {
      dk = goc.WebHocDuLieu.batDauLuotOn(monId, cheDo);
    } catch (loi) {
      // Lỗi lượt dở → hiện khung lượt dở ở mục 1 và cuộn lên
      var chu = giaiThichLoi(loi);
      thongBao(chu, 'canh-bao');
      trangThai.thongBaoChonMon = { noiDung: chu, loai: 'canh-bao' };
      veTab();
      var khungDo = taiLieu.getElementById('khungLuotDangDoOn');
      if (khungDo && typeof khungDo.scrollIntoView === 'function') {
        khungDo.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (!dk) {
      var tb = 'Hôm nay môn này không có mục đến hạn ở chế độ này.';
      thongBao(tb, 'thuong');
      trangThai.thongBaoChonMon = { noiDung: tb, loai: 'thuong' };
      veTab();
      return;
    }

    moLuotOn(dk);
  }

  function moLuotOn(dk) {
    trangThai.ketQuaPhan = null;
    trangThai.thongBaoChonMon = null;
    trangThai.monDangChonId = dk.monId;
    trangThai.cheDo = dk.cheDo || trangThai.cheDo;
    if (goc.WebHocUI) goc.WebHocUI.monDangChon = dk.monId;

    trangThai.luot = {
      dk: dk,
      tenMon: tenMonTheoId(dk.monId),
      cheDo: dk.cheDo || 'nho-lai',
      token: 0,
      buoc: 'dang-soan',  // 'dang-soan' | 'loi-soan' | 'lam' | 'dang-cham' | 'tu-cham' | 'phan-hoi' | 'dang-luu' | 'cho-luu-lai'
      cauInfo: null,
      loiSoan: '',
      batDauCauLuc: 0,
      chacChan: null,     // 'chac' | 'khong-chac' | 'doan'
      chonTN: null,
      traLoiTL: '',
      giayDaLam: 1,
      goiY: '',
      dangLayGoiY: false,
      goiYNho: '',
      dangLayGoiYNho: false,
      loiChamTuLuan: '',
      tuChamPhanTram: 50,
      tuChamSaiBanChat: false,
      tuChamDapAn: null,   // { dapAnGoc, nguonGoc } từ dk.dapAnGocChoTuCham() sau khi chamTuLuan lỗi
      laKhongCham: false,
      ketQuaCham: null,
      ketQuaTraLoi: null, // { mau, hoiLai, hoiCap1, dapAn, conCau }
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
      loiLuuPhan: '',
      loiNhapCau: '',
      dungSom: false
    };

    napCauKeTiep();
  }

  function datLaiTrangThaiCau(L) {
    L.cauInfo = null;
    L.loiSoan = '';
    L.batDauCauLuc = 0;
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
    L.tuChamDapAn = null;
    L.ketQuaCham = null;
    L.ketQuaTraLoi = null;
    L.daTuCham = false;
    L.daXemDapAn = false;
    L.dongBoiGocHoi = false;
    L.daHoiGocHoiVang = false;
    L.maCauDangLam = null;
    L.viSaoSaiId = null;
    L.loiViSaoSai = '';
    L.daKhongDongY = false;
    L.giaiThichCT = null;
    L.dangLayGT = false;
    L.loiGT = '';
    L.loiLuuPhan = '';
    L.loiNhapCau = '';
  }

  function napCauKeTiep() {
    var L = trangThai.luot;
    if (!L) return;

    L.token += 1;
    var tokenHienTai = L.token;
    datLaiTrangThaiCau(L);
    L.buoc = 'dang-soan';
    veTab(true);

    Promise.resolve().then(function () {
      return L.dk.cauHienTai();
    }).then(function (info) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      var cur = trangThai.luot;

      if (!info) {
        thucHienKetThucPhan(false);
        return;
      }

      cur.cauInfo = info;
      var dangLam = goc.WebHocDuLieu.cauDangLam();
      cur.maCauDangLam = (dangLam && dangLam.loai === 'on' && dangLam.ma) ? dangLam.ma : null;
      cur.buoc = 'lam';
      cur.batDauCauLuc = Date.now();

      // Hỏi lại mục đã bỏ: tự gọi dk.goiYNho()
      if (info.goiYNho) {
        cur.dangLayGoiYNho = true;
        veTab(true);
        cur.dk.goiYNho().then(function (chu) {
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
    }, function (loi) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      trangThai.luot.buoc = 'loi-soan';
      trangThai.luot.loiSoan = giaiThichLoi(loi);
      veTab(true);
    });
  }

  function tinhGiayLamCau() {
    var L = trangThai.luot;
    if (!L || !L.batDauCauLuc) return 1;
    return Math.max(1, Math.round((Date.now() - L.batDauCauLuc) / 1000));
  }

  function duocXinGoiY(info) {
    return !!(info && info.kieu === 'chinh' && !info.laHoiLai && !info.laCauCap1 && !info.daXinGoiY);
  }

  function xuLyXinGoiY() {
    var L = trangThai.luot;
    if (!L || L.dangLayGoiY || !duocXinGoiY(L.cauInfo)) return;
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

    if (L.cauInfo.cau.tracNghiem) {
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

    // Nhớ lại (tự luận)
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
      var cur = trangThai.luot;
      var kqTL = cur.dk.traLoi({
        traLoi: traLoi,
        chacChan: cur.chacChan,
        giay: cur.giayDaLam,
        cham: cham
      });
      cur.ketQuaCham = cham;
      cur.ketQuaTraLoi = kqTL;
      cur.daTuCham = false;
      cur.buoc = 'phan-hoi';
      veTab(true);
    }, function (loi) {
      if (!trangThai.luot || trangThai.luot.token !== tokenHienTai) return;
      var cur = trangThai.luot;
      cur.laKhongCham = !!(loi && loi.ma === 'KHONG_CHAM');
      cur.loiChamTuLuan = giaiThichLoi(loi);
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
      noiDung: 'Xem đáp án sẽ tính mục này là Đỏ.',
      chuXacNhan: 'Xem đáp án',
      loaiNut: 'nut-nguy',
      onXacNhan: function () {
        var cur = trangThai.luot;
        if (!cur || cur.buoc !== 'lam') return;
        var phanDaGo = cur.cauInfo.cau.tracNghiem ? '' : String(cur.traLoiTL || '').trim();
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

    goc.WebHocDuLieu.giaiThichChiTietMuc(L.cauInfo.muc.id).then(function (r) {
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

  /* ===================== 3. Hết phần ===================== */

  function thucHienKetThucPhan(dungSom) {
    var L = trangThai.luot;
    if (!L || L.buoc === 'dang-luu') return;

    var buocTruoc = L.buoc;
    if (dungSom) L.dungSom = true;
    // Hủy mọi tác vụ bất đồng bộ của câu cũ (như đang soạn câu hoặc lấy gợi ý)
    L.token += 1;
    L.buoc = 'dang-luu';
    L.loiLuuPhan = '';
    veTab(true);

    var td = L.dk.tienDo();
    var soPhan = td.soPhan;
    var tongPhan = td.tongPhan;
    var chuDe = td.chuDe;
    var conLaiTruocLuu = td.conLai;

    L.dk.ketThucPhan().then(function (kq) {
      var dk = L.dk;
      var monId = dk.monId;
      var tenMon = L.tenMon;
      var cheDo = L.cheDo;
      var daDungSom = !!L.dungSom && conLaiTruocLuu > 0;

      // Hết phần cuối → gọi dk.sangPhanKe() để kết thúc lượt và xóa bản tạm
      if (!kq.conPhan) {
        try { dk.sangPhanKe(); } catch (e) { /* đã lưu xong */ }
      }

      trangThai.luot = null;
      trangThai.ketQuaPhan = {
        dk: kq.conPhan ? dk : null,
        monId: monId,
        tenMon: tenMon,
        cheDo: cheDo,
        soPhan: soPhan,
        tongPhan: tongPhan,
        chuDe: chuDe,
        dungSom: daDungSom,
        kq: {
          soMuc: kq.soMuc || 0,
          xanh: kq.xanh || 0,
          vang: kq.vang || 0,
          do: kq.do || 0,
          soLoi: kq.soLoi || 0,
          chuaLuu: Array.isArray(kq.chuaLuu) ? kq.chuaLuu : [],
          conPhan: !!kq.conPhan,
          phanKe: kq.phanKe || null,
          canhBao: Array.isArray(kq.canhBao) ? kq.canhBao : []
        }
      };

      thongBao('Đã lưu kết quả phần ' + soPhan + '/' + tongPhan + '.', 'thanh-cong');
      veTab(true);
    }, function (loi) {
      // Lỗi lưu (XUNG_DOT, mất mạng): hiện qua WebHocUI.thongBao, giữ nguyên phần để thử lại
      var chuLoi = giaiThichLoi(loi);
      thongBao(chuLoi, 'loi');
      if (trangThai.luot) {
        trangThai.luot.loiLuuPhan = chuLoi;
        var conCau = trangThai.luot.dk.tienDo().conLai > 0 && trangThai.luot.cauInfo;
        trangThai.luot.buoc = conCau && buocTruoc !== 'dang-soan' ? buocTruoc : 'cho-luu-lai';
        veTab(true);
      }
    });
  }

  /* ===================== Tiện ích vẽ phản hồi & giải thích ===================== */

  function veGiaiThichTheoDong(khung, vanBan) {
    var cacDong = String(vanBan || '').split(/\r?\n/);
    cacDong.forEach(function (dong) {
      var trimmed = dong.trim();
      if (!trimmed) return;
      if (trimmed.indexOf('## ') === 0) {
        khung.appendChild(tao('h5', 'on-gt-tieu-de', trimmed.slice(3).trim()));
      } else {
        khung.appendChild(tao('p', 'on-gt-dong', dong));
      }
    });
  }

  function veDanhSachYCham(tieuDe, ds, lop) {
    if (!Array.isArray(ds) || !ds.length) return null;
    var nhom = tao('div', 'on-y-cham ' + lop);
    nhom.appendChild(tao('span', 'on-y-cham-nhan', tieuDe));
    var ul = tao('ul', 'on-y-cham-ds');
    ds.forEach(function (y) {
      ul.appendChild(tao('li', '', String(y)));
    });
    nhom.appendChild(ul);
    return nhom;
  }

  /* ===================== Vẽ màn chạy lượt Ôn ===================== */

  function veManLuotOn() {
    var L = trangThai.luot;
    var boCuc = tao('div', 'on-phien');

    // Đầu phiên: môn, phần, chủ đề, tiến độ, nút Dừng phần này
    var td = L.dk.tienDo();
    var dauPhien = tao('div', 'the on-dau-phien');

    var hangTren = tao('div', 'on-dau-phien-tren');
    var benTrai = tao('div', 'on-dau-phien-thong-tin');
    benTrai.appendChild(tao('span', 'nhan-muc-nho',
      'Phần ' + td.soPhan + '/' + td.tongPhan + ' · ' + (td.chuDe || 'Chung')
    ));
    var hangTenMon = tao('div', 'on-dau-phien-ten-hang');
    hangTenMon.appendChild(tao('h3', 'on-ten-mon-phien', L.tenMon));
    if (NHAN_CHE_DO[L.cheDo]) {
      hangTenMon.appendChild(tao('span', 'on-nhan-nho', NHAN_CHE_DO[L.cheDo]));
    }
    benTrai.appendChild(hangTenMon);

    var nutDung = tao('button', 'nut nut-phu nut-nho', 'Dừng phần này');
    nutDung.type = 'button';
    nutDung.disabled = L.buoc === 'dang-luu' || L.buoc === 'dang-cham';
    nutDung.addEventListener('click', function () {
      moHopThoaiXacNhan({
        tieuDe: 'Dừng phần này?',
        noiDung: 'Lưu các mục đã trả lời; mục chưa làm vẫn đến hạn.',
        chuXacNhan: 'Dừng và lưu',
        loaiNut: 'nut-chinh',
        onXacNhan: function () {
          thucHienKetThucPhan(true);
        }
      });
    });

    hangTren.appendChild(benTrai);
    hangTren.appendChild(nutDung);
    dauPhien.appendChild(hangTren);

    var tiLe = td.tong > 0 ? Math.min(100, Math.round((td.daLam / td.tong) * 100)) : 0;
    var bocTD = tao('div', 'boc-tien-do');
    var chuTD = tao('div', 'chu-tien-do');
    var chuTrai;
    if (L.cauInfo) {
      var hauTo = L.cauInfo.laCauCap1
        ? ' · Câu Cấp 1'
        : (L.cauInfo.laHoiLai ? ' · Hỏi lại' : '');
      chuTrai = 'Mục ' + L.cauInfo.thuTu + '/' + L.cauInfo.tong + hauTo;
    } else {
      chuTrai = 'Phần ' + td.soPhan + '/' + td.tongPhan + ' · ' + td.daLam + '/' + td.tong + ' mục';
    }
    chuTD.appendChild(tao('span', '', chuTrai));
    chuTD.appendChild(tao('span', '', 'Đã làm ' + td.daLam + '/' + td.tong + ' · Còn trong hàng đợi: ' + td.conLai));
    var thanhTD = tao('div', 'thanh-tien-do');
    var lap = tao('div', 'thanh-tien-do-lap');
    lap.style.width = tiLe + '%';
    thanhTD.appendChild(lap);
    bocTD.appendChild(chuTD);
    bocTD.appendChild(thanhTD);
    dauPhien.appendChild(bocTD);

    boCuc.appendChild(dauPhien);

    // Dải lỗi lưu phần (giữ nguyên phần để thử lại)
    if (L.loiLuuPhan) {
      var daiLoi = tao('div', 'dai-trang-thai loi');
      daiLoi.setAttribute('role', 'alert');
      daiLoi.appendChild(tao('span', '', 'Chưa lưu được phần này: ' + L.loiLuuPhan));
      var nutThuLuu = tao('button', 'nut nut-chinh nut-nho', 'Thử lưu lại');
      nutThuLuu.type = 'button';
      nutThuLuu.addEventListener('click', function () {
        thucHienKetThucPhan(L.dungSom);
      });
      daiLoi.appendChild(nutThuLuu);
      boCuc.appendChild(daiLoi);
    }

    // Trạng thái đang lưu phần
    if (L.buoc === 'dang-luu') {
      var khungLuu = tao('div', 'the on-khung-giua');
      khungLuu.setAttribute('role', 'status');
      var btLuu = tao('span', 'bieu-tuong-cho');
      btLuu.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      khungLuu.appendChild(btLuu);
      khungLuu.appendChild(tao('h4', 'tieu-de-cho', 'Đang lưu kết quả phần…'));
      khungLuu.appendChild(tao('p', 'chu-cho', 'Đang cập nhật lịch ôn, sổ lỗi và đồng bộ máy chủ.'));
      boCuc.appendChild(khungLuu);
      return boCuc;
    }

    // Trạng thái chờ lưu lại (hết câu nhưng vừa lỗi lưu)
    if (L.buoc === 'cho-luu-lai') {
      var khungCho = tao('div', 'the on-khung-giua');
      khungCho.appendChild(tao('h4', 'tieu-de-cho', 'Chưa lưu được phần hiện tại'));
      khungCho.appendChild(tao('p', 'chu-cho',
        'Kết quả phần này vẫn đang được giữ an toàn trên máy. Hãy bấm "Thử lưu lại" khi kết nối ổn định.'
      ));
      var nutLuuLai = tao('button', 'nut nut-chinh', 'Thử lưu lại');
      nutLuuLai.type = 'button';
      nutLuuLai.addEventListener('click', function () {
        thucHienKetThucPhan(L.dungSom);
      });
      khungCho.appendChild(nutLuuLai);
      boCuc.appendChild(khungCho);
      return boCuc;
    }

    // Trạng thái đang soạn câu (Cấp 2–4 hoặc trắc nghiệm chờ Gemini)
    if (L.buoc === 'dang-soan') {
      var khungSoan = tao('div', 'the on-khung-giua');
      khungSoan.setAttribute('role', 'status');
      var btSoan = tao('span', 'bieu-tuong-cho');
      btSoan.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      khungSoan.appendChild(btSoan);
      khungSoan.appendChild(tao('h4', 'tieu-de-cho', 'Đang soạn câu…'));
      khungSoan.appendChild(tao('p', 'chu-cho', 'Đang chuẩn bị câu hỏi theo cấp độ hiện tại của mục.'));
      boCuc.appendChild(khungSoan);
      return boCuc;
    }

    // Lỗi khi gọi cauHienTai()
    if (L.buoc === 'loi-soan' || !L.cauInfo) {
      var khungLoiSoan = tao('div', 'the on-khung-giua');
      khungLoiSoan.setAttribute('role', 'alert');
      khungLoiSoan.appendChild(tao('h4', 'tieu-de-cho', 'Chưa nạp được câu hỏi'));
      khungLoiSoan.appendChild(tao('p', 'chu-cho', L.loiSoan || 'Không lấy được câu hiện tại.'));
      var nutThuSoan = tao('button', 'nut nut-chinh', 'Thử lại');
      nutThuSoan.type = 'button';
      nutThuSoan.addEventListener('click', napCauKeTiep);
      khungLoiSoan.appendChild(nutThuSoan);
      boCuc.appendChild(khungLoiSoan);
      return boCuc;
    }

    var info = L.cauInfo;
    var muc = info.muc;
    var cau = info.cau;
    var theCau = tao('article', 'the on-the-cau');

    // Nhãn đầu câu: phần/chủ đề, Cấp của câu, màu hiện tại, nhóm, Hỏi lại / Câu Cấp 1 / Câu gốc dự phòng
    var nhanDau = tao('div', 'on-cau-nhan-dau');
    nhanDau.appendChild(tao('span', 'on-nhan-cap', 'Cấp ' + cau.cap));

    var ttMau = thongTinMau(muc.mauHienTai);
    nhanDau.appendChild(tao('span', 'nhan-mau ' + ttMau.lop, ttMau.chu));

    if (muc.nhom) {
      nhanDau.appendChild(tao('span', 'on-nhan-nho', 'Nhóm: ' + muc.nhom));
    }
    nhanDau.appendChild(tao('span', 'on-nhan-nho loai', cau.tracNghiem ? 'Trắc nghiệm' : 'Nhớ lại'));

    if (info.laHoiLai) {
      nhanDau.appendChild(tao('span', 'on-nhan-hoi-lai', 'Hỏi lại'));
    }
    if (info.laCauCap1) {
      nhanDau.appendChild(tao('span', 'on-nhan-cap1', 'Câu Cấp 1 — kiểm tra nền'));
    }
    theCau.appendChild(nhanDau);

    // Nhãn nguồn câu gốc dự phòng khi Gemini không soạn được câu mới
    if (cau.nguon === 'cau-goc-du-phong') {
      var nhanDuPhong = tao('div', 'on-ghi-chu-du-phong', 'Câu gốc (Gemini chưa soạn được câu mới)');
      nhanDuPhong.setAttribute('role', 'status');
      theCau.appendChild(nhanDuPhong);
    }

    // Đoạn đọc chung (boiCanh) nếu có
    if (info.boiCanh !== null && info.boiCanh !== undefined && String(info.boiCanh).trim() !== '') {
      var khungDoan = tao('div', 'on-boi-canh');
      khungDoan.appendChild(tao('span', 'on-boi-canh-nhan', 'Đoạn đọc'));
      khungDoan.appendChild(tao('div', 'on-boi-canh-chu', info.boiCanh));
      theCau.appendChild(khungDoan);
    }

    // Câu hỏi
    theCau.appendChild(tao('div', 'on-cau-hoi-chinh', cau.cauHoi));

    // Gợi ý nhỏ khi hỏi lại mục đã bỏ
    if (info.goiYNho) {
      var khungGYN = tao('div', 'on-hop-goi-y goi-y-nho');
      khungGYN.appendChild(tao('strong', 'on-goi-y-tieu-de', 'Gợi ý nhỏ'));
      if (L.dangLayGoiYNho) {
        khungGYN.appendChild(tao('p', 'on-goi-y-chu', 'Đang lấy gợi ý nhỏ…'));
      } else if (L.goiYNho) {
        khungGYN.appendChild(tao('p', 'on-goi-y-chu', L.goiYNho));
      } else {
        khungGYN.appendChild(tao('p', 'on-goi-y-chu', 'Hãy nhớ lại từ khóa chính của đáp án.'));
      }
      theCau.appendChild(khungGYN);
    }

    // Gợi ý chủ động (khi người dùng đã xin ở câu chính lần đầu hoặc câu đã bị hạ tối đa Vàng)
    if (L.goiY || L.dangLayGoiY || (info.kieu === 'chinh' && info.daXinGoiY)) {
      var khungGY = tao('div', 'on-hop-goi-y');
      if (L.dangLayGoiY) {
        khungGY.appendChild(tao('strong', 'on-goi-y-tieu-de', 'Gợi ý (tối đa Vàng)'));
        khungGY.appendChild(tao('p', 'on-goi-y-chu', 'Đang xin gợi ý…'));
      } else if (L.goiY) {
        khungGY.appendChild(tao('strong', 'on-goi-y-tieu-de', 'Gợi ý (tối đa Vàng)'));
        khungGY.appendChild(tao('p', 'on-goi-y-chu', L.goiY));
      } else {
        khungGY.appendChild(tao('strong', 'on-goi-y-tieu-de', 'Tối đa Vàng'));
        khungGY.appendChild(tao('p', 'on-goi-y-chu', 'Câu này đã dùng gợi ý hoặc đã hỏi Góc hỏi.'));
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
      if (cau.tracNghiem && Array.isArray(cau.luaChon)) {
        var dsPA = tao('div', 'on-ds-phuong-an');
        dsPA.setAttribute('role', 'radiogroup');
        dsPA.setAttribute('aria-label', 'Các phương án trả lời');

        cau.luaChon.forEach(function (nd, idx) {
          var daChon = L.chonTN === idx;
          var nutPA = tao('button', 'on-phuong-an' + (daChon ? ' dang-chon' : ''));
          nutPA.type = 'button';
          nutPA.setAttribute('role', 'radio');
          nutPA.setAttribute('aria-checked', daChon ? 'true' : 'false');
          nutPA.appendChild(tao('span', 'on-pa-chu-cai', chuCaiLuaChon(idx)));
          nutPA.appendChild(tao('span', 'on-pa-noi-dung', nd));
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
        nhanTL.setAttribute('for', 'oTraLoiOn');
        var oTL = tao('textarea', 'o-nhap on-o-tra-loi');
        oTL.id = 'oTraLoiOn';
        oTL.rows = 5;
        oTL.value = L.traLoiTL;
        oTL.placeholder = 'Nhớ lại và diễn đạt bằng lời của bạn…';
        oTL.addEventListener('input', function () {
          L.traLoiTL = oTL.value;
          if (L.loiNhapCau) {
            L.loiNhapCau = '';
            var loiEl = taiLieu.getElementById('loiNhapCauOn');
            if (loiEl) loiEl.hidden = true;
          }
        });
        nhomTL.appendChild(nhanTL);
        nhomTL.appendChild(oTL);
        theCau.appendChild(nhomTL);
      }

      // Mức chắc chắn bắt buộc chọn TRƯỚC khi nộp
      var khoiCC = tao('div', 'on-khoi-chac-chan');
      khoiCC.appendChild(tao('span', 'nhan-truong', 'Mức chắc chắn * (chọn trước khi nộp)'));
      var nhomCC = tao('div', 'on-nhom-chac-chan');
      nhomCC.setAttribute('role', 'radiogroup');
      nhomCC.setAttribute('aria-label', 'Mức chắc chắn');

      MUC_CHAC_CHAN.forEach(function (m) {
        var chon = L.chacChan === m.ma;
        var nutCC = tao('button', 'on-nut-chac-chan' + (chon ? ' dang-chon' : ''), m.nhan);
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
        loiNhap.id = 'loiNhapCauOn';
        loiNhap.setAttribute('role', 'alert');
        theCau.appendChild(loiNhap);
      }

      // Thanh hành động: Nộp · Xin gợi ý (chỉ câu chính, lần đầu, chưa xin) · Xem đáp án (riêng)
      var thanhHD = tao('div', 'on-thanh-hanh-dong-cau');

      var nhomChinh = tao('div', 'on-nhom-nut-trai');
      var nutNop = tao('button', 'nut nut-chinh', 'Nộp câu trả lời');
      nutNop.type = 'button';
      nutNop.addEventListener('click', xuLyNopCau);
      nhomChinh.appendChild(nutNop);

      var nhomPhu = tao('div', 'on-nhom-nut-phai');
      if (duocXinGoiY(info)) {
        var bocGoiY = tao('div', 'on-boc-xin-goi-y');
        var nutGoiY = tao('button', 'nut nut-phu nut-nho', 'Xin gợi ý');
        nutGoiY.type = 'button';
        nutGoiY.disabled = L.dangLayGoiY;
        nutGoiY.addEventListener('click', xuLyXinGoiY);
        bocGoiY.appendChild(nutGoiY);
        bocGoiY.appendChild(tao('span', 'on-chu-goi-y-luat', 'Dùng gợi ý: mục này tối đa Vàng'));
        nhomPhu.appendChild(bocGoiY);
      }

      var nutGocHoi = tao('button', 'nut nut-phu nut-nho', 'Hỏi ở Góc hỏi');
      nutGocHoi.type = 'button';
      nutGocHoi.addEventListener('click', function () { chuyenTab('goc-hoi'); });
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
      var hopCham = tao('div', 'on-dang-cham');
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
      var hopTC = tao('div', 'on-khung-tu-cham');

      var dauTC = tao('div', 'on-canh-bao-tu-cham');
      dauTC.setAttribute('role', 'alert');
      dauTC.appendChild(tao('strong', '', L.laKhongCham ? 'Bài luận — bạn tự chọn mức' : 'Gemini chưa chấm được — tự chấm'));
      if (L.loiChamTuLuan) {
        dauTC.appendChild(tao('p', 'on-tu-cham-ly-do', L.loiChamTuLuan));
      }
      hopTC.appendChild(dauTC);

      // Đối chiếu câu trả lời của người dùng với đáp án gốc của mục
      var doiChieu = tao('div', 'on-doi-chieu');

      var oCuaBan = tao('div', 'on-doi-chieu-khoi');
      oCuaBan.appendChild(tao('span', 'on-nhan-khoi', 'Câu trả lời của bạn'));
      oCuaBan.appendChild(tao('p', 'on-noi-dung-giu-dong', L.traLoiTL));

      var dapAnTC = L.tuChamDapAn || {};
      var dapAnGoc = dapAnTC.dapAnGoc ? String(dapAnTC.dapAnGoc) : '';
      var nguonGoc = dapAnTC.nguonGoc !== null && dapAnTC.nguonGoc !== undefined && String(dapAnTC.nguonGoc).trim() !== ''
        ? String(dapAnTC.nguonGoc)
        : null;

      var oDapAnGoc = tao('div', 'on-doi-chieu-khoi dap-an');
      oDapAnGoc.appendChild(tao('span', 'on-nhan-khoi', 'Đáp án gốc'));
      oDapAnGoc.appendChild(tao('p', 'on-noi-dung-giu-dong', dapAnGoc || '(Không có đáp án gốc)'));

      doiChieu.appendChild(oCuaBan);
      doiChieu.appendChild(oDapAnGoc);
      hopTC.appendChild(doiChieu);

      if (nguonGoc !== null) {
        var oNguonGoc = tao('div', 'on-tu-cham-nguon-goc');
        oNguonGoc.appendChild(tao('span', 'on-nhan-khoi', 'Trích tài liệu gốc'));
        oNguonGoc.appendChild(tao('p', 'on-noi-dung-giu-dong on-tu-cham-nguon-chu', nguonGoc));
        hopTC.appendChild(oNguonGoc);
      }

      // Chọn % (0–100)
      var nhomPct = tao('div', 'nhom-truong');
      var hangPctDau = tao('div', 'on-dau-truong-nho');
      var nhanPct = tao('label', 'nhan-truong', 'Mức đúng về nội dung (0–100%)');
      nhanPct.setAttribute('for', 'oTuChamPctOn');
      var hienPct = tao('strong', 'on-so-pct-lon', L.tuChamPhanTram + '%');
      hangPctDau.appendChild(nhanPct);
      hangPctDau.appendChild(hienPct);
      nhomPct.appendChild(hangPctDau);

      var hangThanh = tao('div', 'on-hang-tu-cham-so');
      var thanhTruot = tao('input', 'on-thanh-truot');
      thanhTruot.type = 'range';
      thanhTruot.min = '0';
      thanhTruot.max = '100';
      thanhTruot.step = '5';
      thanhTruot.value = String(L.tuChamPhanTram);
      thanhTruot.setAttribute('aria-label', 'Chọn phần trăm tự chấm');

      var oSoPct = tao('input', 'o-nhap on-o-so-pct');
      oSoPct.id = 'oTuChamPctOn';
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

      var nhomMoc = tao('div', 'on-moc-tu-cham');
      MOC_TU_CHAM.forEach(function (moc) {
        var nutMoc = tao('button', 'on-chip-nho' + (L.tuChamPhanTram === moc ? ' dang-chon' : ''), moc + '%');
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
      var bocSaiBC = tao('label', 'on-checkbox-dong');
      var cbSaiBC = tao('input');
      cbSaiBC.type = 'checkbox';
      cbSaiBC.checked = !!L.tuChamSaiBanChat;
      cbSaiBC.addEventListener('change', function () {
        L.tuChamSaiBanChat = cbSaiBC.checked;
      });
      bocSaiBC.appendChild(cbSaiBC);
      bocSaiBC.appendChild(tao('span', '', 'Sai bản chất (hiểu ngược cơ chế hoặc nhầm khái niệm)'));
      hopTC.appendChild(bocSaiBC);

      var hangNutTC = tao('div', 'on-thanh-hanh-dong-cau');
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
      var mauKQ = thongTinMau(kq.mau);

      // Banner kết quả màu (Xanh / Vàng / Đỏ) + nhắc câu Cấp 1 / hỏi lại
      var daiKQ = tao('div', 'on-ket-qua-banner ' + mauKQ.ma);
      daiKQ.setAttribute('role', 'status');
      daiKQ.appendChild(tao('strong', 'on-ket-qua-chu', mauKQ.chu));
      if (kq.hoiCap1) {
        daiKQ.appendChild(tao('span', 'on-nhac-ket-qua', 'Sẽ hỏi ngay một câu Cấp 1'));
      } else if (kq.hoiLai) {
        daiKQ.appendChild(tao('span', 'on-nhac-ket-qua', 'Mục này sẽ được hỏi lại ở cuối phần'));
      }
      if (L.dongBoiGocHoi) {
        daiKQ.appendChild(tao('span', 'on-nhac-ket-qua', 'Đã xem đáp án qua Góc hỏi'));
      }
      theCau.appendChild(daiKQ);

      // Kết quả chấm tự luận của Gemini (nếu có)
      if (L.ketQuaCham) {
        var cham = L.ketQuaCham;
        var hopChamKQ = tao('div', 'on-hop-cham-tu-luan');

        var hangDiem = tao('div', 'on-hang-diem-cham');
        hangDiem.appendChild(tao('strong', 'on-diem-pct', cham.phanTram + '%'));
        if (cham.nguoiCham === 'gemini-nhanh') {
          hangDiem.appendChild(tao('span', 'on-nhan-nho', 'Chấm nhanh'));
        }
        if (cham.saiBanChat) {
          hangDiem.appendChild(tao('span', 'on-nhan-canh-bao-do', 'Sai bản chất'));
        }
        if (cham.nenChuyenClaude) {
          hangDiem.appendChild(tao('span', 'on-nhan-cho-claude', 'Chờ hai bên chấm lại'));
        }
        hopChamKQ.appendChild(hangDiem);

        if (cham.nhanXet) {
          hopChamKQ.appendChild(tao('p', 'on-nhan-xet-cham', cham.nhanXet));
        }

        var yDung = veDanhSachYCham('Ý đúng', cham.dung, 'y-dung');
        var yThieu = veDanhSachYCham('Ý thiếu', cham.thieu, 'y-thieu');
        var ySai = veDanhSachYCham('Ý sai', cham.sai, 'y-sai');
        if (yDung) hopChamKQ.appendChild(yDung);
        if (yThieu) hopChamKQ.appendChild(yThieu);
        if (ySai) hopChamKQ.appendChild(ySai);

        // Nút "Không đồng ý điểm" + "Chưa hiểu vì sao sai"
        var hangKDY = tao('div', 'on-hang-khong-dong-y');
        if (L.daKhongDongY) {
          hangKDY.appendChild(tao('span', 'on-da-gui-claude', 'Đã đánh dấu gửi hai bên chấm lại khi kết thúc phần'));
        } else {
          var nutKDY = tao('button', 'nut nut-phu nut-nho', 'Không đồng ý điểm');
          nutKDY.type = 'button';
          nutKDY.addEventListener('click', function () {
            if (L.dk.khongDongY(muc.id)) {
              L.daKhongDongY = true;
              thongBao('Đã đánh dấu gửi hai bên chấm lại khi kết thúc phần.', 'thuong');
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
        var hopTCKQ = tao('div', 'on-hop-cham-tu-luan');
        var hangTC = tao('div', 'on-hang-diem-cham');
        hangTC.appendChild(tao('strong', 'on-diem-pct', L.tuChamPhanTram + '%'));
        hangTC.appendChild(tao('span', 'on-nhan-nho', 'Tự chấm'));
        if (L.tuChamSaiBanChat) {
          hangTC.appendChild(tao('span', 'on-nhan-canh-bao-do', 'Sai bản chất'));
        }
        if (!L.laKhongCham) {
          hangTC.appendChild(tao('span', 'on-nhan-cho-claude', 'Chờ hai bên chấm lại khi kết thúc phần'));
        }
        hopTCKQ.appendChild(hangTC);
        var nutVSSTC = taoNutViSaoSai(L);
        if (nutVSSTC) {
          var hangTCNut = tao('div', 'on-hang-khong-dong-y');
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

      // Đáp án & phần đã trả lời
      var hopDA = tao('div', 'on-hop-dap-an');
      if (cau.tracNghiem && L.chonTN !== null && cau.luaChon && cau.luaChon[L.chonTN] !== undefined) {
        hopDA.appendChild(tao('span', 'on-nhan-khoi', 'Bạn đã chọn'));
        hopDA.appendChild(tao(
          'p',
          'on-noi-dung-giu-dong on-ban-chon-chu',
          chuCaiLuaChon(L.chonTN) + '. ' + cau.luaChon[L.chonTN]
        ));
      } else if (!cau.tracNghiem && String(L.traLoiTL || '').trim()) {
        hopDA.appendChild(tao('span', 'on-nhan-khoi', 'Câu trả lời của bạn'));
        hopDA.appendChild(tao('p', 'on-noi-dung-giu-dong on-ban-chon-chu', String(L.traLoiTL || '').trim()));
      }
      hopDA.appendChild(tao('span', 'on-nhan-khoi' + (hopDA.childNodes.length ? ' on-cach-tren' : ''), 'Đáp án'));
      hopDA.appendChild(tao('p', 'on-noi-dung-giu-dong on-dap-an-chu', String(kq.dapAn || '')));
      theCau.appendChild(hopDA);

      // Giải thích chi tiết hai tầng (tải theo yêu cầu qua giaiThichChiTietMuc)
      if (L.giaiThichCT) {
        var hopGT = tao('div', 'on-hop-giai-thich-ct');
        var dauGT = tao('div', 'on-dau-truong-nho');
        dauGT.appendChild(tao('span', 'on-nhan-khoi', 'Giải thích chi tiết'));
        if (L.giaiThichCT.nguoiSoan === 'gemini-nhanh') {
          dauGT.appendChild(tao('span', 'on-nhan-nho', 'Soạn nhanh'));
        }
        hopGT.appendChild(dauGT);

        var noiDungGT = tao('div', 'on-gt-noi-dung');
        veGiaiThichTheoDong(noiDungGT, L.giaiThichCT.giaiThich);
        hopGT.appendChild(noiDungGT);

        if (Array.isArray(L.giaiThichCT.nguon) && L.giaiThichCT.nguon.length) {
          var dsNguon = tao('div', 'on-gt-nguon');
          dsNguon.appendChild(tao('span', 'on-nhan-khoi', 'Nguồn tham khảo'));
          var ulNguon = tao('ul', 'on-gt-nguon-ds');
          L.giaiThichCT.nguon.forEach(function (n) {
            if (!n || !laUrlAnToan(n.url)) return;
            var liN = tao('li');
            var a = tao('a', 'on-link-nguon', n.tieuDe || n.url);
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
      var thanhSau = tao('div', 'on-thanh-hanh-dong-cau');
      var nhomTraiSau = tao('div', 'on-nhom-nut-trai');

      if (!L.giaiThichCT) {
        var nutGT = tao('button', 'nut nut-phu', L.dangLayGT ? 'Đang soạn giải thích…' : 'Giải thích chi tiết');
        nutGT.type = 'button';
        nutGT.disabled = L.dangLayGT;
        nutGT.addEventListener('click', xuLyGiaiThichChiTiet);
        nhomTraiSau.appendChild(nutGT);
      }

      var nutTiep = tao('button', 'nut nut-chinh', kq.conCau ? 'Câu tiếp' : 'Kết thúc phần');
      nutTiep.type = 'button';
      nutTiep.addEventListener('click', napCauKeTiep);

      thanhSau.appendChild(nhomTraiSau);
      thanhSau.appendChild(nutTiep);
      theCau.appendChild(thanhSau);
    }

    boCuc.appendChild(theCau);
    return boCuc;
  }

  /* ===================== Vẽ màn kết quả phần (Mục 3) ===================== */

  function veManKetQuaPhan() {
    var kqp = trangThai.ketQuaPhan;
    var kq = kqp.kq;
    var khung = tao('div', 'the on-man-ket');

    khung.appendChild(tao('span', 'nhan-muc-nho',
      'Xong phần ' + kqp.soPhan + '/' + kqp.tongPhan + ' · ' + (kqp.chuDe || 'Chung')
    ));
    khung.appendChild(tao('h3', 'tieu-de-phan', kqp.tenMon));

    // Lưới chỉ số phần: đã ôn, Xanh, Vàng, Đỏ, Sổ lỗi mới
    var luoiSo = tao('div', 'on-luoi-ket-qua');

    var oTong = tao('div', 'on-o-ket-qua');
    oTong.appendChild(tao('span', 'nhan-chi-so', 'Mục đã ôn'));
    oTong.appendChild(tao('strong', 'on-so-ket-qua', String(kq.soMuc)));

    var oXanh = tao('div', 'on-o-ket-qua mau-xanh');
    oXanh.appendChild(tao('span', 'nhan-chi-so', 'Xanh'));
    oXanh.appendChild(tao('strong', 'on-so-ket-qua', String(kq.xanh)));

    var oVang = tao('div', 'on-o-ket-qua mau-vang');
    oVang.appendChild(tao('span', 'nhan-chi-so', 'Vàng'));
    oVang.appendChild(tao('strong', 'on-so-ket-qua', String(kq.vang)));

    var oDo = tao('div', 'on-o-ket-qua mau-do');
    oDo.appendChild(tao('span', 'nhan-chi-so', 'Đỏ'));
    oDo.appendChild(tao('strong', 'on-so-ket-qua', String(kq.do)));

    var oLoi = tao('div', 'on-o-ket-qua');
    oLoi.appendChild(tao('span', 'nhan-chi-so', 'Sổ lỗi mới'));
    oLoi.appendChild(tao('strong', 'on-so-ket-qua', String(kq.soLoi)));

    luoiSo.appendChild(oTong);
    luoiSo.appendChild(oXanh);
    luoiSo.appendChild(oVang);
    luoiSo.appendChild(oDo);
    luoiSo.appendChild(oLoi);
    khung.appendChild(luoiSo);

    // Mục chưa xong câu Cấp 1 (vẫn đến hạn)
    if (kq.chuaLuu && kq.chuaLuu.length > 0) {
      var hopChuaLuu = tao('div', 'on-canh-bao-ket');
      hopChuaLuu.setAttribute('role', 'status');
      hopChuaLuu.textContent = kq.chuaLuu.length + ' mục chưa xong câu Cấp 1, vẫn đến hạn.';
      khung.appendChild(hopChuaLuu);
    }

    // Cảnh báo từ máy chủ / gửi hộp thư Claude
    if (kq.canhBao && kq.canhBao.length) {
      var hopCB = tao('div', 'on-canh-bao-ket');
      hopCB.setAttribute('role', 'status');
      hopCB.appendChild(tao('strong', '', 'Lưu ý'));
      var ulCB = tao('ul', 'on-ds-canh-bao');
      kq.canhBao.forEach(function (cb) {
        ulCB.appendChild(tao('li', '', String(cb)));
      });
      hopCB.appendChild(ulCB);
      khung.appendChild(hopCB);
    }

    // Phần kế hoặc Hoàn thành hết phần
    if (kq.conPhan && kq.phanKe && kqp.dk) {
      var hopPhanKe = tao('div', 'on-hop-phan-ke');
      hopPhanKe.appendChild(tao('span', 'on-nhan-khoi', 'Tiếp theo'));
      hopPhanKe.appendChild(tao('p', 'on-chu-phan-ke',
        'Phần kế: ' + kq.phanKe.chuDe + ' · ' + kq.phanKe.soMuc + ' mục'
      ));
      khung.appendChild(hopPhanKe);

      var hangNutKe = tao('div', 'on-nut-man-ket');
      var nutPhanKe = tao('button', 'nut nut-chinh', 'Phần kế');
      nutPhanKe.type = 'button';
      nutPhanKe.addEventListener('click', function () {
        var dk = kqp.dk;
        try {
          var con = dk.sangPhanKe();
          if (con) {
            moLuotOn(dk);
          } else {
            trangThai.ketQuaPhan = null;
            veTab(true);
          }
        } catch (err) {
          thongBao(giaiThichLoi(err), 'loi');
        }
      });

      var nutDungLai = tao('button', 'nut nut-phu', 'Dừng');
      nutDungLai.type = 'button';
      nutDungLai.addEventListener('click', function () {
        kqp.dk.dungLai();
        trangThai.ketQuaPhan = null;
        trangThai.luot = null;
        thongBao('Đã dừng lượt ôn. Các phần chưa làm vẫn đến hạn hôm nay.', 'thuong');
        veTab(true);
      });

      hangNutKe.appendChild(nutPhanKe);
      hangNutKe.appendChild(nutDungLai);
      khung.appendChild(hangNutKe);
    } else {
      var hopXong = tao('div', 'on-hop-hoan-thanh');
      hopXong.setAttribute('role', 'status');
      hopXong.textContent = kqp.dungSom
        ? 'Đã lưu các mục vừa trả lời. Các mục chưa làm vẫn đến hạn hôm nay.'
        : 'Đã ôn xong mục đến hạn hôm nay của môn này.';
      khung.appendChild(hopXong);

      var hangNutXong = tao('div', 'on-nut-man-ket');
      var nutVeChon = tao('button', 'nut nut-chinh', 'Về chọn môn');
      nutVeChon.type = 'button';
      nutVeChon.addEventListener('click', function () {
        trangThai.ketQuaPhan = null;
        veTab(true);
      });

      var nutSangTQ = tao('button', 'nut nut-phu', 'Sang Tổng quát');
      nutSangTQ.type = 'button';
      nutSangTQ.addEventListener('click', function () {
        trangThai.ketQuaPhan = null;
        chuyenTab('tong-quat');
      });

      hangNutXong.appendChild(nutVeChon);
      hangNutXong.appendChild(nutSangTQ);
      khung.appendChild(hangNutXong);
    }

    return khung;
  }

  /* ===================== Vẽ toàn bộ tab Ôn tập ===================== */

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
    khung.appendChild(tao('h3', 'tieu-de-cho', 'Đang tải dữ liệu ôn tập…'));
    khung.appendChild(tao('p', 'chu-cho', 'Đang lấy danh sách môn và các mục đến hạn hôm nay từ máy chủ.'));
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
    // Khi đang chạy phần Ôn hoặc đang xem kết quả phần, sự kiện nền (dang-tai/cap-nhat từ giaiThichChiTietMuc / ketThucPhan) không được xóa DOM
    if ((trangThai.luot || trangThai.ketQuaPhan) && !choPhepTrongLuot) return;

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
        cho.appendChild(tao('p', 'chu-cho', 'Bấm tải dữ liệu để xem các mục đến hạn và bắt đầu ôn.'));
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

    // Đang chạy lượt Ôn
    if (trangThai.luot) {
      vung.appendChild(veManLuotOn());
      return;
    }

    // Màn kết quả phần
    if (trangThai.ketQuaPhan) {
      vung.appendChild(veManKetQuaPhan());
      return;
    }

    var boCuc = tao('div', 'on-bo-cuc');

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

    // 1b. Danh sách môn
    var dsMon = goc.WebHocDuLieu.danhSachMon();
    dongBoMonDangChon(dsMon);
    boCuc.appendChild(vePhanChonMon(dsMon));

    // 1c. Chọn chế độ & Bắt đầu ôn cho môn đang chọn
    if (trangThai.monDangChonId) {
      var monChon = dsMon.filter(function (m) { return m.id === trangThai.monDangChonId; })[0] || null;
      if (monChon) {
        boCuc.appendChild(vePhanChonCheDo(monChon));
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
      if (!ev || ev.loai !== 'on') return;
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
      goc.WebHocUI.baiDangGo.on = function () {
        var L = trangThai.luot;
        return L && L.cauInfo && !L.cauInfo.cau.tracNghiem ? String(L.traLoiTL || '').trim() : '';
      };
    }
    if (goc.WebHocDuLieu) {
      trangThai.dangTai = goc.WebHocDuLieu.dangTai();
    }

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'on-tap') {
          // Nếu đang ở màn đã xong hết phần và người dùng bấm "Ôn môn này" môn khác ở Tổng quát → chuyển sang chọn môn mới
          if (!trangThai.luot && trangThai.ketQuaPhan && !trangThai.ketQuaPhan.kq.conPhan &&
              goc.WebHocUI.monDangChon && goc.WebHocUI.monDangChon !== trangThai.ketQuaPhan.monId) {
            trangThai.ketQuaPhan = null;
          }
          veTab(!!(trangThai.luot && trangThai.luot.buoc === 'phan-hoi'));
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.loiTai = null;
        trangThai.monDangChonId = null;
        trangThai.cheDo = 'nho-lai';
        trangThai.thongBaoChonMon = null;
        trangThai.luot = null;
        trangThai.ketQuaPhan = null;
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
