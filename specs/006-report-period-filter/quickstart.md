# Quickstart: Chọn kỳ và địa điểm cho báo cáo (CMS)

## Chuẩn bị

`be-datn` ở `develop`, đã `npm run build`; MySQL cục bộ ở cổng 3306.

## Chạy kiểm tra

```powershell
npm run lint
npm run build
npm test
$env:VITE_USE_MOCK='false'; $env:VITE_API_BASE_URL='http://127.0.0.1:8097'; $env:PLAYWRIGHT_PORT='5181'
npx playwright test uc08-reports.spec.ts smoke.spec.ts
npx playwright test routes-ui-audit.spec.ts --workers=1
$env:LIVE_E2E='1'; $env:BE_WORKTREE='D:/DATN/CODE/be-datn'; $env:PLAYWRIGHT_PORT='5182'
npx playwright test uc08-reports-live.spec.ts --workers=1
```

## Kịch bản với backend thật (schema tạm)

1. Chủ cơ sở có đơn hoàn tất ở tháng này và tháng trước: mặc định chỉ thấy tháng này; "Tháng trước" đổi sang số tháng trước.
2. Xuất CSV khi đang ở "Tháng trước": tổng trong tệp bằng số trên màn hình.
3. Chọn một trong hai địa điểm: báo cáo và CSV chỉ còn địa điểm đó.
4. "Năm nay" khi kỳ quá 62 ngày: biểu đồ theo tháng, không lỗi.
5. Mở liên kết có địa điểm của chủ khác: mọi số bằng 0.
6. Quản trị viên chọn "Tháng trước": thấy số toàn sàn của tháng trước, không có ô địa điểm.
