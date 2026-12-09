/**
 * Cài đặt một lần và sao lưu hằng ngày. SPEC.md mục 5.2, 5.4.
 * Các hàm ở đây người dùng chạy tay trong trình soạn thảo Apps Script.
 */

/**
 * Chạy MỘT lần sau khi dán code và đặt Script Properties.
 * 1. Kiểm tra đủ Script Properties.
 * 2. Nếu webhoc-data.json còn là khung tạm cũ (chưa có "mon") → ghi lại thành khung trống đúng SPEC 3.1.
 *    File đã có dữ liệu thật thì KHÔNG đụng tới.
 * 3. Tạo trình kích hoạt sao lưu hằng ngày lúc khoảng 03:00 (không tạo trùng).
 */
function caiDat() {
  var can = ['MA_BI_MAT', 'GEMINI_API_KEY', 'MO_HINH_SAU', 'MO_HINH_NHANH',
    'ID_FILE_DU_LIEU', 'ID_FILE_HOP_THU', 'ID_THU_MUC_SAO_LUU', 'ID_THU_MUC_THAM_CHIEU'];
  var thieu = can.filter(function (k) { return !thuocTinh_(k); });
  if (thieu.length) throw new Error('Thiếu Script Properties: ' + thieu.join(', '));
  if (thuocTinh_('MA_BI_MAT').length < 24) throw new Error('MA_BI_MAT nên dài ít nhất 24 ký tự.');

  var mo = docDuLieu_();
  if (!mo.duLieu.mon) {
    mo.tep.setContent(JSON.stringify(khungTrong_()));
    console.log('Đã ghi khung trống cho webhoc-data.json.');
  } else {
    console.log('webhoc-data.json đã đúng cấu trúc, giữ nguyên.');
  }

  var daCo = ScriptApp.getProjectTriggers().some(function (t) {
    return t.getHandlerFunction() === 'saoLuuHangNgay';
  });
  if (!daCo) {
    ScriptApp.newTrigger('saoLuuHangNgay').timeBased().everyDays(1).atHour(3).create();
    console.log('Đã tạo lịch sao lưu hằng ngày lúc khoảng 03:00.');
  } else {
    console.log('Lịch sao lưu đã có.');
  }
  console.log('Cài đặt xong.');
}

/** Tạo một mã bí mật ngẫu nhiên và in ra nhật ký thực thi để người dùng chép vào MA_BI_MAT. */
function taoMaBiMat() {
  var ma = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  console.log('Mã bí mật mới (chép vào Script Properties → MA_BI_MAT): ' + ma);
}

/**
 * Trình kích hoạt tự chạy hằng ngày.
 * Chép webhoc-data.json vào thư mục Sao lưu, giữ 14 bản mới nhất.
 * Bản cũ hơn được chuyển vào Thùng rác của Drive (khôi phục được trong 30 ngày),
 * và CHỈ xét các file tên "webhoc-data_*.json" trong thư mục Sao lưu.
 */
function saoLuuHangNgay() {
  var thuMuc = DriveApp.getFolderById(canThuocTinh_('ID_THU_MUC_SAO_LUU'));
  var noiDung = docDuLieu_().tep.getBlob().getDataAsString('UTF-8');
  var ten = 'webhoc-data_' + homNay_() + '.json';

  var trung = thuMuc.getFilesByName(ten);
  if (trung.hasNext()) {
    trung.next().setContent(noiDung);
  } else {
    thuMuc.createFile(ten, noiDung, 'application/json');
  }

  var ds = [];
  var it = thuMuc.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (/^webhoc-data_\d{4}-\d{2}-\d{2}\.json$/.test(f.getName())) ds.push(f);
  }
  ds.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
  ds.slice(14).forEach(function (f) { f.setTrashed(true); });
}
