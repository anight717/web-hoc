/**
 * Google Calendar: sự kiện [Ôn] (mỗi môn một sự kiện) và [Set] (rep). SPEC.md mục 7.
 * An toàn: chỉ sửa và xóa sự kiện có tag webhoc = "1" do chính máy chủ tạo.
 */

var THE_WEBHOC = 'webhoc';

function lich_() {
  return CalendarApp.getDefaultCalendar();
}

function thoiDiem_(ngay, gio) {
  return Utilities.parseDate(ngay + ' ' + gio, MUI_GIO, 'yyyy-MM-dd HH:mm');
}

/** Lấy sự kiện theo id, chỉ trả về nếu đúng là sự kiện của Web học. */
function layEventCuaWebHoc_(eventId) {
  if (!eventId) return null;
  var ev = null;
  try { ev = CalendarApp.getEventById(eventId); } catch (err) { ev = null; }
  if (!ev || ev.getTag(THE_WEBHOC) !== '1') return null;
  return ev;
}

/**
 * Đồng bộ [Ôn] theo danh sách mong muốn do thuat-toan.js tính.
 * Mỗi phần tử: { khoa: "<monId>_<YYYY-MM-DD>_<HHMM>", monId, ngay, gio, phut, tieuDe, moTa, ids }
 * - Có trong danh sách mà chưa có sự kiện → tạo.
 * - Đã có nhưng đổi giờ, độ dài, tiêu đề, mục → sửa.
 * - Sự kiện từ hôm nay trở đi không còn trong danh sách → xóa.
 */
function dongBoLichOn_(d, mongMuon) {
  if (!d.lich) d.lich = {};
  var homNay = homNay_();
  var canGiu = {};

  mongMuon.forEach(function (k) {
    canGiu[k.khoa] = true;
    var sig = [k.ngay, k.gio, k.phut, k.tieuDe, (k.ids || []).join(',')].join('|');
    var cu = d.lich[k.khoa];
    var batDau = thoiDiem_(k.ngay, k.gio);
    var ketThuc = new Date(batDau.getTime() + k.phut * 60000);

    var ev = cu ? layEventCuaWebHoc_(cu.eventId) : null;
    if (ev && cu.sig === sig) return;

    if (ev) {
      ev.setTitle(k.tieuDe);
      ev.setDescription(k.moTa || '');
      ev.setTime(batDau, ketThuc);
    } else {
      ev = lich_().createEvent(k.tieuDe, batDau, ketThuc, { description: k.moTa || '' });
      ev.setTag(THE_WEBHOC, '1');
      ev.removeAllReminders();
      ev.addPopupReminder(5);
    }
    d.lich[k.khoa] = {
      monId: k.monId, ngay: k.ngay, gio: k.gio, phut: k.phut,
      ids: k.ids || [], sig: sig, eventId: ev.getId(), _v: ((cu && cu._v) || 0) + 1
    };
  });

  Object.keys(d.lich).forEach(function (khoa) {
    var cu = d.lich[khoa];
    if (canGiu[khoa] || cu.ngay < homNay) return;
    var ev = layEventCuaWebHoc_(cu.eventId);
    if (ev) ev.deleteEvent();
    delete d.lich[khoa];
  });
}

/* ---------- Rep và sự kiện [Set] ---------- */

/**
 * duLieu = { repId (không bắt buộc), rep: { ngay, monId, tenMon, mucTieu, trangThai, batDau, ketThucDuKien, phutNghi, ... } }
 * batDau, ketThucDuKien tính bằng mili giây.
 */
function lenhMoRep(yc) {
  return trongKhoa_(function () {
    var mo = docDuLieu_();
    var d = mo.duLieu;
    var r = saoChep_(yc.rep || {});
    var id = yc.repId || sinhId_('rep');
    if (d.rep[id]) nem_('DA_CO', 'Rep ' + id + ' đã có.');

    var ev = lich_().createEvent(
      '[Set] ' + (r.tenMon || '') + ' · ' + (r.mucTieu || ''),
      new Date(r.batDau), new Date(r.ketThucDuKien)
    );
    ev.setTag(THE_WEBHOC, '1');
    ev.removeAllReminders();

    r.pha = r.pha || 'hoc';
    r.eventId = ev.getId();
    r._v = 1;
    d.rep[id] = r;
    ghiDuLieu_(mo.tep, d);
    return { repId: id, rep: r, banSua: d.banSua };
  });
}

/** duLieu = { repId, ketThucDuKien, vGoc } */
function lenhGiaHanRep(yc) {
  return trongKhoa_(function () {
    var mo = docDuLieu_();
    var d = mo.duLieu;
    var r = d.rep[yc.repId];
    if (!r) nem_('KHONG_TIM_THAY', 'Không có rep ' + yc.repId + '.');
    if ((r._v || 0) !== yc.vGoc) nem_('XUNG_DOT', 'Rep đã bị sửa ở nơi khác.', [{ duongDan: 'rep/' + yc.repId, banGhiMoi: r }]);
    if (r.giaHan) nem_('DA_GIA_HAN', 'Rep chỉ được gia hạn một lần.');

    r.ketThucDuKien = yc.ketThucDuKien;
    r.giaHan = true;
    var ev = layEventCuaWebHoc_(r.eventId);
    if (ev) ev.setTime(ev.getStartTime(), new Date(r.ketThucDuKien));
    r._v = (r._v || 0) + 1;
    ghiDuLieu_(mo.tep, d);
    return { rep: r, banSua: d.banSua };
  });
}

/**
 * duLieu = { repId, vGoc, capNhat: { ketThuc, phutHoc, dungSom, diemDung, buocSau, dat, pha, ... } }
 * Cắt giờ kết thúc [Set] về đúng lúc dừng.
 */
function lenhDongRep(yc) {
  return trongKhoa_(function () {
    var mo = docDuLieu_();
    var d = mo.duLieu;
    var r = d.rep[yc.repId];
    if (!r) nem_('KHONG_TIM_THAY', 'Không có rep ' + yc.repId + '.');
    if ((r._v || 0) !== yc.vGoc) nem_('XUNG_DOT', 'Rep đã bị sửa ở nơi khác.', [{ duongDan: 'rep/' + yc.repId, banGhiMoi: r }]);

    var them = yc.capNhat || {};
    Object.keys(them).forEach(function (k) { r[k] = them[k]; });
    if (!r.ketThuc) r.ketThuc = Date.now();

    var ev = layEventCuaWebHoc_(r.eventId);
    if (ev) {
      var bd = ev.getStartTime();
      var kt = new Date(Math.max(r.ketThuc, bd.getTime() + 60000));
      ev.setTime(bd, kt);
    }
    r._v = (r._v || 0) + 1;
    ghiDuLieu_(mo.tep, d);
    return { rep: r, banSua: d.banSua };
  });
}
