/**
 * Hộp thư Claude: hop-thu-claude.json. SPEC.md mục 3.2.
 * Máy chủ chỉ thêm thư và đánh dấu đã xem; Claude ghi câu trả lời. Không xóa thư.
 */

function docHopThu_() {
  var tep = DriveApp.getFileById(canThuocTinh_('ID_FILE_HOP_THU'));
  var hop = JSON.parse(tep.getBlob().getDataAsString('UTF-8'));
  if (!Array.isArray(hop.thu)) hop.thu = [];
  return { tep: tep, hop: hop };
}

function ghiHopThu_(tep, hop) {
  hop.capNhatLuc = bayGio_();
  tep.setContent(JSON.stringify(hop, null, 1));
}

function themThu_(thu) {
  return trongKhoa_(function () {
    var mo = docHopThu_();
    thu.id = sinhId_('thu');
    thu.taoLuc = bayGio_();
    thu.trangThai = 'cho';
    thu.traLoi = null;
    thu.ketQuaCham = null;
    thu.traLoiLuc = null;
    thu.daXem = false;
    thu.taskId = null;
    mo.hop.thu.push(thu);
    ghiHopThu_(mo.tep, mo.hop);
    return { id: thu.id };
  });
}

/** duLieu = { monId, mucId, cauHoi, boiCanh } */
function lenhGuiClaude(yc) {
  if (!yc.cauHoi) nem_('THIEU_DU_LIEU', 'Chưa có câu hỏi.');
  return themThu_({
    loai: 'hoi', monId: yc.monId || null, mucId: yc.mucId || null,
    cauHoi: String(yc.cauHoi), boiCanh: yc.boiCanh || null, lyDo: null
  });
}

/**
 * duLieu = { monId, mucId, cauHoi, boiCanh, lyDo, luot: { ngay, gio, chiSo } }
 * lyDo: "khong-dong-y" · "sai-ban-chat" · "kho" · "het-luot-gemini"
 */
function lenhGuiChamLai(yc) {
  var hopLe = ['khong-dong-y', 'sai-ban-chat', 'kho', 'het-luot-gemini'];
  if (hopLe.indexOf(yc.lyDo) < 0) nem_('THIEU_DU_LIEU', 'Lý do chấm lại không hợp lệ.');
  return themThu_({
    loai: 'cham-lai', monId: yc.monId || null, mucId: yc.mucId || null,
    cauHoi: String(yc.cauHoi || ''), boiCanh: yc.boiCanh || null,
    lyDo: yc.lyDo, luot: yc.luot || null
  });
}

/** duLieu = { chiChuaXem: bool } */
function lenhDocHopThu(yc) {
  var thu = docHopThu_().hop.thu;
  if (yc.chiChuaXem) thu = thu.filter(function (t) { return !t.daXem; });
  return { thu: thu };
}

/** duLieu = { id } */
function lenhDanhDauDaXem(yc) {
  return trongKhoa_(function () {
    var mo = docHopThu_();
    var t = mo.hop.thu.filter(function (x) { return x.id === yc.id; })[0];
    if (!t) nem_('KHONG_TIM_THAY', 'Không có thư ' + yc.id + '.');
    t.daXem = true;
    ghiHopThu_(mo.tep, mo.hop);
    return { id: t.id };
  });
}
