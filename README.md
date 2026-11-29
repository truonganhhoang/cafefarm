# Cà phê Tây Bắc

Hệ thống quản lý vùng trồng và hỗ trợ canh tác cà phê Arabica vùng Tây Bắc, song ngữ Việt – Anh.

**Mở ứng dụng:** https://truonganhhoang.github.io/cafefarm/

## Chức năng

| Nhóm | Nội dung |
|---|---|
| Hôm nay | Cảnh báo sương muối, gỉ sắt, mọt đục quả theo từng lô (thời tiết thật Open-Meteo), thời gian cách ly thuốc, việc cần làm theo lịch mùa vụ, giá thu mua |
| Bác sĩ cây | Chụp ảnh lá, quả để AI chẩn đoán; tra theo dấu hiệu khi chưa có AI |
| Vườn của tôi | Hồ sơ hộ, các lô đất; mỗi lô có **hồ sơ sức khoẻ đất** (phân tích pH, hữu cơ, lân, kali; điểm sức khoẻ), **nhật ký vật tư** (so lượng dinh dưỡng đã bón với kế hoạch riêng của lô, cảnh báo hoạt chất cấm), **dự báo năng suất**, hồ sơ EUDR (ranh giới GPS) |
| Báo cáo bất thường | Nông dân gửi mô tả, ảnh, video; AI nhận định sơ bộ; chuyên gia xác nhận và chọn bán kính để **thông báo cho các hộ có lô gần đó** |
| Bảng điều hành | Bản đồ lớp (sương muối, EUDR, sức khoẻ đất, năng suất, báo cáo), xử lý báo cáo, thống kê đất và vật tư theo xã, dự báo sản lượng, quản lý người dùng, gửi thông báo |

### Dự báo năng suất cho từng lô

Ba bước, hiển thị rõ trong tab Năng suất của mỗi lô:

1. **Tham chiếu**: 12 tấn quả/ha × hệ số tuổi cây × giống × độ cao × hệ số sức khoẻ đất.
2. **Thực tế của lô**: tỉ lệ sản lượng các vụ trước so với tham chiếu, trọng số n/(n+2) theo số vụ có số liệu.
3. **Nội suy lô lân cận**: các lô trong bán kính 5 km, trọng số nghịch đảo khoảng cách.

Kết quả kèm khoảng tin cậy 80%. Lượng phân khuyến nghị tính từ năng suất dự báo (lượng dinh dưỡng mang đi theo FAO), sức khoẻ đất và hiệu suất hấp thu.

### Phân quyền

| Vai trò | Phạm vi dữ liệu | Quyền chính |
|---|---|---|
| Quản trị vùng | Toàn vùng | Mọi quyền, quản lý người dùng |
| Chuyên gia BVTV | Toàn vùng | Xác nhận báo cáo bất thường, trả lời câu hỏi, thông báo |
| Cán bộ khuyến nông | Xã mình phụ trách | Sửa hồ sơ hộ, trả lời, thông báo trong xã |
| Hợp tác xã | Hộ thành viên | Xem, xuất hồ sơ EUDR |
| Nông dân | Hộ của mình | Ghi nhật ký, báo cáo, hỏi đáp |

Đăng nhập bằng cách chọn tên rồi nhập PIN. **PIN ban đầu: 1234**; đổi PIN trong menu tài khoản (góc phải).

### Chạy không cần mạng và đồng bộ

- Ứng dụng là PWA: mở một lần khi có mạng, sau đó mở được khi mất mạng; có thể "Thêm vào màn hình chính".
- Mọi thay đổi ghi ngay vào máy (localStorage, ảnh/video trong IndexedDB) và vào hàng đợi.
- Khi có mạng, hàng đợi tự gửi lên máy chủ và nhận thay đổi của người khác. Xung đột: bản sửa sau cùng thắng.
- Máy chủ kiểm tra quyền khi ghi và chỉ trả dữ liệu trong phạm vi của từng vai trò.

Khi chưa cấu hình máy chủ (`SYNC_ENDPOINT` rỗng), dữ liệu chỉ lưu trên thiết bị đang dùng.

## Cấu trúc

```
index.html, config.js, sw.js, manifest.webmanifest
css/app.css
js/i18n.js        từ điển Việt – Anh
js/data.js        xã, phường; thời tiết lưu sẵn; hằng số đất, phân bón, năng suất
js/registry.js    sổ đăng ký ban đầu: 294 hộ, 501 lô, phân tích đất, nhật ký vật tư, sản lượng, 341 tài khoản
js/seed.js        câu hỏi, giá, thông báo, báo cáo ban đầu
js/content.js     lịch mùa vụ, thư viện bệnh hại, bài viết
js/models.js      mô hình rủi ro, sức khoẻ đất, kế hoạch chăm sóc, dự báo năng suất
js/store.js       kho dữ liệu offline + đồng bộ
js/app-*.js       giao diện
worker/           máy chủ đồng bộ (Cloudflare Workers + D1 + R2)
```

Sổ đăng ký ban đầu trong `js/registry.js` là bộ dữ liệu khởi tạo theo đúng danh mục xã, phường sau sắp xếp (NQ 1681/NQ-UBTVQH15). Khi đưa vào sử dụng, thay bằng số liệu điều tra thực tế của từng xã.

## Triển khai máy chủ đồng bộ (Cloudflare)

Cần tài khoản Cloudflare (gói miễn phí đủ dùng) và Node.js.

```bash
cd worker
npx wrangler login
npx wrangler d1 create cafefarm            # chép database_id vào wrangler.toml
npx wrangler r2 bucket create cafefarm-media
npx wrangler d1 execute cafefarm --remote --file schema.sql
node seed.mjs                               # sinh seed.sql từ sổ đăng ký
npx wrangler d1 execute cafefarm --remote --file seed.sql
npx wrangler secret put SESSION_SECRET      # chuỗi ngẫu nhiên dài
npx wrangler secret put ANTHROPIC_API_KEY   # tuỳ chọn, để bật AI
npx wrangler deploy
```

Sau đó điền địa chỉ Worker (ví dụ `https://cafefarm-api.<tên>.workers.dev`) vào `config.js`:

```js
window.CF_CONFIG = { SYNC_ENDPOINT: "https://cafefarm-api.<tên>.workers.dev", AI_ENDPOINT: "https://cafefarm-api.<tên>.workers.dev", DEFAULT_PIN: "1234" };
```

API: `POST /api/login`, `POST /api/sync`, `PUT|GET /api/media/:id`, `POST /api/ai`, `GET /api/health`.

Chạy thử máy chủ trên máy: `npx wrangler d1 execute cafefarm --local --file schema.sql`, tương tự với `seed.sql`, rồi `npx wrangler dev`.

## Nguồn dữ liệu

- Thời tiết: Open-Meteo (dự báo), ERA5 (đợt rét 10–16/1/2025).
- Đơn vị hành chính: Nghị quyết 1681/NQ-UBTVQH15.
- Số liệu ngành cà phê Sơn La: Sở NN&MT Sơn La, báo Đại biểu Nhân dân (2026).
- Dinh dưỡng mang đi theo sản lượng: FAO; danh mục hoạt chất cấm: Bộ NN&PTNT.
