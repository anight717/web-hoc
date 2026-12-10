/**
 * Web học — Cấu hình. Claude giữ file này.
 * CHỈ chứa link máy chủ. Không bao giờ đưa mã bí mật, khóa API hay link Drive vào đây.
 */
window.WEBHOC_CONFIG = {
  // Link triển khai Ứng dụng web của Apps Script (dạng https://script.google.com/macros/s/.../exec).
  // Claude điền ở việc T09, sau khi người dùng triển khai máy chủ.
  mayChu: 'https://script.google.com/macros/s/AKfycbwyo-VHJja_jX_2LGw61Gh1XNvx2jqAekguzkLqFc2DwB4SkfaVKQwYtpaiHVTbCel6/exec',

  // Thời gian chờ tối đa cho một yêu cầu (mili giây). Chấm bằng mô hình suy nghĩ sâu có thể lâu.
  thoiGianCho: 120000
};
