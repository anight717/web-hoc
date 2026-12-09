/**
 * Sinh lại Google Sheet tham chiếu sau mỗi lượt. SPEC.md mục 8.
 * Sheet chỉ để xem: mọi trang bị ghi đè mỗi lần sinh, không bao giờ đọc ngược vào dữ liệu.
 */

var TEN_SHEET = 'Web học – Tham chiếu';

function laySheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('ID_FILE_SHEET');
  if (id) {
    try { return SpreadsheetApp.openById(id); } catch (err) { /* file đã mất, tạo lại */ }
  }
  var ss = SpreadsheetApp.create(TEN_SHEET);
  DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(canThuocTinh_('ID_THU_MUC_THAM_CHIEU')));
  props.setProperty('ID_FILE_SHEET', ss.getId());
  return ss;
}

function sinhSheet_() {
  var d = docDuLieu_().duLieu;
  var ss = laySheet_();
  var dongDau = 'Bản xem tự sinh lúc ' + Utilities.formatDate(new Date(), MUI_GIO, 'HH:mm dd/MM') +
    '. Sửa ở đây sẽ bị ghi đè.';
  var tenMon = function (id) { return (d.mon[id] && d.mon[id].ten) || id; };
  var giaTri = function (o) { return Object.keys(o || {}).map(function (k) { return o[k]; }); };

  var trang = [
    ['Tổng quát', ['Môn', 'Ngày thi', 'Giờ thi', 'Hình thức', 'Số mục', 'Mục chắc', 'Tỉ lệ nhớ'],
      Object.keys(d.mon).map(function (id) {
        var m = d.mon[id];
        var cacMuc = giaTri(d.muc).filter(function (x) { return x.monId === id; });
        var chac = cacMuc.filter(function (x) { return x.trangThai === 'chac' || x.trangThai === 'roi-vong'; }).length;
        return [m.ten, m.ngayThi, m.gioThi, m.hinhThuc, cacMuc.length, chac, m.tiLeNho];
      })],
    ['Mục ôn', ['Môn', 'Chủ đề', 'Tiêu đề', 'Màu đã chấm', 'Cấp', 'Bậc', 'Ngày ôn kế', 'Giờ hẹn', 'Lần cuối', 'Trạng thái', 'Số lượt'],
      giaTri(d.muc).map(function (x) {
        return [tenMon(x.monId), x.chuDe, x.tieuDe, x.mau, x.cap, x.bac, x.ngayOnKe, x.gioHen, x.lanCuoi, x.trangThai, (x.lichSu || []).length];
      })],
    ['Câu hỏi', ['Môn', 'Chủ đề', 'Câu hỏi', 'Đã học', 'Số lần làm', 'Số lần đúng', 'Lần cuối'],
      giaTri(d.cauHoi).map(function (x) {
        return [tenMon(x.monId), x.chuDe, x.cauHoi, x.daHoc ? 'Có' : 'Chưa', x.soLam, x.soDung, x.lanCuoi];
      })],
    ['Sổ lỗi', ['Môn', 'Tiêu đề', 'Ngày', 'Sai gì', 'Loại lỗi', 'Ngày làm lại', 'Đã làm lại', 'Chắc mà sai'],
      giaTri(d.soLoi).map(function (x) {
        return [tenMon(x.monId), x.tieuDe, x.ngay, x.saiGi, x.loaiLoi, x.ngayLamLai, x.daLamLai ? 'Có' : 'Chưa', x.uuTien ? 'Có' : ''];
      })],
    ['Rep', ['Ngày', 'Môn', 'Mục tiêu', 'Trạng thái', 'Phút học', 'Đạt', 'Điểm dừng', 'Bước sau'],
      giaTri(d.rep).map(function (x) {
        return [x.ngay, x.tenMon, x.mucTieu, x.trangThai, x.phutHoc, x.dat, x.diemDung, x.buocSau];
      })],
    ['Nhật ký ngày', ['Ngày', 'Lượt', 'Xanh', 'Vàng', 'Đỏ'],
      Object.keys(d.ngay).sort().reverse().map(function (k) {
        var x = d.ngay[k];
        return [x.ngay || k, x.luot, x.xanh, x.vang, x.do];
      })]
  ];

  trang.forEach(function (t) {
    var sh = ss.getSheetByName(t[0]) || ss.insertSheet(t[0]);
    sh.clear();
    var hang = [[dongDau].concat(t[1].slice(1).map(function () { return ''; })), t[1]]
      .concat(t[2].map(function (r) {
        return r.map(function (v) {
          if (v === null || v === undefined) return '';
          return typeof v === 'string' && v.length > 45000 ? v.slice(0, 45000) + '…' : v;
        });
      }));
    sh.getRange(1, 1, hang.length, t[1].length).setValues(hang);
    sh.getRange(2, 1, 1, t[1].length).setFontWeight('bold');
    sh.setFrozenRows(2);
  });

  var macDinh = ss.getSheetByName('Sheet1') || ss.getSheetByName('Trang tính1');
  if (macDinh && ss.getSheets().length > 1) ss.deleteSheet(macDinh);
}
