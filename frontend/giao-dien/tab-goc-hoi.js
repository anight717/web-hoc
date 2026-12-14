/**
 * Web học — Tab Góc hỏi, chấm lại và hộp thư Claude (T19, T41, T43; SPEC.md mục 3.2, 3.4, 6.2, 6.3, 6.6, 10).
 * Chỉ gọi WebHocGocHoi, WebHocDuLieu (cauDangLam, sự kiện cap-nhat/cau-dang-lam) và tiện ích trong WebHocUI.
 * Không gọi fetch, không innerHTML, không alert/confirm/prompt, không thêm localStorage,
 * không gọi thẳng WebHocAPI hay ThuatToan, không dùng hàm bắt đầu bằng dấu gạch dưới.
 */
(function (goc, taiLieu) {
  'use strict';

  var DANH_SACH_PHIEN = [
    { ma: null, nhan: 'Tự chọn' },
    { ma: 'gemini', nhan: 'Gemini' },
    { ma: 'claude', nhan: 'Claude' }
  ];

  var NHAN_LUA_CHON = {
    'thu-lai': 'Thử lại',
    'gemini': 'Để Gemini trả lời',
    'claude': 'Để Claude trả lời',
    'gui-thu': 'Gửi thư cho Claude',
    'de-sau': 'Để sau'
  };

  var TAB_THEO_LOAI = {
    'hoc': { id: 'hoc', ten: 'Học' },
    'on': { id: 'on-tap', ten: 'Ôn tập' },
    'lam-lai': { id: 'so-loi', ten: 'Sổ lỗi' }
  };

  var THU_TU_CHAM_LAI = {
    'cho-chon': 0,
    'xong': 1,
    'dang-ban': 2
  };

  var NHAN_TRANG_THAI_CL = {
    'dang-ban': { chu: 'Hai bên đang chấm', lop: 'nhan-dang-cho' },
    'cho-chon': { chu: 'Chờ bạn chọn điểm', lop: 'nhan-canh-bao' },
    'xong': { chu: 'Đã có kết quả', lop: 'nhan-ok' }
  };

  var NHAN_LOAI_CL = {
    'hoc': 'Học',
    'on': 'Ôn tập'
  };

  var NHAN_CACH_CL = {
    'dang-ban': 'Đang bàn',
    'thong-nhat': 'Hai bên thống nhất',
    'dung-lai': 'Dùng lại kết quả đã thống nhất',
    'chi-claude': 'Claude chấm, chưa được Gemini đối chiếu',
    'lech': 'Hai bên còn lệch',
    'khong-co': 'Chưa bàn được, đã gửi thư cho Claude'
  };

  var NHAN_LY_DO_CL = {
    'khong-dong-y': 'Bạn không đồng ý điểm',
    'sai-ban-chat': 'Sai bản chất',
    'kho': 'Câu khó hoặc chấm chưa chắc',
    'het-luot-gemini': 'Gemini chưa chấm được'
  };

  var NHAN_NGUOI_CHAM_CL = {
    'gemini': 'Gemini',
    'gemini-nhanh': 'Gemini chấm nhanh',
    'claude': 'Claude',
    'hai-ben': 'Hai bên',
    'tu-cham': 'Tự chấm'
  };

  var NHAN_BEN_CL = {
    'claude': 'Claude',
    'gemini': 'Gemini'
  };

  var trangThai = {
    daGanDOM: false,
    daDungKhung: false,
    daBatChamLai: false,
    dangGuiThu: false,
    dangTaiThu: false,
    loiTaiThu: '',
    loiSoan: '',
    maCauDangLamCuoi: null,
    moTranhLuan: {}, // tin.id -> true nếu người dùng đang mở phần tranh luận
    moThuGon: {},    // tin.id -> true nếu người dùng mở trao đổi cũ bị thu gọn
    dangXuLyTin: {}, // tin.id -> true khi đang gọi dongYDo
    dangDanhDauThu: {}, // thu.id -> true khi đang gọi danhDauDaXem
    moChamLai: {},        // khoa -> boolean trạng thái đóng/mở phần thu gọn trong Chấm lại
    dangChonDiem: {},     // khoa|ma -> "claude" | "gemini" khi đang lưu chonDiem
    dangDaXemChamLai: {}, // khoa -> true khi đang gọi daXemChamLai
    loiChamLai: {},       // khoa -> chuỗi lỗi hiển thị ngay trong thẻ

    hopThoaiCuocMoi: {
      dangMo: false,
      phanTuTruoc: null
    }
  };

  var nutDOM = {
    vungDangLam: null,
    vungPhien: null,
    oHoi: null,
    vungXemTruoc: null,
    vungLoiSoan: null,
    nutHoi: null,
    nutHoiKy: null,
    nutGuiClaude: null,
    nutCuocMoi: null,
    vungChamLai: null,
    vungTin: null,
    vungHopThu: null
  };

  /* ===================== Tiện ích chung ===================== */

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

  function giaiThichLoi(loi) {
    if (!loi) return 'Đã xảy ra lỗi không xác định. Vui lòng thử lại.';
    return loi.thongBao || loi.message || String(loi);
  }

  function thongBao(noiDung, loai) {
    if (goc.WebHocUI && typeof goc.WebHocUI.thongBao === 'function') {
      goc.WebHocUI.thongBao(noiDung, loai);
    }
  }

  function chuyenTab(tabId) {
    if (goc.WebHocUI && typeof goc.WebHocUI.chuyenTab === 'function') {
      goc.WebHocUI.chuyenTab(tabId);
    }
  }

  function vungTab() {
    if (goc.WebHocUI && typeof goc.WebHocUI.vungTab === 'function') {
      return goc.WebHocUI.vungTab('goc-hoi');
    }
    return taiLieu.querySelector('[data-vung-tab="goc-hoi"]');
  }

  function dinhDangGio(ms) {
    if (!ms) return '';
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    var h = String(d.getHours()).padStart(2, '0');
    var m = String(d.getMinutes()).padStart(2, '0');
    return h + ':' + m;
  }

  function dinhDangNgayGio(chuoi) {
    if (!chuoi) return '';
    var s = String(chuoi).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(s);
    if (m) {
      return (m[4] ? m[4] + ':' + m[5] + ' ' : '') + m[3] + '/' + m[2] + '/' + m[1];
    }
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' +
      String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }

  function dinhDangNgay(chuoi) {
    if (!chuoi) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(chuoi).trim());
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    return dinhDangNgayGio(chuoi);
  }

  function chuanChu(s) {
    return String(s || '').trim().toLowerCase();
  }

  function laLinkHttps(url) {
    return typeof url === 'string' && /^https:\/\/[^\s<>"]+$/i.test(url.trim());
  }

  function coGiamChuyenDong() {
    return !!(goc.matchMedia && goc.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function layBaiDangGo() {
    if (!goc.WebHocGocHoi || !goc.WebHocUI || !goc.WebHocUI.baiDangGo) return '';
    try {
      var xt = goc.WebHocGocHoi.xemTruoc('', {});
      var dl = xt && xt.dangLam;
      if (dl && typeof goc.WebHocUI.baiDangGo[dl.loai] === 'function') {
        return String(goc.WebHocUI.baiDangGo[dl.loai]() || '');
      }
    } catch (e) { /* bỏ qua */ }
    return '';
  }

  /* ===================== Vẽ Markdown an toàn (createElement + textContent) ===================== */

  function tachDauCuoiUrl(raw) {
    var url = raw;
    var du = '';
    while (url.length > 8) {
      var cuoi = url.charAt(url.length - 1);
      if (cuoi === ')' && (url.split('(').length - 1) < (url.split(')').length - 1)) {
        du = cuoi + du;
        url = url.slice(0, -1);
      } else if ('.,;:!?\'"'.indexOf(cuoi) >= 0) {
        du = cuoi + du;
        url = url.slice(0, -1);
      } else {
        break;
      }
    }
    return { url: url, du: du };
  }

  function taoTheLink(nhan, url) {
    var a = taiLieu.createElement('a');
    a.className = 'gh-md-link';
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = nhan;
    return a;
  }

  function veNoiTuyen(cha, chu) {
    var s = String(chu || '');
    var i = 0;
    var n = s.length;
    var buf = '';

    function xaBuf() {
      if (buf) {
        cha.appendChild(taiLieu.createTextNode(buf));
        buf = '';
      }
    }

    while (i < n) {
      // **đậm**
      if (s.charAt(i) === '*' && s.charAt(i + 1) === '*') {
        var dongDam = s.indexOf('**', i + 2);
        if (dongDam > i + 2) {
          xaBuf();
          var st = taiLieu.createElement('strong');
          veNoiTuyen(st, s.slice(i + 2, dongDam));
          cha.appendChild(st);
          i = dongDam + 2;
          continue;
        }
      }

      // `mã ngắn`
      if (s.charAt(i) === '`') {
        var dongCode = s.indexOf('`', i + 1);
        if (dongCode > i + 1) {
          xaBuf();
          cha.appendChild(tao('code', 'gh-md-code', s.slice(i + 1, dongCode)));
          i = dongCode + 1;
          continue;
        }
      }

      // [nhãn](https://...)
      if (s.charAt(i) === '[') {
        var mLink = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/.exec(s.slice(i));
        if (mLink && laLinkHttps(mLink[2])) {
          xaBuf();
          cha.appendChild(taoTheLink(mLink[1], mLink[2].trim()));
          i += mLink[0].length;
          continue;
        }
      }

      // Link trần https://...
      if ((s.charAt(i) === 'h' || s.charAt(i) === 'H') && /^https:\/\//i.test(s.slice(i, i + 8))) {
        var mUrl = /^https:\/\/[^\s<>]+/i.exec(s.slice(i));
        if (mUrl) {
          var tach = tachDauCuoiUrl(mUrl[0]);
          if (laLinkHttps(tach.url)) {
            xaBuf();
            cha.appendChild(taoTheLink(tach.url, tach.url));
            if (tach.du) buf += tach.du;
            i += mUrl[0].length;
            continue;
          }
        }
      }

      buf += s.charAt(i);
      i += 1;
    }
    xaBuf();
  }

  function laDongPhanCachBang(dong) {
    var t = String(dong || '').trim();
    if (t.indexOf('-') < 0) return false;
    return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(t) ||
      /^\|?\s*:?-{2,}:?\s*\|$/.test(t);
  }

  function tachOChuaBang(dong) {
    var t = String(dong || '').trim();
    if (t.charAt(0) === '|') t = t.slice(1);
    if (t.charAt(t.length - 1) === '|') t = t.slice(0, -1);
    return t.split('|').map(function (o) { return o.trim(); });
  }

  function phanTichDongDS(dong) {
    var mUl = /^([ \t]*)[-*+•]\s+(.*)$/.exec(dong);
    if (mUl) {
      return {
        loai: 'ul',
        thut: mUl[1].replace(/\t/g, '  ').length,
        so: null,
        noiDung: mUl[2]
      };
    }
    var mOl = /^([ \t]*)(\d+)[.)]\s+(.*)$/.exec(dong);
    if (mOl) {
      return {
        loai: 'ol',
        thut: mOl[1].replace(/\t/g, '  ').length,
        so: parseInt(mOl[2], 10),
        noiDung: mOl[3]
      };
    }
    return null;
  }

  function veDanhSach(cha, dong, batDau, loai, thutGoc, laCon) {
    var i = batDau;
    var lop = loai === 'ol' ? 'gh-md-ds gh-md-ds-so' : 'gh-md-ds';
    if (laCon) lop += ' gh-md-ds-con';
    var dsEl = tao(loai, lop);
    var dau = phanTichDongDS(dong[i]);
    var soKyVong = null;
    if (loai === 'ol' && dau) {
      if (dau.so !== 1) dsEl.setAttribute('start', String(dau.so));
      soKyVong = dau.so;
    }

    var liCuoi = null;
    while (i < dong.length) {
      var muc = phanTichDongDS(dong[i]);
      if (!muc) break;
      if (muc.thut < thutGoc) break;
      if (muc.thut > thutGoc) {
        if (liCuoi) {
          i = veDanhSach(liCuoi, dong, i, muc.loai, muc.thut, true);
          continue;
        }
        break;
      }
      if (muc.loai !== loai) break;

      var li = tao('li');
      if (loai === 'ol') {
        if (muc.so !== soKyVong) li.setAttribute('value', String(muc.so));
        soKyVong = muc.so + 1;
      }
      veNoiTuyen(li, muc.noiDung);
      dsEl.appendChild(li);
      liCuoi = li;
      i += 1;
    }

    cha.appendChild(dsEl);
    return i;
  }

  function veMarkdown(cha, vanBan) {
    var sach = String(vanBan || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    var dong = sach.split('\n');
    var i = 0;

    while (i < dong.length) {
      var cur = dong[i];
      var trimmed = cur.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Tiêu đề (# / ## / ### / ####)
      var mTD = /^(#{1,4})\s+(.+)$/.exec(trimmed);
      if (mTD) {
        var theTD = mTD[1].length <= 2 ? 'h4' : 'h5';
        var elTD = tao(theTD, 'gh-md-td');
        veNoiTuyen(elTD, mTD[2].trim());
        cha.appendChild(elTD);
        i += 1;
        continue;
      }

      // Đường kẻ ngang (--- / ***)
      if (/^(?:-{3,}|\*{3,})$/.test(trimmed)) {
        cha.appendChild(tao('hr', 'gh-md-ke'));
        i += 1;
        continue;
      }

      // Bảng đơn giản dạng Markdown
      if (trimmed.indexOf('|') >= 0 && i + 1 < dong.length && laDongPhanCachBang(dong[i + 1])) {
        var hangDau = tachOChuaBang(trimmed);
        var bocBang = tao('div', 'gh-md-bang-boc');
        var bang = tao('table', 'gh-md-bang');
        var thead = tao('thead');
        var trHead = tao('tr');
        hangDau.forEach(function (o) {
          var th = tao('th');
          veNoiTuyen(th, o);
          trHead.appendChild(th);
        });
        thead.appendChild(trHead);
        bang.appendChild(thead);

        var tbody = tao('tbody');
        i += 2;
        while (i < dong.length && dong[i].trim() && dong[i].indexOf('|') >= 0) {
          var cacO = tachOChuaBang(dong[i]);
          var tr = tao('tr');
          var soCot = Math.max(hangDau.length, cacO.length);
          for (var c = 0; c < soCot; c += 1) {
            var td = tao('td');
            veNoiTuyen(td, cacO[c] !== undefined ? cacO[c] : '');
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
          i += 1;
        }
        bang.appendChild(tbody);
        bocBang.appendChild(bang);
        cha.appendChild(bocBang);
        continue;
      }

      // Danh sách (- / * / + / • / 1. / 1)), hỗ trợ danh sách con thụt vào và giữ đúng số
      var dsDau = phanTichDongDS(cur);
      if (dsDau) {
        i = veDanhSach(cha, dong, i, dsDau.loai, dsDau.thut, false);
        continue;
      }

      // Đoạn văn thường (giữ xuống dòng bằng <br>)
      var doan = tao('p', 'gh-md-doan');
      var laDongDau = true;
      while (i < dong.length) {
        var d = dong[i];
        var dt = d.trim();
        if (!dt) break;
        if (/^(#{1,4})\s+/.test(dt)) break;
        if (/^(?:-{3,}|\*{3,})$/.test(dt)) break;
        if (phanTichDongDS(d)) break;
        if (dt.indexOf('|') >= 0 && i + 1 < dong.length && laDongPhanCachBang(dong[i + 1])) break;
        if (!laDongDau) doan.appendChild(taiLieu.createElement('br'));
        veNoiTuyen(doan, d);
        laDongDau = false;
        i += 1;
      }
      cha.appendChild(doan);
    }
  }

  /* ===================== Hiển thị điểm lệch & tranh luận ===================== */

  function veDiemLech(dsLech) {
    if (!Array.isArray(dsLech) || !dsLech.length) return null;
    var hop = tao('div', 'gh-hop-diem-lech');
    hop.appendChild(tao('span', 'gh-nhan-khoi', 'Điểm hai bên còn lệch'));
    var ul = tao('ul', 'gh-ds-diem-lech');

    dsLech.forEach(function (muc) {
      var li = tao('li', 'gh-dong-diem-lech');
      if (typeof muc === 'string') {
        veNoiTuyen(li, muc);
      } else if (muc && typeof muc === 'object') {
        if (muc.diem) {
          var td = tao('p', 'gh-lech-tieu-de');
          veNoiTuyen(td, muc.diem);
          li.appendChild(td);
        }
        if (muc.claude) {
          var pC = tao('p', 'gh-lech-ben');
          pC.appendChild(tao('strong', '', 'Claude: '));
          veNoiTuyen(pC, muc.claude);
          li.appendChild(pC);
        }
        if (muc.gemini) {
          var pG = tao('p', 'gh-lech-ben');
          pG.appendChild(tao('strong', '', 'Gemini: '));
          veNoiTuyen(pG, muc.gemini);
          li.appendChild(pG);
        }
      }
      if (li.childNodes.length) ul.appendChild(li);
    });

    if (!ul.childNodes.length) return null;
    hop.appendChild(ul);
    return hop;
  }

  function veBaiDocLap(tenBen, bai) {
    if (!bai || typeof bai !== 'object') return null;
    var coNoiDung = !!(bai.traLoi || (Array.isArray(bai.canCu) && bai.canCu.length) ||
      (Array.isArray(bai.chuaChac) && bai.chuaChac.length));
    if (!coNoiDung) return null;

    var khoi = tao('div', 'gh-tl-khoi');
    khoi.appendChild(tao('h5', 'gh-tl-tieu-de', 'Bài độc lập của ' + tenBen));
    if (bai.traLoi) {
      var nd = tao('div', 'gh-md-khung');
      veMarkdown(nd, bai.traLoi);
      khoi.appendChild(nd);
    }
    if (Array.isArray(bai.canCu) && bai.canCu.length) {
      var cc = tao('div', 'gh-tl-phu');
      cc.appendChild(tao('span', 'gh-nhan-khoi', 'Căn cứ'));
      var ulCC = tao('ul', 'gh-md-ds');
      bai.canCu.forEach(function (x) {
        var li = tao('li');
        veNoiTuyen(li, String(x));
        ulCC.appendChild(li);
      });
      cc.appendChild(ulCC);
      khoi.appendChild(cc);
    }
    if (Array.isArray(bai.chuaChac) && bai.chuaChac.length) {
      var chua = tao('div', 'gh-tl-phu');
      chua.appendChild(tao('span', 'gh-nhan-khoi', 'Điểm chưa chắc'));
      var ulChua = tao('ul', 'gh-md-ds');
      bai.chuaChac.forEach(function (x) {
        var li = tao('li');
        veNoiTuyen(li, String(x));
        ulChua.appendChild(li);
      });
      chua.appendChild(ulChua);
      khoi.appendChild(chua);
    }
    return khoi;
  }

  function veTranhLuan(tin) {
    var tl = tin.tranhLuan;
    if (!tl || typeof tl !== 'object') return null;

    var det = tao('details', 'gh-tranh-luan');
    if (trangThai.moTranhLuan[tin.id]) det.open = true;
    det.addEventListener('toggle', function () {
      trangThai.moTranhLuan[tin.id] = det.open;
    });

    var sum = tao('summary', 'gh-tranh-luan-dau');
    sum.appendChild(tao('span', 'gh-tranh-luan-tieu-de', 'Xem quá trình tranh luận giữa Claude và Gemini'));
    det.appendChild(sum);

    var than = tao('div', 'gh-tranh-luan-than');
    var coPhan = false;

    var baiClaude = veBaiDocLap('Claude', tl.claude);
    if (baiClaude) {
      than.appendChild(baiClaude);
      coPhan = true;
    }

    var baiGemini = veBaiDocLap('Gemini', tl.gemini);
    if (baiGemini) {
      than.appendChild(baiGemini);
      coPhan = true;
    }

    if (Array.isArray(tl.phanBien) && tl.phanBien.length) {
      var khoiPB = tao('div', 'gh-tl-khoi');
      khoiPB.appendChild(tao('h5', 'gh-tl-tieu-de', 'Các vòng đối chiếu và phản biện'));
      tl.phanBien.forEach(function (pb, idx) {
        if (!pb || typeof pb !== 'object') return;
        var vong = tao('div', 'gh-tl-vong');
        var dauVong = tao('div', 'gh-hang-nhan-nho');
        dauVong.appendChild(tao('strong', '', 'Vòng ' + (pb.vong || (idx + 1))));
        dauVong.appendChild(tao(
          'span',
          'gh-nhan ' + (pb.dongY ? 'nhan-ok' : 'nhan-canh-bao'),
          pb.dongY ? 'Gemini đồng ý' : 'Còn điểm lệch'
        ));
        vong.appendChild(dauVong);

        if (Array.isArray(pb.diemLech) && pb.diemLech.length) {
          var lechVong = veDiemLech(pb.diemLech);
          if (lechVong) vong.appendChild(lechVong);
        }
        if (pb.lapLuan) {
          var ll = tao('div', 'gh-tl-phu');
          ll.appendChild(tao('span', 'gh-nhan-khoi', 'Phản biện của Gemini'));
          var ndLL = tao('div', 'gh-md-khung');
          veMarkdown(ndLL, pb.lapLuan);
          ll.appendChild(ndLL);
          vong.appendChild(ll);
        }
        if (Array.isArray(pb.conLech) && pb.conLech.length) {
          var cl = tao('div', 'gh-tl-phu');
          cl.appendChild(tao('span', 'gh-nhan-khoi', 'Điểm còn lệch sau vòng này'));
          var ulCL = tao('ul', 'gh-md-ds');
          pb.conLech.forEach(function (x) {
            var li = tao('li');
            veNoiTuyen(li, String(x));
            ulCL.appendChild(li);
          });
          cl.appendChild(ulCL);
          vong.appendChild(cl);
        }
        khoiPB.appendChild(vong);
      });
      than.appendChild(khoiPB);
      coPhan = true;
    }

    if (!coPhan) {
      than.appendChild(tao('p', 'gh-chu-mo', 'Hai bên đã đối chiếu nhưng không có nội dung chi tiết lưu kèm.'));
    }

    det.appendChild(than);
    return det;
  }

  /* ===================== Vẽ một thẻ câu hỏi / câu trả lời (dùng chung) ===================== */

  function canThuGon(t, dangLam) {
    if (!dangLam || t.trongCauDangLam) return false;
    var cungMuc = !!(dangLam.mucId && t.mucId && dangLam.mucId === t.mucId);
    var cungTD = !!(chuanChu(dangLam.tieuDe) && chuanChu(t.tieuDe) && chuanChu(dangLam.tieuDe) === chuanChu(t.tieuDe));
    return cungMuc || cungTD;
  }

  function xuLyChonTiep(id, lua) {
    try {
      goc.WebHocGocHoi.chonTiep(id, lua);
    } catch (e) {
      thongBao(giaiThichLoi(e), 'loi');
    }
  }

  function xuLyBoQua(id) {
    try {
      goc.WebHocGocHoi.boQua(id);
    } catch (e) {
      thongBao(giaiThichLoi(e), 'loi');
    }
  }

  function xuLyXemSau(id) {
    try {
      goc.WebHocGocHoi.xemSau(id);
    } catch (e) {
      thongBao(giaiThichLoi(e), 'loi');
    }
  }

  function xuLyXemBanMoi(id) {
    try {
      goc.WebHocGocHoi.xemBanMoi(id);
    } catch (e) {
      thongBao(giaiThichLoi(e), 'loi');
    }
  }

  function cuonToiTheTin(id) {
    if (!id) return;
    var gocTim = nutDOM.vungTin || taiLieu;
    var danhSach = gocTim.querySelectorAll('[data-tin-id]');
    var the = null;
    for (var i = 0; i < danhSach.length; i += 1) {
      if (danhSach[i].getAttribute('data-tin-id') === id) {
        the = danhSach[i];
        break;
      }
    }
    if (!the && gocTim !== taiLieu) {
      var tatCa = taiLieu.querySelectorAll('[data-tin-id]');
      for (var j = 0; j < tatCa.length; j += 1) {
        if (tatCa[j].getAttribute('data-tin-id') === id) {
          the = tatCa[j];
          break;
        }
      }
    }
    if (!the) return;
    var dau = taiLieu.querySelector('.khung-dau');
    if (dau && typeof dau.getBoundingClientRect === 'function') {
      var caoDau = Math.ceil(dau.getBoundingClientRect().height);
      if (caoDau > 0) {
        the.style.scrollMarginTop = (caoDau + 16) + 'px';
      }
    }
    var hanhVi = coGiamChuyenDong() ? 'auto' : 'smooth';
    if (typeof the.scrollIntoView === 'function') {
      try {
        the.scrollIntoView({ behavior: hanhVi, block: 'start' });
      } catch (e) {
        the.scrollIntoView();
      }
    }
  }

  function xuLyBanLai(id) {
    try {
      var kq = goc.WebHocGocHoi.banLai(id);
      if (kq && kq.id) {
        cuonToiTheTin(kq.id);
      }
    } catch (e) {
      thongBao(giaiThichLoi(e), 'loi');
    }
  }

  function xuLyDongYDo(id) {
    if (trangThai.dangXuLyTin[id]) return;
    trangThai.dangXuLyTin[id] = true;
    veDanhSachTin();
    goc.WebHocGocHoi.dongYDo(id, layBaiDangGo()).then(function () {
      delete trangThai.dangXuLyTin[id];
      veDanhSachTin();
    }, function (e) {
      delete trangThai.dangXuLyTin[id];
      thongBao(giaiThichLoi(e), 'loi');
      veDanhSachTin();
    });
  }

  function veTheTin(t, tuyChon) {
    var G = goc.WebHocGocHoi;
    var opts = tuyChon || {};
    var gon = !!opts.gonTrongKetQua;
    var the = tao('article', (gon ? 'gh-the-ket-qua' : 'the gh-the-tin') + ' trang-thai-' + t.trangThai);
    the.setAttribute('data-tin-id', t.id);

    // Hàng đầu: người trả lời + nhãn trạng thái + thời gian
    var dau = tao('div', 'gh-the-dau');
    var nhomNhan = tao('div', 'gh-hang-nhan-nho');

    var tenNguoi = t.nguoiTraLoi ? G.tenNguoi(t.nguoiTraLoi) : G.tenNguoi(t.nguoi);
    nhomNhan.appendChild(tao(
      'span',
      'gh-nhan nhan-nguoi' + (t.nguoiTraLoi === 'hai-ben' || t.nguoi === 'ca-hai' ? ' hai-ben' : ''),
      t.nguoiTraLoi ? tenNguoi : ('Gửi: ' + tenNguoi)
    ));

    if (t.viSaoSai) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-phu', 'Chưa hiểu vì sao sai'));
    }
    if (t.banLaiTu) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-phu', 'Bàn lại từ đầu'));
    }
    if (t.nhan === 'chua-phan-bien') {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-canh-bao', 'chưa được Claude phản biện'));
    } else if (t.nhan === 'chua-doi-chieu') {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-canh-bao', 'chưa được Gemini đối chiếu'));
    }
    if (t.thongNhat === false) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-canh-bao', 'hai bên còn lệch'));
    }
    if (t.conCho) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-dang-cho', 'vẫn chờ Claude'));
    }
    if (!gon && t.trongCauDangLam) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-dang-lam', 'Trong câu đang làm'));
    }

    dau.appendChild(nhomNhan);
    var gio = dinhDangGio(t.luc);
    if (gio) {
      dau.appendChild(tao('span', 'gh-thoi-gian', gio));
    }
    the.appendChild(dau);

    // Câu hỏi (ở tab Góc hỏi; ở màn kết quả thì ghi gọn tiêu đề phần phân tích)
    if (!gon) {
      if (t.tieuDe) {
        the.appendChild(tao('p', 'gh-boi-canh-dong', 'Ngữ cảnh: ' + t.tieuDe));
      }
      var hopHoi = tao('div', 'gh-khoi-hoi');
      hopHoi.appendChild(tao('span', 'gh-nhan-khoi', 'Bạn hỏi'));
      hopHoi.appendChild(tao('p', 'gh-chu-hoi', t.hoi));
      the.appendChild(hopHoi);
    }

    // Thân theo từng trangThai
    var dangXuLy = !!trangThai.dangXuLyTin[t.id];

    if (t.trangThai === 'dang-hoi' || t.trangThai === 'dang-lay' || t.trangThai === 'dang-ban') {
      var hopCho = tao('div', 'gh-hop-cho');
      hopCho.setAttribute('role', 'status');
      hopCho.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));

      var chuCho = t.trangThai === 'dang-hoi'
        ? 'Đang chờ Gemini trả lời…'
        : t.trangThai === 'dang-lay'
          ? 'Đang lấy câu trả lời…'
          : (t.nguoi === 'claude' ? 'Đang chờ Claude trả lời…' : 'Đang chờ Claude và Gemini bàn…');

      var cotChuCho = tao('div', 'gh-hop-cho-chu');
      cotChuCho.appendChild(tao('span', '', chuCho));
      if (t.thongBao) {
        cotChuCho.appendChild(tao('p', 'gh-chu-phu-nho', t.thongBao));
      }
      hopCho.appendChild(cotChuCho);
      the.appendChild(hopCho);

      var hangNutCho = tao('div', 'gh-hang-nut');
      var nutBo = tao('button', 'nut nut-phu nut-nho', 'Bỏ qua');
      nutBo.type = 'button';
      nutBo.addEventListener('click', function () { xuLyBoQua(t.id); });
      hangNutCho.appendChild(nutBo);
      the.appendChild(hangNutCho);
    }

    else if (t.trangThai === 'cho-xac-nhan') {
      var hopXN = tao('div', 'gh-hop-canh-bao');
      hopXN.setAttribute('role', 'alert');
      hopXN.appendChild(tao('strong', 'gh-canh-bao-tieu-de',
        t.canNhanDo ? 'Cảnh báo lộ đáp án câu đang làm' : 'Câu trả lời đã sẵn sàng'
      ));
      hopXN.appendChild(tao('p', 'gh-canh-bao-chu',
        t.thongBao || 'Câu trả lời có thể lộ đáp án câu đang làm.'
      ));
      the.appendChild(hopXN);

      var hangXN = tao('div', 'gh-hang-nut');
      if (t.canNhanDo) {
        var nutDo = tao('button', 'nut nut-nguy nut-nho', dangXuLy ? 'Đang xử lý…' : 'Xem ngay, nhận Đỏ');
        nutDo.type = 'button';
        nutDo.disabled = dangXuLy;
        nutDo.addEventListener('click', function () { xuLyDongYDo(t.id); });
        hangXN.appendChild(nutDo);

        var nutSau = tao('button', 'nut nut-chinh nut-nho', 'Xem sau khi trả lời xong');
        nutSau.type = 'button';
        nutSau.disabled = dangXuLy;
        nutSau.addEventListener('click', function () { xuLyXemSau(t.id); });
        hangXN.appendChild(nutSau);

        var nutBoXN = tao('button', 'nut nut-phu nut-nho', 'Bỏ qua');
        nutBoXN.type = 'button';
        nutBoXN.disabled = dangXuLy;
        nutBoXN.addEventListener('click', function () { xuLyBoQua(t.id); });
        hangXN.appendChild(nutBoXN);
      } else {
        var nutXem = tao('button', 'nut nut-chinh nut-nho', dangXuLy ? 'Đang mở…' : 'Xem câu trả lời');
        nutXem.type = 'button';
        nutXem.disabled = dangXuLy;
        nutXem.addEventListener('click', function () { xuLyDongYDo(t.id); });
        hangXN.appendChild(nutXem);
      }
      the.appendChild(hangXN);
    }

    else if (t.trangThai === 'cho-lam-xong') {
      var hopGiu = tao('div', 'gh-hop-thong-tin');
      hopGiu.setAttribute('role', 'status');
      hopGiu.appendChild(tao('p', '', 'Đã giữ câu hỏi — câu trả lời sẽ tự hiện ngay khi bạn trả lời xong câu đang làm. Không đổi màu câu.'));
      the.appendChild(hopGiu);

      var hangGiu = tao('div', 'gh-hang-nut');
      var nutBoGiu = tao('button', 'nut nut-phu nut-nho', 'Bỏ qua');
      nutBoGiu.type = 'button';
      nutBoGiu.addEventListener('click', function () { xuLyBoQua(t.id); });
      hangGiu.appendChild(nutBoGiu);
      the.appendChild(hangGiu);
    }

    else if (t.trangThai === 'xong') {
      if (t.dungLai && t.dungLai.taoLuc) {
        the.appendChild(tao('p', 'gh-ghi-chu-dung-lai', 'Dùng lại câu đã thống nhất ngày ' + dinhDangNgay(t.dungLai.taoLuc) + '.'));
      }
      if (t.coTheBanLai) {
        var hangBanLai = tao('div', 'gh-hang-ban-lai');
        var nutBanLai = tao('button', 'nut nut-phu nut-nho', 'Bàn lại từ đầu');
        nutBanLai.type = 'button';
        nutBanLai.addEventListener('click', function () { xuLyBanLai(t.id); });
        hangBanLai.appendChild(nutBanLai);
        hangBanLai.appendChild(tao('span', 'gh-ghi-chu-ban-lai', 'Hai bên bàn, tốn một lần bàn'));
        the.appendChild(hangBanLai);
      }
      if (t.thongBao) {
        the.appendChild(tao('p', 'gh-ghi-chu-thong-bao', t.thongBao));
      }
      if (t.traLoi) {
        var hopTL = tao('div', 'gh-khoi-tra-loi gh-md-khung');
        veMarkdown(hopTL, t.traLoi);
        the.appendChild(hopTL);
      }
      if (t.thongNhat === false && Array.isArray(t.diemLech) && t.diemLech.length) {
        var khoiLech = veDiemLech(t.diemLech);
        if (khoiLech) the.appendChild(khoiLech);
      }
      if (t.tranhLuan) {
        var khoiTL = veTranhLuan(t);
        if (khoiTL) the.appendChild(khoiTL);
      }
    }

    else if (t.trangThai === 'loi' || t.trangThai === 'de-sau') {
      var hopLoi = tao('div', t.trangThai === 'loi' ? 'gh-hop-loi' : 'gh-hop-thong-tin');
      hopLoi.setAttribute('role', t.trangThai === 'loi' ? 'alert' : 'status');
      if (t.trangThai === 'de-sau') {
        hopLoi.appendChild(tao('strong', 'gh-canh-bao-tieu-de', 'Đã để sau'));
      }
      hopLoi.appendChild(tao('p', '', t.thongBao || (t.trangThai === 'loi' ? 'Chưa trả lời được câu hỏi này.' : 'Bạn có thể chọn cách xử lý tiếp bên dưới.')));
      the.appendChild(hopLoi);

      if (Array.isArray(t.luaChon) && t.luaChon.length) {
        var hangLua = tao('div', 'gh-hang-nut');
        t.luaChon.forEach(function (lua, idx) {
          var lopNut = idx === 0 && lua !== 'de-sau' ? 'nut nut-chinh nut-nho' : 'nut nut-phu nut-nho';
          var nutLua = tao('button', lopNut, NHAN_LUA_CHON[lua] || 'Chọn tiếp');
          nutLua.type = 'button';
          nutLua.addEventListener('click', function () { xuLyChonTiep(t.id, lua); });
          hangLua.appendChild(nutLua);
        });
        the.appendChild(hangLua);
      }
    }

    else if (t.trangThai === 'da-gui-thu') {
      var hopGui = tao('div', 'gh-hop-thong-tin');
      hopGui.setAttribute('role', 'status');
      hopGui.appendChild(tao('p', '', 'Đã gửi câu hỏi vào hộp thư Claude.'));
      the.appendChild(hopGui);
    }

    else if (t.trangThai === 'bo') {
      the.appendChild(tao('p', 'gh-chu-mo', 'Đã bỏ qua câu hỏi này.'));
    }

    // Bản hai bên bàn xong muộn (coBanMoi)
    if (t.coBanMoi) {
      var hopBanMoi = tao('div', 'gh-hop-ban-moi');
      hopBanMoi.setAttribute('role', 'status');
      hopBanMoi.appendChild(tao('span', '', 'Claude và Gemini đã bàn xong bản mới cho câu hỏi này.'));
      var nutBanMoi = tao('button', 'nut nut-chinh nut-nho', 'Xem bản hai bên đã bàn');
      nutBanMoi.type = 'button';
      nutBanMoi.addEventListener('click', function () { xuLyXemBanMoi(t.id); });
      hopBanMoi.appendChild(nutBanMoi);
      the.appendChild(hopBanMoi);
    }

    return the;
  }

  /* ===================== Hộp thoại xác nhận "Cuộc mới" ===================== */

  function damBaoHopThoaiCuocMoi() {
    var nen = taiLieu.getElementById('hopThoaiCuocMoiGocHoi');
    if (nen) return nen;

    nen = tao('div', 'hop-thoai-nen');
    nen.id = 'hopThoaiCuocMoiGocHoi';
    nen.setAttribute('role', 'dialog');
    nen.setAttribute('aria-modal', 'true');
    nen.setAttribute('aria-labelledby', 'tieuDeCuocMoiGocHoi');
    nen.hidden = true;

    var hop = tao('div', 'hop-thoai');
    var td = tao('h2', 'hop-thoai-tieu-de', 'Bắt đầu cuộc hỏi mới?');
    td.id = 'tieuDeCuocMoiGocHoi';

    var nd = tao('div', 'hop-thoai-noi-dung');
    var moTa = tao('p', '', 'Toàn bộ trao đổi Góc hỏi trên trình duyệt này sẽ được xóa và người phụ trách phiên trở về Tự chọn. Hộp thư Claude không bị ảnh hưởng.');
    moTa.id = 'moTaCuocMoiGocHoi';
    nd.appendChild(moTa);

    var canhBao = tao('p', 'hop-thoai-canh-bao', 'Bạn đang làm dở một câu: lịch sử kiểm tra lộ đáp án của câu đó vẫn được giữ.');
    canhBao.id = 'canhBaoCuocMoiGocHoi';
    canhBao.hidden = true;
    nd.appendChild(canhBao);

    var hangNut = tao('div', 'hop-thoai-nut');
    var nutHuy = tao('button', 'nut nut-phu', 'Hủy');
    nutHuy.type = 'button';
    nutHuy.id = 'nutHuyCuocMoiGocHoi';

    var nutOK = tao('button', 'nut nut-nguy', 'Bắt đầu cuộc mới');
    nutOK.type = 'button';
    nutOK.id = 'nutDongYCuocMoiGocHoi';

    hangNut.appendChild(nutHuy);
    hangNut.appendChild(nutOK);

    hop.appendChild(td);
    hop.appendChild(nd);
    hop.appendChild(hangNut);
    nen.appendChild(hop);
    taiLieu.body.appendChild(nen);

    nutHuy.addEventListener('click', dongHopThoaiCuocMoi);
    nen.addEventListener('click', function (e) {
      if (e.target === nen) dongHopThoaiCuocMoi();
    });
    nutOK.addEventListener('click', function () {
      dongHopThoaiCuocMoi();
      trangThai.moTranhLuan = {};
      trangThai.moThuGon = {};
      trangThai.loiSoan = '';
      try {
        goc.WebHocGocHoi.cuocMoi();
        thongBao('Đã bắt đầu cuộc hỏi mới.', 'thuong');
      } catch (e) {
        thongBao(giaiThichLoi(e), 'loi');
      }
    });

    return nen;
  }

  function moHopThoaiCuocMoi() {
    var nen = damBaoHopThoaiCuocMoi();
    trangThai.hopThoaiCuocMoi.dangMo = true;
    trangThai.hopThoaiCuocMoi.phanTuTruoc = taiLieu.activeElement;

    var cb = taiLieu.getElementById('canhBaoCuocMoiGocHoi');
    if (cb && goc.WebHocGocHoi) {
      var xt = goc.WebHocGocHoi.xemTruoc('', {});
      cb.hidden = !(xt && xt.dangLam);
    }

    nen.hidden = false;
    var nutHuy = taiLieu.getElementById('nutHuyCuocMoiGocHoi');
    if (nutHuy) setTimeout(function () { nutHuy.focus(); }, 20);
  }

  function dongHopThoaiCuocMoi() {
    var nen = taiLieu.getElementById('hopThoaiCuocMoiGocHoi');
    if (!nen || nen.hidden) return;
    nen.hidden = true;
    trangThai.hopThoaiCuocMoi.dangMo = false;
    var truoc = trangThai.hopThoaiCuocMoi.phanTuTruoc;
    trangThai.hopThoaiCuocMoi.phanTuTruoc = null;
    if (truoc && typeof truoc.focus === 'function') truoc.focus();
  }

  /* ===================== Vẽ các vùng động (giữ nguyên ô gõ và con trỏ) ===================== */

  function veVungDangLam(dangLam) {
    var vung = nutDOM.vungDangLam;
    if (!vung) return;
    vung.textContent = '';

    var maMoi = dangLam ? dangLam.ma : null;
    if (maMoi !== trangThai.maCauDangLamCuoi) {
      trangThai.maCauDangLamCuoi = maMoi;
      trangThai.moThuGon = {};
    }

    if (!dangLam) {
      vung.hidden = true;
      return;
    }

    vung.hidden = false;
    var tabInfo = TAB_THEO_LOAI[dangLam.loai] || { id: 'hoc', ten: 'Học' };

    var dai = tao('div', 'the gh-dai-dang-lam');
    var thongTin = tao('div', 'gh-dai-dang-lam-thong-tin');
    thongTin.appendChild(tao('span', 'nhan-muc-nho', 'Đang làm câu ở tab ' + tabInfo.ten));
    thongTin.appendChild(tao('p', 'gh-dai-dang-lam-tieu-de', dangLam.tieuDe || '(Câu đang mở)'));
    dai.appendChild(thongTin);

    var nutVe = tao('button', 'nut nut-chinh nut-nho', 'Quay về tab ' + tabInfo.ten);
    nutVe.type = 'button';
    nutVe.addEventListener('click', function () {
      chuyenTab(tabInfo.id);
    });
    dai.appendChild(nutVe);

    vung.appendChild(dai);
  }

  function veVungPhien() {
    var vung = nutDOM.vungPhien;
    if (!vung || !goc.WebHocGocHoi) return;
    var phienHienTai = goc.WebHocGocHoi.phien();
    vung.textContent = '';

    DANH_SACH_PHIEN.forEach(function (muc) {
      var dangChon = (phienHienTai || null) === muc.ma;
      var nut = tao('button', 'gh-nut-phien' + (dangChon ? ' dang-chon' : ''), muc.nhan);
      nut.type = 'button';
      nut.setAttribute('role', 'radio');
      nut.setAttribute('aria-checked', dangChon ? 'true' : 'false');
      nut.addEventListener('click', function () {
        if ((goc.WebHocGocHoi.phien() || null) === muc.ma) return;
        goc.WebHocGocHoi.datPhien(muc.ma);
      });
      vung.appendChild(nut);
    });
  }

  function veVungXemTruoc() {
    if (!nutDOM.vungXemTruoc || !goc.WebHocGocHoi) return;
    var G = goc.WebHocGocHoi;
    var chu = nutDOM.oHoi ? nutDOM.oHoi.value : '';
    var xt = G.xemTruoc(chu, {});
    var con = G.conLaiBan();

    veVungDangLam(xt.dangLam);

    var khung = nutDOM.vungXemTruoc;
    khung.textContent = '';

    var hangThongTin = tao('div', 'gh-xem-truoc-dong');

    // Ai sẽ trả lời
    if (xt.phien) {
      hangThongTin.appendChild(tao(
        'span',
        'gh-xem-truoc-muc noi-bat',
        'Lệnh đổi phiên: cả phiên do ' + G.tenNguoi(xt.phien) + ' phụ trách'
      ));
    } else {
      hangThongTin.appendChild(tao(
        'span',
        'gh-xem-truoc-muc',
        'Nút "Hỏi" sẽ gửi tới: ' + G.tenNguoi(xt.nguoi)
      ));
    }

    // Đang làm câu nào
    if (xt.dangLam) {
      var tabInfo = TAB_THEO_LOAI[xt.dangLam.loai] || { ten: 'Học' };
      hangThongTin.appendChild(tao(
        'span',
        'gh-xem-truoc-muc',
        'Đang làm (' + tabInfo.ten + '): ' + (xt.dangLam.tieuDe || '(Câu hiện tại)')
      ));
    } else {
      hangThongTin.appendChild(tao('span', 'gh-xem-truoc-muc chu-mo', 'Không đang làm câu nào'));
    }

    // Số lần bàn còn lại (null thì không hiện)
    if (con) {
      hangThongTin.appendChild(tao(
        'span',
        'gh-xem-truoc-muc gh-con-lai-ban',
        'Còn ' + con.namGio + ' lần bàn trong 5 giờ · ' + con.bayNgay + ' trong 7 ngày'
      ));
    }

    khung.appendChild(hangThongTin);

    // Cảnh báo hạ tối đa Vàng
    if (xt.seHaVang && !xt.phien) {
      var cbVang = tao('div', 'gh-canh-bao-nho vang', 'Hỏi thì câu này tối đa Vàng.');
      cbVang.setAttribute('role', 'status');
      khung.appendChild(cbVang);
    }

    // Bị chặn khi câu hỏi trước của câu đang làm chưa xong
    var biChan = !!xt.dangChan;
    if (biChan) {
      var cbChan = tao('div', 'gh-canh-bao-nho loi',
        'Câu hỏi trước của câu đang làm chưa trả lời xong. Hãy chờ hoặc bấm "Bỏ qua" ở câu đó rồi mới hỏi tiếp.'
      );
      cbChan.setAttribute('role', 'alert');
      khung.appendChild(cbChan);
    }

    if (nutDOM.nutHoi) nutDOM.nutHoi.disabled = biChan;
    if (nutDOM.nutHoiKy) nutDOM.nutHoiKy.disabled = biChan;
    if (nutDOM.nutGuiClaude) {
      nutDOM.nutGuiClaude.disabled = trangThai.dangGuiThu;
      nutDOM.nutGuiClaude.textContent = trangThai.dangGuiThu ? 'Đang gửi thư…' : 'Gửi Claude';
    }
  }

  function veLoiSoan() {
    var vung = nutDOM.vungLoiSoan;
    if (!vung) return;
    if (!trangThai.loiSoan) {
      vung.hidden = true;
      vung.textContent = '';
      return;
    }
    vung.textContent = trangThai.loiSoan;
    vung.hidden = false;
  }

  function veDanhSachTin() {
    var vung = nutDOM.vungTin;
    if (!vung || !goc.WebHocGocHoi) return;
    var G = goc.WebHocGocHoi;
    var xt = G.xemTruoc('', {});
    var dangLam = xt.dangLam || null;
    var ds = G.tin();

    vung.textContent = '';

    if (!ds.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Chưa có trao đổi nào'));
      trong.appendChild(tao('p', 'tq-trong-chu',
        'Đặt câu hỏi phía trên để trao đổi với Gemini hoặc Claude. Câu đang làm sẽ tự được gắn làm ngữ cảnh.'
      ));
      vung.appendChild(trong);
      return;
    }

    var bo = tao('div', 'gh-ds-tin');
    // Mới nhất lên trên để thấy ngay tiến độ câu vừa hỏi ngay dưới ô nhập
    ds.slice().reverse().forEach(function (t) {
      if (canThuGon(t, dangLam)) {
        var det = tao('details', 'the gh-the-thu-gon');
        if (trangThai.moThuGon[t.id]) det.open = true;
        det.addEventListener('toggle', function () {
          trangThai.moThuGon[t.id] = det.open;
        });
        var sum = tao('summary', 'gh-thu-gon-dau');
        sum.appendChild(tao('span', 'gh-thu-gon-tieu-de',
          'Trao đổi cũ cùng câu đang làm (đã thu gọn vì có thể chứa đáp án)'
        ));
        sum.appendChild(tao('span', 'gh-thu-gon-goi-y', 'Bấm để mở'));
        det.appendChild(sum);
        var than = tao('div', 'gh-thu-gon-than');
        than.appendChild(veTheTin(t, { gonTrongKetQua: false }));
        det.appendChild(than);
        bo.appendChild(det);
      } else {
        bo.appendChild(veTheTin(t, { gonTrongKetQua: false }));
      }
    });
    vung.appendChild(bo);
  }

  /* ===================== Hộp thư Claude ===================== */

  function capNhatSoThuTrenTab() {
    var badge = taiLieu.getElementById('soThuMoiTab');
    if (!badge || !goc.WebHocGocHoi) return;
    var n = goc.WebHocGocHoi.soThuMoi();
    if (n > 0) {
      badge.textContent = String(n);
      badge.hidden = false;
      badge.setAttribute('aria-label', n + ' thư mới từ Claude');
    } else {
      badge.textContent = '';
      badge.hidden = true;
      badge.removeAttribute('aria-label');
    }
  }

  function taiHopThu(imLang) {
    if (!goc.WebHocGocHoi || trangThai.dangTaiThu) return;
    trangThai.dangTaiThu = true;
    trangThai.loiTaiThu = '';
    veHopThu();

    goc.WebHocGocHoi.taiThu().then(function () {
      trangThai.dangTaiThu = false;
      trangThai.loiTaiThu = '';
      capNhatSoThuTrenTab();
      veHopThu();
    }, function (e) {
      trangThai.dangTaiThu = false;
      trangThai.loiTaiThu = giaiThichLoi(e);
      if (!imLang) thongBao(trangThai.loiTaiThu, 'loi');
      veHopThu();
    });
  }

  function veKetQuaChamTrongThu(kq) {
    var hop = tao('div', 'gh-thu-ket-qua-cham');
    if (typeof kq === 'string') {
      var md = tao('div', 'gh-md-khung');
      veMarkdown(md, kq);
      hop.appendChild(md);
      return hop;
    }
    if (!kq || typeof kq !== 'object') return null;

    var hang = tao('div', 'gh-hang-nhan-nho');
    if (kq.phanTram !== undefined && kq.phanTram !== null) {
      hang.appendChild(tao('strong', 'gh-thu-diem', kq.phanTram + '%'));
    }
    if (kq.saiBanChat) {
      hang.appendChild(tao('span', 'gh-nhan nhan-loi', 'Sai bản chất'));
    }
    if (hang.childNodes.length) hop.appendChild(hang);

    if (kq.nhanXet) {
      var nx = tao('div', 'gh-md-khung');
      veMarkdown(nx, kq.nhanXet);
      hop.appendChild(nx);
    }

    [['Ý đúng', kq.dung], ['Ý thiếu', kq.thieu], ['Ý sai', kq.sai]].forEach(function (cap) {
      if (!Array.isArray(cap[1]) || !cap[1].length) return;
      var nhom = tao('div', 'gh-tl-phu');
      nhom.appendChild(tao('span', 'gh-nhan-khoi', cap[0]));
      var ul = tao('ul', 'gh-md-ds');
      cap[1].forEach(function (y) {
        var li = tao('li');
        veNoiTuyen(li, String(y));
        ul.appendChild(li);
      });
      nhom.appendChild(ul);
      hop.appendChild(nhom);
    });

    return hop.childNodes.length ? hop : null;
  }

  function veHopThu() {
    var vung = nutDOM.vungHopThu;
    if (!vung || !goc.WebHocGocHoi) return;
    var G = goc.WebHocGocHoi;
    var ds = G.thu();
    var soMoi = G.soThuMoi();

    vung.textContent = '';

    var dau = tao('div', 'gh-dau-muc');
    var nhomTD = tao('div', 'gh-dau-muc-trai');
    nhomTD.appendChild(tao('h3', 'tieu-de-phan', 'Hộp thư Claude'));
    if (soMoi > 0) {
      nhomTD.appendChild(tao('span', 'gh-nhan nhan-moi-thu', soMoi + ' trả lời chưa xem'));
    }
    dau.appendChild(nhomTD);

    var nutTai = tao('button', 'nut nut-phu nut-nho', trangThai.dangTaiThu ? 'Đang tải…' : 'Tải lại hộp thư');
    nutTai.type = 'button';
    nutTai.disabled = trangThai.dangTaiThu;
    nutTai.addEventListener('click', function () { taiHopThu(false); });
    dau.appendChild(nutTai);
    vung.appendChild(dau);

    if (trangThai.loiTaiThu) {
      var daiLoi = tao('div', 'dai-trang-thai loi');
      daiLoi.setAttribute('role', 'alert');
      daiLoi.appendChild(tao('span', '', 'Chưa tải được hộp thư: ' + trangThai.loiTaiThu));
      vung.appendChild(daiLoi);
    }

    if (trangThai.dangTaiThu && ds === null) {
      var dangTai = tao('div', 'the gh-hop-cho');
      dangTai.setAttribute('role', 'status');
      dangTai.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      dangTai.appendChild(tao('span', '', 'Đang đọc hộp thư Claude…'));
      vung.appendChild(dangTai);
      return;
    }

    if (ds === null) {
      var chuaTai = tao('div', 'the tq-khung-trong nhe');
      chuaTai.appendChild(tao('p', 'tq-trong-tieu-de', 'Chưa tải hộp thư'));
      chuaTai.appendChild(tao('p', 'tq-trong-chu', 'Bấm "Tải lại hộp thư" để xem thư đã gửi và câu trả lời từ Claude.'));
      vung.appendChild(chuaTai);
      return;
    }

    if (!ds.length) {
      var trong = tao('div', 'the tq-khung-trong nhe');
      trong.appendChild(tao('p', 'tq-trong-tieu-de', 'Hộp thư Claude đang trống'));
      trong.appendChild(tao('p', 'tq-trong-chu', 'Các câu hỏi gửi bằng nút "Gửi Claude" hoặc bài gửi chấm lại sẽ xuất hiện tại đây.'));
      vung.appendChild(trong);
      return;
    }

    var dsEl = tao('div', 'gh-ds-thu');
    ds.forEach(function (x) {
      var the = tao('article', 'the gh-the-thu' + (x.daTraLoi && !x.daXem && !x.biAn ? ' chua-xem' : ''));

      if (x.biAn) {
        var hopAn = tao('div', 'gh-hop-canh-bao');
        hopAn.setAttribute('role', 'status');
        hopAn.appendChild(tao('p', '', 'Thư về câu đang làm, trả lời xong mới xem được'));
        the.appendChild(hopAn);
        dsEl.appendChild(the);
        return;
      }

      var dauThe = tao('div', 'gh-the-dau');
      var nhomNhan = tao('div', 'gh-hang-nhan-nho');
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-phu', x.loai === 'cham-lai' ? 'Chấm lại' : 'Câu hỏi'));
      if (x.daTraLoi) {
        nhomNhan.appendChild(tao(
          'span',
          'gh-nhan ' + (x.daXem ? 'nhan-phu' : 'nhan-ok'),
          x.daXem ? 'Đã xem' : 'Đã trả lời'
        ));
      } else {
        nhomNhan.appendChild(tao('span', 'gh-nhan nhan-dang-cho', 'Đang chờ Claude'));
      }
      dauThe.appendChild(nhomNhan);

      var mocGio = dinhDangNgayGio(x.traLoiLuc || x.taoLuc);
      if (mocGio) dauThe.appendChild(tao('span', 'gh-thoi-gian', mocGio));
      the.appendChild(dauThe);

      if (x.cauHoi) {
        var khoiHoi = tao('div', 'gh-khoi-hoi');
        khoiHoi.appendChild(tao('span', 'gh-nhan-khoi', 'Nội dung gửi'));
        khoiHoi.appendChild(tao('p', 'gh-chu-hoi', x.cauHoi));
        the.appendChild(khoiHoi);
      }

      if (x.traLoi) {
        var khoiTL = tao('div', 'gh-khoi-tra-loi gh-md-khung');
        veMarkdown(khoiTL, x.traLoi);
        the.appendChild(khoiTL);
      }

      if (x.ketQuaCham) {
        var khoiCham = veKetQuaChamTrongThu(x.ketQuaCham);
        if (khoiCham) the.appendChild(khoiCham);
      }

      if (x.daTraLoi && !x.daXem) {
        var dang = !!trangThai.dangDanhDauThu[x.id];
        var hang = tao('div', 'gh-hang-nut');
        var nutXem = tao('button', 'nut nut-chinh nut-nho', dang ? 'Đang lưu…' : 'Đánh dấu đã xem');
        nutXem.type = 'button';
        nutXem.disabled = dang;
        nutXem.addEventListener('click', function () {
          trangThai.dangDanhDauThu[x.id] = true;
          veHopThu();
          G.danhDauDaXem(x.id).then(function () {
            delete trangThai.dangDanhDauThu[x.id];
            capNhatSoThuTrenTab();
            veHopThu();
          }, function (e) {
            delete trangThai.dangDanhDauThu[x.id];
            thongBao(giaiThichLoi(e), 'loi');
            veHopThu();
          });
        });
        hang.appendChild(nutXem);
        the.appendChild(hang);
      }

      dsEl.appendChild(the);
    });
    vung.appendChild(dsEl);
  }

  /* ===================== Hành động gửi câu hỏi / gửi thư ===================== */

  function guiCauHoi(hoiKy) {
    if (!goc.WebHocGocHoi || !nutDOM.oHoi) return;
    var chu = nutDOM.oHoi.value;
    trangThai.loiSoan = '';
    veLoiSoan();
    try {
      var kq = goc.WebHocGocHoi.hoi(chu, hoiKy ? { hoiKy: true } : {});
      nutDOM.oHoi.value = '';
      if (kq && kq.phien) {
        thongBao('Đã chuyển phiên này sang ' + goc.WebHocGocHoi.tenNguoi(kq.phien) + '.', 'thanh-cong');
      }
      veVungXemTruoc();
    } catch (e) {
      trangThai.loiSoan = giaiThichLoi(e);
      veLoiSoan();
      thongBao(trangThai.loiSoan, 'loi');
    }
  }

  function guiThuClaude() {
    if (!goc.WebHocGocHoi || !nutDOM.oHoi || trangThai.dangGuiThu) return;
    var chu = nutDOM.oHoi.value;
    trangThai.loiSoan = '';
    veLoiSoan();
    trangThai.dangGuiThu = true;
    veVungXemTruoc();

    goc.WebHocGocHoi.guiClaude(chu).then(function () {
      trangThai.dangGuiThu = false;
      if (nutDOM.oHoi && nutDOM.oHoi.value === chu) {
        nutDOM.oHoi.value = '';
      }
      veVungXemTruoc();
      thongBao('Đã gửi thư vào hộp thư Claude.', 'thanh-cong');
      taiHopThu(true);
    }, function (e) {
      trangThai.dangGuiThu = false;
      trangThai.loiSoan = giaiThichLoi(e);
      veLoiSoan();
      veVungXemTruoc();
      thongBao(trangThai.loiSoan, 'loi');
    });
  }

  /* ===================== Dựng khung cố định một lần (giữ nguyên ô gõ) ===================== */

  function dungKhung() {
    var vung = vungTab();
    if (!vung || trangThai.daDungKhung) return;
    trangThai.daDungKhung = true;
    vung.textContent = '';

    var boCuc = tao('div', 'gh-bo-cuc');

    // 1. Dải câu đang làm + nút quay về tab
    var vungDangLam = tao('div', 'gh-vung-dang-lam');
    vungDangLam.hidden = true;
    nutDOM.vungDangLam = vungDangLam;
    boCuc.appendChild(vungDangLam);

    // 2. Khung soạn câu hỏi (cố định trong DOM để không mất chữ hay vị trí con trỏ khi vẽ lại)
    var theSoan = tao('section', 'the gh-the-soan');
    theSoan.setAttribute('aria-label', 'Đặt câu hỏi');

    // Chọn người phụ trách phiên: Tự chọn · Gemini · Claude
    var hangPhien = tao('div', 'gh-hang-phien');
    hangPhien.appendChild(tao('span', 'nhan-truong gh-nhan-phien', 'Phụ trách phiên'));
    var nhomPhien = tao('div', 'gh-nhom-phien');
    nhomPhien.setAttribute('role', 'radiogroup');
    nhomPhien.setAttribute('aria-label', 'Chọn người phụ trách phiên Góc hỏi');
    nutDOM.vungPhien = nhomPhien;
    hangPhien.appendChild(nhomPhien);
    theSoan.appendChild(hangPhien);

    // Ô gõ câu hỏi
    var nhomO = tao('div', 'nhom-truong gh-nhom-o-hoi');
    var nhanO = tao('label', 'nhan-truong', 'Câu hỏi của bạn');
    nhanO.setAttribute('for', 'oHoiGocHoi');
    var oHoi = tao('textarea', 'o-nhap gh-o-hoi');
    oHoi.id = 'oHoiGocHoi';
    oHoi.rows = 3;
    oHoi.placeholder = 'Hỏi bất kỳ điều gì… Có thể gõ lệnh: "Phiên này Claude phụ trách" hoặc "Gemini trả lời câu hỏi: …"';
    oHoi.addEventListener('input', function () {
      if (trangThai.loiSoan) {
        trangThai.loiSoan = '';
        veLoiSoan();
      }
      veVungXemTruoc();
    });
    oHoi.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (nutDOM.nutHoi && !nutDOM.nutHoi.disabled) guiCauHoi(false);
      }
    });
    nutDOM.oHoi = oHoi;
    nhomO.appendChild(nhanO);
    nhomO.appendChild(oHoi);
    theSoan.appendChild(nhomO);

    // Xem trước (ai trả lời, đang làm câu nào, cảnh báo Vàng / đang chặn, số lần bàn còn lại)
    var vungTruoc = tao('div', 'gh-vung-xem-truoc');
    nutDOM.vungXemTruoc = vungTruoc;
    theSoan.appendChild(vungTruoc);

    // Thông báo lỗi soạn
    var vungLoi = tao('div', 'thong-bao-form loi gh-loi-soan');
    vungLoi.setAttribute('role', 'alert');
    vungLoi.hidden = true;
    nutDOM.vungLoiSoan = vungLoi;
    theSoan.appendChild(vungLoi);

    // Hàng nút gửi
    var thanhNut = tao('div', 'gh-thanh-nut-soan');
    var nhomGui = tao('div', 'gh-nhom-gui');

    var nutHoi = tao('button', 'nut nut-chinh', 'Hỏi');
    nutHoi.type = 'button';
    nutHoi.addEventListener('click', function () { guiCauHoi(false); });
    nutDOM.nutHoi = nutHoi;
    nhomGui.appendChild(nutHoi);

    var bocHoiKy = tao('div', 'gh-boc-hoi-ky');
    var nutHoiKy = tao('button', 'nut gh-nut-hoi-ky', 'Hỏi kỹ');
    nutHoiKy.type = 'button';
    nutHoiKy.addEventListener('click', function () { guiCauHoi(true); });
    nutDOM.nutHoiKy = nutHoiKy;
    bocHoiKy.appendChild(nutHoiKy);
    bocHoiKy.appendChild(tao('span', 'gh-ghi-chu-hoi-ky', 'Hai bên bàn, tốn một lần bàn'));
    nhomGui.appendChild(bocHoiKy);

    var nhomPhu = tao('div', 'gh-nhom-phu-soan');

    var nutGuiClaude = tao('button', 'nut nut-phu nut-nho', 'Gửi Claude');
    nutGuiClaude.type = 'button';
    nutGuiClaude.addEventListener('click', guiThuClaude);
    nutDOM.nutGuiClaude = nutGuiClaude;
    nhomPhu.appendChild(nutGuiClaude);

    var nutCuocMoi = tao('button', 'nut nut-phu nut-nho', 'Cuộc mới');
    nutCuocMoi.type = 'button';
    nutCuocMoi.addEventListener('click', moHopThoaiCuocMoi);
    nutDOM.nutCuocMoi = nutCuocMoi;
    nhomPhu.appendChild(nutCuocMoi);

    thanhNut.appendChild(nhomGui);
    thanhNut.appendChild(nhomPhu);
    theSoan.appendChild(thanhNut);

    boCuc.appendChild(theSoan);

    // 2b. Khối Chấm lại (vùng riêng giữa khung soạn và Trao đổi; trống thì ẩn cả khối)
    var phanChamLai = tao('section', 'phan-muc gh-phan-cham-lai');
    phanChamLai.id = 'khungChamLai';
    phanChamLai.setAttribute('aria-label', 'Chấm lại');
    phanChamLai.hidden = true;
    nutDOM.vungChamLai = phanChamLai;
    boCuc.appendChild(phanChamLai);

    // 3. Danh sách trao đổi
    var phanTin = tao('section', 'phan-muc gh-phan-tin');
    phanTin.setAttribute('aria-label', 'Danh sách trao đổi');
    var dauTin = tao('div', 'gh-dau-muc');
    dauTin.appendChild(tao('h3', 'tieu-de-phan', 'Trao đổi'));
    phanTin.appendChild(dauTin);

    var vungTin = tao('div', 'gh-vung-tin');
    nutDOM.vungTin = vungTin;
    phanTin.appendChild(vungTin);
    boCuc.appendChild(phanTin);

    // 4. Hộp thư Claude
    var phanThu = tao('section', 'phan-muc gh-phan-thu');
    phanThu.id = 'khungHopThuClaude';
    phanThu.setAttribute('aria-label', 'Hộp thư Claude');
    nutDOM.vungHopThu = phanThu;
    boCuc.appendChild(phanThu);

    vung.appendChild(boCuc);
  }

  /* ===================== Khối "Chấm lại" (T43 / T38, SPEC 6.3) ===================== */

  function coSo(v) {
    return v !== null && v !== undefined && v !== '' && isFinite(Number(v));
  }

  function layCauDangLam() {
    if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.cauDangLam === 'function') {
      try { return goc.WebHocDuLieu.cauDangLam(); } catch (e) { return null; }
    }
    return null;
  }

  function chamLaiBiAn(muc, dangLam) {
    if (!dangLam || !muc) return false;
    if (dangLam.mucId && muc.mucId && dangLam.mucId === muc.mucId) return true;
    if (dangLam.cauHoiId && muc.khoa === 'cauHoi/' + dangLam.cauHoiId) return true;
    return false;
  }

  function thongTinMauCL(mau) {
    if (mau === 'xanh') return { chu: 'Xanh', lop: 'mau-xanh' };
    if (mau === 'vang') return { chu: 'Vàng', lop: 'mau-vang' };
    if (mau === 'do') return { chu: 'Đỏ', lop: 'mau-do' };
    if (mau === null || mau === undefined || mau === '') return null;
    return { chu: 'Chưa rõ màu', lop: 'mau-moi' };
  }

  function nhanTrangThaiCL(ma) {
    return (ma && NHAN_TRANG_THAI_CL[ma]) ? NHAN_TRANG_THAI_CL[ma] : { chu: 'Đang cập nhật', lop: 'nhan-phu' };
  }

  function nhanLoaiCL(ma) {
    return (ma && NHAN_LOAI_CL[ma]) ? NHAN_LOAI_CL[ma] : 'Lượt làm';
  }

  function nhanCachCL(ma) {
    if (!ma) return '';
    return NHAN_CACH_CL[ma] || 'Đang cập nhật';
  }

  function nhanLyDoCL(ma) {
    if (!ma) return '';
    return NHAN_LY_DO_CL[ma] || 'Cần chấm lại';
  }

  function nhanNguoiChamCL(ma) {
    if (!ma) return '';
    return NHAN_NGUOI_CHAM_CL[ma] || 'Chấm điểm';
  }

  function nhanBenCL(ma) {
    return (ma && NHAN_BEN_CL[ma]) ? NHAN_BEN_CL[ma] : 'bên đã chọn';
  }

  function locMangChu(ds) {
    if (!Array.isArray(ds)) return [];
    return ds.map(function (x) { return String(x === null || x === undefined ? '' : x).trim(); })
      .filter(function (s) { return s.length > 0; });
  }

  function laVanBanDai(chu) {
    var s = String(chu || '').trim();
    if (!s) return false;
    return s.length > 160 || s.split('\n').length > 3;
  }

  function laCanCuDai(nhanXet, dung, thieu, sai) {
    var tongMuc = dung.length + thieu.length + sai.length;
    var tongChu = String(nhanXet || '').trim().length;
    dung.concat(thieu, sai).forEach(function (s) { tongChu += s.length; });
    return tongMuc > 4 || tongChu > 240;
  }

  function taoThuGonChamLai(khoaMo, tieuDe, macDinhMo, taoNoiDung) {
    var coSan = Object.prototype.hasOwnProperty.call(trangThai.moChamLai, khoaMo);
    var dangMo = coSan ? !!trangThai.moChamLai[khoaMo] : !!macDinhMo;

    var det = tao('details', 'gh-cl-thu-gon');
    det.open = dangMo;
    det.addEventListener('toggle', function () {
      trangThai.moChamLai[khoaMo] = det.open;
    });

    var sum = tao('summary', 'gh-cl-thu-gon-dau');
    sum.setAttribute('data-cl-focus', khoaMo);
    sum.appendChild(tao('span', 'gh-cl-thu-gon-td', tieuDe));
    det.appendChild(sum);

    var than = tao('div', 'gh-cl-thu-gon-than');
    taoNoiDung(than);
    det.appendChild(than);
    return det;
  }

  function veNhomYChamLai(cha, tieuDe, ds, lop) {
    if (!ds.length) return;
    var nhom = tao('div', 'gh-cl-nhom-y ' + lop);
    nhom.appendChild(tao('span', 'gh-nhan-khoi', tieuDe));
    var ul = tao('ul', 'gh-md-ds');
    ds.forEach(function (y) {
      var li = tao('li');
      veNoiTuyen(li, y);
      ul.appendChild(li);
    });
    nhom.appendChild(ul);
    cha.appendChild(nhom);
  }

  function tomTatSoY(dung, thieu, sai) {
    var phan = [];
    if (dung.length) phan.push(dung.length + ' đúng');
    if (thieu.length) phan.push(thieu.length + ' thiếu');
    if (sai.length) phan.push(sai.length + ' sai');
    return phan.join(' · ');
  }

  function veCanCuBaiCham(cha, khoaMo, bai, gomNhanXet) {
    if (!bai || typeof bai !== 'object') return;
    var nx = String(bai.nhanXet || '').trim();
    var dung = locMangChu(bai.dung);
    var thieu = locMangChu(bai.thieu);
    var sai = locMangChu(bai.sai);
    var coY = dung.length + thieu.length + sai.length > 0;

    if (!nx && !coY) return;

    if (gomNhanXet) {
      var tom = tomTatSoY(dung, thieu, sai);
      var td = tom ? ('Căn cứ chấm (' + tom + ')') : 'Nhận xét và căn cứ';
      var dai = laCanCuDai(nx, dung, thieu, sai);
      cha.appendChild(taoThuGonChamLai(khoaMo, td, !dai, function (than) {
        if (nx) {
          var khungNX = tao('div', 'gh-md-khung gh-cl-nhan-xet');
          veMarkdown(khungNX, nx);
          than.appendChild(khungNX);
        }
        veNhomYChamLai(than, 'Ý đúng', dung, 'y-dung');
        veNhomYChamLai(than, 'Ý thiếu', thieu, 'y-thieu');
        veNhomYChamLai(than, 'Ý sai', sai, 'y-sai');
      }));
      return;
    }

    if (nx) {
      if (laVanBanDai(nx)) {
        cha.appendChild(taoThuGonChamLai(khoaMo + '|nx', 'Nhận xét chi tiết', false, function (than) {
          var khungNX = tao('div', 'gh-md-khung gh-cl-nhan-xet');
          veMarkdown(khungNX, nx);
          than.appendChild(khungNX);
        }));
      } else {
        var hopNX = tao('div', 'gh-md-khung gh-cl-nhan-xet');
        veMarkdown(hopNX, nx);
        cha.appendChild(hopNX);
      }
    }

    if (coY) {
      var tomY = tomTatSoY(dung, thieu, sai);
      var daiY = laCanCuDai('', dung, thieu, sai);
      cha.appendChild(taoThuGonChamLai(khoaMo + '|y', 'Căn cứ (' + tomY + ')', !daiY, function (than) {
        veNhomYChamLai(than, 'Ý đúng', dung, 'y-dung');
        veNhomYChamLai(than, 'Ý thiếu', thieu, 'y-thieu');
        veNhomYChamLai(than, 'Ý sai', sai, 'y-sai');
      }));
    }
  }

  function xuLyChonDiemChamLai(khoa, ma, ben) {
    if (!goc.WebHocGocHoi || typeof goc.WebHocGocHoi.chonDiem !== 'function') return;
    var khoaCau = khoa + '|' + ma;
    if (trangThai.dangChonDiem[khoaCau]) return;

    trangThai.dangChonDiem[khoaCau] = ben;
    delete trangThai.loiChamLai[khoa];
    veChamLai();

    var hua;
    try {
      hua = Promise.resolve(goc.WebHocGocHoi.chonDiem(khoa, ma, ben));
    } catch (e) {
      hua = Promise.reject(e);
    }
    hua.then(function () {
      delete trangThai.dangChonDiem[khoaCau];
      delete trangThai.loiChamLai[khoa];
      veChamLai();
    }, function (e) {
      delete trangThai.dangChonDiem[khoaCau];
      trangThai.loiChamLai[khoa] = giaiThichLoi(e);
      veChamLai();
    });
  }

  function xuLyDaXemChamLai(khoa) {
    if (!goc.WebHocGocHoi || typeof goc.WebHocGocHoi.daXemChamLai !== 'function') return;
    if (trangThai.dangDaXemChamLai[khoa]) return;

    trangThai.dangDaXemChamLai[khoa] = true;
    delete trangThai.loiChamLai[khoa];
    veChamLai();

    var hua;
    try {
      hua = Promise.resolve(goc.WebHocGocHoi.daXemChamLai(khoa));
    } catch (e) {
      hua = Promise.reject(e);
    }
    hua.then(function () {
      delete trangThai.dangDaXemChamLai[khoa];
      delete trangThai.loiChamLai[khoa];
      veChamLai();
    }, function (e) {
      delete trangThai.dangDaXemChamLai[khoa];
      trangThai.loiChamLai[khoa] = giaiThichLoi(e);
      veChamLai();
    });
  }

  function veHaiCotChamLai(muc, c, choChon) {
    var luoi = tao('div', 'gh-cl-hai-cot');
    var khoaCau = muc.khoa + '|' + c.ma;
    var dangLuu = trangThai.dangChonDiem[khoaCau] || null;

    var cacBen = [
      { ma: 'claude', ten: 'Claude', bai: c.claude || null },
      { ma: 'gemini', ten: 'Gemini', bai: c.gemini || null }
    ];

    cacBen.forEach(function (item) {
      var cot = tao('div', 'gh-cl-cot' + (!choChon && c.chon === item.ma ? ' da-chon' : ''));

      var dauCot = tao('div', 'gh-cl-cot-dau');
      var traiDau = tao('div', 'gh-hang-nhan-nho');
      traiDau.appendChild(tao('strong', 'gh-cl-ten-ben', item.ten));
      if (!choChon && c.chon === item.ma) {
        traiDau.appendChild(tao('span', 'gh-nhan nhan-ok', 'Đã chọn'));
      }
      if (item.bai && item.bai.saiBanChat) {
        traiDau.appendChild(tao('span', 'gh-nhan nhan-loi', 'Sai bản chất'));
      }
      dauCot.appendChild(traiDau);

      if (item.bai && coSo(item.bai.phanTram)) {
        dauCot.appendChild(tao('strong', 'gh-cl-diem-ben', item.bai.phanTram + '%'));
      }
      cot.appendChild(dauCot);

      if (!item.bai) {
        cot.appendChild(tao('p', 'gh-chu-mo', 'Chưa có bài chấm của ' + item.ten + '.'));
      } else {
        veCanCuBaiCham(cot, 'cc-' + item.ma + '|' + muc.khoa + '|' + c.ma, item.bai, true);

        if (choChon) {
          var chuNut = dangLuu === item.ma
            ? 'Đang lưu…'
            : ('Chọn điểm của ' + item.ten + (coSo(item.bai.phanTram) ? ' (' + item.bai.phanTram + '%)' : ''));
          var nutChon = tao('button', 'nut nut-chinh gh-cl-nut gh-cl-nut-chon', chuNut);
          nutChon.type = 'button';
          nutChon.disabled = !!dangLuu;
          nutChon.setAttribute('data-cl-focus', 'chon|' + muc.khoa + '|' + c.ma + '|' + item.ma);
          nutChon.addEventListener('click', function () {
            xuLyChonDiemChamLai(muc.khoa, c.ma, item.ma);
          });
          cot.appendChild(nutChon);
        }
      }

      luoi.appendChild(cot);
    });

    return luoi;
  }

  function veDongKetQuaChamLai(muc) {
    var khung = tao('div', 'gh-cl-ket-qua');
    khung.setAttribute('role', 'status');
    var coNoiDung = false;

    var doiCap = muc.capCu !== muc.capMoi && coSo(muc.capMoi);
    var doiNgay = muc.ngayOnCu !== muc.ngayOnMoi && !!(muc.ngayOnCu || muc.ngayOnMoi);

    if (muc.doiMau) {
      var hangMau = tao('div', 'gh-cl-hang-ket-qua');
      var mCu = thongTinMauCL(muc.mauCu);
      var mMoi = thongTinMauCL(muc.mauMoi);

      if (mCu && mMoi) {
        hangMau.appendChild(tao('span', 'nhan-mau ' + mCu.lop, mCu.chu));
        hangMau.appendChild(tao('span', 'gh-cl-mui-ten', '→'));
        hangMau.appendChild(tao('span', 'nhan-mau ' + mMoi.lop, mMoi.chu));
      } else if (mMoi) {
        hangMau.appendChild(tao('span', 'nhan-mau ' + mMoi.lop, mMoi.chu));
      }

      if (doiCap) {
        var chuCap = coSo(muc.capCu)
          ? ('Cấp ' + muc.capCu + ' → Cấp ' + muc.capMoi)
          : ('Cấp ' + muc.capMoi);
        hangMau.appendChild(tao('span', 'gh-cl-thay-doi', chuCap));
      }

      if (doiNgay) {
        var chuNgay = muc.ngayOnCu && muc.ngayOnMoi
          ? ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnCu) + ' → ' + dinhDangNgay(muc.ngayOnMoi))
          : muc.ngayOnMoi
            ? ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnMoi))
            : ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnCu) + ' → Chưa xếp');
        hangMau.appendChild(tao('span', 'gh-cl-thay-doi', chuNgay));
      }

      if (hangMau.childNodes.length) {
        khung.appendChild(hangMau);
        coNoiDung = true;
      }
    } else if (muc.trangThai === 'xong' && !muc.coLuotMoi) {
      var hangGiu = tao('div', 'gh-cl-hang-ket-qua');
      if (doiCap || doiNgay) {
        hangGiu.appendChild(tao('span', 'gh-cl-giu-nguyen', 'Giữ nguyên màu'));
        if (doiCap) {
          hangGiu.appendChild(tao('span', 'gh-cl-thay-doi',
            coSo(muc.capCu) ? ('Cấp ' + muc.capCu + ' → Cấp ' + muc.capMoi) : ('Cấp ' + muc.capMoi)
          ));
        }
        if (doiNgay) {
          hangGiu.appendChild(tao('span', 'gh-cl-thay-doi',
            muc.ngayOnCu && muc.ngayOnMoi
              ? ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnCu) + ' → ' + dinhDangNgay(muc.ngayOnMoi))
              : muc.ngayOnMoi
                ? ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnMoi))
                : ('Ngày ôn: ' + dinhDangNgay(muc.ngayOnCu) + ' → Chưa xếp')
          ));
        }
      } else {
        hangGiu.appendChild(tao('span', 'gh-cl-giu-nguyen', 'Giữ nguyên màu và lịch'));
      }
      khung.appendChild(hangGiu);
      coNoiDung = true;
    }

    if (muc.hocXong) {
      khung.appendChild(tao('p', 'gh-cl-ghi-chu ok', 'Câu này nay tính là học xong, đã thêm mục ôn'));
      coNoiDung = true;
    }

    if (muc.coLuotMoi) {
      khung.appendChild(tao('p', 'gh-cl-ghi-chu canh-bao', 'Mục đã có lượt mới hơn, kết quả này chỉ để tham khảo'));
      coNoiDung = true;
    }

    if (muc.trangThai === 'dang-ban') {
      var dongCho = tao('div', 'gh-cl-dang-ban-dong');
      dongCho.appendChild(taoSvg([
        'M20 12a8 8 0 1 1-2.34-5.66',
        'M20 4v4.5h-4.5'
      ], 'dang-xoay'));
      dongCho.appendChild(tao('span', '', 'Hai bên đang chấm lại, kết quả sẽ tự cập nhật khi xong.'));
      khung.appendChild(dongCho);
      coNoiDung = true;
    }

    return coNoiDung ? khung : null;
  }

  function veCauChamLai(muc, c, tongCau) {
    var khoi = tao('div', 'gh-cl-cau');

    // Hàng nhãn từng câu: lần (nếu nhiều câu), cách chấm, lý do chấm lại
    var hangNhan = tao('div', 'gh-hang-nhan-nho');
    if (tongCau > 1 && coSo(c.lan)) {
      hangNhan.appendChild(tao('span', 'gh-nhan nhan-phu', 'Lần ' + c.lan));
    }
    var chuCach = nhanCachCL(c.cach);
    if (chuCach) {
      var lopCach = c.cach === 'thong-nhat' || c.cach === 'dung-lai'
        ? 'nhan-ok'
        : c.cach === 'lech' || c.cach === 'chi-claude'
          ? 'nhan-canh-bao'
          : c.cach === 'dang-ban'
            ? 'nhan-dang-cho'
            : 'nhan-phu';
      hangNhan.appendChild(tao('span', 'gh-nhan ' + lopCach, chuCach));
    }
    var chuLyDo = nhanLyDoCL(c.lyDo);
    if (chuLyDo) {
      hangNhan.appendChild(tao('span', 'gh-nhan nhan-phu', chuLyDo));
    }
    if (hangNhan.childNodes.length) {
      khoi.appendChild(hangNhan);
    }

    // Câu hỏi
    if (c.cauHoi && String(c.cauHoi).trim()) {
      var hopCH = tao('div', 'gh-cl-cau-hoi');
      hopCH.appendChild(tao('span', 'gh-nhan-khoi', 'Câu hỏi'));
      hopCH.appendChild(tao('p', 'gh-chu-hoi', c.cauHoi));
      khoi.appendChild(hopCH);
    }

    // Câu trả lời của người học (thu gọn được)
    if (c.traLoi && String(c.traLoi).trim()) {
      var traLoiSach = String(c.traLoi);
      khoi.appendChild(taoThuGonChamLai(
        'tl|' + muc.khoa + '|' + c.ma,
        'Câu trả lời của bạn',
        !laVanBanDai(traLoiSach),
        function (than) {
          than.appendChild(tao('p', 'gh-chu-hoi', traLoiSach));
        }
      ));
    }

    // Điểm cũ → điểm mới + nhãn Sai bản chất
    var coCu = coSo(c.phanTramCu);
    var coMoi = coSo(c.phanTram);
    if (coCu || coMoi || c.saiBanChat) {
      var hangDiem = tao('div', 'gh-cl-hang-diem');
      if (coCu && coMoi) {
        var nguoiCu = nhanNguoiChamCL(c.nguoiChamCu);
        var nguoiMoi = nhanNguoiChamCL(c.nguoiCham);
        hangDiem.appendChild(tao('span', 'gh-cl-diem-cu',
          c.phanTramCu + '%' + (nguoiCu ? ' (' + nguoiCu + ')' : '')
        ));
        hangDiem.appendChild(tao('span', 'gh-cl-mui-ten', '→'));
        hangDiem.appendChild(tao('strong', 'gh-cl-diem-moi',
          c.phanTram + '%' + (nguoiMoi ? ' (' + nguoiMoi + ')' : '')
        ));
      } else if (coCu) {
        var ngTam = nhanNguoiChamCL(c.nguoiChamCu);
        hangDiem.appendChild(tao('span', 'gh-cl-diem-cu',
          'Điểm tạm: ' + c.phanTramCu + '%' + (ngTam ? ' (' + ngTam + ')' : '')
        ));
      } else if (coMoi) {
        var ngMoi = nhanNguoiChamCL(c.nguoiCham);
        hangDiem.appendChild(tao('strong', 'gh-cl-diem-moi',
          c.phanTram + '%' + (ngMoi ? ' (' + ngMoi + ')' : '')
        ));
      }
      if (c.saiBanChat) {
        hangDiem.appendChild(tao('span', 'gh-nhan nhan-loi', 'Sai bản chất'));
      }
      khoi.appendChild(hangDiem);
    }

    // Trường hợp chờ chọn điểm (canChon = true): hiện lý do lệch và 2 cột Claude, Gemini kèm nút chọn
    if (c.canChon) {
      if (c.lech && String(c.lech).trim()) {
        var hopLech = tao('div', 'gh-cl-ly-do-lech');
        hopLech.appendChild(tao('span', 'gh-nhan-khoi', 'Lý do hai bên còn lệch'));
        var ndLech = tao('div', 'gh-md-khung');
        veMarkdown(ndLech, c.lech);
        hopLech.appendChild(ndLech);
        khoi.appendChild(hopLech);
      }
      if (c.claude || c.gemini) {
        khoi.appendChild(veHaiCotChamLai(muc, c, true));
      }
      return khoi;
    }

    // Trường hợp đã chọn điểm: hiện câu xác nhận + căn cứ kết quả đã chọn + thu gọn xem lại bài hai bên
    if (c.chon) {
      var hopDaChon = tao('p', 'gh-cl-da-chon', 'Bạn đã chọn điểm của ' + nhanBenCL(c.chon) + '.');
      hopDaChon.setAttribute('role', 'status');
      khoi.appendChild(hopDaChon);
    }

    // Nhận xét, ý đúng / thiếu / sai của kết quả cuối
    veCanCuBaiCham(khoi, 'cc|' + muc.khoa + '|' + c.ma, c, false);

    // Nếu đã chọn điểm, vẫn cho xem lại lý do lệch và bài chấm của hai bên
    if (c.chon && (c.claude || c.gemini)) {
      khoi.appendChild(taoThuGonChamLai(
        'haiben|' + muc.khoa + '|' + c.ma,
        'Xem lại bài chấm của Claude và Gemini',
        false,
        function (than) {
          if (c.lech && String(c.lech).trim()) {
            var hopLechCu = tao('div', 'gh-cl-ly-do-lech');
            hopLechCu.appendChild(tao('span', 'gh-nhan-khoi', 'Lý do hai bên lệch'));
            var ndLechCu = tao('div', 'gh-md-khung');
            veMarkdown(ndLechCu, c.lech);
            hopLechCu.appendChild(ndLechCu);
            than.appendChild(hopLechCu);
          }
          than.appendChild(veHaiCotChamLai(muc, c, false));
        }
      ));
    }

    return khoi;
  }

  function veTheChamLai(muc, dangLam) {
    var biAn = chamLaiBiAn(muc, dangLam);
    var the = tao('article', 'the gh-the-cham-lai trang-thai-' + (muc.trangThai || 'khac') + (biAn ? ' bi-an' : ''));
    the.setAttribute('data-cham-lai-khoa', muc.khoa);

    if (biAn) {
      var hopAn = tao('div', 'gh-hop-canh-bao');
      hopAn.setAttribute('role', 'status');
      hopAn.appendChild(tao('p', '', 'Kết quả chấm lại của câu đang làm, trả lời xong mới xem được'));
      the.appendChild(hopAn);
      return the;
    }

    // Đầu thẻ: tiêu đề mục, tên môn, Học/Ôn tập, ngày làm, nhãn trạng thái
    var dau = tao('div', 'gh-cl-the-dau');
    var nhomNhan = tao('div', 'gh-hang-nhan-nho');
    var ttNhan = nhanTrangThaiCL(muc.trangThai);
    nhomNhan.appendChild(tao('span', 'gh-nhan ' + ttNhan.lop, ttNhan.chu));
    nhomNhan.appendChild(tao('span', 'gh-nhan nhan-phu', nhanLoaiCL(muc.loai)));
    if (muc.tenMon) {
      nhomNhan.appendChild(tao('span', 'gh-nhan nhan-phu', muc.tenMon));
    }
    dau.appendChild(nhomNhan);

    if (muc.ngay) {
      dau.appendChild(tao('span', 'gh-thoi-gian', dinhDangNgay(muc.ngay)));
    }
    the.appendChild(dau);

    if (muc.tieuDe && String(muc.tieuDe).trim()) {
      the.appendChild(tao('h4', 'gh-cl-tieu-de', muc.tieuDe));
    }

    // Dòng kết quả (đổi màu, cấp, ngày ôn, học xong, có lượt mới, đang bàn)
    var dongKQ = veDongKetQuaChamLai(muc);
    if (dongKQ) {
      the.appendChild(dongKQ);
    }

    // Thông báo lỗi lưu (nếu có khi gọi chonDiem hoặc daXemChamLai)
    if (trangThai.loiChamLai[muc.khoa]) {
      var hopLoi = tao('div', 'gh-hop-loi');
      hopLoi.setAttribute('role', 'alert');
      hopLoi.appendChild(tao('p', '', trangThai.loiChamLai[muc.khoa]));
      the.appendChild(hopLoi);
    }

    // Từng câu trong muc.cau[]
    var dsCau = Array.isArray(muc.cau) ? muc.cau : [];
    if (dsCau.length) {
      var bocCau = tao('div', 'gh-cl-ds-cau');
      dsCau.forEach(function (c) {
        if (c && typeof c === 'object') {
          bocCau.appendChild(veCauChamLai(muc, c, dsCau.length));
        }
      });
      if (bocCau.childNodes.length) {
        the.appendChild(bocCau);
      }
    }

    // Nút "Đã xem" khi trangThai === "xong"
    if (muc.trangThai === 'xong') {
      var dangLuuXem = !!trangThai.dangDaXemChamLai[muc.khoa];
      var chan = tao('div', 'gh-cl-chan');
      var nutXem = tao('button', 'nut nut-phu gh-cl-nut', dangLuuXem ? 'Đang lưu…' : 'Đã xem');
      nutXem.type = 'button';
      nutXem.disabled = dangLuuXem;
      nutXem.setAttribute('data-cl-focus', 'daxem|' + muc.khoa);
      nutXem.addEventListener('click', function () {
        xuLyDaXemChamLai(muc.khoa);
      });
      chan.appendChild(nutXem);
      the.appendChild(chan);
    }

    return the;
  }

  function sapXepChamLai(ds) {
    return ds.map(function (muc, idx) {
      return { muc: muc, idx: idx };
    }).sort(function (a, b) {
      var ta = Object.prototype.hasOwnProperty.call(THU_TU_CHAM_LAI, a.muc.trangThai) ? THU_TU_CHAM_LAI[a.muc.trangThai] : 3;
      var tb = Object.prototype.hasOwnProperty.call(THU_TU_CHAM_LAI, b.muc.trangThai) ? THU_TU_CHAM_LAI[b.muc.trangThai] : 3;
      if (ta !== tb) return ta - tb;
      return a.idx - b.idx;
    }).map(function (x) {
      return x.muc;
    });
  }

  function veChamLai() {
    if (!trangThai.daGanDOM) return;
    if (!trangThai.daDungKhung) dungKhung();
    var vung = nutDOM.vungChamLai;
    if (!vung || !goc.WebHocGocHoi || typeof goc.WebHocGocHoi.dsChamLai !== 'function') return;

    // Ghi nhớ nút/summary đang có con trỏ bàn phím bên trong vùng Chấm lại
    var dangDung = taiLieu.activeElement;
    var khoaFocus = (dangDung && vung.contains(dangDung)) ? dangDung.getAttribute('data-cl-focus') : null;

    var ds = goc.WebHocGocHoi.dsChamLai();
    vung.textContent = '';

    if (!Array.isArray(ds) || !ds.length) {
      vung.hidden = true;
      return;
    }

    vung.hidden = false;

    var dsSap = sapXepChamLai(ds);
    var soChoChon = dsSap.filter(function (x) { return x.trangThai === 'cho-chon'; }).length;
    var soXong = dsSap.filter(function (x) { return x.trangThai === 'xong'; }).length;
    var soDangBan = dsSap.filter(function (x) { return x.trangThai === 'dang-ban'; }).length;

    var dau = tao('div', 'gh-dau-muc');
    var nhomTrai = tao('div', 'gh-dau-muc-trai');
    nhomTrai.appendChild(tao('h3', 'tieu-de-phan', 'Chấm lại'));
    if (soChoChon > 0) {
      nhomTrai.appendChild(tao('span', 'gh-nhan nhan-canh-bao', soChoChon + ' chờ chọn điểm'));
    }
    if (soXong > 0) {
      nhomTrai.appendChild(tao('span', 'gh-nhan nhan-ok', soXong + ' đã có kết quả'));
    }
    if (soDangBan > 0) {
      nhomTrai.appendChild(tao('span', 'gh-nhan nhan-dang-cho', soDangBan + ' đang chấm'));
    }
    dau.appendChild(nhomTrai);
    vung.appendChild(dau);

    var dangLam = layCauDangLam();
    var bo = tao('div', 'gh-ds-cham-lai');
    dsSap.forEach(function (muc) {
      bo.appendChild(veTheChamLai(muc, dangLam));
    });
    vung.appendChild(bo);

    // Khôi phục con trỏ bàn phím đúng nút/phần thu gọn đang đứng
    if (khoaFocus) {
      var cacNut = vung.querySelectorAll('[data-cl-focus]');
      for (var i = 0; i < cacNut.length; i += 1) {
        if (cacNut[i].getAttribute('data-cl-focus') === khoaFocus) {
          if (!cacNut[i].disabled && !cacNut[i].hidden) {
            try {
              cacNut[i].focus({ preventScroll: true });
            } catch (e) {
              try { cacNut[i].focus(); } catch (e2) { /* bỏ qua */ }
            }
          }
          break;
        }
      }
    }
  }

  function cuonToiChamLai() {
    if (!trangThai.daGanDOM) return;
    if (!trangThai.daDungKhung) dungKhung();
    veChamLai();
    setTimeout(function () {
      var mucTieu = (nutDOM.vungChamLai && !nutDOM.vungChamLai.hidden)
        ? nutDOM.vungChamLai
        : taiLieu.getElementById('bang-goc-hoi');
      if (!mucTieu) return;
      var dau = taiLieu.querySelector('.khung-dau');
      if (dau && typeof dau.getBoundingClientRect === 'function') {
        var caoDau = Math.ceil(dau.getBoundingClientRect().height);
        if (caoDau > 0) {
          mucTieu.style.scrollMarginTop = (caoDau + 16) + 'px';
        }
      }
      var hanhVi = coGiamChuyenDong() ? 'auto' : 'smooth';
      if (typeof mucTieu.scrollIntoView === 'function') {
        try {
          mucTieu.scrollIntoView({ behavior: hanhVi, block: 'start' });
        } catch (e) {
          mucTieu.scrollIntoView();
        }
      }
    }, 30);
  }

  function veLaiKhiDoi() {
    if (!trangThai.daGanDOM) return;
    if (!trangThai.daDungKhung) dungKhung();
    veVungPhien();
    veVungXemTruoc();
    veLoiSoan();
    veDanhSachTin();
  }

  /* ===================== Chia sẻ hàm vẽ dùng chung cho Học / Ôn / Sổ lỗi / Tổng quát ===================== */

  if (goc.WebHocUI) {
    goc.WebHocUI.veMarkdown = veMarkdown;
    goc.WebHocUI.veTheTraLoiGocHoi = veTheTin;
    goc.WebHocUI.cuonToiChamLai = cuonToiChamLai;
  }

  /* ===================== Gắn sự kiện & khởi chạy ===================== */

  if (goc.WebHocGocHoi && typeof goc.WebHocGocHoi.on === 'function') {
    goc.WebHocGocHoi.on('doi', function () {
      veLaiKhiDoi();
    });
    goc.WebHocGocHoi.on('thu', function () {
      capNhatSoThuTrenTab();
      veHopThu();
    });
  }

  if (goc.WebHocDuLieu && typeof goc.WebHocDuLieu.on === 'function') {
    goc.WebHocDuLieu.on('cap-nhat', function () {
      veChamLai();
    });
    goc.WebHocDuLieu.on('cau-dang-lam', function () {
      veChamLai();
    });
  }

  function khoiTao() {
    trangThai.daGanDOM = true;
    if (goc.WebHocUI) {
      goc.WebHocUI.veMarkdown = veMarkdown;
      goc.WebHocUI.veTheTraLoiGocHoi = veTheTin;
      goc.WebHocUI.cuonToiChamLai = cuonToiChamLai;
    }

    dungKhung();
    veLaiKhiDoi();
    veChamLai();
    capNhatSoThuTrenTab();
    veHopThu();

    if (goc.WebHocUI && typeof goc.WebHocUI.on === 'function') {
      goc.WebHocUI.on('tab-doi', function (sk) {
        if (sk && sk.tabId === 'goc-hoi') {
          veLaiKhiDoi();
          veChamLai();
          taiHopThu(true);
        }
      });

      goc.WebHocUI.on('dang-xuat', function () {
        trangThai.loiSoan = '';
        trangThai.loiTaiThu = '';
        trangThai.dangGuiThu = false;
        trangThai.dangTaiThu = false;
        trangThai.moTranhLuan = {};
        trangThai.moThuGon = {};
        trangThai.dangXuLyTin = {};
        trangThai.dangDanhDauThu = {};
        trangThai.moChamLai = {};
        trangThai.dangChonDiem = {};
        trangThai.dangDaXemChamLai = {};
        trangThai.loiChamLai = {};
        trangThai.maCauDangLamCuoi = null;
        if (nutDOM.oHoi) nutDOM.oHoi.value = '';
        dongHopThoaiCuocMoi();
        capNhatSoThuTrenTab();
        veLaiKhiDoi();
        veChamLai();
        veHopThu();
      });
    }

    // Nếu mở thẳng #goc-hoi ngay từ đầu và đã có dữ liệu
    if (goc.WebHocUI && typeof goc.WebHocUI.tabHienTai === 'function' && goc.WebHocUI.tabHienTai() === 'goc-hoi') {
      taiHopThu(true);
    }

    taiLieu.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && trangThai.hopThoaiCuocMoi.dangMo) {
        dongHopThoaiCuocMoi();
      }
    });

    // Bật T38 đúng một lần sau khi giao diện Chấm lại đã sẵn sàng
    if (!trangThai.daBatChamLai && goc.WebHocGocHoi && typeof goc.WebHocGocHoi.batChamLai === 'function') {
      trangThai.daBatChamLai = true;
      goc.WebHocGocHoi.batChamLai();
    }
  }

  if (taiLieu.readyState === 'loading') {
    taiLieu.addEventListener('DOMContentLoaded', khoiTao);
  } else {
    khoiTao();
  }
})(window, document);
