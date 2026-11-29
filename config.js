/* Cấu hình triển khai.
   SYNC_ENDPOINT: địa chỉ máy chủ đồng bộ (Cloudflare Worker trong thư mục worker/), vd "https://cafefarm-api.<tai-khoan>.workers.dev".
     Để trống: dữ liệu lưu trên từng thiết bị, ứng dụng vẫn chạy đầy đủ kể cả khi không có mạng.
   AI_ENDPOINT: để trống thì dùng SYNC_ENDPOINT + "/api/ai".
   DEFAULT_PIN: PIN cấp kèm tài khoản mới khi chưa có máy chủ. */
window.CF_CONFIG = {
  SYNC_ENDPOINT: "https://cafefarm-api.truonganhhoang.workers.dev",
  AI_ENDPOINT: "",
  DEFAULT_PIN: "1234"
};
