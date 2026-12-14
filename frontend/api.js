/**
 * Web học — Hàm gọi máy chủ (SPEC.md mục 5). Claude giữ file này.
 * Giao diện (Gemini) chỉ GỌI các hàm trong WebHocAPI, không sửa, không gọi máy chủ theo cách khác.
 *
 * Mọi hàm trả Promise. Lỗi ném ra là WebHocLoi { ma, thongBao, kem }:
 *   SAI_MA · XUNG_DOT · HET_LUOT · LOI_GEMINI · KHONG_KHOA · MAT_KET_NOI · CHUA_CAU_HINH · ...
 */
(function (goc) {
  'use strict';

  var KHOA_MA = 'webhoc.maBiMat';
  var KHOA_CHO_GUI = 'webhoc.choGui';
  var KHOA_BAN_TAM = 'webhoc.banTam';
  var KHOA_GOC_HOI = 'webhoc.gocHoi';

  /* ===================== Lưu trong trình duyệt (an toàn khi bị chặn) ===================== */

  function doc(khoa) {
    try { var v = localStorage.getItem(khoa); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function ghi(khoa, giaTri) {
    try { localStorage.setItem(khoa, JSON.stringify(giaTri)); return true; } catch (e) { return false; }
  }
  function xoa(khoa) {
    try { localStorage.removeItem(khoa); } catch (e) { /* bỏ qua */ }
  }

  /* ===================== Lỗi ===================== */

  function WebHocLoi(ma, thongBao, kem) {
    this.name = 'WebHocLoi';
    this.ma = ma;
    this.thongBao = thongBao || ma;
    this.message = this.thongBao;
    this.kem = kem;
  }
  WebHocLoi.prototype = Object.create(Error.prototype);

  /* ===================== Mã bí mật ===================== */

  function coMaBiMat() { return !!doc(KHOA_MA); }
  function datMaBiMat(ma) { ghi(KHOA_MA, String(ma || '').trim()); }
  /** Đăng xuất mã: xóa luôn trao đổi Góc hỏi đã lưu trên trình duyệt (SPEC 6.2). */
  function xoaMaBiMat() {
    xoa(KHOA_MA); xoa(KHOA_GOC_HOI);
    if (goc.WebHocGocHoi) goc.WebHocGocHoi._xoaHet();
  }

  /* ===================== Gọi máy chủ ===================== */

  /** cho: số mili giây chờ tối đa, không bắt buộc (mặc định thoiGianCho trong config.js). */
  function goi(lenh, duLieu, cho) {
    var cauHinh = goc.WEBHOC_CONFIG || {};
    if (!cauHinh.mayChu) return Promise.reject(new WebHocLoi('CHUA_CAU_HINH', 'Chưa có link máy chủ trong config.js.'));
    var ma = doc(KHOA_MA);
    if (!ma) return Promise.reject(new WebHocLoi('SAI_MA', 'Chưa nhập mã bí mật.'));

    var huy = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var hen = huy ? setTimeout(function () { huy.abort(); }, cho || cauHinh.thoiGianCho || 120000) : null;

    // Gửi text/plain (mặc định khi body là chuỗi) để trình duyệt không cần hỏi trước (CORS).
    return fetch(cauHinh.mayChu, {
      method: 'POST',
      body: JSON.stringify({ maBiMat: ma, lenh: lenh, duLieu: duLieu || {} }),
      redirect: 'follow',
      signal: huy ? huy.signal : undefined
    }).then(function (r) {
      return r.text();
    }).then(function (vanBan) {
      if (hen) clearTimeout(hen);
      var kq;
      try { kq = JSON.parse(vanBan); } catch (e) { throw new WebHocLoi('LOI_MAY_CHU', 'Máy chủ trả về không đúng dạng.'); }
      if (!kq.ok) throw new WebHocLoi(kq.loi, kq.thongBao, kq.kem);
      return kq.ketQua;
    }, function (loi) {
      if (hen) clearTimeout(hen);
      if (loi instanceof WebHocLoi) throw loi;
      throw new WebHocLoi('MAT_KET_NOI', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
    });
  }

  /* ===================== Bản tạm trong lúc học ===================== */

  /** Lưu trạng thái lượt đang làm sau MỖI câu, để lỡ đóng tab không mất. */
  function luuBanTam(trangThaiLuot) { return ghi(KHOA_BAN_TAM, { luc: Date.now(), luot: trangThaiLuot }); }
  function docBanTam() { var b = doc(KHOA_BAN_TAM); return b ? b.luot : null; }
  function xoaBanTam() { xoa(KHOA_BAN_TAM); }

  /** Trao đổi Góc hỏi (SPEC 6.2 điểm 6): chỉ goc-hoi.js dùng. Trả false khi trình duyệt hết chỗ. */
  function luuGocHoi(o) { return ghi(KHOA_GOC_HOI, o); }
  function docGocHoi() { return doc(KHOA_GOC_HOI); }
  function xoaGocHoi() { xoa(KHOA_GOC_HOI); }

  /* ===================== Thao tác ghi ===================== */

  var ThaoTac = {
    set: function (duongDan, duLieu) { return { loai: 'set', duongDan: duongDan, duLieu: duLieu }; },
    update: function (duongDan, duLieu, vGoc) { return { loai: 'update', duongDan: duongDan, duLieu: duLieu, vGoc: vGoc || 0 }; },
    merge: function (duongDan, duLieu) { return { loai: 'merge', duongDan: duongDan, duLieu: duLieu }; },
    xoa: function (duongDan) { return { loai: 'xoa', duongDan: duongDan }; }
  };

  function saoChep(o) { return JSON.parse(JSON.stringify(o)); }
  function boTruongNoi(o) { var c = saoChep(o); delete c._v; delete c.id; return c; }

  /** Áp thao tác lên bản sao dữ liệu ở trình duyệt (giống máy chủ) để tính lịch [Ôn] trước khi gửi. */
  function apCucBo(duLieu, thaoTac) {
    var d = saoChep(duLieu);
    thaoTac.forEach(function (tt) {
      if (tt.duongDan === 'cauHinh') { d.cauHinh = Object.assign({}, tt.loai === 'set' ? {} : d.cauHinh, tt.duLieu); return; }
      var i = tt.duongDan.indexOf('/');
      var loai = tt.duongDan.slice(0, i), id = tt.duongDan.slice(i + 1);
      if (!d[loai]) d[loai] = {};
      if (tt.loai === 'xoa') { delete d[loai][id]; return; }
      d[loai][id] = Object.assign({}, tt.loai === 'set' ? {} : d[loai][id], tt.duLieu);
    });
    return d;
  }

  /**
   * Gửi một lượt lên máy chủ an toàn:
   * 1. Cất lượt vào hàng chờ trong trình duyệt.
   * 2. Gửi. Chỉ khi máy chủ trả ok mới xóa khỏi hàng chờ.
   * duLieu: dữ liệu hiện có (để tính lịch [Ôn]). thaoTac: mảng ThaoTac.
   * khongCho: bỏ hàng chờ, dùng khi áp kết quả bàn chấm (tính lại được), để không ghi đè lượt học đang chờ gửi.
   */
  function luuLuot(duLieu, thaoTac, khongCho) {
    var ThuatToan = goc.ThuatToan;
    var sau = apCucBo(duLieu, thaoTac);
    var goi_ = {
      banSuaGoc: duLieu.banSua,
      thaoTac: thaoTac,
      lichMongMuon: ThuatToan ? ThuatToan.tinhLichMongMuon(sau) : undefined
    };
    if (khongCho) return goi('luuLuot', goi_);
    ghi(KHOA_CHO_GUI, goi_);
    return goi('luuLuot', goi_).then(function (kq) {
      xoa(KHOA_CHO_GUI);
      return kq;
    });
  }

  /** Còn lượt chưa gửi được không (gọi khi mở web). */
  function coLuotChoGui() { return !!doc(KHOA_CHO_GUI); }

  /** Gửi lại lượt đang chờ. Lỗi thì giữ nguyên hàng chờ. */
  function guiLaiLuotCho() {
    var goi_ = doc(KHOA_CHO_GUI);
    if (!goi_) return Promise.resolve(null);
    return goi('luuLuot', goi_).then(function (kq) { xoa(KHOA_CHO_GUI); return kq; });
  }

  /** Bỏ lượt đang chờ — chỉ gọi sau khi người dùng xác nhận trên giao diện. */
  function boLuotCho() { xoa(KHOA_CHO_GUI); }

  /**
   * Gói kết quả một lượt Học hoặc Ôn thành thao tác ghi.
   * kq = {
   *   cacMuc:   [{ id, muc, laMoi }]   // muc sau ThuatToan.capNhatSauLuot / taoMucTuCauHoc
   *   cacLoi:   [loi]                  // bản ghi sổ lỗi mới (từ capNhatSauLuot)
   *   capNhatLoi: [{ id, loi, vGoc }]  // gộp lần sai / đóng lỗi đang mở (4.10)
   *   cacCauHoi:[{ id, cauHoi }]       // câu Học đã cập nhật (lanLam, daHoc, mucId...)
   *   monId
   * }
   * Tự cộng thống kê ngày và cập nhật hệ số môn.
   */
  function taoThaoTacLuot(duLieu, kq) {
    var ThuatToan = goc.ThuatToan;
    var t = ThuatToan.bayGio().ngay;
    var tt = [];
    var dem = { luot: 0, xanh: 0, vang: 0, do: 0 };

    (kq.cacMuc || []).forEach(function (x) {
      var cu = duLieu.muc[x.id];
      tt.push(x.laMoi || !cu ? ThaoTac.set('muc/' + x.id, boTruongNoi(x.muc))
        : ThaoTac.update('muc/' + x.id, boTruongNoi(x.muc), cu._v || 0));
      var l = (x.muc.lichSu || [])[x.muc.lichSu.length - 1];
      if (l && l.ngay === t) { dem.luot++; dem[l.mau] = (dem[l.mau] || 0) + 1; }
    });

    (kq.cacLoi || []).forEach(function (loi) {
      var id = loi.id || (loi.monId || 'mon') + '-loi-' + Math.random().toString(36).slice(2, 10);
      tt.push(ThaoTac.set('soLoi/' + id, boTruongNoi(loi)));
    });

    // Sổ lỗi 4.10: gộp lần sai vào lỗi đang mở, hoặc đóng lỗi khi mục Xanh.
    (kq.capNhatLoi || []).forEach(function (x) {
      tt.push(ThaoTac.update('soLoi/' + x.id, boTruongNoi(x.loi), x.vGoc || 0));
    });

    (kq.cacCauHoi || []).forEach(function (x) {
      var cu = duLieu.cauHoi[x.id];
      tt.push(cu ? ThaoTac.update('cauHoi/' + x.id, boTruongNoi(x.cauHoi), cu._v || 0)
        : ThaoTac.set('cauHoi/' + x.id, boTruongNoi(x.cauHoi)));
    });

    if (dem.luot) {
      var ngay = (duLieu.ngay || {})[t] || { ngay: t, luot: 0, xanh: 0, vang: 0, do: 0 };
      tt.push(ThaoTac.merge('ngay/' + t, {
        ngay: t, luot: (ngay.luot || 0) + dem.luot, xanh: (ngay.xanh || 0) + dem.xanh,
        vang: (ngay.vang || 0) + dem.vang, do: (ngay.do || 0) + dem.do
      }));
    }

    if (kq.monId && duLieu.mon[kq.monId]) {
      var sau = apCucBo(duLieu, tt);
      var cacMucMon = Object.keys(sau.muc).map(function (id) { return sau.muc[id]; })
        .filter(function (m) { return m.monId === kq.monId; });
      var moi = ThuatToan.capNhatHeSoMon(duLieu.mon[kq.monId], cacMucMon, t);
      if (moi) tt.push(ThaoTac.update('mon/' + kq.monId, moi, duLieu.mon[kq.monId]._v || 0));
    }
    return tt;
  }

  /** Mã ngẫu nhiên cho một lần bàn. Gửi lại cùng mã thì máy chủ không mở lần mới, không trừ thêm lượt. */
  function taoMaBan() {
    var so = new Uint32Array(5);
    goc.crypto.getRandomValues(so);
    return 'ban-' + Array.prototype.map.call(so, function (x) { return ('0000000' + x.toString(16)).slice(-8); }).join('');
  }

  /* ===================== Danh sách lệnh ===================== */

  goc.WebHocLoi = WebHocLoi;
  goc.WebHocAPI = {
    // Mã bí mật
    coMaBiMat: coMaBiMat, datMaBiMat: datMaBiMat, xoaMaBiMat: xoaMaBiMat,

    // Kết nối, dữ liệu
    ping: function () { return goi('ping'); },
    taiDuLieu: function () { return goi('taiDuLieu'); },
    ThaoTac: ThaoTac,
    taoThaoTacLuot: taoThaoTacLuot,
    luuLuot: luuLuot,
    coLuotChoGui: coLuotChoGui, guiLaiLuotCho: guiLaiLuotCho, boLuotCho: boLuotCho,
    luuBanTam: luuBanTam, docBanTam: docBanTam, xoaBanTam: xoaBanTam,
    _apCucBo: apCucBo,
    _luuGocHoi: luuGocHoi, _docGocHoi: docGocHoi, _xoaGocHoi: xoaGocHoi,

    // Rep
    moRep: function (rep) { return goi('moRep', { rep: rep }); },
    giaHanRep: function (repId, ketThucDuKien, vGoc) { return goi('giaHanRep', { repId: repId, ketThucDuKien: ketThucDuKien, vGoc: vGoc }); },
    dongRep: function (repId, capNhat, vGoc) { return goi('dongRep', { repId: repId, capNhat: capNhat, vGoc: vGoc }); },

    // Gemini
    xinGoiY: function (o) { return goi('xinGoiY', o); },
    hoiGemini: function (o) { return goi('hoiGemini', o); },
    chamGemini: function (o) { return goi('chamGemini', o); },
    raCauGemini: function (o) { return goi('raCauGemini', o); },
    soanGiaiThich: function (o) { return goi('soanGiaiThich', o); },
    nhatKyGemini: function () { return goi('nhatKyGemini'); },

    // Claude và Gemini bàn với nhau (SPEC 6.6). Web tự đặt maBan bằng taoMaBan(), gọi moBan rồi gọi xemBan
    // cách vài giây; chưa thấy lần bàn (HET_HAN) khi moBan chưa trả lời thì chờ, không mở lại bằng mã khác.
    taoMaBan: taoMaBan,
    moBan: function (o) { return goi('moBan', o); },
    // loai "cham": máy chủ tìm cả kết quả chấm đã cất quá 6 giờ (SPEC 3.4).
    xemBan: function (maBan, dongYLo, loai) { return goi('xemBan', Object.assign({ maBan: maBan, dongYLo: !!dongYLo }, loai ? { loai: loai } : {})); },

    // Hộp thư Claude
    guiClaude: function (o) { return goi('guiClaude', o); },
    guiChamLai: function (o) { return goi('guiChamLai', o); },
    docHopThu: function (chiChuaXem) { return goi('docHopThu', { chiChuaXem: !!chiChuaXem }); },
    danhDauDaXem: function (id) { return goi('danhDauDaXem', { id: id }); },

    // Thư viện 02 Tài liệu gốc — chỉ đọc (SPEC 3.3, 5.2)
    thuVienLietKe: function (thuMucId) { return goi('thuVienLietKe', thuMucId ? { thuMucId: thuMucId } : {}); },
    thuVienDocFile: function (fileId) { return goi('thuVienDocFile', { fileId: fileId }); },

    // Khay chờ (SPEC 3.5): chỉ lớp dữ liệu dùng, giao diện gọi WebHocDuLieu.khay.
    khayDoc: function () { return goi('khayDoc'); },
    khayTachCau: function (o) { return goi('khayTachCau', o); },
    // Tải file lên và chép chữ (SPEC 3.6). File gần 15 MB qua mạng chậm mất nhiều phút nên chờ lâu hơn các lệnh khác.
    khayTaiLen: function (o) { return goi('khayTaiLen', o, 300000); },
    khayChepChu: function (o) { return goi('khayChepChu', o); },
    khayXoaTam: function (fileId) { return goi('khayXoaTam', { fileId: fileId }); },
    khayTimDapAn: function (ids) { return goi('khayTimDapAn', { ids: ids }); },
    khaySua: function (id, truong, vGoc) { return goi('khaySua', { id: id, truong: truong, vGoc: vGoc }); },
    khayBo: function (ids) { return goi('khayBo', { ids: ids }); }
  };
})(window);
