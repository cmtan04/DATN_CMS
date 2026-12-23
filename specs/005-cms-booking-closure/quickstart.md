# Quickstart: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

## Chuẩn bị

- `be-datn` ở `develop`, đã `npm run build`; MySQL cục bộ ở cổng 3306.
- Đừng thử hủy đơn trên dữ liệu thật: khách sẽ nhận email và thông báo.

## Chạy kiểm tra

```powershell
npm run lint
npm run build
npm test
$env:VITE_USE_MOCK='false'; $env:VITE_API_BASE_URL='http://127.0.0.1:8097'; $env:PLAYWRIGHT_PORT='5181'
npx playwright test cms-booking-closure.spec.ts uc08-reports.spec.ts uc10-admin-moderation.spec.ts
npx playwright test routes-ui-audit.spec.ts --workers=1
$env:LIVE_E2E='1'; $env:BE_WORKTREE='D:/DATN/CODE/be-datn'; $env:PLAYWRIGHT_PORT='5182'
npx playwright test cms-booking-closure-live.spec.ts cms-payouts-live.spec.ts cms-api-integration-live.spec.ts --workers=1
```

## Kịch bản với backend thật (schema tạm)

1. Quản trị viên hủy đơn đã cọc: đơn thành đã hủy, khoản hoàn bằng 100% cọc ở trạng thái chờ khách khai tài khoản, không có khoản chi.
2. Khoản hoàn đó: nhận chuyển tay, thiếu ghi chú thì không ghi nhận được, có ghi chú thì hoàn tất.
3. Đơn chuyển từ chờ thanh toán sang đã cọc khi hộp hủy đang mở: hộp hiện tiền cọc mới, chưa hủy; xác nhận lại thì hoàn 100%. Đơn hoàn tất trong lúc hộp mở: không hủy được.
4. Khóa địa điểm có 2 đơn sắp tới (1 đã cọc, 1 chờ thanh toán) và 1 đơn đang ở, chọn hủy hết: đúng 2 đơn bị hủy, đơn đang ở giữ nguyên.
5. Khóa và giữ đơn, rồi "Hủy đơn sắp tới" từ chi tiết: đơn bị hủy, địa điểm vẫn khóa.
6. Chủ cơ sở báo khách không đến: đơn chờ khách phản hồi, chưa có khoản chi.
7. Đơn tranh chấp do Chủ cơ sở báo (dữ liệu mẫu): Quản trị viên mở từ số tranh chấp, kết luận khách không đến: có đúng một khoản chi bằng nửa cọc.
8. Kết luận khách đã ở: đơn hoàn tất, không có khoản chi.
