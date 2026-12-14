/**
 * Web học — Thuật toán lịch ôn (SPEC.md mục 4 và 7).
 * Claude giữ file này. Giao diện (Gemini) chỉ GỌI các hàm trong ThuatToan, không sửa.
 * Mọi ngày là chuỗi "YYYY-MM-DD", giờ là "HH:MM", theo giờ Việt Nam.
 */
(function (goc) {
  'use strict';

  var MUI_GIO = 'Asia/Ho_Chi_Minh';
  var BAC_THANG = [0, 1, 3, 7, 14, 30];
  var BAC_THANG_NEN = [0, 1, 2, 4, 4, 4];
  var PHUT_THEO_CAP = { 1: 1.5, 2: 2.5, 3: 4, 4: 5 };
  var THU_TU_MAU = { do: 0, vang: 1, xanh: 2 };

  /* ===================== Ngày giờ ===================== */

  function ngayTuChuoi(s) {
    var p = s.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }
  function chuoiTuNgay(ms) {
    return new Date(ms).toISOString().slice(0, 10);
  }
  function congNgay(s, n) {
    return chuoiTuNgay(ngayTuChuoi(s) + n * 86400000);
  }
  function soNgay(tu, den) {
    return Math.round((ngayTuChuoi(den) - ngayTuChuoi(tu)) / 86400000);
  }
  function phutTuGio(g) {
    var p = g.split(':');
    return +p[0] * 60 + +p[1];
  }
  function gioTuPhut(m) {
    var h = Math.floor(m / 60), p = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (p < 10 ? '0' : '') + p;
  }

  /** Ngày và giờ hiện tại theo giờ Việt Nam. */
  function bayGio(thoiDiem) {
    var d = thoiDiem ? new Date(thoiDiem) : new Date();
    var f = new Intl.DateTimeFormat('en-CA', {
      timeZone: MUI_GIO, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(d);
    var o = {};
    f.forEach(function (x) { o[x.type] = x.value; });
    return { ngay: o.year + '-' + o.month + '-' + o.day, gio: o.hour + ':' + o.minute };
  }

  /** Thứ theo quy ước cauHinh.lop: 1 = Thứ Hai … 7 = Chủ Nhật. */
  function thuTrongTuan(ngay) {
    var w = new Date(ngayTuChuoi(ngay)).getUTCDay();
    return w === 0 ? 7 : w;
  }

  function kep(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function lamTron2(x) { return Math.round(x * 100) / 100; }

  /* ===================== Thông tin môn ===================== */

  function soNgayDenThi(mon, t) {
    return mon && mon.ngayThi ? soNgay(t, mon.ngayThi) : null;
  }
  function laMonTracNghiem(mon) {
    return !!mon && mon.hinhThuc === 'Trắc nghiệm';
  }

  /** Đếm ngược đến giờ thi. Trả { ngay, gio, phut, daQua } hoặc null. */
  function demNguocThi(mon, thoiDiem) {
    if (!mon || !mon.ngayThi) return null;
    var hien = thoiDiem ? new Date(thoiDiem).getTime() : Date.now();
    var gioThi = mon.gioThi || '00:00';
    var thi = ngayTuChuoi(mon.ngayThi) + phutTuGio(gioThi) * 60000 - 7 * 3600000; // UTC+7
    var con = Math.floor((thi - hien) / 60000);
    if (con <= 0) return { ngay: 0, gio: 0, phut: 0, daQua: true };
    return { ngay: Math.floor(con / 1440), gio: Math.floor((con % 1440) / 60), phut: con % 60, daQua: false };
  }

  /* ===================== 4.1 Chấm màu ===================== */

  /**
   * Màu từ kết quả chấm tự luận / nhớ lại.
   * kq = { phanTram, saiBanChat, dungGoiY, xemDapAn }
   */
  function mauTuKetQua(kq) {
    if (kq.xemDapAn || kq.saiBanChat) return 'do';
    var p = Number(kq.phanTram) || 0;
    var mau = p >= 85 ? 'xanh' : p >= 50 ? 'vang' : 'do';
    if (kq.dungGoiY && mau === 'xanh') mau = 'vang';
    return mau;
  }

  /** Màu lượt trắc nghiệm. chacChan: "chac" | "khong-chac" | "doan". */
  function mauTracNghiem(dung, chacChan, kq) {
    if (kq && kq.xemDapAn) return 'do';
    if (!dung) return 'do';
    var mau = chacChan === 'chac' ? 'xanh' : 'vang';
    if (kq && kq.dungGoiY && mau === 'xanh') mau = 'vang';
    return mau;
  }

  /* ===================== 4.9 Ước lượng phút ===================== */

  function uocLuongPhut(muc) {
    var co = muc.tgTB ? muc.tgTB / 60 : PHUT_THEO_CAP[muc.cap || 1];
    return co * 1.5;
  }

  /* ===================== 4.2 – 4.4 Cập nhật sau một lượt ===================== */

  /**
   * Tính mục sau một lượt. Không sửa đối tượng đầu vào.
   *
   * luot = {
   *   hinhThuc: "nho-lai" | "trac-nghiem" | "hoc",
   *   mau, chacChan, phanTram, saiBanChat, dungGoiY, giay,
   *   cauHoi, traLoi, gio, nguoiCham, choClaude, saiGi, loaiLoi,
   *   mauCap1   // bắt buộc khi Đỏ ở Cấp 3–4: màu của câu Cấp 1 hỏi ngay
   * }
   * ctx = { t, phutTheoNgay: { "YYYY-MM-DD": phút đã xếp của môn (không tính mục này) }, nganSach }
   *
   * Trả về { canHoiCap1: true } nếu Đỏ ở Cấp 3–4 mà chưa có mauCap1,
   * còn lại { muc, loi } (loi = bản ghi sổ lỗi hoặc null).
   */
  function capNhatSauLuot(mucGoc, mon, luot, ctx) {
    var t = ctx.t;
    var muc = JSON.parse(JSON.stringify(mucGoc));
    var mau = luot.mau;
    var laLuotDau = !muc.bac || !muc.lanCuoi;
    var capLuot = laLuotDau ? 1 : (muc.cap || 1);
    var capCu = capLuot, bacCu = muc.bac || 0;

    if (mau === 'do' && capCu >= 3 && !luot.mauCap1) return { canHoiCap1: true };

    var con = soNgayDenThi(mon, t);
    var L = con !== null && con <= 7 ? BAC_THANG_NEN : BAC_THANG;
    var hm = muc.heSo || 1;
    var hn = (mon && mon.heSo) || 1;
    var tracNghiemMonKhac = luot.hinhThuc === 'trac-nghiem' && !laMonTracNghiem(mon);
    var khoang;

    if (tracNghiemMonKhac && mau === 'xanh') {
      // 4.3: giữ bậc, cấp, hệ số; không tính vào soXanh.
      khoang = Math.max(1, Math.round(L[Math.max(bacCu, 1)] * hm * hn));
    } else if (mau === 'xanh') {
      muc.bac = Math.min(bacCu + 1, 5);
      khoang = Math.max(1, Math.round(L[muc.bac] * hm * hn));
      muc.cap = laLuotDau ? 1 : Math.min(capCu + 1, 4);
      if (!laLuotDau) hm += luot.chacChan === 'chac' ? 0.1 : 0.05;
      muc.soXanh = (muc.soXanh || []).slice();
      if (muc.soXanh.indexOf(t) < 0) muc.soXanh.push(t);
    } else if (mau === 'vang') {
      muc.bac = bacCu;
      muc.cap = capCu;
      hm -= 0.1;
      khoang = con !== null && con <= 14 ? 2 : 3;
    } else {
      muc.bac = 1;
      khoang = 1;
      hm -= 0.2;
      muc.cap = capCu <= 2 ? 1 : (luot.mauCap1 === 'do' ? 1 : 2);
    }

    if (luot.hinhThuc === 'hoc') {
      // 4.12: lượt Học tạo mục như lượt đầu, Cấp 1, khoảng 1 ngày.
      muc.cap = 1;
      khoang = 1;
    }

    // Phương pháp ôn tập mục 9: lượt đầu tiên (mốc 0) không đổi hệ số, với mọi màu.
    if (laLuotDau) hm = muc.heSo || 1;
    muc.heSo = lamTron2(kep(hm, 0.6, 2.5));

    // Ngày ôn kế, cân tải, neo ngày thi.
    var ngayOnKe = congNgay(t, khoang);
    if (mau === 'xanh' && ctx.nganSach) {
      var tai = ctx.phutTheoNgay || {};
      var phut = uocLuongPhut(muc);
      var truoc = congNgay(ngayOnKe, -1);
      if ((tai[ngayOnKe] || 0) + phut > ctx.nganSach && truoc > t && (tai[truoc] || 0) + phut <= ctx.nganSach) {
        ngayOnKe = truoc;
      }
    }

    var truocThi = mon && mon.ngayThi ? congNgay(mon.ngayThi, -1) : null;
    var dangOn = (muc.trangThai === 'moi' || !muc.trangThai) ? 'dang-on' : muc.trangThai;
    muc.trangThai = dangOn;
    if (mau === 'xanh' && !tracNghiemMonKhac && muc.soXanh.length >= 3 && muc.trangThai === 'dang-on') {
      muc.trangThai = 'chac';
    }
    if (mau === 'xanh' && !tracNghiemMonKhac && bacCu === 5 && capCu === 4) {
      muc.trangThai = 'roi-vong';
      ngayOnKe = truocThi || congNgay(t, 30);
    }
    if (truocThi) {
      if (truocThi < t) ngayOnKe = null;
      else if (ngayOnKe > truocThi) ngayOnKe = truocThi;
    }
    if (ngayOnKe && ngayOnKe <= t) ngayOnKe = truocThi === t ? null : congNgay(t, 1);
    if (truocThi && ngayOnKe && ngayOnKe > truocThi) ngayOnKe = null;

    muc.ngayOnKe = ngayOnKe;
    muc.khoang = ngayOnKe ? soNgay(t, ngayOnKe) : khoang;
    muc.mau = mau;
    muc.gioHen = luot.gio || null;
    muc.lanCuoi = t;
    muc.luotTN = luot.hinhThuc === 'trac-nghiem' ? (muc.luotTN || 0) + 1 : 0;
    muc.khoaNhoLai = (luot.hinhThuc === 'trac-nghiem' && mau === 'do') || !!luot.saiBanChat ||
      (luot.chacChan === 'chac' && mau === 'do');
    if (luot.giay) {
      var g = Math.min(luot.giay, 600);
      muc.tgTB = muc.tgTB ? Math.round(0.7 * muc.tgTB + 0.3 * g) : g;
    }

    muc.lichSu = (muc.lichSu || []).slice();
    muc.lichSu.push({
      ngay: t, gio: luot.gio || null, cap: capLuot, loai: laLuotDau ? 'moi' : 'on',
      hinhThuc: luot.hinhThuc, cauHoi: luot.cauHoi || null, traLoi: luot.traLoi || null,
      chacChan: luot.chacChan || null, phanTram: luot.phanTram === undefined ? null : luot.phanTram,
      saiBanChat: !!luot.saiBanChat, mau: mau, giay: luot.giay || null, dungGoiY: !!luot.dungGoiY,
      nguoiCham: luot.nguoiCham || null, choClaude: !!luot.choClaude
    });

    var loi = null;
    if (mau !== 'xanh' && luot.hinhThuc !== 'hoc') {
      loi = {
        mucId: muc.id || null, cauHoiId: null, monId: muc.monId, tieuDe: muc.tieuDe, ngay: t,
        cauHoi: luot.cauHoi || null, traLoi: luot.traLoi || null, saiGi: luot.saiGi || '',
        chacChan: luot.chacChan || null, uuTien: luot.chacChan === 'chac',
        loaiLoi: luot.loaiLoi || null, cachDung: muc.dapAnGoc || '',
        ngayLamLai: congNgay(t, mau === 'do' ? 1 : 2), daLamLai: false, taskId: null
      };
    }
    return { muc: muc, loi: loi };
  }

  /** Mục mới theo SPEC 3.1. */
  function mucMoi(thongTin) {
    var m = {
      cap: 1, bac: 0, khoang: null, heSo: 1, mau: null, ngayOnKe: null, lanCuoi: null, gioHen: null,
      soXanh: [], trangThai: 'moi', luotTN: 0, khoaNhoLai: false, tgTB: null, lichSu: [], giaiThich: null
    };
    Object.keys(thongTin || {}).forEach(function (k) { m[k] = thongTin[k]; });
    return m;
  }

  /* ===================== 4.11 – 4.12 Học ===================== */

  /** Câu Học được tính đúng chưa. kq = { tracNghiem, dung, phanTram, saiBanChat, xemDapAn } */
  function cauHocDung(kq) {
    if (kq.xemDapAn) return false;
    if (kq.tracNghiem) return !!kq.dung;
    return (Number(kq.phanTram) || 0) >= 70 && !kq.saiBanChat;
  }

  /** Màu của mục ôn sinh ra, theo LẦN LÀM ĐẦU TIÊN của câu trong lượt. */
  function mauLanDauCauHoc(kq) {
    if (kq.xemDapAn) return 'do';
    var mau;
    if (kq.tracNghiem) mau = kq.dung ? 'xanh' : 'do';
    else if (kq.saiBanChat) mau = 'do';
    else {
      var p = Number(kq.phanTram) || 0;
      mau = p >= 85 ? 'xanh' : p >= 50 ? 'vang' : 'do';
    }
    // 4.1: dùng gợi ý → tối đa Vàng.
    return kq.dungGoiY && mau === 'xanh' ? 'vang' : mau;
  }

  /**
   * Tạo mục ôn khi học xong một câu.
   * cauHoi = bản ghi cauHoi (có id); lanDau = kết quả lần làm đầu tiên; ctx như capNhatSauLuot.
   */
  function taoMucTuCauHoc(cauHoi, lanDau, mon, ctx, gio) {
    var dapAn = cauHoi.luaChon && cauHoi.luaChon.length && typeof cauHoi.dapAn === 'number'
      ? cauHoi.luaChon[cauHoi.dapAn] : cauHoi.dapAn;
    var muc = mucMoi({
      monId: cauHoi.monId, chuDe: cauHoi.chuDe, nhom: cauHoi.nhom || null, thuTuNhom: cauHoi.thuTuNhom || null,
      tieuDe: cauHoi.cauHoi, dapAnGoc: String(dapAn) + (cauHoi.giaiThich ? '\n\n' + cauHoi.giaiThich : ''),
      nguonGoc: cauHoi.nguonGoc || null, loai: 'on-thi', cauHoiId: cauHoi.id, nguonHoc: cauHoi.nguon || 'tu-them',
      taoLuc: ctx.t
    });
    return capNhatSauLuot(muc, mon, {
      hinhThuc: 'hoc', mau: mauLanDauCauHoc(lanDau), phanTram: lanDau.phanTram,
      saiBanChat: lanDau.saiBanChat, chacChan: lanDau.chacChan, cauHoi: cauHoi.cauHoi,
      traLoi: lanDau.traLoi, gio: gio, giay: lanDau.giay, nguoiCham: lanDau.nguoiCham,
      dungGoiY: !!lanDau.dungGoiY, choClaude: !!lanDau.choClaude
    }, ctx).muc;
  }

  /** Đáp án của câu Học dạng chữ (trắc nghiệm: chữ của lựa chọn đúng). */
  function dapAnCauHoc(cauHoi) {
    return cauHoi.luaChon && cauHoi.luaChon.length && typeof cauHoi.dapAn === 'number'
      ? cauHoi.luaChon[cauHoi.dapAn] : cauHoi.dapAn;
  }

  /* ===================== 4.11 – 4.13 Lượt Học ===================== */

  var TOI_DA_CAU_HOC = 15;

  /**
   * Chọn câu cho một lượt Học của một môn (4.12, 4.13).
   * - Chỉ câu chưa học xong; câu học dở (đã làm ít nhất một lần) trước, rồi câu chưa học.
   * - Nhóm (trường nhom) luôn đi trọn và liền nhau; nhóm có câu học dở thì cả nhóm vào khối học dở.
   * - Câu không có nhom đi liền theo chủ đề; được cắt lẻ khi chạm giới hạn.
   * - Tối đa 15 câu: nhóm không vừa thì dừng trước nhóm đó (nhóm đầu tiên dài hơn 15 vẫn lấy trọn).
   */
  function chonCauLuotHoc(cacCau, ngauNhien, toiDa) {
    var gioiHan = toiDa || TOI_DA_CAU_HOC;
    var chua = cacCau.filter(function (c) { return !c.daHoc; });
    function laDo(c) { return (c.lanLam || []).length > 0; }
    var nhomDo = {};
    chua.forEach(function (c) { if (c.nhom && laDo(c)) nhomDo[c.nhom] = true; });
    var khoiDo = chua.filter(function (c) { return c.nhom ? nhomDo[c.nhom] : laDo(c); });
    var khoiMoi = chua.filter(function (c) { return khoiDo.indexOf(c) < 0; });
    var thuTu = xepTheoNhom(khoiDo, ngauNhien).concat(xepTheoNhom(khoiMoi, ngauNhien));

    var donVi = [];
    thuTu.forEach(function (c) {
      var cuoi = donVi[donVi.length - 1];
      if (c.nhom && cuoi && cuoi.nhom === c.nhom) cuoi.cau.push(c);
      else donVi.push({ nhom: c.nhom || null, cau: [c] });
    });
    var kq = [];
    for (var i = 0; i < donVi.length; i++) {
      var dv = donVi[i];
      if (kq.length && kq.length + dv.cau.length > gioiHan) break;
      kq = kq.concat(dv.cau);
      if (kq.length >= gioiHan) break;
    }
    return kq;
  }

  /** Lượt Học mới. cacCau: câu đã chọn (có id). Trạng thái là dữ liệu thuần, lưu được vào bản tạm. */
  function taoLuotHoc(monId, cacCau, thoiDiem) {
    var hien = bayGio(thoiDiem);
    var ds = {};
    cacCau.forEach(function (c) { ds[c.id] = { lan: [], dungGoiY: false }; });
    return {
      loai: 'hoc', monId: monId, ngay: hien.ngay, gio: hien.gio,
      tong: cacCau.length, ds: ds,
      hangDoi: cacCau.map(function (c) { return { id: c.id, lan: 1, goiYNho: false }; })
    };
  }

  function cauKeLuotHoc(luot) { return luot.hangDoi[0] || null; }

  /**
   * Ghi một lần trả lời của câu đang ở đầu hàng đợi (4.11, 4.12). Sửa trực tiếp `luot`.
   * kq = { chon (trắc nghiệm, chỉ số), traLoi (tự luận), phanTram, saiBanChat, nguoiCham,
   *        choClaude, lyDoClaude, xemDapAn, chacChan, giay }
   * Trả { dung, xong, hoiLai, boQua }.
   */
  function ghiTraLoiHoc(luot, cauHoi, kq, thoiDiem) {
    var dau = luot.hangDoi[0];
    if (!dau || dau.id !== cauHoi.id) throw new Error('Câu trả lời không khớp câu đang hỏi.');
    var x = luot.ds[cauHoi.id];
    var tracNghiem = !!(cauHoi.luaChon && cauHoi.luaChon.length);
    var xemDapAn = !!kq.xemDapAn;
    var chon = kq.chon === undefined || kq.chon === null || kq.chon === '' ? null : Number(kq.chon);
    var traLoi = tracNghiem ? (chon === null ? null : cauHoi.luaChon[chon]) : String(kq.traLoi || '').trim();
    var boQua = xemDapAn && (tracNghiem ? chon === null : !traLoi);
    var lanNay = {
      lan: dau.lan, ngay: bayGio(thoiDiem).ngay, gio: bayGio(thoiDiem).gio,
      tracNghiem: tracNghiem, chon: chon, traLoi: traLoi || null,
      phanTram: tracNghiem || xemDapAn ? null : (kq.phanTram === undefined ? null : Number(kq.phanTram)),
      saiBanChat: !!kq.saiBanChat, xemDapAn: xemDapAn, boQua: boQua,
      dungGoiY: dau.lan === 1 ? !!x.dungGoiY : false, goiYNho: !!dau.goiYNho,
      chacChan: kq.chacChan || null, giay: kq.giay || null, nguoiCham: kq.nguoiCham || (tracNghiem ? null : 'tu-cham'),
      choClaude: !!kq.choClaude, lyDoClaude: kq.lyDoClaude || null
    };
    lanNay.dung = tracNghiem ? (!xemDapAn && chon === cauHoi.dapAn) : cauHocDung(lanNay);
    x.lan.push(lanNay);
    luot.hangDoi.shift();
    var hoiLai = false;
    if (dau.lan === 1 && !lanNay.dung) {
      luot.hangDoi.push({ id: cauHoi.id, lan: 2, goiYNho: boQua });
      hoiLai = true;
    }
    return { dung: lanNay.dung, xong: lanNay.dung, hoiLai: hoiLai, boQua: boQua };
  }

  /**
   * Kết thúc (hoặc dừng sớm) lượt Học: câu đã làm ít nhất một lần được ghi; câu học xong tạo mục ôn.
   * Câu sai chưa kịp hỏi lại giữ daHoc false. Câu chưa làm không đổi.
   * Trả { monId, cacCauHoi: [{ id, cauHoi }], cacMuc: [{ id, muc, laMoi }], chamLai: [...] } để đưa vào taoThaoTacLuot.
   */
  function ketThucLuotHoc(luot, duLieu, thoiDiem, sinhId) {
    var mon = duLieu.mon[luot.monId];
    var ctx = boiCanhLuot(duLieu, luot.monId, null, thoiDiem);
    var t = ctx.t;
    var kq = { monId: luot.monId, cacCauHoi: [], cacMuc: [], chamLai: [] };
    Object.keys(luot.ds).forEach(function (id) {
      var x = luot.ds[id];
      var goc = duLieu.cauHoi[id];
      if (!x.lan.length || !goc) return;
      var cau = Object.assign({ id: id }, goc);
      var xong = x.lan.some(function (l) { return l.dung; });
      var moi = JSON.parse(JSON.stringify(goc));
      delete moi._v;
      moi.lanLam = (goc.lanLam || []).concat(x.lan);
      moi.soLam = (goc.soLam || 0) + x.lan.length;
      moi.soDung = (goc.soDung || 0) + x.lan.filter(function (l) { return l.dung; }).length;
      moi.lanCuoi = t;
      moi.dungLanCuoi = x.lan[x.lan.length - 1].dung;
      moi.daHoc = xong;
      moi.ngayHoc = xong ? t : null;
      var mucId = null;
      if (xong && !goc.mucId) {
        mucId = sinhId ? sinhId(luot.monId) : luot.monId + '-m-' + Math.random().toString(36).slice(2, 10);
        var muc = taoMucTuCauHoc(cau, x.lan[0], mon, ctx, luot.gio);
        kq.cacMuc.push({ id: mucId, muc: muc, laMoi: true });
        moi.mucId = mucId;
        if (muc.ngayOnKe) ctx.phutTheoNgay[muc.ngayOnKe] = (ctx.phutTheoNgay[muc.ngayOnKe] || 0) + uocLuongPhut(muc);
      }
      kq.cacCauHoi.push({ id: id, cauHoi: moi });
      x.lan.forEach(function (l) {
        if (l.choClaude) kq.chamLai.push({ cauHoiId: id, mucId: mucId || goc.mucId || null, lan: l.lan, lyDo: l.lyDoClaude || 'kho' });
      });
    });
    return kq;
  }

  /* ===================== Lượt Ôn (4.2 – 4.13, người dùng chốt 11/12/2026) ===================== */

  var TOI_DA_MUC_MOT_PHAN = 15;

  /**
   * Chia mục đến hạn của MỘT môn thành các phần theo chủ đề.
   * - Mỗi chủ đề một phần; chủ đề quá 15 mục thì tách tiếp (nhóm đi trọn; nhóm không vừa thì sang phần sau;
   *   nhóm dài hơn 15 vẫn đi trọn trong một phần).
   * - Trong chủ đề, mục xếp Đỏ → Vàng → Xanh (màu hiện tại), cùng màu thì R thấp trước (giữ thứ tự đầu vào
   *   nếu đã xếp bằng danhSachDenHan).
   * - Thứ tự phần: phần có màu yếu nhất lên trước; bằng nhau thì R trung bình thấp hơn trước.
   * Trả [{ chuDe, ids: [mucId] }].
   */
  function chiaPhanOn(cacMuc, t) {
    var theoChuDe = {}, thuTu = [];
    cacMuc.forEach(function (m) {
      var k = m.chuDe || 'Chung';
      if (!theoChuDe[k]) { theoChuDe[k] = []; thuTu.push(k); }
      theoChuDe[k].push(m);
    });
    var cacPhan = [];
    thuTu.forEach(function (cd) {
      var dvi = [];
      theoChuDe[cd].forEach(function (m) {
        var cu = m.nhom ? dvi.filter(function (d) { return d.nhom === m.nhom; })[0] : null;
        if (cu) cu.muc.push(m);
        else dvi.push({ nhom: m.nhom || null, muc: [m] });
      });
      var hienTai = [];
      dvi.forEach(function (d) {
        if (hienTai.length && hienTai.length + d.muc.length > TOI_DA_MUC_MOT_PHAN) {
          cacPhan.push({ chuDe: cd, muc: hienTai });
          hienTai = [];
        }
        hienTai = hienTai.concat(d.muc);
      });
      if (hienTai.length) cacPhan.push({ chuDe: cd, muc: hienTai });
    });
    // Trong nhóm giữ thứ tự gốc (thuTuNhom); thứ tự giữa các đơn vị giữ nguyên ưu tiên Đỏ → Vàng → Xanh.
    function sapNhom(ds) {
      var kq = [], daXep = {};
      ds.forEach(function (m) {
        if (!m.nhom) { kq.push(m); return; }
        if (daXep[m.nhom]) return;
        daXep[m.nhom] = true;
        kq = kq.concat(ds.filter(function (x) { return x.nhom === m.nhom; })
          .sort(function (a, b) { return (a.thuTuNhom || 0) - (b.thuTuNhom || 0); }));
      });
      return kq;
    }
    function diem(p) {
      var mau = 2, tong = 0, so = 0;
      p.muc.forEach(function (m) {
        var mm = mauHienTai(m, t);
        if (mm) mau = Math.min(mau, THU_TU_MAU[mm]);
        var R = khaNangNho(m, t);
        if (R !== null) { tong += R; so++; }
      });
      return { mau: mau, R: so ? Math.round(tong / so * 10000) / 10000 : 1 };
    }
    cacPhan.forEach(function (p, i) { p._d = diem(p); p._i = i; });
    cacPhan.sort(function (a, b) {
      return a._d.mau - b._d.mau || a._d.R - b._d.R || a._i - b._i;
    });
    return cacPhan.map(function (p) {
      return { chuDe: p.chuDe, ids: sapNhom(p.muc).map(function (m) { return m.id; }) };
    });
  }

  /** Lượt Ôn mới cho một phần. cheDo: "nho-lai" | "trac-nghiem". */
  function taoLuotOn(monId, cheDo, cacPhan, soPhan, thoiDiem) {
    var hien = bayGio(thoiDiem);
    var phan = cacPhan[soPhan];
    var ds = {};
    phan.ids.forEach(function (id) { ds[id] = { lan: [], dungGoiY: false, cau: {} }; });
    return {
      loai: 'on', monId: monId, cheDo: cheDo, ngay: hien.ngay, gio: hien.gio,
      cacPhan: cacPhan, soPhan: soPhan, chuDe: phan.chuDe, tong: phan.ids.length, ds: ds,
      hangDoi: phan.ids.map(function (id) { return { id: id, kieu: 'chinh', goiYNho: false }; })
    };
  }

  function cauKeLuotOn(luot) { return luot.hangDoi[0] || null; }

  /** Cấp của câu sắp hỏi cho một mục. Câu Cấp 1 ngay sau Đỏ ở Cấp 3–4 luôn là Cấp 1. */
  function capCauOn(muc, kieu) {
    if (kieu === 'cap1') return 1;
    return !muc.bac || !muc.lanCuoi ? 1 : (muc.cap || 1);
  }

  /**
   * Ghi một lần trả lời của mục ở đầu hàng đợi. Sửa trực tiếp `luot`.
   * kq = { tracNghiem, dung (trắc nghiệm), chon, traLoi, phanTram, saiBanChat, nguoiCham, choClaude, lyDoClaude,
   *        xemDapAn, chacChan, giay, cauHoi (chữ câu đã hỏi) }
   * Màu: nhớ lại theo 4.1 (gợi ý → tối đa Vàng); trắc nghiệm theo 4.3 (Chắc + đúng = Xanh).
   * Lần đầu: Đỏ ở Cấp 3–4 → hỏi NGAY một câu Cấp 1 (thay cho hỏi lại); không Xanh ở cấp khác → hỏi lại một
   * lần ở cuối lượt (câu đã bỏ thì kèm gợi ý nhỏ). Lần hai không hỏi thêm.
   * Trả { mau, hoiLai, hoiCap1, boQua }.
   */
  function ghiTraLoiOn(luot, muc, kq, thoiDiem) {
    var dau = luot.hangDoi[0];
    if (!dau || dau.id !== muc.id) throw new Error('Câu trả lời không khớp mục đang hỏi.');
    var x = luot.ds[muc.id];
    var lanDau = !x.lan.length;
    var xemDapAn = !!kq.xemDapAn;
    var dungGoiY = lanDau && !!x.dungGoiY;
    var traLoi = kq.tracNghiem ? (kq.chon === null || kq.chon === undefined ? null : kq.chon) : String(kq.traLoi || '').trim();
    var boQua = xemDapAn && (kq.tracNghiem ? traLoi === null : !traLoi);
    var mau = kq.tracNghiem
      ? mauTracNghiem(!xemDapAn && !!kq.dung, kq.chacChan, { dungGoiY: dungGoiY, xemDapAn: xemDapAn })
      : mauTuKetQua({ phanTram: kq.phanTram, saiBanChat: kq.saiBanChat, dungGoiY: dungGoiY, xemDapAn: xemDapAn });
    var hien = bayGio(thoiDiem);
    x.lan.push({
      kieu: dau.kieu, cap: capCauOn(muc, dau.kieu), ngay: hien.ngay, gio: hien.gio,
      tracNghiem: !!kq.tracNghiem, cauHoi: kq.cauHoi || null, chon: kq.tracNghiem ? traLoi : null,
      traLoi: kq.tracNghiem ? (kq.chuLuaChon || null) : (traLoi || null),
      phanTram: kq.tracNghiem || xemDapAn ? null : (kq.phanTram === undefined ? null : Number(kq.phanTram)),
      saiBanChat: !!kq.saiBanChat, xemDapAn: xemDapAn, boQua: boQua, dungGoiY: dungGoiY, goiYNho: !!dau.goiYNho,
      chacChan: kq.chacChan || null, giay: kq.giay || null,
      nguoiCham: kq.nguoiCham || (kq.tracNghiem ? null : 'tu-cham'),
      choClaude: !!kq.choClaude, lyDoClaude: kq.lyDoClaude || null, mau: mau,
      saiGi: saiGiTuKetQua({ xemDapAn: xemDapAn, tracNghiem: !!kq.tracNghiem, chuLuaChon: kq.chuLuaChon, nguoiCham: kq.nguoiCham, sai: kq.sai, thieu: kq.thieu }),
      loaiLoi: loaiLoiTuKetQua({ saiBanChat: !!kq.saiBanChat, xemDapAn: xemDapAn, tracNghiem: !!kq.tracNghiem, traLoi: traLoi, dung: !!kq.dung })
    });
    luot.hangDoi.shift();
    var hoiLai = false, hoiCap1 = false;
    if (lanDau && dau.kieu === 'chinh' && mau !== 'xanh') {
      if (mau === 'do' && capCauOn(muc, 'chinh') >= 3) {
        luot.hangDoi.unshift({ id: muc.id, kieu: 'cap1', goiYNho: false });
        hoiCap1 = true;
      } else {
        luot.hangDoi.push({ id: muc.id, kieu: 'hoi-lai', goiYNho: boQua });
        hoiLai = true;
      }
    }
    return { mau: mau, hoiLai: hoiLai, hoiCap1: hoiCap1, boQua: boQua };
  }

  /** Gói các lần trả lời của một mục trong phần Ôn thành "luot" cho capNhatSauLuot: màu theo lần đầu, câu Cấp 1 nếu có. */
  function luotTinhOn(lan, gio) {
    var dau = lan[0], phu = lan[1] || null;
    var o = {
      hinhThuc: dau.tracNghiem ? 'trac-nghiem' : 'nho-lai',
      mau: dau.mau, chacChan: dau.chacChan, phanTram: dau.phanTram, saiBanChat: dau.saiBanChat,
      dungGoiY: dau.dungGoiY, giay: dau.giay, cauHoi: dau.cauHoi, traLoi: dau.traLoi, gio: gio,
      nguoiCham: dau.nguoiCham, choClaude: dau.choClaude, saiGi: dau.saiGi || '', loaiLoi: dau.loaiLoi || null
    };
    if (phu && phu.kieu === 'cap1') o.mauCap1 = phu.mau;
    return o;
  }

  /**
   * Kết thúc phần đang làm (hết câu hoặc dừng sớm). Mục đã trả lời lần đầu được cập nhật theo 4.2–4.4;
   * mục Đỏ ở Cấp 3–4 mà chưa kịp trả lời câu Cấp 1 thì KHÔNG đổi (vẫn đến hạn). Mục chưa làm không đổi.
   * Sổ lỗi (4.10): mục không Xanh ở lần đầu → một dòng lỗi kèm hỏi lại (hoiLai) nếu có; mục đang có lỗi mở
   * thì gộp vào dòng đó (capNhatLoi) thay vì tạo dòng mới. Mục Xanh ở lần đầu → đóng mọi lỗi mở của mục.
   * Trả { monId, cacMuc: [{ id, muc }], cacLoi: [loi mới], capNhatLoi: [{ id, loi, vGoc, dong }], chamLai: [...], boQua: [mucId] }.
   */
  function ketThucLuotOn(luot, duLieu, thoiDiem) {
    var mon = duLieu.mon[luot.monId];
    var ctx = boiCanhLuot(duLieu, luot.monId, null, thoiDiem);
    var t = bayGio(thoiDiem).ngay;
    var kq = { monId: luot.monId, cacMuc: [], cacLoi: [], capNhatLoi: [], chamLai: [], boQua: [] };
    Object.keys(luot.ds).forEach(function (id) {
      var x = luot.ds[id], goc = duLieu.muc[id];
      if (!x.lan.length || !goc) return;
      var dau = x.lan[0];
      var phu = x.lan[1] || null;
      var r = capNhatSauLuot(Object.assign({ id: id }, goc), mon, luotTinhOn(x.lan, luot.gio), ctx);
      if (r.canHoiCap1) { kq.boQua.push(id); return; }
      var muc = r.muc;
      delete muc.id;
      if (muc.ngayOnKe) ctx.phutTheoNgay[muc.ngayOnKe] = (ctx.phutTheoNgay[muc.ngayOnKe] || 0) + uocLuongPhut(muc);
      kq.cacMuc.push({ id: id, muc: muc });
      var moLoi = loiDangMoCuaMuc(duLieu, id);
      if (r.loi) {
        r.loi.mucId = id;
        if (phu) {
          r.loi.hoiLai = { kieu: phu.kieu, mau: phu.mau, phanTram: phu.phanTram, traLoi: phu.traLoi, cauHoi: phu.cauHoi };
        }
        if (moLoi.length) {
          kq.capNhatLoi.push({ id: moLoi[0].id, loi: gopLanSai(moLoi[0], r.loi, dau.mau), vGoc: moLoi[0]._v || 0, dong: false });
        } else {
          r.loi.soLanSai = 1; r.loi.lanSai = []; r.loi.lamLai = [];
          kq.cacLoi.push(r.loi);
        }
      } else {
        moLoi.forEach(function (l) {
          kq.capNhatLoi.push({ id: l.id, loi: Object.assign(boKhoa(l), { daLamLai: true, dongLuc: t, dongBoi: 'on' }), vGoc: l._v || 0, dong: true });
        });
      }
      x.lan.forEach(function (l, i) {
        if (l.choClaude) kq.chamLai.push({ mucId: id, lan: i + 1, lyDo: l.lyDoClaude || 'kho' });
      });
    });
    return kq;
  }

  /* ===================== 4.10 Sổ lỗi ===================== */

  var LOAI_LOI = ['sai-ban-chat', 'quen', 'nham-lan', 'thieu-y'];

  /** "Sai gì" tự điền: nhớ lại Gemini chấm → ý sai rồi ý thiếu; trắc nghiệm → "Chọn: …"; xem đáp án → "Xem đáp án"; tự chấm → "". */
  function saiGiTuKetQua(o) {
    if (o.xemDapAn) return 'Xem đáp án';
    if (o.tracNghiem) return o.chuLuaChon !== null && o.chuLuaChon !== undefined && String(o.chuLuaChon) !== '' ? 'Chọn: ' + o.chuLuaChon : '';
    if (['gemini', 'gemini-nhanh', 'claude', 'hai-ben'].indexOf(o.nguoiCham) < 0) return '';
    return [].concat(o.sai || [], o.thieu || []).map(function (y) { return String(y).trim(); })
      .filter(function (y) { return y; }).join('; ');
  }

  /** Loại lỗi tự gán theo thứ tự: sai bản chất → quên (xem đáp án / bỏ trống) → nhầm lẫn (trắc nghiệm chọn sai) → thiếu ý. */
  function loaiLoiTuKetQua(o) {
    if (o.saiBanChat) return 'sai-ban-chat';
    var trong = o.tracNghiem ? (o.traLoi === null || o.traLoi === undefined) : !String(o.traLoi || '').trim();
    if (o.xemDapAn || trong) return 'quen';
    if (o.tracNghiem && !o.dung) return 'nham-lan';
    return 'thieu-y';
  }

  function boKhoa(o) { var c = Object.assign({}, o); delete c.id; delete c._v; return c; }

  /** Các lỗi đang mở (chưa đóng) của một mục, mới nhất trước: [{ id, ...loi }]. */
  function loiDangMoCuaMuc(duLieu, mucId) {
    var so = duLieu.soLoi || {};
    return Object.keys(so).filter(function (k) { return so[k].mucId === mucId && !so[k].daLamLai; })
      .map(function (k) { return Object.assign({ id: k }, so[k]); })
      .sort(function (a, b) { return (a.ngay || '') < (b.ngay || '') ? 1 : (a.ngay || '') > (b.ngay || '') ? -1 : 0; });
  }

  /** Gộp một lần sai mới vào lỗi đang mở của mục (một lỗi mở mỗi mục). Trả bản ghi mới (không có id, _v). */
  function gopLanSai(cu, moi, mau) {
    var c = boKhoa(cu);
    c.lanSai = (cu.lanSai || []).concat([{ ngay: moi.ngay, cauHoi: moi.cauHoi, traLoi: moi.traLoi, saiGi: moi.saiGi,
      loaiLoi: moi.loaiLoi, mau: mau, chacChan: moi.chacChan, hoiLai: moi.hoiLai || null }]);
    c.soLanSai = (cu.soLanSai || 1) + 1;
    c.saiGi = moi.saiGi; c.loaiLoi = moi.loaiLoi; c.ngayLamLai = moi.ngayLamLai;
    c.uuTien = !!cu.uuTien || !!moi.uuTien;
    c.tieuDe = moi.tieuDe; c.cachDung = moi.cachDung;
    if (!c.lamLai) c.lamLai = [];
    return c;
  }

  /**
   * Kết quả một lần "Làm lại" trong tab Sổ lỗi (4.10). Không đổi mục ôn.
   * kq = { cauHoi, traLoi, phanTram, saiBanChat, dungGoiY, xemDapAn, nguoiCham }
   * Trả { loi (bản ghi mới, không có id/_v), mau, dong }.
   */
  function ketQuaLamLai(loi, kq, thoiDiem) {
    if (loi.daLamLai) throw new Error('Lỗi này đã đóng.');
    var t = bayGio(thoiDiem).ngay;
    var xem = !!kq.xemDapAn;
    var mau = mauTuKetQua({ phanTram: kq.phanTram, saiBanChat: kq.saiBanChat, dungGoiY: !!kq.dungGoiY, xemDapAn: xem });
    var c = boKhoa(loi);
    c.lamLai = (loi.lamLai || []).concat([{ ngay: t, cauHoi: kq.cauHoi || null, traLoi: String(kq.traLoi || '').trim() || null,
      phanTram: xem ? null : (kq.phanTram === undefined || kq.phanTram === null ? null : Number(kq.phanTram)),
      saiBanChat: !!kq.saiBanChat, xemDapAn: xem, dungGoiY: !!kq.dungGoiY, mau: mau, nguoiCham: xem ? null : (kq.nguoiCham || 'tu-cham') }]);
    if (mau === 'xanh') { c.daLamLai = true; c.dongLuc = t; c.dongBoi = 'lam-lai'; }
    else c.ngayLamLai = congNgay(t, mau === 'do' ? 1 : 2);
    return { loi: c, mau: mau, dong: mau === 'xanh' };
  }

  /* ===================== 6.3 Áp điểm hai bên bàn chấm (T38, người dùng duyệt 14/12/2026) ===================== */

  /*
   * Thông tin chờ `choBan` nằm ở mục (lượt Ôn) hoặc câu Học (lượt Học):
   *   { maBan, moLuc, loai, ngay, gio, lan: [các lần trả lời trong lượt], heSoMon (trước lượt), tam: { mau, cap, ngayOnKe },
   *     cau: [{ ma, lan (chỉ số), lyDo, baiGemini, lech (khi còn lệch) }],
   *     Ôn: soLuot (số lượt của mục sau lượt này), truoc (các trường lịch trước lượt), loi: { id, dong: [id] };
   *     Học: tu (chỉ số lần đầu trong lanLam), mucId (mục sinh ra, hoặc null) }
   * `ketQuaBan` là kết quả để hiện cho người dùng, giữ đến khi bấm đã xem.
   */

  var TOI_DA_CAU_BAN = 5;
  var UU_TIEN_BAN = { 'khong-dong-y': 0, 'sai-ban-chat': 1, 'kho': 2, 'het-luot-gemini': 3 };
  var TRUONG_LICH = ['cap', 'bac', 'khoang', 'heSo', 'mau', 'ngayOnKe', 'lanCuoi', 'gioHen', 'soXanh', 'trangThai', 'luotTN', 'khoaNhoLai', 'tgTB'];

  function saoChep(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }
  function layTruong(o, ds) {
    var c = {};
    ds.forEach(function (k) { c[k] = o[k] === undefined ? null : saoChep(o[k]); });
    return c;
  }

  /**
   * Chọn câu gửi hai bên bàn. chamLai: danh sách của ketThucLuotHoc / ketThucLuotOn. Lần hỏi lại chỉ giữ khi đổi được kết quả
   * (Ôn: câu Cấp 1; Học: lần hai chưa đạt) hoặc khi người dùng không đồng ý điểm. Trả { gui, du }: du gửi thư.
   */
  function chonCauBan(chamLai, luot, toiDa) {
    var gioiHan = Math.max(0, Math.min(TOI_DA_CAU_BAN, toiDa === undefined ? TOI_DA_CAU_BAN : toiDa));
    var kq = { gui: [], du: [] };
    function uuTien(c) { return UU_TIEN_BAN[c.lyDo] === undefined ? 2 : UU_TIEN_BAN[c.lyDo]; }
    chamLai.map(function (c, i) {
      return { c: c, i: i, l: luot.ds[luot.loai === 'hoc' ? c.cauHoiId : c.mucId].lan[c.lan - 1] };
    }).filter(function (x) {
      return x.c.lan === 1 || x.c.lyDo === 'khong-dong-y' || (luot.loai === 'hoc' ? !x.l.dung : x.l.kieu === 'cap1');
    }).sort(function (a, b) {
      return (uuTien(a.c) - uuTien(b.c)) || (a.i - b.i);
    }).forEach(function (x) {
      // Máy chủ từ chối cả nhóm nếu có câu không có bài làm.
      (kq.gui.length < gioiHan && String(x.l.traLoi || '').trim() ? kq.gui : kq.du).push(x.c);
    });
    return kq;
  }

  /**
   * Ghi thông tin chờ vào kết quả lượt (kq của ketThucLuotHoc / ketThucLuotOn, trước khi lưu) cho các câu gửi bàn.
   * duLieu: dữ liệu trước lượt. taoIdLoi(monId): lỗi mới cần biết trước id để sau này sửa đúng dòng.
   */
  function ganChoBan(luot, kq, duLieu, gui, maBan, moLuc, taoIdLoi) {
    var hoc = luot.loai === 'hoc', heSoMon = (duLieu.mon[luot.monId] || {}).heSo || 1;
    gui.forEach(function (c, i) {
      var id = hoc ? c.cauHoiId : c.mucId, x = luot.ds[id];
      var ra = (hoc ? kq.cacCauHoi : kq.cacMuc).filter(function (y) { return y.id === id; })[0];
      var bg = hoc ? ra.cauHoi : ra.muc, goc = (hoc ? duLieu.cauHoi : duLieu.muc)[id];
      var cb = bg.choBan && bg.choBan.maBan === maBan ? bg.choBan : null;
      if (!cb) {
        var mucMoiTao = hoc ? kq.cacMuc.filter(function (y) { return y.id === bg.mucId; })[0] || null : null;
        var m = hoc ? (mucMoiTao ? mucMoiTao.muc : {}) : bg;
        cb = bg.choBan = {
          maBan: maBan, moLuc: moLuc, loai: luot.loai, ngay: bg.lanCuoi, gio: luot.gio, lan: saoChep(x.lan), heSoMon: heSoMon,
          tam: { mau: m.mau || null, cap: m.cap || null, ngayOnKe: m.ngayOnKe || null }, cau: []
        };
        if (hoc) { cb.tu = (goc.lanLam || []).length; cb.mucId = mucMoiTao ? mucMoiTao.id : null; }
        else {
          cb.soLuot = bg.lichSu.length; cb.truoc = layTruong(goc, TRUONG_LICH);
          var loiMoi = kq.cacLoi.filter(function (l) { return l.mucId === id; })[0], sua = kq.capNhatLoi.filter(function (l) { return l.loi.mucId === id; });
          if (loiMoi && !loiMoi.id) loiMoi.id = taoIdLoi(luot.monId);
          var gop = sua.filter(function (l) { return !l.dong; })[0];
          cb.loi = { id: loiMoi ? loiMoi.id : gop ? gop.id : null, dong: sua.filter(function (l) { return l.dong; }).map(function (l) { return l.id; }) };
        }
      }
      cb.cau.push({ ma: 'c' + (i + 1), lan: c.lan - 1, lyDo: c.lyDo, baiGemini: (x.baiCham || {})[c.lan - 1] || null });
    });
  }

  /** Tính lại một lần trả lời theo điểm mới d = { phanTram, saiBanChat, sai, thieu, nguoiCham }. */
  function lanTheoDiem(l, d, loai) {
    var m = saoChep(l);
    m.phanTram = Number(d.phanTram); m.saiBanChat = !!d.saiBanChat; m.nguoiCham = d.nguoiCham; m.choClaude = false;
    if (loai === 'hoc') { m.dung = cauHocDung(m); return m; }
    m.mau = mauTuKetQua({ phanTram: m.phanTram, saiBanChat: m.saiBanChat, dungGoiY: m.dungGoiY, xemDapAn: false });
    m.saiGi = saiGiTuKetQua({ nguoiCham: m.nguoiCham, sai: d.sai, thieu: d.thieu });
    m.loaiLoi = loaiLoiTuKetQua({ saiBanChat: m.saiBanChat, traLoi: m.traLoi });
    return m;
  }

  /** Giữ ngày ôn đã xếp khi điểm mới không đổi màu và cấp. */
  function giuLichNeuKhongDoi(moi, cu) {
    if (moi.mau === cu.mau && moi.cap === cu.cap && moi.bac === cu.bac) { moi.ngayOnKe = cu.ngayOnKe; moi.khoang = cu.khoang; }
    return moi;
  }

  function boiCanhNgay(duLieu, monId, boQuaId, ngay) {
    return Object.assign(boiCanhLuot(duLieu, monId, boQuaId), { t: ngay });
  }

  /** Sổ lỗi sau khi đổi điểm một lượt Ôn. Trả { ghi: { id: bản ghi }, moi: lỗi mới hoặc null }. */
  function soLoiTheoDiem(duLieu, mucId, cb, lanCu, lanMoi, mauCu, loiMoi) {
    var so = duLieu.soLoi || {}, ghi = {}, mauMoi = lanMoi[0].mau, phu = lanMoi[1] || null;
    if (mauCu !== 'xanh' && mauMoi === 'xanh') {
      loiDangMoCuaMuc(duLieu, mucId).forEach(function (l) {
        ghi[l.id] = Object.assign(boKhoa(l), { daLamLai: true, dongLuc: cb.ngay, dongBoi: 'hai-ben' });
      });
      return { ghi: ghi, moi: null };
    }
    if (mauMoi === 'xanh') return { ghi: ghi, moi: null };
    if (mauCu === 'xanh') {
      // Mở lại lỗi mà lượt này đã đóng; lỗi đóng bằng cách khác thì giữ đóng.
      var dong = cb.loi.dong.filter(function (id) { return so[id] && so[id].daLamLai && so[id].dongBoi === 'on'; });
      dong.forEach(function (id, i) {
        var mo = Object.assign(boKhoa(so[id]), { daLamLai: false, dongLuc: null, dongBoi: null });
        ghi[id] = i ? mo : gopLanSai(mo, loiMoi, mauMoi);
      });
      return { ghi: ghi, moi: dong.length ? null : Object.assign({}, loiMoi, { soLanSai: 1, lanSai: [], lamLai: [] }) };
    }
    // Trước và sau đều không Xanh: sửa đúng lần sai này. Lỗi đã đóng hoặc đã xóa thì thôi.
    var l = cb.loi.id && so[cb.loi.id];
    if (!l || l.daLamLai) return { ghi: ghi, moi: null };
    var c = saoChep(boKhoa(l)), cuoi = (c.lanSai || [])[(c.lanSai || []).length - 1] || null;
    var cho = cuoi && cuoi.ngay === cb.ngay ? cuoi : null;
    [c, cho].forEach(function (o) {
      if (!o) return;
      if ((o.saiGi || '') === (lanCu[0].saiGi || '')) o.saiGi = lanMoi[0].saiGi;
      if (o.loaiLoi === lanCu[0].loaiLoi) o.loaiLoi = lanMoi[0].loaiLoi;
    });
    if (cho) cho.mau = mauMoi;
    var hoiLai = (cho || c).hoiLai;
    if (hoiLai && phu) { hoiLai.mau = phu.mau; hoiLai.phanTram = phu.phanTram; }
    if (!(c.lamLai || []).some(function (x) { return x.ngay >= cb.ngay; })) c.ngayLamLai = loiMoi.ngayLamLai;
    ghi[cb.loi.id] = c;
    return { ghi: ghi, moi: null };
  }

  function tinhLaiOn(duLieu, id, cb, lan) {
    var hien = duLieu.muc[id], mon = duLieu.mon[hien.monId] || {};
    var truoc = Object.assign({}, hien, cb.truoc, { id: id, lichSu: (hien.lichSu || []).slice(0, cb.soLuot - 1) });
    var tinh = luotTinhOn(lan, cb.gio);
    // Lúc học chưa hỏi câu Cấp 1 (điểm tạm không Đỏ): lùi về Cấp 2, không lùi thẳng về Cấp 1.
    if (tinh.mau === 'do' && (truoc.cap || 1) >= 3 && !tinh.mauCap1) tinh.mauCap1 = 'vang';
    var r = capNhatSauLuot(truoc, Object.assign({}, mon, { heSo: cb.heSoMon }), tinh, boiCanhNgay(duLieu, hien.monId, id, cb.ngay));
    return { muc: giuLichNeuKhongDoi(r.muc, hien), loi: r.loi };
  }

  /** Cộng trừ số lượt theo màu của ngày đã làm. cu, moi: màu hoặc null (không có lượt). */
  function demNgayTheoMau(duLieu, ngay, cu, moi) {
    if (cu === moi) return null;
    var n = Object.assign({ ngay: ngay, luot: 0, xanh: 0, vang: 0, do: 0 }, (duLieu.ngay || {})[ngay]);
    var o = { ngay: ngay, luot: n.luot || 0, xanh: n.xanh || 0, vang: n.vang || 0, do: n.do || 0 };
    if (cu) o[cu] = Math.max(0, o[cu] - 1); else o.luot++;
    if (moi) o[moi]++;
    return o;
  }

  /**
   * Áp kết quả bàn vào một bản ghi đang chờ. khoa: "muc/<id>" hoặc "cauHoi/<id>".
   * ketQua = { <ma>: { cach, diem (null: chưa áp), lech, claude, gemini, chon } }; cach: "thong-nhat"·"dung-lai"·"chi-claude"·"lech"·"khong-co".
   * Trả danh sách thao tác [{ loai: "set"|"update"|"merge", duongDan, duLieu }], rỗng khi không còn chờ.
   */
  function apKetQuaBan(duLieu, khoa, ketQua, taoId, luc) {
    var vt = khoa.indexOf('/'), loaiBG = khoa.slice(0, vt), id = khoa.slice(vt + 1);
    var bg = (duLieu[loaiBG] || {})[id], cb = bg && bg.choBan;
    if (!cb) return [];
    var hoc = cb.loai === 'hoc', tt = [];
    var mucId = hoc ? cb.mucId : id, muc = mucId ? duLieu.muc[mucId] : null;
    var lanCu = cb.lan, lan = saoChep(cb.lan), coDiem = false;
    var cau = cb.cau.filter(function (c) { return ketQua[c.ma]; }).map(function (c) {
      var k = ketQua[c.ma], l = lanCu[c.lan], d = k.diem;
      if (d) { lan[c.lan] = lanTheoDiem(l, d, cb.loai); coDiem = true; }
      var bai = d || k.claude || {};
      return { ma: c.ma, lan: c.lan + 1, cauHoi: hoc ? bg.cauHoi : l.cauHoi, traLoi: l.traLoi, lyDo: c.lyDo, cach: k.cach, chon: k.chon || null, lech: k.lech || '',
        phanTramCu: l.phanTram, nguoiChamCu: l.nguoiCham, saiBanChatCu: !!l.saiBanChat,
        phanTram: d ? Number(d.phanTram) : null, saiBanChat: d ? !!d.saiBanChat : null, nguoiCham: d ? d.nguoiCham : null,
        dung: bai.dung || [], thieu: bai.thieu || [], sai: bai.sai || [], nhanXet: bai.nhanXet || '', claude: k.claude || null, gemini: k.gemini || null };
    });
    if (!cau.length) return [];

    var coLuotMoi = hoc
      ? (bg.lanLam || []).length > cb.tu + lan.length || !!(muc && (muc.lichSu || []).length > 1) || !!(mucId && !muc)
      : (muc.lichSu || []).length !== cb.soLuot;
    // Câu còn chờ chọn thì giữ lại trong choBan, kèm điểm hai bên.
    var con = cb.cau.filter(function (c) { return !ketQua[c.ma] || (ketQua[c.ma].cach === 'lech' && !ketQua[c.ma].chon); })
      .map(function (c) { return ketQua[c.ma] ? Object.assign({}, c, { lech: { lyDo: ketQua[c.ma].lech, claude: ketQua[c.ma].claude, gemini: ketQua[c.ma].gemini } }) : c; });
    var cu = bg.ketQuaBan && bg.ketQuaBan.maBan === cb.maBan ? bg.ketQuaBan.cau : [];
    var maMoi = cau.map(function (c) { return c.ma; });
    var kqBan = {
      maBan: cb.maBan, luc: luc, ngay: cb.ngay, loai: cb.loai, coLuotMoi: coLuotMoi,
      mauCu: cb.tam.mau, capCu: cb.tam.cap, ngayOnCu: cb.tam.ngayOnKe, mauMoi: cb.tam.mau, capMoi: cb.tam.cap, ngayOnMoi: cb.tam.ngayOnKe,
      cau: cu.filter(function (c) { return maMoi.indexOf(c.ma) < 0; }).concat(cau)
    };
    function ghiRa(l, i) {
      var c = kqBan.cau.filter(function (x) { return x.lan === i + 1 && x.phanTram !== null; })[0];
      return c ? Object.assign(l, { raLai: { cach: c.cach, chon: c.chon, phanTramCu: c.phanTramCu, phanTram: c.phanTram, saiBanChat: c.saiBanChat, nhanXet: c.nhanXet.slice(0, 500), apDung: !coLuotMoi } }) : l;
    }
    var chung = { choBan: con.length ? Object.assign({}, cb, { lan: lan, cau: con }) : null, ketQuaBan: kqBan };
    function them(loai, duongDan, o) { tt.push({ loai: loai, duongDan: duongDan, duLieu: o }); }
    function demNgay(m1, m2) { var n = demNgayTheoMau(duLieu, cb.ngay, m1, m2); if (n) them('merge', 'ngay/' + cb.ngay, n); }
    function ghiMau(m) { kqBan.mauMoi = m.mau; kqBan.capMoi = m.cap; kqBan.ngayOnMoi = m.ngayOnKe; }

    if (!hoc) {
      var sua = chung;
      if (coDiem && coLuotMoi) {
        var ls = saoChep(muc.lichSu || []);
        if (ls[cb.soLuot - 1]) { ghiRa(ls[cb.soLuot - 1], 0); sua = Object.assign({ lichSu: ls }, chung); }
      } else if (coDiem) {
        var r = tinhLaiOn(duLieu, id, cb, lan);
        ghiRa(r.muc.lichSu[r.muc.lichSu.length - 1], 0);
        ghiMau(r.muc);
        sua = Object.assign(layTruong(r.muc, TRUONG_LICH), { lichSu: r.muc.lichSu }, chung);
        demNgay(muc.mau, r.muc.mau);
        var s = soLoiTheoDiem(duLieu, id, cb, lanCu, lan, muc.mau, r.loi);
        Object.keys(s.ghi).forEach(function (k) { them('update', 'soLoi/' + k, s.ghi[k]); });
        if (s.moi) {
          var loiId = taoId(muc.monId, 'loi');
          them('set', 'soLoi/' + loiId, Object.assign(s.moi, { mucId: id }));
          if (chung.choBan) chung.choBan.loi = { id: loiId, dong: [] };
        }
      }
      them('update', khoa, sua);
      return tt;
    }

    // Lượt Học.
    var lanLam = saoChep(bg.lanLam || []), suaCau = Object.assign({}, chung);
    if (coDiem) {
      var sau = coLuotMoi ? lanLam.slice(cb.tu, cb.tu + lan.length) : lan;
      sau.forEach(function (l, i) { if (lanLam[cb.tu + i]) lanLam[cb.tu + i] = ghiRa(saoChep(l), i); });
      suaCau.lanLam = lanLam;
    }
    if (coDiem && !coLuotMoi) {
      var demDung = function (ds) { return ds.filter(function (l) { return l.dung; }).length; };
      var dat = demDung(lan) > 0, mon = Object.assign({}, duLieu.mon[bg.monId] || {}, { heSo: cb.heSoMon });
      var taoMuc = function () { return taoMucTuCauHoc(Object.assign({ id: id }, bg), lan[0], mon, boiCanhNgay(duLieu, bg.monId, mucId, cb.ngay), cb.gio); };
      suaCau.soDung = Math.max(0, (bg.soDung || 0) - demDung(lanCu) + demDung(lan));
      suaCau.dungLanCuoi = lan[lan.length - 1].dung;
      if (muc) {
        // Đã học xong thì giữ mục, chỉ đổi màu, dù điểm mới dưới 70%.
        var m = giuLichNeuKhongDoi(taoMuc(), muc);
        ghiRa(m.lichSu[0], 0); ghiMau(m); demNgay(muc.mau, m.mau);
        them('update', 'muc/' + mucId, Object.assign(layTruong(m, TRUONG_LICH), { lichSu: m.lichSu }));
      } else if (dat && !bg.mucId) {
        var mMoi = taoMuc(), idMoi = taoId(bg.monId, 'm');
        ghiRa(mMoi.lichSu[0], 0); ghiMau(mMoi); demNgay(null, mMoi.mau);
        them('set', 'muc/' + idMoi, mMoi);
        Object.assign(suaCau, { mucId: idMoi, daHoc: true, ngayHoc: cb.ngay });
        kqBan.hocXong = true;
        if (chung.choBan) suaCau.choBan = Object.assign({}, chung.choBan, { mucId: idMoi });
      } else if (dat && !bg.daHoc) {
        Object.assign(suaCau, { daHoc: true, ngayHoc: cb.ngay });
      }
    }
    them('update', khoa, suaCau);
    return tt;
  }

  /* ===================== 4.15 Rep (Quy chuẩn rep) ===================== */

  var TRANG_THAI_REP = ['cao', 'binh-thuong', 'yeu', 'can'];
  var BANG_REP = {
    'cao': { doDai: 60, doDaiMin: 60, doDaiMax: 60, nghi: 25, nghiMin: 20, nghiMax: 30, nghiDai: 35, nghiDaiMin: 30, nghiDaiMax: 45 },
    'binh-thuong': { doDai: 45, doDaiMin: 45, doDaiMax: 50, nghi: 10, nghiMin: 10, nghiMax: 15 },
    'yeu': { doDai: 25, doDaiMin: 25, doDaiMax: 25, nghi: 5, nghiMin: 5, nghiMax: 5, nghiDai: 20, nghiDaiMin: 15, nghiDaiMax: 25 }
  };
  var REP_TOI_THIEU = 10, REP_GIA_HAN_TU = 50, REP_TOI_DA = 90, REP_NGHI_DAI_SAU = 75, REP_YEU_NGHI_DAI_MOI = 4;
  var LOI_KHUYEN_CAN = 'Trạng thái Cạn: không mở rep tập trung. Nghỉ, vận động nhẹ, ngủ ngắn 10–20 phút, hoặc làm việc hành chính không quá 15 phút.';
  var LOI_NHAC_DO_3_REP = 'Việc này đã dở 3 rep liên tiếp — dấu hiệu phải đổi cách, không phải thêm giờ: chia việc nhỏ hơn, đổi sang khung giờ tỉnh táo hơn, hoặc quay về làm phần nền trước.';

  /**
   * Gợi ý độ dài rep theo trạng thái và phần trần còn lại (phút).
   * Trả { moDuoc, lyDo ("can"·"het-tran"·null), doDai, min, max, rutNgan, loiKhuyen }.
   */
  function goiYDoDaiRep(trangThai, conLaiTran) {
    if (TRANG_THAI_REP.indexOf(trangThai) < 0) throw new Error('Trạng thái không hợp lệ.');
    if (trangThai === 'can') return { moDuoc: false, lyDo: 'can', doDai: 0, min: 0, max: 0, rutNgan: false, loiKhuyen: LOI_KHUYEN_CAN };
    var b = BANG_REP[trangThai], con = Math.max(0, Math.floor(Number(conLaiTran) || 0));
    if (con < REP_TOI_THIEU) {
      return { moDuoc: false, lyDo: 'het-tran', doDai: 0, min: 0, max: 0, rutNgan: false,
        loiKhuyen: 'Đã gần chạm trần tập trung hôm nay (còn ' + con + ' phút): không mở thêm rep tập trung.' };
    }
    return { moDuoc: true, lyDo: null, doDai: Math.min(b.doDai, con), min: Math.min(b.doDaiMin, con), max: Math.min(b.doDaiMax, con),
      rutNgan: con < b.doDai, loiKhuyen: null };
  }

  /** Kiểm độ dài người dùng chọn: số nguyên trong [min, max] của gợi ý. Trả số phút hoặc ném lỗi. */
  function kiemDoDaiRep(trangThai, phut, conLaiTran) {
    var g = goiYDoDaiRep(trangThai, conLaiTran);
    if (!g.moDuoc) throw new Error(g.loiKhuyen);
    var x = phut === undefined || phut === null || phut === '' ? g.doDai : Number(phut);
    if (!isFinite(x) || Math.round(x) !== x || x < g.min || x > g.max) {
      throw new Error('Độ dài rep phải từ ' + g.min + ' đến ' + g.max + ' phút.');
    }
    return x;
  }

  /** Số rep Yếu liên tiếp ở cuối danh sách rep trong ngày (đã xếp theo batDau tăng dần). */
  function soRepYeuLienTiep(cacRep) {
    var n = 0;
    for (var i = cacRep.length - 1; i >= 0; i--) { if (cacRep[i].trangThai === 'yeu') n++; else break; }
    return n;
  }

  /**
   * Gợi ý nghỉ sau rep. phutHocThat: độ dài thật của rep vừa đóng. soYeuLienTiep: tính cả rep vừa đóng.
   * Trả { phut, min, max, dai }.
   */
  function goiYNghiRep(trangThai, phutHocThat, soYeuLienTiep) {
    var b = BANG_REP[trangThai];
    if (!b) throw new Error('Trạng thái không hợp lệ.');
    var dai = (trangThai === 'cao' && phutHocThat > REP_NGHI_DAI_SAU) ||
      (trangThai === 'yeu' && soYeuLienTiep > 0 && soYeuLienTiep % REP_YEU_NGHI_DAI_MOI === 0);
    return dai ? { phut: b.nghiDai, min: b.nghiDaiMin, max: b.nghiDaiMax, dai: true }
      : { phut: b.nghi, min: b.nghiMin, max: b.nghiMax, dai: false };
  }

  /** Khóa "cùng việc" của rep: môn, hoặc tên việc khác (bỏ dấu, chữ thường). */
  function khoaViecRep(o) {
    if (o.monId) return 'mon:' + o.monId;
    var ten = String(o.viecKhac || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .toLowerCase().replace(/\s+/g, ' ').trim();
    return 'khac:' + ten;
  }

  /** Nhắc "dở 3 rep": 3 rep đã đóng gần nhất (mới nhất trước) đều đạt dưới mục tiêu. */
  function nhacDo3Rep(cacRepDaDongMoiTruoc) {
    var ba = cacRepDaDongMoiTruoc.slice(0, 3);
    return ba.length === 3 && ba.every(function (r) {
      return typeof r.soMucTieu === 'number' && typeof r.dat === 'number' && r.dat < r.soMucTieu;
    });
  }

  /** Phút học và phút vượt khi rep kết thúc lúc ketThucMs. */
  function tinhPhutRep(rep, ketThucMs) {
    return {
      phutHoc: Math.max(0, Math.round((ketThucMs - rep.batDau) / 60000)),
      phutVuot: Math.max(0, Math.round((ketThucMs - rep.ketThucDuKien) / 60000))
    };
  }

  /** Được gia hạn lúc nowMs không: rep Cao, chưa gia hạn, đang học, từ phút 50 đến trước giờ kết thúc dự kiến. */
  function coTheGiaHanRep(rep, nowMs) {
    return rep.trangThai === 'cao' && !rep.giaHan && rep.pha === 'hoc' &&
      nowMs >= rep.batDau + REP_GIA_HAN_TU * 60000 && nowMs < rep.ketThucDuKien;
  }

  /* ===================== 4.5 Được ôn trắc nghiệm ===================== */

  function duocOnTracNghiem(muc, mon, t) {
    if (!muc.lanCuoi || muc.trangThai === 'moi' || muc.khoaNhoLai || (muc.cap || 1) > 2) return false;
    if (laMonTracNghiem(mon)) return true;
    var con = soNgayDenThi(mon, t);
    if (con !== null && con <= 7) return false;
    var ba = (muc.lichSu || []).filter(function (l) { return l.phanTram !== null && l.phanTram !== undefined; })
      .slice(-3).map(function (l) { return l.phanTram; });
    var tb = ba.length ? ba.reduce(function (a, b) { return a + b; }, 0) / ba.length : 0;
    var gioiHan = tb >= 85 ? 3 : tb >= 50 ? 2 : 1;
    return (muc.luotTN || 0) < gioiHan;
  }

  /* ===================== 4.7 Đường quên FSRS ===================== */

  /** Khả năng nhớ ước tính (0–1) hôm nay, hoặc null nếu chưa đủ dữ liệu. */
  function khaNangNho(muc, t) {
    if (!muc.lanCuoi || !muc.khoang) return null;
    var d = Math.max(0, soNgay(muc.lanCuoi, t));
    return Math.pow(1 + (19 / 81) * d / muc.khoang, -0.5);
  }

  function mauTuR(R) {
    if (R === null) return null;
    return R >= 0.85 ? 'xanh' : R >= 0.5 ? 'vang' : 'do';
  }

  /** Màu hiện tại = màu thấp hơn giữa màu đã chấm và màu từ R. Không ghi vào dữ liệu. */
  function mauHienTai(muc, t) {
    var a = muc.mau || null, b = mauTuR(khaNangNho(muc, t));
    if (!a) return b;
    if (!b) return a;
    return THU_TU_MAU[a] <= THU_TU_MAU[b] ? a : b;
  }

  /** Số ngày nữa (tính từ t) đến khi R rơi dưới 50%. 0 nếu đã dưới. null nếu chưa tính được. */
  function soNgayDenDuoi50(muc, t) {
    if (!muc.lanCuoi || !muc.khoang) return null;
    var dNguong = Math.ceil(((1 / 0.25) - 1) * muc.khoang * 81 / 19);
    return Math.max(0, dNguong - soNgay(muc.lanCuoi, t));
  }

  function soNgayQuaHan(muc, t) {
    return muc.ngayOnKe && muc.ngayOnKe < t ? soNgay(muc.ngayOnKe, t) : 0;
  }

  /** Gói thông tin hiển thị một mục. */
  function thongTinMuc(muc, t) {
    var R = khaNangNho(muc, t);
    return {
      mauHienTai: mauHienTai(muc, t),
      R: R === null ? null : Math.round(R * 100),
      soNgayDenDuoi50: soNgayDenDuoi50(muc, t),
      quaHan: soNgayQuaHan(muc, t)
    };
  }

  /* ===================== 4.6 Đến hạn hôm nay ===================== */

  function denHanHomNay(muc, mon, t) {
    if (!muc.lanCuoi || muc.trangThai === 'moi' || muc.lanCuoi === t) return false;
    if (mon && mon.ngayThi && t >= mon.ngayThi) return false;
    if (muc.ngayOnKe && muc.ngayOnKe <= t) return true;
    if (mon && mon.ngayThi) {
      var con = soNgay(t, mon.ngayThi);
      if (con === 1) return true;
      if (con >= 2 && con <= 3) {
        var mau = mauHienTai(muc, t);
        var batDauCuaSo = congNgay(mon.ngayThi, -3);
        if ((mau === 'do' || mau === 'vang') && muc.lanCuoi < batDauCuaSo) return true;
      }
    }
    return false;
  }

  /**
   * Danh sách đến hạn của MỘT môn, đã xếp ưu tiên và chia theo ngân sách.
   * Trả { homNay: [muc], doiSau: [muc] } — Đỏ không bao giờ bị dời.
   */
  function danhSachDenHan(cacMuc, mon, t, nganSach) {
    var ds = cacMuc.filter(function (m) { return denHanHomNay(m, mon, t); });
    ds.sort(function (a, b) {
      var ma = THU_TU_MAU[mauHienTai(a, t)] || 0, mb = THU_TU_MAU[mauHienTai(b, t)] || 0;
      if (ma !== mb) return ma - mb;
      var ra = khaNangNho(a, t), rb = khaNangNho(b, t);
      return (ra === null ? 1 : ra) - (rb === null ? 1 : rb);
    });
    var homNay = [], doiSau = [], tong = 0;
    ds.forEach(function (m) {
      var p = uocLuongPhut(m);
      if (!nganSach || mauHienTai(m, t) === 'do' || tong + p <= nganSach) {
        homNay.push(m);
        tong += p;
      } else {
        doiSau.push(m);
      }
    });
    return { homNay: homNay, doiSau: doiSau, phut: Math.round(tong) };
  }

  /* ===================== 4.8 Hệ số môn ===================== */

  /** Trả các trường mới cho mon, hoặc null nếu không đổi. */
  function capNhatHeSoMon(mon, cacMucCuaMon, t) {
    if (mon.heSoNgay === t) return null;
    var tu = congNgay(t, -13);
    var luot = [];
    cacMucCuaMon.forEach(function (m) {
      (m.lichSu || []).forEach(function (l) {
        if (l.loai === 'on' && l.ngay >= tu && l.ngay <= t) luot.push(l);
      });
    });
    if (luot.length < 10) return null;
    var tiLe = luot.filter(function (l) { return l.mau === 'xanh'; }).length / luot.length;
    var hn = mon.heSo || 1;
    if (tiLe > 0.9) hn *= 1.1;
    else if (tiLe < 0.8) hn *= 0.85;
    return { heSo: lamTron2(kep(hn, 0.6, 2.0)), heSoNgay: t, tiLeNho: Math.round(tiLe * 100) };
  }

  /* ===================== 4.13 Thứ tự câu theo nhóm ===================== */

  /**
   * Xáo theo nhóm: mỗi nhóm (trường nhom, không có thì chuDe) đi liền nhau,
   * trong nhóm giữ thứ tự thuTuNhom. ngauNhien: hàm trả số trong [0,1), mặc định Math.random.
   */
  function xepTheoNhom(cacCau, ngauNhien) {
    var r = ngauNhien || Math.random;
    var nhom = {}, thuTuGap = [];
    cacCau.forEach(function (c) {
      var k = c.nhom || ('chu-de:' + (c.chuDe || ''));
      if (!nhom[k]) { nhom[k] = []; thuTuGap.push(k); }
      nhom[k].push(c);
    });
    for (var i = thuTuGap.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = thuTuGap[i]; thuTuGap[i] = thuTuGap[j]; thuTuGap[j] = tmp;
    }
    var kq = [];
    thuTuGap.forEach(function (k) {
      nhom[k].sort(function (a, b) { return (a.thuTuNhom || 0) - (b.thuTuNhom || 0); });
      kq = kq.concat(nhom[k]);
    });
    return kq;
  }

  /* ===================== 7. Lịch [Ôn] mong muốn ===================== */

  function cacCaLop(cauHinh, ngay) {
    var lop = (cauHinh && cauHinh.lop) || {};
    var ca = lop[String(thuTrongTuan(ngay))] || [];
    if (ca.length && typeof ca[0] === 'string') ca = [ca];
    return ca.map(function (c) { return [phutTuGio(c[0]), phutTuGio(c[1])]; })
      .sort(function (a, b) { return a[0] - b[0]; });
  }

  /** Dời giờ bắt đầu ra khỏi giờ lớp (kể cả 30 phút trước giờ vào). */
  function tranhGioLop(cauHinh, ngay, batDau, phut) {
    var ca = cacCaLop(cauHinh, ngay);
    var doi = true;
    while (doi) {
      doi = false;
      for (var i = 0; i < ca.length; i++) {
        if (batDau < ca[i][1] && batDau + phut > ca[i][0] - 30) { batDau = ca[i][1]; doi = true; }
      }
    }
    return batDau;
  }

  /**
   * Danh sách sự kiện [Ôn] 7 ngày tới, mỗi môn một sự kiện mỗi khung; trùng giờ thì chia phiên nối tiếp
   * (SPEC mục 7). Gửi lên máy chủ qua luuLuot.
   * duLieu: toàn bộ webhoc-data. thoiDiem: để kiểm thử, mặc định bây giờ.
   */
  function tinhLichMongMuon(duLieu, thoiDiem) {
    var hien = bayGio(thoiDiem);
    var t = hien.ngay, gioNay = phutTuGio(hien.gio);
    var cauHinh = duLieu.cauHinh || {};
    var gioNgung = phutTuGio(cauHinh.gioNgung || '22:30');
    var khung = {};

    function them(monId, ngay, gioHen, muc) {
      var g = gioHen ? Math.floor(phutTuGio(gioHen) / 60) * 60 : 20 * 60;
      var k = monId + '|' + ngay + '|' + g;
      if (!khung[k]) khung[k] = { monId: monId, ngay: ngay, batDau: g, cacMuc: [] };
      khung[k].cacMuc.push(muc);
    }

    Object.keys(duLieu.mon || {}).forEach(function (monId) {
      var mon = duLieu.mon[monId];
      var cacMuc = Object.keys(duLieu.muc || {}).map(function (id) {
        return Object.assign({ id: id }, duLieu.muc[id]);
      }).filter(function (m) { return m.monId === monId; });

      danhSachDenHan(cacMuc, mon, t, cauHinh.nganSach).homNay.forEach(function (m) { them(monId, t, m.gioHen, m); });
      for (var i = 1; i <= 7; i++) {
        var ngay = congNgay(t, i);
        cacMuc.forEach(function (m) {
          if (m.ngayOnKe === ngay && m.trangThai !== 'moi') them(monId, ngay, m.gioHen, m);
        });
      }
    });

    var gianCach = cauHinh.gianCachPhien === undefined ? 5 : Number(cauHinh.gianCachPhien) || 0;
    var theoNgay = {};

    function tinhPhut(cacMuc) {
      return Math.max(10, Math.ceil(cacMuc.reduce(function (s, m) { return s + uocLuongPhut(m); }, 0) / 5) * 5);
    }
    function datVaoNgay(sk) { (theoNgay[sk.ngay] = theoNgay[sk.ngay] || []).push(sk); }

    /** Kết thúc sau giờ ngưng → sang hôm sau, ngay sau ca học cuối (phương án B). */
    function sangHomSau(sk) {
      var ngay = congNgay(sk.ngay, 1), ca = cacCaLop(cauHinh, ngay), b;
      if (ca.length) b = ca[ca.length - 1][1];
      else b = sk.gioHen + sk.phut <= gioNgung ? sk.gioHen : 20 * 60;
      sk.ngay = ngay;
      sk.batDau = tranhGioLop(cauHinh, ngay, b, sk.phut);
    }

    // Bước 1: mỗi khung (môn · ngày · giờ hẹn) thành một sự kiện tại điểm tới hạn.
    Object.keys(khung).forEach(function (k) {
      var kh = khung[k];
      var sk = { monId: kh.monId, ngay: kh.ngay, gioHen: kh.batDau, cacMuc: kh.cacMuc.slice(), phut: tinhPhut(kh.cacMuc) };
      sk.batDau = tranhGioLop(cauHinh, sk.ngay, sk.gioHen, sk.phut);
      if (sk.ngay === t && sk.batDau < gioNay + 5) {
        sk.batDau = tranhGioLop(cauHinh, sk.ngay, Math.ceil((gioNay + 5) / 15) * 15, sk.phut);
      }
      if (sk.batDau + sk.phut > gioNgung) sangHomSau(sk);
      datVaoNgay(sk);
    });

    /** Thứ tự phiên khi trùng giờ: môn còn ≤ 3 ngày đến thi trước (thi sớm hơn trước);
     *  còn lại môn thuộc kém hơn trước: màu yếu nhất của các mục, rồi % nhớ trung bình thấp hơn. */
    function uuTien(sk) {
      var mon = duLieu.mon[sk.monId] || {};
      var con = mon.ngayThi ? soNgay(sk.ngay, mon.ngayThi) : null;
      var mau = 2, tongR = 0, soR = 0;
      sk.cacMuc.forEach(function (m) {
        var mm = mauHienTai(m, sk.ngay);
        if (mm) mau = Math.min(mau, THU_TU_MAU[mm]);
        var R = khaNangNho(m, sk.ngay);
        if (R !== null) { tongR += R; soR++; }
      });
      return { gap: con !== null && con >= 1 && con <= 3, con: con, mau: mau, R: soR ? tongR / soR : 1 };
    }
    function soSanh(a, b) {
      var x = a._uu, y = b._uu;
      if (x.gap !== y.gap) return x.gap ? -1 : 1;
      if (x.gap && x.con !== y.con) return x.con - y.con;
      if (x.mau !== y.mau) return x.mau - y.mau;
      if (x.R !== y.R) return x.R - y.R;
      if (a._bd0 !== b._bd0) return a._bd0 - b._bd0;
      return a.monId < b.monId ? -1 : 1;
    }
    function chong(a, b) { return a.batDau < b.batDau + b.phut && b.batDau < a.batDau + a.phut; }

    /** Xếp nối tiếp một cụm trùng giờ thành phiên 1, 2, …; trả giờ kết thúc. */
    function xepCum(cum, ngay) {
      cum.forEach(function (sk) { sk._uu = uuTien(sk); });
      cum.sort(soSanh);
      var batDau = Math.min.apply(null, cum.map(function (sk) { return sk._bd0; }));
      var ketThuc = batDau;
      cum.forEach(function (sk, i) {
        sk.batDau = tranhGioLop(cauHinh, ngay, i === 0 ? batDau : ketThuc + gianCach, sk.phut);
        ketThuc = sk.batDau + sk.phut;
        sk.phien = cum.length > 1 ? i + 1 : null;
      });
      return ketThuc;
    }

    function giaiNgay(ngay) {
      var ds = theoNgay[ngay];
      // Cùng một môn chồng giờ thì gộp thành một sự kiện (mỗi môn một sự kiện, không chia phiên với chính nó).
      var gop = true;
      while (gop) {
        gop = false;
        for (var i = 0; i < ds.length && !gop; i++) {
          for (var j = i + 1; j < ds.length && !gop; j++) {
            if (ds[i].monId === ds[j].monId && chong(ds[i], ds[j])) {
              var a = ds[i], b = ds[j];
              a.cacMuc = a.cacMuc.concat(b.cacMuc);
              a.batDau = Math.min(a.batDau, b.batDau);
              a.gioHen = Math.min(a.gioHen, b.gioHen);
              a.phut = tinhPhut(a.cacMuc);
              ds.splice(j, 1);
              gop = true;
            }
          }
        }
      }
      var lap = true;
      while (lap) {
        lap = false;
        ds.forEach(function (sk) { if (sk._bd0 === undefined) sk._bd0 = sk.batDau; sk.batDau = sk._bd0; sk.phien = null; });
        ds.sort(function (a, b) { return a._bd0 - b._bd0; });
        var i = 0;
        while (i < ds.length) {
          var cum = [ds[i]], ketThuc = ds[i]._bd0 + ds[i].phut, j = i + 1;
          while (j < ds.length && ds[j]._bd0 < ketThuc) {
            cum.push(ds[j]);
            ketThuc = xepCum(cum, ngay);
            j++;
          }
          i = j;
        }
        // Phiên bị đẩy quá giờ ngưng → sang hôm sau, xếp lại ngày này.
        for (var k = ds.length - 1; k >= 0; k--) {
          if (ds[k].batDau + ds[k].phut > gioNgung) {
            var sk = ds.splice(k, 1)[0];
            delete sk._bd0;
            sangHomSau(sk);
            datVaoNgay(sk);
            lap = true;
          }
        }
      }
    }

    // Bước 2: xếp từng ngày theo thứ tự; ngày mới phát sinh do dời cũng được xếp.
    var daXep = {};
    for (;;) {
      var conLai = Object.keys(theoNgay).filter(function (n) { return !daXep[n]; }).sort();
      if (!conLai.length) break;
      daXep[conLai[0]] = true;
      giaiNgay(conLai[0]);
    }

    var ketQua = [];
    Object.keys(theoNgay).sort().forEach(function (ngay) {
      theoNgay[ngay].forEach(function (sk) {
        var mon = duLieu.mon[sk.monId];
        var ten = (mon && mon.ten) || sk.monId;
        var gio = gioTuPhut(sk.batDau);
        ketQua.push({
          khoa: sk.monId + '_' + ngay + '_' + gio.replace(':', ''),
          monId: sk.monId, ngay: ngay, gio: gio, phut: sk.phut, phien: sk.phien || null,
          ids: sk.cacMuc.map(function (m) { return m.id; }),
          tieuDe: '[Ôn] ' + ten + (sk.phien ? ' · Phiên ' + sk.phien : '') + ' · ' + sk.cacMuc.length + ' mục',
          moTa: sk.cacMuc.map(function (m) { return '• ' + m.tieuDe; }).join('\n')
        });
      });
    });
    return ketQua.sort(function (a, b) {
      return a.ngay !== b.ngay ? (a.ngay < b.ngay ? -1 : 1) : a.gio !== b.gio ? (a.gio < b.gio ? -1 : 1) : (a.phien || 0) - (b.phien || 0);
    });
  }

  /* ===================== Bối cảnh tính một lượt ===================== */

  /**
   * ctx cho capNhatSauLuot của một môn: hôm nay, ngân sách, phút đã xếp theo ngày
   * (tính từ các mục của môn, bỏ qua mục boQuaId đang được chấm).
   */
  function boiCanhLuot(duLieu, monId, boQuaId, thoiDiem) {
    var tai = {};
    Object.keys(duLieu.muc || {}).forEach(function (id) {
      var m = duLieu.muc[id];
      if (id === boQuaId || m.monId !== monId || !m.ngayOnKe) return;
      tai[m.ngayOnKe] = (tai[m.ngayOnKe] || 0) + uocLuongPhut(m);
    });
    return { t: bayGio(thoiDiem).ngay, phutTheoNgay: tai, nganSach: (duLieu.cauHinh || {}).nganSach || 60 };
  }

  /* ===================== Xuất ===================== */

  var ThuatToan = {
    bayGio: bayGio, congNgay: congNgay, soNgay: soNgay, thuTrongTuan: thuTrongTuan,
    soNgayDenThi: soNgayDenThi, demNguocThi: demNguocThi, laMonTracNghiem: laMonTracNghiem,
    mauTuKetQua: mauTuKetQua, mauTracNghiem: mauTracNghiem, uocLuongPhut: uocLuongPhut,
    capNhatSauLuot: capNhatSauLuot, mucMoi: mucMoi,
    cauHocDung: cauHocDung, mauLanDauCauHoc: mauLanDauCauHoc, taoMucTuCauHoc: taoMucTuCauHoc,
    duocOnTracNghiem: duocOnTracNghiem,
    khaNangNho: khaNangNho, mauHienTai: mauHienTai, soNgayDenDuoi50: soNgayDenDuoi50,
    soNgayQuaHan: soNgayQuaHan, thongTinMuc: thongTinMuc,
    denHanHomNay: denHanHomNay, danhSachDenHan: danhSachDenHan,
    capNhatHeSoMon: capNhatHeSoMon, xepTheoNhom: xepTheoNhom,
    tinhLichMongMuon: tinhLichMongMuon, boiCanhLuot: boiCanhLuot,
    dapAnCauHoc: dapAnCauHoc, chonCauLuotHoc: chonCauLuotHoc, taoLuotHoc: taoLuotHoc,
    cauKeLuotHoc: cauKeLuotHoc, ghiTraLoiHoc: ghiTraLoiHoc, ketThucLuotHoc: ketThucLuotHoc,
    chiaPhanOn: chiaPhanOn, taoLuotOn: taoLuotOn, cauKeLuotOn: cauKeLuotOn, capCauOn: capCauOn,
    ghiTraLoiOn: ghiTraLoiOn, ketThucLuotOn: ketThucLuotOn,
    // 4.10 Sổ lỗi
    LOAI_LOI: LOAI_LOI, saiGiTuKetQua: saiGiTuKetQua, loaiLoiTuKetQua: loaiLoiTuKetQua,
    loiDangMoCuaMuc: loiDangMoCuaMuc, gopLanSai: gopLanSai, ketQuaLamLai: ketQuaLamLai,
    // 6.3 Áp điểm hai bên bàn
    TRUONG_LICH: TRUONG_LICH, chonCauBan: chonCauBan, ganChoBan: ganChoBan, apKetQuaBan: apKetQuaBan,
    // 4.15 Rep
    TRANG_THAI_REP: TRANG_THAI_REP, BANG_REP: BANG_REP, REP_TOI_THIEU: REP_TOI_THIEU, REP_GIA_HAN_TU: REP_GIA_HAN_TU,
    REP_TOI_DA: REP_TOI_DA, LOI_KHUYEN_CAN: LOI_KHUYEN_CAN, LOI_NHAC_DO_3_REP: LOI_NHAC_DO_3_REP,
    goiYDoDaiRep: goiYDoDaiRep, kiemDoDaiRep: kiemDoDaiRep, soRepYeuLienTiep: soRepYeuLienTiep, goiYNghiRep: goiYNghiRep,
    khoaViecRep: khoaViecRep, nhacDo3Rep: nhacDo3Rep, tinhPhutRep: tinhPhutRep, coTheGiaHanRep: coTheGiaHanRep
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = ThuatToan;
  else goc.ThuatToan = ThuatToan;
})(typeof window !== 'undefined' ? window : this);
