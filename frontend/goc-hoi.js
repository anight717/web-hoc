/**
 * Web học — Lớp dữ liệu Góc hỏi, lần bàn, hộp thư Claude (SPEC.md mục 6.2, 6.3, 6.6, 3.2). Claude giữ file này.
 * Giao diện (Gemini) chỉ GỌI WebHocGocHoi, không sửa. Nạp sau config.js, thuat-toan.js, api.js, du-lieu.js.
 *
 * Sự kiện: 'doi' (trao đổi hoặc người phụ trách phiên vừa đổi: vẽ lại bằng tin()) · 'thu' (hộp thư vừa đổi: vẽ lại bằng thu()).
 * Câu đang làm bị hạ màu hoặc đóng từ Góc hỏi: WebHocDuLieu phát 'doi-mau-cau', tab đang mở câu đó phải vẽ lại.
 *
 * Trạng thái một câu hỏi (trangThai):
 *   dang-hoi      đang chờ Gemini
 *   dang-ban      đang chờ hai bên bàn, hoặc chờ Claude trả lời một mình
 *   cho-xac-nhan  câu trả lời sẽ lộ đáp án: gọi dongYDo (nhận Đỏ), xemSau (trả lời bài xong mới xem) hoặc boQua
 *   cho-lam-xong  đã chọn xem sau: tự hiện khi trả lời bài xong
 *   dang-lay      đang lấy câu trả lời đã giữ lại
 *   xong · loi (chọn tiếp trong luaChon) · da-gui-thu · de-sau · bo
 */
(function (goc) {
  'use strict';

  var TOI_DA = 50;                 // số câu hỏi giữ lại, mỗi câu hai tin
  var NHIP = 5000;                 // hỏi tiến độ lần bàn
  var HAN_PHIEU = 15 * 60 * 1000;  // thời hạn phiếu trên máy chủ
  var HAN_CHO = HAN_PHIEU + 60 * 1000;
  var HAN_XAC_NHAN = 9.5 * 60 * 1000;  // máy chủ giữ câu trả lời chờ xác nhận 10 phút

  var DANG_CHAY = { 'dang-hoi': 1, 'dang-ban': 1, 'dang-lay': 1 };
  var TEN = { gemini: 'Gemini', claude: 'Claude' };

  var nghe = {};
  var hen = {};        // id → hẹn giờ hỏi tiến độ
  var dangMo = {};     // id → true khi moBan chưa trả lời
  var khoaDo = {};     // id → true khi đang ghi Đỏ
  var hopThu = null;   // thư đã tải, mới nhất trước; null = chưa tải
  var conLai = null;   // { namGio, bayNgay }: số lần bàn còn lại theo lần gọi gần nhất
  var conLaiLuc = 0;
  var daTiepTuc = false;
  var S = docLuu();

  function API() { return goc.WebHocAPI; }
  function DL() { return goc.WebHocDuLieu; }
  function GH() { return goc.WebHocDuLieu._gocHoi; }

  /* ===================== Sự kiện, lưu trữ ===================== */

  function on(ten, fn) {
    (nghe[ten] = nghe[ten] || []).push(fn);
    return function () { off(ten, fn); };
  }
  function off(ten, fn) { nghe[ten] = (nghe[ten] || []).filter(function (f) { return f !== fn; }); }
  function phat(ten) {
    (nghe[ten] || []).slice().forEach(function (fn) {
      try { fn(); } catch (e) { if (goc.console) console.error(e); }
    });
  }

  /** phien: người phụ trách phiên. daXem: các câu trả lời đã xem trong câu đang làm, để xét lộ cộng dồn. */
  function moi() { return { phien: null, tin: [], daXem: { ma: null, ds: [] } }; }
  function docLuu() {
    var o = goc.WebHocAPI._docGocHoi();
    return o && Array.isArray(o.tin) ? Object.assign(moi(), o) : moi();
  }
  function luu() {
    // Đã đăng xuất (có thể từ thẻ khác): không ghi lại trao đổi cũ.
    if (!API().coMaBiMat()) return;
    if (S.tin.length > TOI_DA) S.tin = S.tin.slice(-TOI_DA);
    if (API()._luuGocHoi(S)) return;
    // Trình duyệt hết chỗ: bỏ phần tranh luận của các câu cũ, rồi bỏ bớt câu cũ.
    S.tin.slice(0, -1).forEach(function (t) { t.tranhLuan = null; });
    while (!API()._luuGocHoi(S) && S.tin.length > 1) S.tin.splice(0, Math.ceil(S.tin.length / 2));
  }
  function doi() { luu(); phat('doi'); }

  function tim(id) { return S.tin.filter(function (t) { return t.id === id; })[0] || null; }
  function canTim(id) {
    var t = tim(id);
    if (!t) throw new Error('Không còn câu hỏi này.');
    return t;
  }
  /** Câu hỏi còn trong trao đổi và đúng lượt gọi này (chưa bỏ qua, chưa gửi lại). */
  function conHan(t, luot) { return tim(t.id) === t && t.luot === luot; }
  function sinhId() { return 'hoi-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }

  /* ===================== Lệnh gõ, người trả lời ===================== */

  /** { phien: "gemini"|"claude"|"tu-chon" } hoặc { cau: "gemini"|"claude", noiDung } hoặc { noiDung }. */
  function docLenh(chu) {
    var s = String(chu || '').normalize('NFC').trim(), m;
    if ((m = /^phiên\s+này\s+(gemini|claude)\s+phụ\s+trách\s*[.!]?$/i.exec(s))) return { phien: m[1].toLowerCase(), noiDung: '' };
    if (/^phiên\s+này\s+tự\s+chọn\s*[.!]?$/i.test(s)) return { phien: 'tu-chon', noiDung: '' };
    if ((m = /^(gemini|claude)\s+trả\s+lời\s+câu\s+hỏi\s*:\s*([\s\S]*)$/i.exec(s))) return { cau: m[1].toLowerCase(), noiDung: m[2].trim() };
    return { noiDung: s };
  }

  /** "Hỏi kỹ" → cả hai bên; rồi chỉ định cho câu → chỉ định cho phiên → web tự chọn. */
  function chonNguoi(lenh, o) {
    if (o.hoiKy) return 'ca-hai';
    return lenh.cau || (o.chiDinh === 'gemini' || o.chiDinh === 'claude' ? o.chiDinh : null) || S.phien || 'tu-chon';
  }

  /** Câu hỏi đang chạy của câu đang làm: phải xong hoặc bỏ qua mới hỏi tiếp, để xét lộ cộng dồn không bị sót. */
  function dangChan(c) {
    return c ? S.tin.filter(function (t) { return t.maCau === c.ma && DANG_CHAY[t.trangThai]; })[0] || null : null;
  }

  /**
   * Cho giao diện báo trước khi gửi. o: { hoiKy, chiDinh }.
   * Trả { noiDung, phien (lệnh đổi người phụ trách, không gửi câu nào), nguoi ("tu-chon"·"gemini"·"claude"·"ca-hai"),
   *   dangLam (cauDangLam() hoặc null), seHaVang, dangChan (id câu hỏi đang chờ, chưa hỏi tiếp được) }.
   */
  function xemTruoc(chu, o) {
    var l = docLenh(chu), c = DL().cauDangLam(), chan = dangChan(c);
    return { noiDung: l.noiDung, phien: l.phien || null, nguoi: l.phien ? null : chonNguoi(l, o || {}),
      dangLam: c, seHaVang: !!(c && c.seHaVang && !c.dangCham), dangChan: chan && chan.id };
  }

  function datPhien(nguoi) {
    S.phien = nguoi === 'gemini' || nguoi === 'claude' ? nguoi : null;
    doi();
  }

  /* ===================== Gửi câu hỏi ===================== */

  function conLam(t) {
    var c = t.maCau && DL().daTai() ? GH().cauDangLam() : null;
    return !!c && c.ma === t.maCau;
  }

  function lichSuHoi() {
    var ds = [];
    S.tin.forEach(function (t) {
      if (!t.traLoi) return;
      ds.push({ vai: 'nguoi-hoc', noiDung: t.hoi });
      // Máy chủ chỉ phân biệt người học với trợ lý.
      ds.push({ vai: t.nguoiTraLoi === 'claude' ? 'claude' : 'gemini', noiDung: t.traLoi });
    });
    return ds.slice(-10);
  }

  /** Câu đang làm → mục giao diện chỉ rõ → câu vừa trả lời (màn kết quả) → không kèm bối cảnh. */
  function chonBoiCanh(o) {
    var c = GH().cauDangLam();
    if (c) return { maCau: c.ma, monId: c.monId, mucId: c.mucId, cauHoiId: c.cauHoiId, boiCanh: c.boiCanh };
    var b = o.mucId ? GH().boiCanhCuaMuc(o.mucId) : o.cauHoiId ? GH().boiCanhCuaCauHoc(o.cauHoiId) : null;
    if (b) return Object.assign({ maCau: null }, b);
    var v = GH().vuaXong();
    if (v) return { maCau: null, monId: v.monId, mucId: v.mucId, cauHoiId: v.cauHoiId, boiCanh: v.boiCanh };
    return { maCau: null, monId: null, mucId: null, cauHoiId: null, boiCanh: null };
  }

  function themTin(hoi, nguoi, b, baiSai) {
    var t = {
      id: sinhId(), luc: Date.now(), hoi: hoi, nguoi: nguoi, luot: 0, viSaoSai: !!baiSai,
      maCau: b.maCau, monId: b.monId, mucId: b.mucId, cauHoiId: b.cauHoiId, tieuDe: b.boiCanh ? b.boiCanh.tieuDe : null,
      yc: { lichSuHoi: baiSai ? [] : lichSuHoi(), boiCanh: b.boiCanh || {}, baiSai: baiSai || null },
      trangThai: 'dang-hoi', traLoi: null, nguoiTraLoi: null
    };
    S.tin.push(t);
    return t;
  }

  /**
   * Gửi câu hỏi. o: { hoiKy: true (nút "Hỏi kỹ"), chiDinh: "gemini"|"claude" (nút chọn), mucId hoặc cauHoiId (đang xem mục nào) }.
   * Trả { id } của câu vừa gửi, hoặc { phien } khi là lệnh đổi người phụ trách. Câu trả lời tới sau, qua sự kiện 'doi'.
   */
  function hoi(chu, o) {
    o = o || {};
    if (!DL().daTai()) throw new Error('Chưa tải xong dữ liệu, chờ một chút rồi hỏi lại.');
    var l = docLenh(chu);
    if (l.phien) { datPhien(l.phien); return { phien: l.phien }; }
    if (!l.noiDung) throw new Error('Chưa có câu hỏi.');
    if (dangChan(DL().cauDangLam())) throw new Error('Câu hỏi trước chưa trả lời xong. Chờ một chút hoặc bỏ qua câu đó.');
    var t = themTin(l.noiDung, chonNguoi(l, o), chonBoiCanh(o), null);
    gui(t);
    return { id: t.id };
  }

  /**
   * Có dùng được "Chưa hiểu vì sao sai" cho câu vừa chấm không. maCau: mã câu mà tab đang hiện kết quả (cauDangLam().ma lấy lúc câu hiện ra).
   * Chỉ nhớ một câu vừa xong cho mọi tab, nên tab phải truyền maCau để không hỏi nhầm câu của tab khác; không khớp (kể cả null) thì false.
   */
  function coTheHoiViSaoSai(maCau) {
    var v = DL().daTai() ? GH().vuaXong() : null;
    return !!(v && v.coTheHoiViSaoSai && (maCau === undefined || maCau === v.ma));
  }

  /** "Chưa hiểu vì sao sai" (SPEC 6.3): tính một lần bàn. Đã hỏi cho câu này rồi thì trả lại đúng câu hỏi cũ. maCau như trên. Trả { id }. */
  function hoiViSaoSai(maCau) {
    if (!coTheHoiViSaoSai(maCau)) throw new Error('Chỉ dùng cho câu tự luận vừa chấm xong và chưa đạt trọn điểm.');
    var v = GH().vuaXong();
    var cu = S.tin.filter(function (t) { return t.viSaoSai && t.maVuaXong === v.ma && ['loi', 'bo', 'de-sau'].indexOf(t.trangThai) < 0; })[0];
    if (cu) return { id: cu.id };
    var t = themTin('Vì sao câu trả lời của mình chưa đúng?', 'ca-hai',
      { maCau: null, monId: v.monId, mucId: v.mucId, cauHoiId: v.cauHoiId, boiCanh: v.boiCanh }, { traLoi: v.traLoi, cham: v.cham });
    t.maVuaXong = v.ma;
    gui(t);
    return { id: t.id };
  }

  /** Lần bàn lại của câu này đang chạy, hoặc đã có bản hai bên bàn. Lần lỗi, bị bỏ hay chỉ có câu Gemini thì không tính, được bàn lại nữa. */
  function daBanLai(t) {
    return S.tin.filter(function (x) {
      return x.thayKhoId === t.dungLai.id && (DANG_CHAY[x.trangThai] || x.conCho || x.banMoi || (x.trangThai === 'xong' && x.nguoiTraLoi === 'hai-ben'));
    })[0] || null;
  }

  /** Câu trả lời lấy từ kho, còn giữ nội dung đã gửi, và không đang làm dở câu nào (hỏi lúc đó sẽ hạ Vàng câu đang làm). */
  function coTheBanLai(t) {
    return !!(t.trangThai === 'xong' && t.dungLai && t.yc && !DL().cauDangLam() && !daBanLai(t));
  }

  /**
   * "Bàn lại từ đầu" (SPEC 3.4) cho câu trả lời lấy từ kho (coTheBanLai): tốn một lần bàn, hiện thành câu hỏi mới (banLaiTu là id câu cũ),
   * câu cũ giữ nguyên. Hai bên không được đưa câu trả lời cũ. Đã bàn lại rồi thì trả lại đúng lần đó. Trả { id }.
   */
  function banLai(id) {
    var cu = canTim(id);
    if (!DL().daTai()) throw new Error('Chưa tải xong dữ liệu, chờ một chút rồi bấm lại.');
    var roi = cu.dungLai && daBanLai(cu);
    if (roi) return { id: roi.id };
    if (DL().cauDangLam()) throw new Error('Đang làm dở một câu. Trả lời xong rồi hãy bàn lại.');
    if (!coTheBanLai(cu)) throw new Error('Chỉ bàn lại được câu trả lời lấy từ kho câu đã thống nhất.');
    var t = themTin(cu.hoi, 'ca-hai', { maCau: null, monId: cu.monId, mucId: cu.mucId, cauHoiId: cu.cauHoiId, boiCanh: cu.yc.boiCanh }, null);
    // Trao đổi trước câu cũ, bỏ cặp hỏi đáp đã mang đúng câu trả lời này (lần bàn đầu có thể còn trong trao đổi).
    var ls = cu.yc.lichSuHoi || [];
    t.yc.lichSuHoi = ls.filter(function (x, i) { return (i % 2 ? x : ls[i + 1] || x).noiDung !== cu.traLoi; });
    t.thayKhoId = cu.dungLai.id; t.banLaiTu = cu.id;
    gui(t);
    return { id: t.id };
  }

  function gui(t) {
    thoiHoi(t);
    t.luot++;
    ['traLoi', 'nguoiTraLoi', 'nhan', 'lyDo', 'thongBao', 'cach', 'maXacNhan', 'hetXacNhan', 'duPhong', 'banMoi', 'loiMa', 'diemLech', 'tranhLuan'].forEach(function (k) { t[k] = null; });
    t.conCho = t.daDongY = false;
    if (t.nguoi === 'ca-hai' || t.nguoi === 'claude') moBan(t, API().taoMaBan()); else hoiGemini(t);
  }

  function taoYeuCau(t) {
    var dangLam = conLam(t);
    var o = { cauHoiNguoiDung: t.hoi, lichSuHoi: t.yc.lichSuHoi, dangLamCau: dangLam, boiCanh: t.yc.boiCanh, monId: t.monId, mucId: t.mucId };
    if (dangLam) o.traLoiDaXem = S.daXem.ma === t.maCau ? S.daXem.ds : [];
    return o;
  }

  /* ===================== Gemini trả lời ===================== */

  function hoiGemini(t) {
    t.trangThai = 'dang-hoi';
    var yc = taoYeuCau(t);
    if (t.nguoi === 'gemini') yc.chiDinh = 'gemini';
    goiGemini(t, yc);
  }

  function goiGemini(t, yc) {
    var luot = t.luot;
    doi();
    API().hoiGemini(yc).then(function (kq) { if (conHan(t, luot)) nhanGemini(t, kq); },
      function (e) {
        if (!conHan(t, luot)) return;
        // Câu trả lời giữ chờ xác nhận đã hết hạn 10 phút: hỏi lại từ đầu (câu lúc này đã làm xong).
        if (yc.maXacNhan && e.ma === 'HET_HAN') return hoiGemini(t);
        baoLoi(t, e.ma, e.thongBao || e.message);
      });
  }

  function nhanGemini(t, kq) {
    if (kq.canXacNhan) {
      t.maXacNhan = kq.maXacNhan; t.hetXacNhan = Date.now() + HAN_XAC_NHAN;
      return canXacNhan(t, 'ma-xac-nhan', kq);
    }
    // Câu khó hoặc mới: để hai bên bàn, giữ câu của Gemini phòng khi không bàn được.
    if (t.nguoi === 'tu-chon' && (kq.canBan === 'kho' || kq.canBan === 'moi')) {
      t.duPhong = { traLoi: kq.traLoi, nguoiTraLoi: 'gemini' };
      return moBan(t, API().taoMaBan());
    }
    hien(t, { traLoi: kq.traLoi, nguoiTraLoi: kq.nguoiTraLoi || 'gemini' });
  }

  /* ===================== Lần bàn ===================== */

  function nhoConLai(k) { conLai = k; conLaiLuc = Date.now(); }

  function thoiHoi(t) { clearTimeout(hen[t.id]); delete hen[t.id]; }
  function henHoi(t) {
    var luot = t.luot;
    thoiHoi(t);
    hen[t.id] = setTimeout(function () { if (conHan(t, luot)) hoiTienDo(t, luot); }, NHIP);
  }
  /** Lỗi mà máy chủ có thể vẫn đang làm: đứt mạng, hết giờ chờ, trang lỗi của Google. */
  function khongRo(e) { return e.ma === 'MAT_KET_NOI' || e.ma === 'LOI_MAY_CHU'; }
  /** Còn chờ kết quả lần bàn: chưa có câu trả lời, hoặc đã có câu Gemini mà Claude vẫn có thể xong. */
  function conTheoDoi(t) { return t.trangThai === 'dang-ban' || (t.conCho && (t.trangThai === 'xong' || t.trangThai === 'cho-xac-nhan')); }

  function moBan(t, maBan) {
    t.maBan = maBan; t.moLuc = Date.now(); t.hetCho = t.moLuc + HAN_CHO; t.daGuiLai = false;
    guiMoBan(t);
  }

  /** Gửi lại cùng maBan an toàn: máy chủ không mở lần mới, không trừ thêm lượt. */
  function guiMoBan(t) {
    var luot = t.luot, maBan = t.maBan, yc = taoYeuCau(t);
    yc.loai = 'hoi'; yc.maBan = maBan;
    if (t.nguoi === 'claude') yc.chiDinh = 'claude';
    if (t.yc.baiSai) yc.baiSai = t.yc.baiSai;
    if (t.thayKhoId) { yc.banLai = true; yc.thayKhoId = t.thayKhoId; }
    t.trangThai = 'dang-ban';
    dangMo[t.id] = maBan;
    doi();
    henHoi(t);
    function xong() { if (dangMo[t.id] === maBan) delete dangMo[t.id]; }
    API().moBan(yc).then(function (kq) {
      xong();
      if (conHan(t, luot)) nhanBan(t, kq);
    }, function (e) {
      xong();
      if (!conHan(t, luot) || !conTheoDoi(t) || khongRo(e)) return;   // không rõ thì cứ hỏi tiến độ bằng mã cũ
      hongBan(t, e.ma, e.thongBao || e.message);
    });
  }

  function hoiTienDo(t, luot) {
    if (!conTheoDoi(t)) return;
    API().xemBan(t.maBan, !!t.daDongY).then(function (kq) {
      if (conHan(t, luot)) nhanBan(t, kq);
    }, function (e) {
      if (!conHan(t, luot) || !conTheoDoi(t)) return;
      if (e.ma === 'HET_HAN' && !dangMo[t.id]) {
        // Máy chủ chưa nhận: gửi lại đúng mã cũ một lần. Quá hạn phiếu thì không, vì sẽ thành lần bàn mới.
        if (!t.daGuiLai && t.trangThai === 'dang-ban' && Date.now() - t.moLuc < HAN_PHIEU) { t.daGuiLai = true; return guiMoBan(t); }
        return hongBan(t, 'HET_HAN', 'Không còn thông tin của lần bàn này.');
      }
      if (e.ma !== 'HET_HAN' && !khongRo(e)) return hongBan(t, e.ma, e.thongBao || e.message);
      tiepHoi(t);
    });
  }

  function tiepHoi(t) {
    if (Date.now() > t.hetCho) return hongBan(t, 'het-han', 'Chờ quá lâu mà chưa có kết quả.');
    henHoi(t);
  }

  function nhanBan(t, kq) {
    if (kq.conLai) nhoConLai(kq.conLai);
    if (!conTheoDoi(t)) return;
    if (kq.canXacNhan && kq.chuaMo) {
      // Đã có câu Gemini không lộ đáp án thì đưa câu đó, không bắt người học chọn Đỏ chỉ để bàn thêm.
      return t.duPhong ? hongBan(t, kq.lyDo, 'Chưa để hai bên bàn, vì câu trả lời có thể lộ đáp án.') : canXacNhan(t, 'mo-ban', kq);
    }

    var luot = t.luot;
    var daCo = t.trangThai === 'xong';   // đang hiện câu Gemini chưa được phản biện
    t.conCho = !!kq.conCho;
    if (kq.canXacNhan) {
      if (!daCo) { if (t.trangThai !== 'cho-xac-nhan') canXacNhan(t, 'xem-ban', kq); }
      else if (!kq.conCho) { t.banMoi = { canXacNhan: true, thongBao: kq.thongBao }; doi(); }
    } else if (kq.ketQua) {
      var k = Object.assign({ lyDo: kq.lyDo, thongBao: kq.thongBao }, kq.ketQua);
      if (!daCo) hien(t, k);
      else if (k.nhan !== 'chua-phan-bien') { t.banMoi = k; doi(); }
      else if (!kq.conCho) { t.lyDo = k.lyDo; t.thongBao = k.thongBao; doi(); }
    } else if (kq.trangThai === 'loi') {
      return hongBan(t, kq.lyDo || 'LOI_BAN', kq.thongBao || 'Lần bàn bị lỗi.');
    } else if (t.lyDo !== kq.lyDo) {
      t.lyDo = kq.lyDo; t.thongBao = kq.thongBao; doi();
    }
    if (t.luot === luot && conTheoDoi(t)) tiepHoi(t);
  }

  /** Không bàn được: còn câu Gemini đã qua kiểm tra lộ thì đưa kèm nhãn, không thì để người dùng chọn. */
  function hongBan(t, ma, thongBao) {
    thoiHoi(t);
    t.conCho = false;
    if (t.trangThai === 'xong' || t.trangThai === 'cho-xac-nhan') return doi();
    if (t.duPhong) return hien(t, Object.assign({ nhan: 'chua-phan-bien', lyDo: ma, thongBao: thongBao }, t.duPhong));
    baoLoi(t, ma, thongBao);
  }

  /* ===================== Hiện câu trả lời, màu ===================== */

  function hien(t, k) {
    ['traLoi', 'nguoiTraLoi', 'thongNhat', 'diemLech', 'tranhLuan', 'nhan', 'dungLai', 'lyDo', 'thongBao'].forEach(function (f) { t[f] = k[f] === undefined ? null : k[f]; });
    t.trangThai = 'xong';
    t.traLoiLuc = Date.now();
    t.cach = t.maXacNhan = t.banMoi = t.duPhong = null;
    if (conLam(t)) {
      if (S.daXem.ma !== t.maCau) S.daXem = { ma: t.maCau, ds: [] };
      S.daXem.ds.push(t.traLoi);
      luu();
      GH().haVang(t.maCau);
    }
    if (!t.conCho) { thoiHoi(t); if (!t.dungLai) t.yc = null; }   // câu từ kho: giữ nội dung đã gửi để bàn lại được
    doi();
  }

  /** Câu trả lời sẽ lộ đáp án. Câu đã làm xong thì lấy luôn, không cần hỏi. */
  function canXacNhan(t, cach, kq) {
    t.cach = cach; t.lyDo = kq.lyDo || 'lo-dap-an'; t.thongBao = kq.thongBao;
    if (!t.conCho) thoiHoi(t);
    t.trangThai = 'cho-xac-nhan';
    if (!conLam(t)) return layTraLoi(t);
    doi();
  }

  /** Lấy câu trả lời đã giữ lại. Chỉ gọi khi câu đã làm xong hoặc đã nhận Đỏ. */
  function layTraLoi(t) {
    var cach = t.cach;
    if (cach === 'xem-ban' && t.daDongY) return baoLoi(t, 'LOI_MAY_CHU', 'Máy chủ chưa mở được câu trả lời này.');
    thoiHoi(t);
    t.luot++; t.conCho = false; t.lyDo = t.thongBao = null;
    if (cach === 'mo-ban') return moBan(t, API().taoMaBan());
    if (cach === 'ma-xac-nhan') {
      t.trangThai = 'dang-lay';
      return Date.now() < t.hetXacNhan ? goiGemini(t, { maXacNhan: t.maXacNhan }) : hoiGemini(t);
    }
    t.daDongY = true;
    t.hetCho = Math.max(t.hetCho, Date.now() + 60 * 1000);   // kết quả đã có sẵn, chỉ phòng đứt mạng
    t.trangThai = 'dang-ban';
    doi();
    hoiTienDo(t, t.luot);
  }

  /**
   * Đồng ý nhận Đỏ để xem ngay: ghi Đỏ và đóng câu như nút "Xem đáp án", rồi lấy câu trả lời.
   * traLoiDangGo: phần bài làm đang gõ dở (nếu có). Promise { ketQua } — ketQua giống xemDapAn, null nếu không ghi Đỏ
   * (câu đã làm xong, hoặc đang chờ chấm thì chuyển sang xem sau).
   */
  function dongYDo(id, traLoiDangGo) {
    var t;
    try { t = canTim(id); } catch (e) { return Promise.reject(e); }
    if (t.trangThai !== 'cho-xac-nhan' || khoaDo[id]) return Promise.resolve({ ketQua: null });
    if (!conLam(t)) { layTraLoi(t); return Promise.resolve({ ketQua: null }); }
    if (DL().cauDangLam().dangCham) { xemSau(id); return Promise.resolve({ ketQua: null }); }
    khoaDo[id] = true;
    return GH().nhanDo(t.maCau, traLoiDangGo).then(function (kq) {
      delete khoaDo[id];
      if (tim(id) === t && t.trangThai === 'cho-xac-nhan') layTraLoi(t);
      return { ketQua: kq };
    }, function (e) { delete khoaDo[id]; throw e; });
  }

  /** Giữ câu hỏi lại, trả lời bài xong thì tự hiện. Không đổi màu. */
  function xemSau(id) {
    var t = canTim(id);
    if (t.trangThai !== 'cho-xac-nhan') return;
    thoiHoi(t);
    t.conCho = false;
    t.trangThai = 'cho-lam-xong';
    doi();
    nhaCauGiu();
  }

  function nhaCauGiu() {
    if (!DL().daTai()) return;
    S.tin.filter(function (t) { return t.trangThai === 'cho-lam-xong' && !conLam(t); }).forEach(layTraLoi);
  }

  /** Mở bản hai bên đã bàn xong muộn, khi đang xem câu Gemini chưa được phản biện (coBanMoi). */
  function xemBanMoi(id) {
    var t = canTim(id), b = t.banMoi;
    if (!b) return;
    if (!b.canXacNhan) return hien(t, b);
    t.banMoi = null;
    canXacNhan(t, 'xem-ban', b);
  }

  /* ===================== Lỗi và lựa chọn tiếp ===================== */

  function baoLoi(t, ma, thongBao) {
    thoiHoi(t);
    t.trangThai = 'loi'; t.conCho = false; t.loiMa = ma || 'LOI'; t.thongBao = thongBao || 'Chưa trả lời được.';
    doi();
  }

  /** Không tự đổi người (SPEC 6.2): chỉ đưa lựa chọn. */
  function luaChon(t) {
    if (t.trangThai !== 'loi' && t.trangThai !== 'de-sau') return [];
    var hetLuot = t.loiMa === 'het-gioi-han';
    var ds = hetLuot ? [] : ['thu-lai'];
    if (!t.viSaoSai) ds.push(t.nguoi === 'claude' || t.nguoi === 'ca-hai' ? 'gemini' : 'claude');
    ds.push('gui-thu');
    if (t.trangThai === 'loi') ds.push('de-sau');
    return ds;
  }

  /** lua: một giá trị trong luaChon của câu hỏi: "thu-lai"·"gemini"·"claude"·"gui-thu"·"de-sau". */
  function chonTiep(id, lua) {
    var t = canTim(id);
    if (luaChon(t).indexOf(lua) < 0) throw new Error('Lựa chọn này không dùng được lúc này.');
    if (lua === 'de-sau') { t.trangThai = 'de-sau'; return doi(); }
    if (lua === 'gui-thu') return guiThuTuTin(t);
    var c = DL().cauDangLam();
    if (c && c.ma === t.maCau && dangChan(c)) throw new Error('Câu hỏi trước chưa trả lời xong. Chờ một chút hoặc bỏ qua câu đó.');
    if (lua !== 'thu-lai') t.nguoi = lua;
    gui(t);
  }

  /** Bỏ câu hỏi đang chờ hoặc đang cảnh báo. Câu trả lời tới sau không hiện và không đổi màu. */
  function boQua(id) {
    var t = canTim(id);
    if (['xong', 'da-gui-thu', 'bo'].indexOf(t.trangThai) >= 0) return;
    thoiHoi(t);
    t.luot++; t.conCho = false; t.trangThai = 'bo'; t.yc = t.duPhong = null;
    doi();
  }

  function cuocMoi() {
    S.tin.forEach(thoiHoi);
    // Đang làm câu thì vẫn nhớ các câu trả lời đã xem trong câu đó, để xét lộ cộng dồn.
    var c = DL().daTai() ? GH().cauDangLam() : null, daXem = S.daXem;
    S = moi();
    if (c && daXem.ma === c.ma) S.daXem = daXem;
    doi();
  }

  /** Đăng xuất mã (api.js gọi). */
  function xoaHet() {
    S.tin.forEach(thoiHoi);
    Object.keys(ban).forEach(function (k) { boBan(ban[k]); });
    S = moi(); hopThu = null; conLai = null;
    phat('doi'); phat('thu');
  }

  /* ===================== Hộp thư Claude (SPEC 3.2) ===================== */

  function guiThu(o) {
    return API().guiClaude({ monId: o.monId, mucId: o.mucId, cauHoi: o.hoi,
      boiCanh: { cauDangXem: o.boiCanh || {}, cauHoiId: o.cauHoiId || null, traoDoi: o.lichSuHoi } });
  }

  function guiThuTuTin(t) {
    var luot = ++t.luot;
    t.cach = null;
    t.trangThai = 'dang-lay';
    doi();
    guiThu({ monId: t.monId, mucId: t.mucId, cauHoiId: t.cauHoiId, hoi: t.hoi, boiCanh: t.yc.boiCanh, lichSuHoi: t.yc.lichSuHoi }).then(function (k) {
      if (!conHan(t, luot)) return;
      t.trangThai = 'da-gui-thu'; t.thuId = k.id; t.thongBao = null; t.yc = null;
      doi();
    }, function (e) { if (conHan(t, luot)) baoLoi(t, e.ma, e.thongBao || e.message); });
  }

  /** Nút "Gửi Claude": gửi thẳng một thư kèm trao đổi gần nhất. o: { mucId, cauHoiId } như hoi(). Promise { id }. */
  function guiClaude(chu, o) {
    var noiDung = String(chu || '').trim();
    if (!noiDung) return Promise.reject(new Error('Chưa có câu hỏi.'));
    if (!DL().daTai()) return Promise.reject(new Error('Chưa tải xong dữ liệu, chờ một chút rồi gửi lại.'));
    var b = chonBoiCanh(o || {});
    return guiThu({ monId: b.monId, mucId: b.mucId, cauHoiId: b.cauHoiId, hoi: noiDung, boiCanh: b.boiCanh, lichSuHoi: lichSuHoi() });
  }

  function taiThu() {
    return API().docHopThu(false).then(function (k) {
      hopThu = (k.thu || []).slice().reverse();
      phat('thu');
      return thu();
    });
  }

  /** Thư về đúng mục hoặc câu đang làm: ẩn nội dung đến khi trả lời xong. */
  function thuBiAn(x, c) {
    var cauId = x.boiCanh && x.boiCanh.cauHoiId;
    return !!(c && ((x.mucId && x.mucId === c.mucId) || (cauId && cauId === c.cauHoiId)));
  }

  /** Danh sách thư, mới nhất trước; null khi chưa taiThu(). biAn: có trả lời nhưng đang ẩn vì đang làm đúng mục đó. */
  function thu() {
    var c = DL().cauDangLam();
    return hopThu && hopThu.map(function (x) {
      var an = thuBiAn(x, c);
      return { id: x.id, loai: x.loai, monId: x.monId, mucId: x.mucId, cauHoi: x.cauHoi, taoLuc: x.taoLuc, traLoiLuc: x.traLoiLuc,
        daTraLoi: x.trangThai === 'da-tra-loi', daXem: !!x.daXem, biAn: an, traLoi: an ? null : x.traLoi, ketQuaCham: an ? null : x.ketQuaCham };
    });
  }
  function soThuMoi() { return (hopThu || []).filter(function (x) { return x.trangThai === 'da-tra-loi' && !x.daXem; }).length; }

  function danhDauDaXem(id) {
    var x = (hopThu || []).filter(function (y) { return y.id === id; })[0];
    if (!x) return Promise.reject(new Error('Không có thư này.'));
    if (thuBiAn(x, DL().cauDangLam())) return Promise.reject(new Error('Thư về câu đang làm, trả lời xong mới xem được.'));
    if (x.daXem) return Promise.resolve();
    return API().danhDauDaXem(id).then(function () { x.daXem = true; phat('thu'); });
  }

  /* ===================== Hai bên bàn chấm sau mỗi lượt (SPEC 6.3, T38) ===================== */

  var NHIP_CHAM = 10000;                  // hỏi tiến độ lần bàn chấm
  var NHIP_CHAM_CHAM = 60 * 1000;         // khi mất mạng hoặc chưa ghi được kết quả
  var HAN_GUI_CHAM = 5.5 * 3600 * 1000;   // quá mức này máy chủ đã quên lần bàn hỏng: không gửi lại, vì có thể trừ lượt lần hai
  var GUI_TOI_DA = 3;
  var HAN_CON_LAI = 30 * 60 * 1000;       // số lượt còn lại cũ hơn mức này thì coi như chưa biết

  var batCham = false;
  var ban = {};   // maBan → { maBan, moLuc, soGui, dangMo, ketQua, dangAp }: các lần bàn chấm đang theo dõi

  /** Giao diện gọi một lần khi đã có chỗ xem kết quả và chọn điểm. Chưa gọi thì câu cần chấm lại gửi thư như trước. */
  function batChamLai() {
    if (batCham) return;
    batCham = true;
    GH().datBanCham(function () {
      return conLai && Date.now() - conLaiLuc < HAN_CON_LAI ? Math.min(conLai.namGio, conLai.bayNgay) : undefined;
    });
    duyetBanCham();
  }

  function conBan(b) { return ban[b.maBan] === b; }
  function boBan(b) { clearTimeout(b.hen); if (conBan(b)) delete ban[b.maBan]; }
  function henBan(b, sau) {
    clearTimeout(b.hen);
    b.hen = setTimeout(function () { if (conBan(b)) tiepBanCham(b); }, sau || NHIP_CHAM);
  }
  function tiepBanCham(b) { if (b.ketQua) apBanCham(b); else xemBanCham(b); }

  /** Dữ liệu vừa đổi hoặc vừa rời một câu: theo dõi lần bàn mới (kể cả mở từ máy khác), thử áp kết quả đang giữ. */
  function duyetBanCham() {
    if (!batCham || !DL().daTai() || !API().coMaBiMat()) return;
    var con = {};
    GH().cacBanCho().forEach(function (o) {
      con[o.maBan] = true;
      var b = ban[o.maBan];
      if (b) { if (b.ketQua) apBanCham(b); return; }
      xemBanCham(ban[o.maBan] = { maBan: o.maBan, moLuc: o.moLuc, soGui: 0 });
    });
    Object.keys(ban).forEach(function (k) { if (!con[k]) boBan(ban[k]); });
  }

  /** Luôn hỏi trước: máy chủ chưa có lần bàn này thì mới gửi đề. */
  function xemBanCham(b) {
    API().xemBan(b.maBan, false, 'cham').then(function (kq) { if (conBan(b)) nhanBanCham(b, kq); }, function (e) {
      if (!conBan(b) || b.ketQua) return;
      if (e.ma !== 'HET_HAN') return henBan(b, NHIP_CHAM_CHAM);
      if (b.dangMo) return henBan(b);
      if (b.soGui >= GUI_TOI_DA || Date.now() - b.moLuc > HAN_GUI_CHAM) return xongBanCham(b, {});
      guiBanCham(b);
    });
  }

  function guiBanCham(b) {
    var yc = GH().deCham(b.maBan);
    if (!yc) return boBan(b);
    b.soGui++; b.dangMo = true;
    henBan(b);
    API().moBan(yc).then(function (kq) {
      b.dangMo = false;
      if (conBan(b)) nhanBanCham(b, kq);
    }, function (e) {
      b.dangMo = false;
      // Không rõ máy chủ đã nhận chưa thì hỏi tiến độ; sai mã thì chờ. Lỗi khác là đề không dùng được.
      if (conBan(b) && !khongRo(e) && e.ma !== 'SAI_MA') xongBanCham(b, {});
    });
  }

  function nhanBanCham(b, kq) {
    if (kq.conLai) nhoConLai(kq.conLai);
    if (b.ketQua) return;
    if (kq.trangThai !== 'xong' && kq.trangThai !== 'loi') return henBan(b);
    xongBanCham(b, docKetQuaCham(kq));
  }

  /** Đổi kết quả máy chủ thành { <mã câu>: { cach, diem, lech, claude, gemini } }. Câu không có điểm thì bỏ, lúc áp sẽ gửi thư. */
  function docKetQuaCham(kq) {
    var ra = {};
    function coDiem(x) { return !!x && x.phanTram !== null && x.phanTram !== undefined && isFinite(x.phanTram); }
    function diem(c, nguoi) {
      return { phanTram: c.phanTram, saiBanChat: !!c.saiBanChat, dung: c.dung || [], thieu: c.thieu || [], sai: c.sai || [], nhanXet: c.nhanXet || '', nguoiCham: nguoi };
    }
    (kq.dungLai || []).forEach(function (c) { if (coDiem(c)) ra[c.ma] = { cach: 'dung-lai', diem: diem(c, 'hai-ben') }; });
    ((kq.ketQua && kq.ketQua.cau) || []).forEach(function (c) {
      if (c.cach === 'lech') {
        if (coDiem(c.claude) && coDiem(c.gemini)) ra[c.ma] = { cach: 'lech', diem: null, lech: c.lech || '', claude: diem(c.claude, 'claude'), gemini: diem(c.gemini, 'gemini') };
      } else if (coDiem(c)) {
        ra[c.ma] = { cach: c.cach, diem: diem(c, c.cach === 'chi-claude' ? 'claude' : 'hai-ben'), claude: c.claude || null, gemini: c.gemini || null };
      }
    });
    return ra;
  }

  function xongBanCham(b, ketQua) { clearTimeout(b.hen); b.ketQua = ketQua; apBanCham(b); }

  /** Áp vào màu và lịch. Mục đang trong lượt làm dở thì chờ; mất mạng thì thử lại sau. */
  function apBanCham(b) {
    if (b.dangAp) return;
    b.dangAp = true;
    function xong() {
      b.dangAp = false;
      if (!conBan(b)) return;
      if (GH().cacBanCho().some(function (o) { return o.maBan === b.maBan; })) henBan(b, NHIP_CHAM_CHAM); else boBan(b);
    }
    GH().apBan(b.maBan, b.ketQua).then(xong, xong);
  }

  /* ===================== Cho giao diện đọc ===================== */

  /**
   * Trao đổi, cũ trước mới sau. Mỗi câu hỏi: { id, luc, hoi, nguoi, trangThai, traLoi, nguoiTraLoi ("gemini"·"claude"·"hai-ben"),
   *   nhan ("chua-phan-bien"·"chua-doi-chieu"·null), thongNhat, diemLech, tranhLuan, dungLai, lyDo, thongBao, luaChon,
   *   conCho (Claude vẫn có thể xong), coBanMoi (gọi xemBanMoi), canNhanDo (xem ngay thì bị ghi Đỏ; false thì dongYDo chỉ mở ra xem),
   *   coTheBanLai (hiện nút "Bàn lại từ đầu", gọi banLai), banLaiTu (id câu cũ, khi câu này là lần bàn lại),
   *   tieuDe, monId, mucId, trongCauDangLam, viSaoSai, thuId }.
   */
  function tin() {
    var c = DL().cauDangLam();
    return S.tin.map(function (t) {
      var trong = !!(c && c.ma === t.maCau);
      return {
        id: t.id, luc: t.luc, hoi: t.hoi, nguoi: t.nguoi, trangThai: t.trangThai, traLoi: t.traLoi || null, nguoiTraLoi: t.nguoiTraLoi || null,
        nhan: t.nhan || null, thongNhat: t.thongNhat === undefined ? null : t.thongNhat, diemLech: t.diemLech || [], tranhLuan: t.tranhLuan || null,
        dungLai: t.dungLai || null, lyDo: t.lyDo || t.loiMa || null, thongBao: t.thongBao || '', luaChon: luaChon(t),
        coTheBanLai: coTheBanLai(t), banLaiTu: t.banLaiTu || null,
        conCho: !!t.conCho, coBanMoi: !!t.banMoi, canNhanDo: t.trangThai === 'cho-xac-nhan' && trong,
        tieuDe: t.tieuDe, monId: t.monId, mucId: t.mucId, trongCauDangLam: trong, viSaoSai: !!t.viSaoSai, thuId: t.thuId || null
      };
    });
  }

  /* ===================== Tiếp tục sau khi tải lại trang ===================== */

  function tiepTuc() {
    if (daTiepTuc || !DL().daTai()) return;
    daTiepTuc = true;
    S.tin.forEach(function (t) {
      if (t.trangThai === 'dang-hoi') baoLoi(t, 'TAI_LAI', 'Trang được tải lại khi đang chờ câu trả lời.');
      else if (t.trangThai === 'dang-lay') {
        if (t.cach === 'ma-xac-nhan') layTraLoi(t); else baoLoi(t, 'TAI_LAI', 'Trang được tải lại khi đang gửi.');
      } else if (conTheoDoi(t)) hoiTienDo(t, t.luot);
    });
    nhaCauGiu();
  }

  goc.WebHocGocHoi = {
    on: on, off: off,
    tin: tin, xemTruoc: xemTruoc, hoi: hoi, boQua: boQua, chonTiep: chonTiep, cuocMoi: cuocMoi,
    dongYDo: dongYDo, xemSau: xemSau, xemBanMoi: xemBanMoi, banLai: banLai,
    phien: function () { return S.phien; }, datPhien: datPhien,
    coTheHoiViSaoSai: coTheHoiViSaoSai, hoiViSaoSai: hoiViSaoSai,
    /** { namGio, bayNgay } theo lần bàn gần nhất; null khi chưa biết. */
    conLaiBan: function () { return conLai; },
    taiThu: taiThu, thu: thu, soThuMoi: soThuMoi, danhDauDaXem: danhDauDaXem, guiClaude: guiClaude,
    // Hai bên bàn chấm (T38). Danh sách đổi thì WebHocDuLieu phát 'cap-nhat'; các trường ghi ở dsChamLai trong du-lieu.js.
    batChamLai: batChamLai,
    dsChamLai: function () { return DL().daTai() ? GH().dsChamLai() : []; },
    /** ben: "claude"·"gemini". Promise; lỗi có thongBao hoặc message để hiện. */
    chonDiem: function (khoa, ma, ben) { return GH().chonDiem(khoa, ma, ben); },
    daXemChamLai: function (khoa) { return GH().daXemChamLai(khoa); },
    tenNguoi: function (ma) { return TEN[ma] || (ma === 'hai-ben' || ma === 'ca-hai' ? 'Claude và Gemini' : 'Tự chọn'); },
    _xoaHet: xoaHet
  };

  DL().on('cap-nhat', tiepTuc);
  DL().on('cap-nhat', duyetBanCham);
  DL().on('cau-dang-lam', function () {
    nhaCauGiu();
    phat('doi');
    if (hopThu) phat('thu');
    duyetBanCham();
  });
  tiepTuc();
})(window);
