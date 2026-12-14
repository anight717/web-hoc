// Kiểm thử máy chủ: Claude và Gemini bàn với nhau (SPEC 6.6, 6.2, 5.1, 3.4), Claude giả và Gemini giả.
// Chạy: node frontend/tests/ban-luan-may-chu.test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert'), crypto = require('crypto');

const PHUT = 60 * 1000, GIO = 60 * PHUT, NGAY = 24 * GIO;
const LINK = 'https://api.anthropic.com/v1/claude_code/routines/trig_gia/fire';
const MA = 'ma-bi-mat-gia';

let gio, thuocTinh, boNho, tep, hangTra, goiGemini, goiClaude, traClaude, khoaDangGiu, khiCho, loiGia, dem = 0;
const ctx = {
  console: { log() {}, error() {} },
  PropertiesService: { getScriptProperties: () => ({
    getProperty: (k) => (k in thuocTinh ? thuocTinh[k] : null),
    setProperty: (k, v) => { assert.ok(Buffer.byteLength(v, 'utf8') <= 9 * 1024, 'Quá 9 KB'); thuocTinh[k] = v; }
  }) },
  CacheService: { getScriptCache: () => {
    const bo = {
      get: (k) => (boNho[k] && boNho[k].het > gio ? boNho[k].v : null),
      put: (k, v, giay) => {
        assert.ok(Buffer.byteLength(v, 'utf8') <= 100 * 1024, 'Quá 100 KB'); assert.ok(giay <= 21600 && k.length <= 250);
        boNho[k] = { v, het: gio + giay * 1000 };
      },
      getAll: (ds) => { const o = {}; ds.forEach((k) => { const v = bo.get(k); if (v !== null) o[k] = v; }); return o; },
      putAll: (o, giay) => Object.keys(o).forEach((k) => bo.put(k, o[k], giay)),
      remove: (k) => { delete boNho[k]; }
    };
    return bo;
  } },
  LockService: { getScriptLock: () => ({
    tryLock: () => { assert.ok(!khoaDangGiu, 'Khóa lồng khóa'); khoaDangGiu = true; return true; },
    releaseLock: () => { khoaDangGiu = false; }
  }) },
  Utilities: {
    sleep: (ms) => { gio += ms; if (khiCho) khiCho(); }, getUuid: () => crypto.randomUUID(), formatDate: () => '2026-12-12T00:00:00+07:00',
    DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 },
    computeDigest: (a, s) => crypto.createHash('sha256').update(s, 'utf8').digest(), base64Encode: (b) => Buffer.from(b).toString('base64')
  },
  UrlFetchApp: { fetch(url, o) {
    assert.ok(!khoaDangGiu, 'Gọi ra ngoài khi đang giữ khóa');
    const than = JSON.parse(o.payload);
    if (url === LINK) {
      assert.equal(o.headers.Authorization, 'Bearer khoa-gia'); assert.ok(o.headers['anthropic-version']);
      goiClaude.push(JSON.parse(than.text));
      if (traClaude === 'mat-mang') throw new Error('mất mạng');
      return { getResponseCode: () => traClaude, getContentText: () => '{}' };
    }
    assert.ok(url.includes('/models/'), 'Gọi địa chỉ lạ: ' + url);
    const g = { moHinh: url.split('/models/')[1].split(':')[0], heThong: than.systemInstruction.parts[0].text, noiDung: than.contents[0].parts[0].text };
    goiGemini.push(g);
    // Máy chủ bắt lỗi của Gemini, nên phải ghi lại để kiểm thử báo hỏng ở cuối.
    if (!hangTra.length) { loiGia = 'Gọi Gemini nhiều hơn dự kiến: ' + g.heThong.slice(0, 80); throw new Error(loiGia); }
    let t = hangTra.shift();
    if (typeof t === 'function') t = t(g);
    if (typeof t === 'number') return { getResponseCode: () => t, getContentText: () => 'loi' };
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(t) }] } }] }) };
  } },
  DriveApp: { getFileById: (id) => {
    assert.ok(tep[id] !== undefined, 'Không có file ' + id);
    return tepGia(id);
  } },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: (s) => ({ setMimeType: () => s }) },
  ScriptApp: {}
};
function tepGia(id) {
  return {
    getId: () => id, getBlob: () => ({ getDataAsString: () => tep[id] }), setContent: (s) => { assert.ok(khoaDangGiu, 'Ghi file ngoài khóa'); tep[id] = s; },
    getParents: () => ({ next: () => ({ createFile: (ten, s) => { assert.equal(ten, 'kho-thong-nhat.json'); tep['kho'] = s; return tepGia('kho'); } }) })
  };
}
vm.createContext(ctx);
vm.runInContext('Date.now = function () { return gioGia_(); };', Object.assign(ctx, { gioGia_: () => gio }));
const thuMuc = path.join(__dirname, '..', '..', 'apps-script');
fs.readdirSync(thuMuc).filter((f) => f.endsWith('.gs')).forEach((f) => vm.runInContext(fs.readFileSync(path.join(thuMuc, f), 'utf8'), ctx, { filename: f }));

const sach = (o) => JSON.parse(JSON.stringify(o));
const giong = (a, b) => assert.deepStrictEqual(sach(a), b);   // deepEqual thường coi 55 bằng null
function kt(ten, fn) {
  gio = Date.UTC(2026, 11, 12); boNho = {}; hangTra = []; goiGemini = []; goiClaude = []; traClaude = 200; khoaDangGiu = false; khiCho = null; loiGia = null;
  thuocTinh = { MA_BI_MAT: MA, GEMINI_API_KEY: 'gia', MO_HINH_SAU: 'sau', MO_HINH_NHANH: 'nhanh', LINK_TAC_VU_CLAUDE: LINK, KHOA_TAC_VU_CLAUDE: 'khoa-gia', ID_FILE_HOP_THU: 'thu', ID_FILE_DU_LIEU: 'dl' };
  tep = { thu: '{}', dl: JSON.stringify({ muc: { m1: { tieuDe: 'Câu', dapAnGoc: 'Gốc', nguonGoc: 'Nguồn' } } }) };
  fn();
  assert.equal(loiGia, null, ten + ': ' + loiGia);
  assert.equal(hangTra.length, 0, ten + ': còn câu trả lời giả chưa dùng');
  assert.ok(!khoaDangGiu, 'Khóa chưa nhả');
  dem++; console.log('✓ ' + ten);
}

/* Mọi lệnh đi qua doPost thật, đúng như web và tác vụ gọi. */
const gui = (o) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(o) } }));
const web = (lenh, duLieu) => { const r = gui({ maBiMat: MA, lenh, duLieu }); assert.ok(r.ok, r.loi + ': ' + r.thongBao); return r.ketQua; };
const webLoi = (lenh, duLieu) => { const r = gui({ maBiMat: MA, lenh, duLieu }); assert.ok(!r.ok); return r.loi; };
const claudeTho = (buoc, bai, vong, phieu) => gui({ lenh: 'banLuan', phieu: phieu || goiClaude[goiClaude.length - 1].phieu, buoc, bai, vong });
const claude = (buoc, bai, vong) => { const r = claudeTho(buoc, bai, vong); assert.ok(r.ok, r.loi + ': ' + r.thongBao); return r.ketQua; };
const claudeLoi = (buoc, bai, vong) => { const r = claudeTho(buoc, bai, vong); assert.ok(!r.ok, 'đáng lẽ phải lỗi'); return r.loi; };

let soMa = 0;
const maMoi = () => 'ban-kiem-thu-' + String(++soMa).padStart(6, '0');
const hoi = (o) => Object.assign({ maBan: maMoi(), loai: 'hoi', monId: 'vi-mo', cauHoiNguoiDung: 'Vì sao lạm phát tăng?', boiCanh: { monTen: 'Vĩ mô' } }, o);
const gBai = (o) => Object.assign({ traLoi: 'BÀI GEMINI', canCu: ['g1'], chuaChac: [] }, o);
const cBai = (o) => Object.assign({ traLoi: 'BÀI CLAUDE', canCu: ['c1'], chuaChac: [] }, o);
const cauC = (o) => Object.assign({ ma: 'c1', monId: 'vi-mo', mucId: 'm1', monTen: 'Vĩ mô', loaiLuot: 'on', cauHoi: 'Hỏi?', dapAnGoc: 'Gốc', traLoi: 'Bài của em', baiGemini: { phanTram: 80, saiBanChat: false, nhanXet: 'g' } }, o);
const cham = (cau, o) => Object.assign({ maBan: maMoi(), loai: 'cham', monId: 'vi-mo', cau }, o);
const dC = (o) => Object.assign({ ma: 'c1', phanTram: 80, saiBanChat: false, dung: ['a'], thieu: [], sai: [], nhanXet: 'c' }, o);
const soLuot = () => JSON.parse(thuocTinh.LUOT_BAN || '[]').length;
const kho = () => JSON.parse(tep.kho || '{"cau":[]}').cau;

/* ---------- Bàn câu hỏi ---------- */
kt('Khớp ngay: dừng ở vòng 1, không gọi Gemini phản biện, lưu kho, tính một lượt', () => {
  hangTra.push(gBai());
  const y = hoi(), mo = web('moBan', y);
  assert.equal(mo.trangThai, 'dang-chay'); assert.equal(mo.ketQua, null); assert.ok(!JSON.stringify(mo).includes('BÀI GEMINI'));
  const lay = claude('lay');
  ['# Nguyên tắc chung', '# Góc hỏi', '# Cách bàn'].forEach((t) => assert.ok(lay.quyTac.includes(t), t));
  assert.ok(lay.de.includes('Vì sao lạm phát tăng?')); assert.ok(!JSON.stringify(lay).includes('BÀI GEMINI'), 'Claude không được thấy bài Gemini trước khi nộp');
  const nop = claude('nop', cBai()); assert.equal(nop.baiGemini.traLoi, 'BÀI GEMINI'); assert.equal(nop.vong, 1);
  giong(claude('doi-chieu', { khop: true, traLoi: 'BẢN CUỐI', cauHoiDayDu: 'Vì sao lạm phát tăng?' }, 1), { xong: true });
  const r = web('xemBan', { maBan: y.maBan });
  giong([r.trangThai, r.ketQua.traLoi, r.ketQua.nguoiTraLoi, r.ketQua.thongNhat, r.ketQua.loDapAn], ['xong', 'BẢN CUỐI', 'hai-ben', true, false]);
  assert.equal(goiGemini.length, 1); assert.equal(soLuot(), 1); giong(r.conLai, { namGio: 19, bayNgay: 129 });
  assert.equal(kho().length, 1); assert.equal(kho()[0].thongNhat, true); assert.equal(thuocTinh.ID_FILE_KHO, 'kho');
});
const lech = [{ diem: 'Nguyên nhân', claude: 'cầu kéo', gemini: 'chi phí đẩy' }];
kt('Lệch một vòng: Gemini đồng ý thì chốt thống nhất', () => {
  hangTra.push(gBai(), { dongY: true, conLech: [], lapLuan: 'ok' });
  const y = hoi(); web('moBan', y); claude('nop', cBai());
  const pb = claude('doi-chieu', { khop: false, diemLech: lech }, 1);
  assert.equal(pb.phanBien.dongY, true); assert.ok(goiGemini[1].noiDung.includes('BÀI CLAUDE') && goiGemini[1].noiDung.includes('cầu kéo'));
  claude('ket', { khop: true, traLoi: 'CUỐI' });
  const r = web('xemBan', { maBan: y.maBan }); assert.equal(r.ketQua.thongNhat, true); assert.equal(r.ketQua.tranhLuan.phanBien.length, 1);
});
kt('Lệch đến cùng: đúng 2 vòng, nói rõ điểm lệch, lưu kho nhưng không dùng lại', () => {
  hangTra.push(gBai(), { dongY: false, conLech: ['x'], lapLuan: '1' }, { dongY: false, conLech: ['x'], lapLuan: '2' });
  const y = hoi(); web('moBan', y); claude('nop', cBai());
  assert.equal(claude('doi-chieu', { khop: false, diemLech: lech }, 1).vong, 2);
  const v2 = claude('doi-chieu', { khop: false, diemLech: lech }, 2); assert.equal(v2.buocSau, 'ket');
  assert.equal(claude('doi-chieu', { khop: false, diemLech: lech }, 3).phanBien.vong, 2); assert.equal(goiGemini.length, 3);
  claude('ket', { khop: false, traLoi: 'Lệch ở nguyên nhân', diemLech: lech });
  const r = web('xemBan', { maBan: y.maBan }); assert.equal(r.ketQua.thongNhat, false); giong(r.ketQua.diemLech, lech);
  assert.equal(kho()[0].thongNhat, false);
  hangTra.push(gBai()); assert.equal(web('moBan', hoi()).trangThai, 'dang-chay');
});
kt('Claude tự nhận khớp khi Gemini chưa đồng ý: không tính là thống nhất, trừ khi nói rõ đổi ý', () => {
  [[undefined, false], [true, true]].forEach(([doiY, mong]) => {
    hangTra.push(gBai(), { dongY: false, conLech: ['x'] });
    const y = hoi({ banLai: true }); web('moBan', y); claude('nop', cBai()); claude('doi-chieu', { khop: false, diemLech: lech }, 1);
    claude('ket', { khop: true, doiY, traLoi: 'C' });
    const k = web('xemBan', { maBan: y.maBan }).ketQua; assert.equal(k.thongNhat, mong); assert.equal(k.diemLech.length, mong ? 0 : 1);
  });
});
kt('Claude không thay được bài độc lập sau khi thấy bài Gemini', () => {
  hangTra.push(gBai()); const y = hoi(); web('moBan', y); claude('nop', cBai()); claude('nop', cBai({ traLoi: 'SỬA LẠI' }));
  claude('doi-chieu', { khop: true, traLoi: 'C' }, 1);
  assert.equal(web('xemBan', { maBan: y.maBan }).ketQua.tranhLuan.claude.traLoi, 'BÀI CLAUDE');
});
kt('Gửi lại bước cũ khi mất mạng: không chạy lại, không gọi thêm Gemini', () => {
  hangTra.push(gBai(), { dongY: false, conLech: ['x'], lapLuan: 'L1' }); web('moBan', hoi()); claude('nop', cBai());
  const a = claude('doi-chieu', { khop: false, diemLech: lech }, 1), b = claude('doi-chieu', { khop: false, diemLech: lech }, 1);
  giong(a, sach(b)); assert.equal(goiGemini.length, 2);
  claude('ket', { khop: false, traLoi: 'C', diemLech: lech }); giong(claude('ket', { khop: true, traLoi: 'KHÁC' }), { xong: true }); assert.equal(kho().length, 1);
});
kt('Claude đi sai bước hoặc thiếu nội dung: báo lỗi rõ, sửa rồi gửi lại được', () => {
  hangTra.push(gBai()); web('moBan', hoi());
  assert.equal(claudeLoi('doi-chieu', { khop: true, traLoi: 'C' }, 1), 'SAI_BUOC'); assert.equal(claudeLoi('ket', { traLoi: 'C' }), 'SAI_BUOC');
  assert.equal(claudeLoi('nop', { traLoi: ' ' }), 'THIEU_DU_LIEU'); assert.equal(claudeLoi('nop', 'chữ'), 'THIEU_DU_LIEU');
  assert.equal(claudeLoi('nop', cBai({ traLoi: 'x'.repeat(20001) })), 'QUA_DAI'); assert.equal(claudeLoi('xoa-het', {}), 'THIEU_DU_LIEU');
  claude('nop', cBai()); assert.equal(claudeLoi('doi-chieu', { khop: false, diemLech: [] }, 1), 'THIEU_DU_LIEU');
  assert.equal(claudeLoi('ket', { khop: false, traLoi: 'C' }), 'THIEU_DU_LIEU');
  giong(claude('doi-chieu', { khop: true, traLoi: 'C' }, 1), { xong: true });
});
kt('Claude nộp trước khi Gemini xong: chờ, rồi nhận bài ngay khi có', () => {
  hangTra.push(() => {
    const r = claude('nop', cBai()); assert.ok(r.choGemini); assert.equal(r.baiGemini, undefined); return gBai();
  });
  web('moBan', hoi()); assert.equal(claude('nop', cBai()).baiGemini.traLoi, 'BÀI GEMINI');
});
kt('Gemini hỏng: Claude trả lời một mình, ghi rõ chưa đối chiếu, không lưu kho', () => {
  hangTra.push(400, 400); const y = hoi(); web('moBan', y);
  assert.ok(claude('nop', cBai()).khongCoGemini); claude('ket', { khop: true, traLoi: 'CHỈ CLAUDE' });
  const k = web('xemBan', { maBan: y.maBan }).ketQua; giong([k.nguoiTraLoi, k.thongNhat, k.nhan], ['claude', null, 'chua-doi-chieu']); assert.equal(kho().length, 0);
});

/* ---------- Giờ chờ, lượt, phiếu ---------- */
kt('Quá 3 phút: đưa câu Gemini kèm nhãn; Claude xong trong 15 phút thì có bản đã bàn', () => {
  hangTra.push(gBai()); const y = hoi(); web('moBan', y); claude('nop', cBai());
  gio += 3 * PHUT - 1000; assert.equal(web('xemBan', { maBan: y.maBan }).ketQua, null);
  gio += 2000; let r = web('xemBan', { maBan: y.maBan });
  giong([r.trangThai, r.conCho, r.ketQua.traLoi, r.ketQua.nhan], ['tre', true, 'BÀI GEMINI', 'chua-phan-bien']);
  gio += 8 * PHUT; claude('doi-chieu', { khop: true, traLoi: 'MUỘN' }, 1);
  r = web('xemBan', { maBan: y.maBan }); giong([r.trangThai, r.ketQua.traLoi, r.lyDo], ['xong', 'MUỘN', null]);
});
kt('Quá 15 phút: phiếu hết hạn, web dùng câu Gemini, không chờ nữa', () => {
  hangTra.push(gBai()); const y = hoi(); web('moBan', y); gio += 15 * PHUT + 1000;
  assert.equal(claudeLoi('nop', cBai()), 'SAI_PHIEU');
  const r = web('xemBan', { maBan: y.maBan }); giong([r.trangThai, r.lyDo, r.conCho, r.ketQua.nhan], ['xong', 'het-han', false, 'chua-phan-bien']);
});
kt('Hết 20 lượt trong 5 giờ: không gọi Claude, Gemini trả lời kèm nhãn; qua 5 giờ thì có lại', () => {
  thuocTinh.LUOT_BAN = JSON.stringify(Array(20).fill(gio - GIO)); hangTra.push(gBai());
  let r = web('moBan', hoi()); giong([r.trangThai, r.lyDo, r.ketQua.nhan, r.conLai.namGio], ['xong', 'het-gioi-han', 'chua-phan-bien', 0]);
  assert.equal(goiClaude.length, 0); assert.equal(soLuot(), 20);
  gio += 4 * GIO + 1000; hangTra.push(gBai()); r = web('moBan', hoi()); assert.equal(r.lyDo, null); assert.equal(goiClaude.length, 1);
});
kt('Hết 130 lượt trong 7 ngày; lượt quá 7 ngày được bỏ khỏi sổ', () => {
  thuocTinh.LUOT_BAN = JSON.stringify(Array(130).fill(gio - 2 * NGAY)); hangTra.push(gBai());
  assert.equal(web('moBan', hoi()).lyDo, 'het-gioi-han');
  gio += 5 * NGAY + 1000; hangTra.push(gBai()); web('moBan', hoi()); assert.equal(soLuot(), 1);
});
kt('Tác vụ bị từ chối ngay (401, 429, 400): trả lại lượt, Gemini trả lời, phiếu bỏ', () => {
  [401, 429, 400].forEach((ma) => {
    traClaude = ma; hangTra.push(gBai()); const r = web('moBan', hoi());
    giong([r.lyDo, r.trangThai, r.conLai.namGio], ['tu-choi', 'xong', 20]); assert.equal(claudeLoi('lay'), 'SAI_PHIEU');
  });
  assert.equal(goiClaude.length, 3);
});
kt('Không rõ đã chạy chưa (500, mất mạng): vẫn tính lượt, không gọi lại, Claude vẫn nộp được', () => {
  [500, 'mat-mang'].forEach((ma, i) => {
    traClaude = ma; hangTra.push(gBai()); const r = web('moBan', hoi()); assert.equal(r.trangThai, 'dang-chay');
    assert.equal(goiClaude.length, i + 1); assert.equal(soLuot(), i + 1); assert.ok(claude('lay').de);
  });
});
kt('Chưa cài khóa, hoặc link trỏ ra ngoài Anthropic: không gửi khóa đi đâu, không tính lượt', () => {
  [{ KHOA_TAC_VU_CLAUDE: '' }, { LINK_TAC_VU_CLAUDE: 'https://la.example.com/v1/claude_code/routines/a/fire' }, { LINK_TAC_VU_CLAUDE: LINK + '@la.example.com' }].forEach((doi) => {
    const cu = Object.assign({}, thuocTinh); Object.assign(thuocTinh, doi); hangTra.push(gBai());
    const r = web('moBan', hoi()); giong([r.lyDo, r.trangThai, r.conLai.namGio], ['chua-cai-tac-vu', 'xong', 20]); thuocTinh = cu;
  });
  assert.equal(goiClaude.length, 0);
});
kt('Gửi trùng cùng mã: một lần bàn, một lượt, một lần gọi Claude', () => {
  hangTra.push(gBai()); const y = hoi(); web('moBan', y); assert.equal(web('moBan', y).maBan, y.maBan);
  assert.equal(goiClaude.length, 1); assert.equal(soLuot(), 1);
  let y2; hangTra.push(() => { web('moBan', y2); return gBai(); }); y2 = hoi(); web('moBan', y2); assert.equal(goiClaude.length, 2);
});
kt('Phiếu: chỉ dùng được với banLuan, đúng lần bàn; phiếu sai bị từ chối; mã bí mật không thay được phiếu', () => {
  hangTra.push(gBai()); const y = hoi(); web('moBan', y); const p = goiClaude[0].phieu; assert.ok(/^[0-9a-f]{64}$/.test(p));
  ['taiDuLieu', 'xemBan', 'moBan', 'luuLuot'].forEach((lenh) => assert.equal(gui({ lenh, phieu: p, duLieu: { maBan: y.maBan } }).loi, 'SAI_MA'));
  ['', 'x', '0'.repeat(64), p.slice(1) + 'z', null, { a: 1 }].forEach((sai) => assert.equal(gui({ lenh: 'banLuan', phieu: sai, buoc: 'lay' }).loi, 'SAI_PHIEU'));
  assert.equal(gui({ lenh: 'banLuan', maBiMat: MA, buoc: 'lay' }).loi, 'SAI_PHIEU');
  assert.equal(gui(null).loi, 'SAI_MA'); assert.equal(gui({ lenh: 'banLuan', phieu: p, buoc: 'nop', bai: 'x'.repeat(100001) }).loi, 'QUA_DAI');
  const tra = JSON.stringify(web('xemBan', { maBan: y.maBan })); assert.ok(!tra.includes(p) && !tra.includes('khoa-gia'));
});
kt('Mã lần bàn sai hoặc không có: báo lỗi rõ', () => {
  assert.equal(webLoi('moBan', hoi({ maBan: 'ngan' })), 'THIEU_DU_LIEU'); assert.equal(webLoi('xemBan', { maBan: 'khong-co-lan-ban-nay' }), 'HET_HAN');
  assert.equal(webLoi('moBan', hoi({ cauHoiNguoiDung: ' ' })), 'THIEU_DU_LIEU'); assert.equal(webLoi('moBan', hoi({ chiDinh: 'gemini' })), 'THIEU_DU_LIEU');
  assert.equal(webLoi('moBan', hoi({ boiCanh: { doanDoc: 'x'.repeat(130000) } })), 'QUA_DAI'); assert.equal(soLuot(), 0);
});

/* ---------- Claude trả lời một mình ---------- */
kt('Chỉ định Claude: không gọi Gemini, nộp là xong, tính một lượt, không lưu kho', () => {
  const y = hoi({ chiDinh: 'claude' }); web('moBan', y); const lay = claude('lay'); assert.equal(lay.cheDo, 'mot-minh'); assert.ok(!lay.quyTac.includes('# Cách bàn'));
  giong(claude('nop', cBai()), { xong: true }); const r = web('xemBan', { maBan: y.maBan });
  giong([r.ketQua.traLoi, r.ketQua.nguoiTraLoi], ['BÀI CLAUDE', 'claude']); assert.equal(goiGemini.length, 0); assert.equal(soLuot(), 1); assert.equal(kho().length, 0);
});
kt('Chỉ định Claude mà lỗi, hết lượt hoặc quá giờ: báo lý do, không đưa câu Gemini', () => {
  traClaude = 429; let r = web('moBan', hoi({ chiDinh: 'claude' })); giong([r.trangThai, r.lyDo, r.ketQua], ['loi', 'tu-choi', null]); assert.ok(r.thongBao);
  traClaude = 200; const y = hoi({ chiDinh: 'claude' }); web('moBan', y); gio += 4 * PHUT;
  r = web('xemBan', { maBan: y.maBan }); giong([r.trangThai, r.ketQua, r.conCho], ['tre', null, true]);
  gio += 12 * PHUT; r = web('xemBan', { maBan: y.maBan }); giong([r.trangThai, r.lyDo, r.ketQua], ['loi', 'het-han', null]);
  thuocTinh.LUOT_BAN = JSON.stringify(Array(20).fill(gio)); r = web('moBan', hoi({ chiDinh: 'claude' })); giong([r.trangThai, r.lyDo], ['loi', 'het-gioi-han']);
  assert.equal(goiGemini.length, 0);
});

/* ---------- Đang làm câu: chặn lộ đáp án ---------- */
const lam = (o) => hoi(Object.assign({ dangLamCau: true, boiCanh: { tieuDe: 'Câu đang làm', dapAnGoc: 'Đáp án gốc' } }, o));
kt('Xin đáp án: hỏi người dùng trước, chưa mở bàn, chưa tốn lượt; không xét được cũng hỏi', () => {
  [{}, { chiDinh: 'claude' }].forEach((o) => {
    hangTra.push({ xinDapAn: true }); const r = web('moBan', lam(o)); assert.ok(r.canXacNhan && r.chuaMo); assert.equal(r.lyDo, 'xin-dap-an');
  });
  hangTra.push(400); assert.equal(web('moBan', lam()).lyDo, 'chua-kiem-tra-duoc');
  hangTra.push({}); assert.equal(web('moBan', lam()).lyDo, 'chua-kiem-tra-duoc');
  assert.equal(goiClaude.length, 0); assert.equal(soLuot(), 0);
});
kt('Đã đồng ý nhận Đỏ: mở bàn luôn, ghi loDapAn để web chấm Đỏ', () => {
  hangTra.push(gBai()); const y = lam({ daDongY: true }); web('moBan', y); assert.ok(claude('lay').chiDan.includes('đã đồng ý'));
  claude('nop', cBai()); claude('doi-chieu', { khop: true, traLoi: 'C' }, 1); assert.equal(web('xemBan', { maBan: y.maBan }).ketQua.loDapAn, true);
});
kt('Bản cuối lộ đáp án: giữ lại, đồng ý mới cho xem và ghi Đỏ; không lưu kho', () => {
  hangTra.push({ xinDapAn: false }, gBai(), { mucLo: 'khong' }); const y = lam(); web('moBan', y); assert.ok(claude('lay').chiDan.includes('xinDapAn = false'));
  claude('nop', cBai()); hangTra.push({ mucLo: 'phan-lon' }); claude('doi-chieu', { khop: true, traLoi: 'LỘ HẾT' }, 1);
  assert.ok(goiGemini[3].noiDung.includes('LỘ HẾT') && goiGemini[3].noiDung.includes('BÀI CLAUDE'), 'phải kiểm tra cả phần tranh luận');
  let r = web('xemBan', { maBan: y.maBan }); assert.ok(r.canXacNhan); assert.ok(!JSON.stringify(r).includes('LỘ HẾT') && !JSON.stringify(r).includes('BÀI'));
  r = web('xemBan', { maBan: y.maBan, dongYLo: true }); giong([r.ketQua.traLoi, r.ketQua.loDapAn], ['LỘ HẾT', true]); assert.equal(kho().length, 0);
});
kt('Câu Gemini đưa tạm khi quá giờ cũng bị chặn nếu lộ; không kiểm tra được thì cảnh báo', () => {
  [{ mucLo: 'phan-lon' }, 400].forEach((lo) => {
    hangTra.push({ xinDapAn: false }, gBai(), lo); const y = lam(); web('moBan', y); gio += 4 * PHUT;
    const r = web('xemBan', { maBan: y.maBan }); assert.ok(r.canXacNhan); assert.equal(r.ketQua, null);
  });
});
kt('Bản cuối không lộ: hiện bình thường, không ghi Đỏ', () => {
  hangTra.push({ xinDapAn: false }, gBai(), { mucLo: 'khong' }); const y = lam(); web('moBan', y); claude('nop', cBai());
  hangTra.push({ mucLo: 'mot-phan' }); claude('doi-chieu', { khop: true, traLoi: 'C' }, 1);
  const r = web('xemBan', { maBan: y.maBan }); giong([r.canXacNhan, r.ketQua.loDapAn], [false, false]);
});

kt('Hai yêu cầu cùng mã chạy chồng nhau: vẫn chỉ gọi Claude một lần, tính một lượt', () => {
  const y = lam(); hangTra.push(() => { hangTra.unshift({ xinDapAn: false }, gBai(), { mucLo: 'khong' }); web('moBan', y); return { xinDapAn: false }; });
  web('moBan', y); assert.equal(goiClaude.length, 1); assert.equal(soLuot(), 1);
});

/* ---------- Chưa hiểu vì sao sai ---------- */
const sai = (o) => hoi(Object.assign({ cauHoiNguoiDung: '', mucId: 'm1', boiCanh: { tieuDe: 'Câu đã làm', dapAnGoc: 'Đáp án gốc' },
  baiSai: { traLoi: 'BÀI LÀM NGUYÊN VĂN', cham: { phanTram: 40, saiBanChat: true, thieu: ['ý A'], nhanXet: 'NHẬN XÉT', cacY: ['thừa'] } } }, o));
kt('Chưa hiểu vì sao sai: cả hai bên nhận nguyên văn bài làm và bài chấm, đủ ba phần, một lượt', () => {
  hangTra.push(gBai()); const y = sai(); web('moBan', y); const lay = claude('lay');
  [lay.de, goiGemini[0].noiDung].forEach((s) => ['Câu đã làm', 'Đáp án gốc', 'BÀI LÀM NGUYÊN VĂN', 'NHẬN XÉT', '"phanTram":40', 'Vì sao câu trả lời'].forEach((t) => assert.ok(s.includes(t), t)));
  [lay.chiDan, goiGemini[0].heThong].forEach((s) => ['Sai ở đâu', 'Vì sao sai', 'Hiểu đúng là'].forEach((t) => assert.ok(s.includes(t), t)));
  claude('nop', cBai()); hangTra.push({ dongY: true, conLech: [], lapLuan: 'ok' }); claude('doi-chieu', { khop: false, diemLech: lech }, 1);
  assert.ok(goiGemini[1].noiDung.includes('BÀI LÀM NGUYÊN VĂN') && goiGemini[1].heThong.includes('Hiểu đúng là'), 'phản biện cũng phải thấy bài làm');
  claude('ket', { khop: true, traLoi: 'GIẢI THÍCH', cauHoiDayDu: 'Đủ nghĩa' });
  const r = web('xemBan', { maBan: y.maBan }); giong([r.ketQua.traLoi, r.ketQua.thongNhat, r.ketQua.loDapAn, r.canXacNhan], ['GIẢI THÍCH', true, false, false]);
  assert.equal(soLuot(), 1);
});
kt('Chưa hiểu vì sao sai: không lấy từ kho, không lưu vào kho', () => {
  banXong(hoi({ mucId: 'm1' })); assert.equal(kho().length, 1);
  banXong(sai()); assert.equal(goiGemini.length, 2, 'không hỏi câu cùng ý'); assert.equal(kho().length, 1); assert.equal(soLuot(), 2);
});
kt('Chưa hiểu vì sao sai: đang làm câu, thiếu bài làm hoặc thiếu câu hỏi thì từ chối; chưa có điểm vẫn dùng được', () => {
  [{ dangLamCau: true }, { baiSai: { traLoi: ' ' } }, { boiCanh: {} }].forEach((o) => assert.equal(webLoi('moBan', sai(o)), 'THIEU_DU_LIEU'));
  assert.equal(goiClaude.length, 0); assert.equal(soLuot(), 0);
  hangTra.push(gBai()); web('moBan', sai({ baiSai: { traLoi: 'LÀM', cham: { khongCham: true, nhanXet: 'CHỈ NHẬN XÉT' } } })); assert.ok(claude('lay').de.includes('CHỈ NHẬN XÉT'));
  hangTra.push(gBai()); web('moBan', sai({ baiSai: { traLoi: 'LÀM' } })); assert.ok(!claude('lay').de.includes('Bài chấm câu trả lời đó'));
});
kt('Câu hỏi thường: không có phần bài làm, không dặn giải thích chỗ sai', () => {
  hangTra.push(gBai()); web('moBan', hoi()); const lay = claude('lay');
  assert.ok(!lay.de.includes('Câu trả lời của người học') && !lay.chiDan.includes('Sai ở đâu'));
});

/* ---------- Kho ---------- */
function banXong(y) { hangTra.push(gBai()); web('moBan', y); claude('nop', cBai()); claude('doi-chieu', { khop: true, traLoi: 'KHO', cauHoiDayDu: 'Đủ nghĩa' }, 1); }
kt('Dùng lại câu cùng ý: không gọi Claude, không tính lượt, đếm số lần dùng', () => {
  banXong(hoi({ mucId: 'm1' })); const id = kho()[0].id;
  hangTra.push({ id }); const r = web('moBan', hoi({ cauHoiNguoiDung: 'Lạm phát tăng do đâu?' }));
  giong([r.trangThai, r.ketQua.traLoi, r.ketQua.dungLai.id], ['xong', 'KHO', id]); assert.equal(goiClaude.length, 1); assert.equal(soLuot(), 1); assert.equal(kho()[0].soLanDung, 1);
});
kt('Không dùng lại: khác ý, id bịa, khác môn, quy tắc đổi, mục đã sửa, kho hỏng', () => {
  banXong(hoi({ mucId: 'm1' }));
  hangTra.push({ id: null }, gBai()); assert.equal(web('moBan', hoi()).trangThai, 'dang-chay');
  hangTra.push({ id: 'kho-bia' }, gBai()); assert.equal(web('moBan', hoi()).trangThai, 'dang-chay');
  hangTra.push(gBai()); web('moBan', hoi({ monId: 'mon-khac' }));
  const cuKho = tep.kho; tep.kho = cuKho.replace(/"phienBanQuyTac":"[^"]*"/, '"phienBanQuyTac":"cu"'); hangTra.push(gBai()); web('moBan', hoi()); tep.kho = cuKho;
  const cuDl = tep.dl; tep.dl = cuDl.replace('Gốc', 'Gốc mới'); hangTra.push(gBai()); web('moBan', hoi()); tep.dl = cuDl;
  tep.kho = 'hỏng'; hangTra.push(gBai()); assert.equal(web('moBan', hoi()).trangThai, 'dang-chay');
});
kt('Bàn lại từ đầu: bỏ qua kho, bản cũ giữ để xem nhưng không dùng lại', () => {
  banXong(hoi()); const id = kho()[0].id; banXong(hoi({ banLai: true, thayKhoId: id }));
  giong(kho().map((x) => x.dungLaiDuoc), [false, true]); assert.equal(soLuot(), 2);
});
kt('Câu hỏi nối tiếp không có bản viết đủ nghĩa: lưu để xem, không dùng lại', () => {
  hangTra.push(gBai()); web('moBan', hoi({ cauHoiNguoiDung: 'Thế còn cái kia?', lichSuHoi: [{ vai: 'nguoi', noiDung: 'x' }] }));
  claude('nop', cBai()); claude('doi-chieu', { khop: true, traLoi: 'C' }, 1); assert.equal(kho()[0].dungLaiDuoc, false);
});
kt('Kho ghi lỗi: người dùng vẫn nhận được câu trả lời', () => {
  delete thuocTinh.ID_FILE_HOP_THU; const y = hoi(); banXong(y); assert.equal(web('xemBan', { maBan: y.maBan }).ketQua.traLoi, 'KHO');
});

/* ---------- Bàn chấm điểm ---------- */
kt('Chấm khớp: máy chủ tự tính, lấy trung bình, không gọi Gemini', () => {
  const y = cham([cauC()]); web('moBan', y); assert.ok(claude('lay').de[0].noiDung.includes('Bài của em')); assert.ok(!JSON.stringify(claude('lay')).includes('baiGemini'));
  assert.equal(claude('nop', { cau: [dC({ phanTram: 75 })] }).soSanh[0].lech, ''); claude('doi-chieu', { cau: [dC({ phanTram: 75 })] }, 1);
  const c = web('xemBan', { maBan: y.maBan }).ketQua.cau[0]; giong([c.cach, c.phanTram, c.saiBanChat], ['thong-nhat', 78, false]); assert.equal(goiGemini.length, 0);
  assert.equal(kho()[0].baiLam, 'Bài của em');
});
kt('Bốn điều kiện thống nhất khi chấm', () => {
  const d = (p, o) => Object.assign({ phanTram: p, saiBanChat: false, yLech: [] }, o);
  const l = (a, b, loai) => ctx.lechDiem_(a, b, loai) === '';
  giong([l(d(80), d(70)), l(d(80), d(69)), l(d(85), d(84)), l(d(50), d(49)), l(d(72), d(68), 'hoc'), l(d(72), d(68), 'on'), l(d(80), d(80, { saiBanChat: true })), l(d(80, { yLech: ['y'] }), d(80))],
    [true, false, false, false, false, true, false, false]);
});
kt('Chấm lệch một vòng: chỉ gửi câu lệch cho Gemini; Gemini đổi điểm thì thống nhất', () => {
  const y = cham([cauC(), cauC({ ma: 'c2', cauHoi: 'CÂU HAI' })]); web('moBan', y); assert.equal(soLuot(), 2);
  const bai = { cau: [dC(), dC({ ma: 'c2', phanTram: 40 })] }; claude('nop', bai);
  hangTra.push({ cau: [{ ma: 'c2', dongY: true, phanTram: 45, saiBanChat: false, lapLuan: 'đúng' }] });
  giong(claude('doi-chieu', bai, 1), { xong: true }); assert.ok(goiGemini[0].noiDung.includes('CÂU HAI') && !goiGemini[0].noiDung.includes('Mã câu: c1'));
  giong(web('xemBan', { maBan: y.maBan }).ketQua.cau.map((c) => [c.ma, c.cach, c.phanTram]), [['c1', 'thong-nhat', 80], ['c2', 'thong-nhat', 43]]);
});
kt('Chấm lệch đến cùng: không tự lấy trung bình, giữ điểm cả hai bên để người dùng chọn', () => {
  const y = cham([cauC()]); web('moBan', y); const b = { cau: [dC({ phanTram: 30, saiBanChat: true })] }; claude('nop', b);
  hangTra.push({ cau: [{ ma: 'c1', dongY: false, phanTram: 80, saiBanChat: false }] }, 400, 400);
  assert.equal(claude('doi-chieu', b, 1).vong, 2); assert.equal(claude('doi-chieu', b, 2).buocSau, 'ket'); claude('ket', b);
  const c = web('xemBan', { maBan: y.maBan }).ketQua.cau[0]; giong([c.cach, c.phanTram, c.claude.phanTram, c.gemini.phanTram], ['lech', null, 30, 80]); assert.ok(c.lech); assert.equal(kho()[0].thongNhat, false);
});
kt('Chấm: thiếu điểm một câu thì báo để nộp lại; quá 5 câu, trùng mã bị từ chối', () => {
  web('moBan', cham([cauC(), cauC({ ma: 'c2' })])); assert.equal(claudeLoi('nop', { cau: [dC()] }), 'THIEU_DU_LIEU'); assert.equal(claudeLoi('nop', { cau: [dC(), dC({ ma: 'c2', phanTram: 'cao' })] }), 'THIEU_DU_LIEU');
  assert.equal(webLoi('moBan', cham([1, 2, 3, 4, 5, 6].map((i) => cauC({ ma: 'x' + i })))), 'THIEU_DU_LIEU'); assert.equal(webLoi('moBan', cham([cauC(), cauC()])), 'THIEU_DU_LIEU'); assert.equal(webLoi('moBan', cham([])), 'THIEU_DU_LIEU');
});
kt('Chấm: chưa có điểm Gemini thì máy chủ nhờ chấm; Gemini hỏng thì dùng điểm Claude và ghi rõ', () => {
  hangTra.push({ phanTram: 82, saiBanChat: false, doKho: 'thuong', doTinCay: 0.9 }); web('moBan', cham([cauC({ baiGemini: null })])); assert.equal(claude('nop', { cau: [dC()] }).baiGemini.c1.phanTram, 82);
  hangTra.push(400, 400); const y = cham([cauC({ baiGemini: null })]); web('moBan', y); giong(claude('nop', { cau: [dC()] }), { xong: true });
  const c = web('xemBan', { maBan: y.maBan }).ketQua.cau[0]; giong([c.cach, c.phanTram, c.gemini], ['chi-claude', 80, null]); assert.equal(kho().length, 0);
});
kt('Chấm chờ tối đa 12 phút; hết lượt thì dừng, giữ điểm Gemini tạm ở web', () => {
  const y = cham([cauC()]); web('moBan', y); gio += 11 * PHUT; assert.equal(web('xemBan', { maBan: y.maBan }).trangThai, 'dang-chay'); gio += 2 * PHUT; assert.equal(web('xemBan', { maBan: y.maBan }).trangThai, 'tre');
  thuocTinh.LUOT_BAN = JSON.stringify(Array(18).fill(gio)); const r = web('moBan', cham(['a', 'b', 'c'].map((ma) => cauC({ ma })))); giong([r.trangThai, r.lyDo], ['loi', 'het-gioi-han']); assert.equal(soLuot(), 18);
});
const banCham = () => JSON.parse(tep.kho || '{}').banCham || [];
kt('Chấm: hết 6 giờ vẫn lấy được kết quả từ kho, gồm câu lệch và câu dùng lại; không tính thêm lượt', () => {
  web('moBan', cham([cauC()])); claude('nop', { cau: [dC()] }); claude('doi-chieu', { cau: [dC()] }, 1); const id = kho()[0].id;
  hangTra.push({ id }, { id: null }); const y = cham([cauC({ ma: 'a' }), cauC({ ma: 'b', traLoi: 'Ý khác' })]); web('moBan', y);
  const b = { cau: [dC({ ma: 'b', phanTram: 30, saiBanChat: true })] }; claude('nop', b);
  hangTra.push({ cau: [{ ma: 'b', dongY: false, phanTram: 80, saiBanChat: false }] }, { cau: [{ ma: 'b', dongY: false, phanTram: 80, saiBanChat: false }] });
  claude('doi-chieu', b, 1); claude('doi-chieu', b, 2); claude('ket', b);
  const truoc = web('xemBan', { maBan: y.maBan, loai: 'cham' }), luot = soLuot(), lanGoi = goiClaude.length; gio += 20 * GIO;
  assert.equal(webLoi('xemBan', { maBan: y.maBan }), 'HET_HAN');
  const sau = web('xemBan', { maBan: y.maBan, loai: 'cham' }); delete truoc.conLai; delete sau.conLai; giong(sau, sach(truoc));
  giong([sau.ketQua.cau[0].cach, sau.ketQua.cau[0].claude.phanTram, sau.ketQua.cau[0].gemini.phanTram, sau.dungLai[0].ma, sau.dungLai[0].phanTram], ['lech', 30, 80, 'a', 80]);
  assert.equal(web('moBan', y).trangThai, 'xong'); giong([soLuot(), goiClaude.length], [luot, lanGoi]);
});
kt('Chấm: câu chỉ Claude chấm cũng giữ được quá 6 giờ; lần chưa xong hoặc mã lạ thì báo hết hạn, kho hỏng thì báo lỗi máy chủ', () => {
  hangTra.push(400, 400); const y = cham([cauC({ baiGemini: null })]); web('moBan', y); claude('nop', { cau: [dC()] }); assert.equal(kho().length, 0);
  const lanDo = cham([cauC()]); web('moBan', lanDo); gio += 7 * GIO;
  assert.equal(web('xemBan', { maBan: y.maBan, loai: 'cham' }).ketQua.cau[0].cach, 'chi-claude');
  giong([lanDo.maBan, 'ban-la-khong-co-that', ''].map((maBan) => webLoi('xemBan', { maBan, loai: 'cham' })), ['HET_HAN', 'HET_HAN', 'HET_HAN']);
  tep.kho = 'hỏng'; assert.equal(webLoi('xemBan', { maBan: y.maBan, loai: 'cham' }), 'LOI_MAY_CHU'); assert.equal(web('moBan', cham([cauC()])).trangThai, 'dang-chay');
});
kt('Kho giữ 100 lần bàn chấm gần nhất trong 30 ngày; bàn câu hỏi không ghi vào banCham', () => {
  hangTra.push(gBai()); web('moBan', hoi()); claude('nop', cBai()); claude('doi-chieu', { khop: true, traLoi: 'C' }, 1); giong([kho().length, banCham().length], [1, 0]);
  const cu = JSON.parse(tep.kho); cu.banCham = [{ maBan: 'qua-han', luc: gio - 31 * NGAY }].concat(Array.from({ length: 100 }, (_, i) => ({ maBan: 'cu-' + i, luc: gio - NGAY }))); tep.kho = JSON.stringify(cu);
  const y = cham([cauC()]); web('moBan', y); claude('nop', { cau: [dC()] }); claude('doi-chieu', { cau: [dC()] }, 1);
  const ds = banCham().map((x) => x.maBan); giong([ds.length, ds[0], ds[99]], [100, 'cu-1', y.maBan]); assert.equal(kho().length, 2);
});
kt('Chấm dùng lại từ kho: chỉ khi cùng bài làm; phần còn lại mới bàn và mới tính lượt', () => {
  web('moBan', cham([cauC()])); claude('nop', { cau: [dC()] }); claude('doi-chieu', { cau: [dC()] }, 1); const id = kho()[0].id; assert.equal(soLuot(), 1);
  hangTra.push({ id }, { id: null }); const r = web('moBan', cham([cauC({ ma: 'a' }), cauC({ ma: 'b', traLoi: 'Ý khác' })]));
  assert.ok(goiGemini[0].noiDung.includes('Câu trả lời của người học: Bài của em')); giong([r.trangThai, r.dungLai.length, r.dungLai[0].ma, r.dungLai[0].phanTram], ['dang-chay', 1, 'a', 80]);
  assert.equal(soLuot(), 2); giong(claude('lay').de.map((c) => c.ma), ['b']);
  hangTra.push({ id }); const r2 = web('moBan', cham([cauC()])); assert.equal(r2.trangThai, 'xong'); assert.equal(soLuot(), 2);
  web('moBan', cham([cauC({ loaiLuot: 'hoc' })])); assert.equal(soLuot(), 3);
});

/* ---------- Khác ---------- */
kt('Nội dung dài có biểu tượng và dấu tiếng Việt: lưu tạm và đọc lại nguyên vẹn', () => {
  const s = { a: 'ế😀'.repeat(25000) }; ctx.luuTam_('thu', s, 60); giong(ctx.docTam_('thu'), s);
  delete boNho.thu_1; assert.equal(ctx.docTam_('thu'), null);
});
kt('Soạn giải thích: có quy tắc chung, môn tiếng Anh có thêm phần ngữ pháp', () => {
  [[false, false], [true, true]].forEach(([tiengAnhChuyenNganh, np]) => {
    hangTra.push({}); goiGemini.length = 0; ctx.lenhSoanGiaiThich({ cauHoi: 'x', dapAn: 'y', tiengAnhChuyenNganh });
    assert.ok(goiGemini[0].heThong.includes('# Nguyên tắc chung')); assert.equal(goiGemini[0].heThong.includes('# Ngữ pháp tiếng Anh'), np);
  });
});
kt('Lời dặn tác vụ: link khớp config.js, đủ bước và mã lỗi máy chủ dùng, không chứa khóa', () => {
  const d = fs.readFileSync(path.join(thuMuc, 'TacVuClaude.md'), 'utf8'), c = fs.readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8');
  const link = d.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec/); assert.ok(link && c.includes(link[0]));
  ['lay', 'nop', 'doi-chieu', 'ket', 'choGemini', 'xong', 'SAI_PHIEU', 'SAI_BUOC', 'THIEU_DU_LIEU', 'QUA_DAI'].forEach((t) => assert.ok(d.includes(t), t));
  assert.ok(!/trig_|sk-ant|env_/.test(d));
});

console.log('Đạt ' + dem + ' kiểm thử bàn luận');
