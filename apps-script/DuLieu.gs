/**
 * Đọc và ghi webhoc-data.json trên Drive. SPEC.md mục 3.1 và 5.3.
 */

var CAC_LOAI = ['mon', 'muc', 'cauHoi', 'kho', 'soLoi', 'ngay', 'lich', 'rep'];

function docDuLieu_() {
  var tep = DriveApp.getFileById(canThuocTinh_('ID_FILE_DU_LIEU'));
  var duLieu = JSON.parse(tep.getBlob().getDataAsString('UTF-8'));
  return { tep: tep, duLieu: duLieu };
}

function ghiDuLieu_(tep, duLieu) {
  duLieu.banSua = (duLieu.banSua || 0) + 1;
  duLieu.capNhatLuc = bayGio_();
  tep.setContent(JSON.stringify(duLieu));
}

function khungTrong_() {
  var d = {
    phienBan: 1,
    banSua: 0,
    capNhatLuc: bayGio_(),
    cauHinh: { nganSach: 60, tran: 240, gioNgung: '22:30', lop: {} }
  };
  CAC_LOAI.forEach(function (loai) { d[loai] = {}; });
  return d;
}

function lenhTaiDuLieu() {
  return docDuLieu_().duLieu;
}

/**
 * Ghi các thay đổi của một lượt.
 * duLieu = {
 *   banSuaGoc: số,
 *   thaoTac: [{ loai: "set"|"update"|"merge"|"xoa", duongDan: "muc/<id>" | "cauHinh", duLieu, vGoc }],
 *   lichMongMuon: [ ...khung [Ôn] 7 ngày tới, do thuat-toan.js tính ] (không bắt buộc)
 * }
 */
function lenhLuuLuot(yc) {
  var ketQua = trongKhoa_(function () {
    var mo = docDuLieu_();
    var d = mo.duLieu;

    apDungThaoTac_(d, yc.thaoTac || []);

    var canhBao = [];
    if (yc.lichMongMuon) {
      try {
        dongBoLichOn_(d, yc.lichMongMuon);
      } catch (err) {
        console.error(err);
        canhBao.push('Chưa đồng bộ được Google Calendar: ' + (err.message || err));
      }
    }

    ghiDuLieu_(mo.tep, d);
    return { banSua: d.banSua, capNhatLuc: d.capNhatLuc, lich: d.lich, canhBao: canhBao };
  });

  try {
    sinhSheet_();
  } catch (err) {
    console.error(err);
    ketQua.canhBao.push('Chưa sinh lại được Sheet tham chiếu: ' + (err.message || err));
  }
  return ketQua;
}

/**
 * Áp thao tác lên dữ liệu. Kiểm tra hết trước, lỗi một thao tác thì không ghi gì.
 */
function apDungThaoTac_(d, thaoTac) {
  // Lượt 1: kiểm tra xung đột phiên bản.
  var xungDot = [];
  thaoTac.forEach(function (tt) {
    var dd = tachDuongDan_(tt.duongDan);
    if (tt.loai === 'update') {
      var hienTai = layBanGhi_(d, dd);
      if (!hienTai) nem_('KHONG_TIM_THAY', 'Không có bản ghi ' + tt.duongDan + ' để cập nhật.');
      if ((hienTai._v || 0) !== tt.vGoc) {
        xungDot.push({ duongDan: tt.duongDan, banGhiMoi: hienTai });
      }
    }
    if (['set', 'update', 'merge', 'xoa'].indexOf(tt.loai) < 0) {
      nem_('THAO_TAC_HONG', 'Loại thao tác không hợp lệ: ' + tt.loai);
    }
  });
  if (xungDot.length) nem_('XUNG_DOT', 'Dữ liệu đã bị sửa ở nơi khác.', xungDot);

  // Lượt 2: áp thật.
  thaoTac.forEach(function (tt) {
    var dd = tachDuongDan_(tt.duongDan);
    var cu = layBanGhi_(d, dd);
    var moi;
    if (tt.loai === 'xoa') {
      if (dd.loai === 'cauHinh') nem_('THAO_TAC_HONG', 'Không xóa được cấu hình.');
      delete d[dd.loai][dd.id];
      return;
    }
    if (tt.loai === 'set') {
      moi = saoChep_(tt.duLieu || {});
    } else {
      moi = saoChep_(cu || {});
      var them = tt.duLieu || {};
      Object.keys(them).forEach(function (k) { moi[k] = them[k]; });
    }
    moi._v = ((cu && cu._v) || 0) + 1;
    datBanGhi_(d, dd, moi);
  });
}

function tachDuongDan_(duongDan) {
  if (duongDan === 'cauHinh') return { loai: 'cauHinh', id: null };
  var i = String(duongDan || '').indexOf('/');
  if (i < 1) nem_('THAO_TAC_HONG', 'Đường dẫn không hợp lệ: ' + duongDan);
  var loai = duongDan.slice(0, i);
  var id = duongDan.slice(i + 1);
  if (CAC_LOAI.indexOf(loai) < 0 || !id) nem_('THAO_TAC_HONG', 'Đường dẫn không hợp lệ: ' + duongDan);
  return { loai: loai, id: id };
}

function layBanGhi_(d, dd) {
  if (dd.loai === 'cauHinh') return d.cauHinh;
  return (d[dd.loai] || {})[dd.id];
}

function datBanGhi_(d, dd, banGhi) {
  if (dd.loai === 'cauHinh') { d.cauHinh = banGhi; return; }
  if (!d[dd.loai]) d[dd.loai] = {};
  d[dd.loai][dd.id] = banGhi;
}

function saoChep_(o) {
  return JSON.parse(JSON.stringify(o));
}
