# Quickstart: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

## Chuẩn bị

- `be-datn` ở `develop`, đã `npm run build`; MySQL cục bộ ở cổng 3306.
- **Không** thử duyệt bằng tay trên backend có `PAYOS_PAYOUT_*` thật: tiền sẽ được chuyển thật.

## Chạy kiểm tra

```powershell
npm run lint
npm run build
npm test
$env:VITE_USE_MOCK='false'; $env:VITE_API_BASE_URL='http://127.0.0.1:8097'; $env:PLAYWRIGHT_PORT='5181'
npx playwright test cms-payouts.spec.ts cms-api-integration.spec.ts uc10-admin-moderation.spec.ts routes-ui-audit.spec.ts
$env:LIVE_E2E='1'; $env:BE_WORKTREE='D:/DATN/CODE/be-datn'
npx playwright test cms-payouts-live.spec.ts cms-api-integration-live.spec.ts --workers=1
```

## Kịch bản với backend thật (schema tạm, kênh chi giả)

1. Duyệt một khoản hoàn; danh sách tự thành "Đã hoàn tiền"; kênh chi giả nhận đúng một lệnh, đúng tài khoản và số tiền.
2. Khoản chưa rõ ngân hàng: phải chọn rồi mới duyệt được.
3. Đổi tài khoản trong CSDL sau khi mở: duyệt bị từ chối, không có lệnh nào.
4. Duyệt tất cả: đúng các khoản đã hiện; khoản sai tài khoản và khoản khách không đến bị bỏ qua.
5. Lệnh mất phản hồi, bị đánh dấu cần kết luận: kết luận "Tiền đã chuyển" thì khoản nguồn hoàn tất.
6. Chủ cơ sở khai tài khoản: sai mật khẩu bị từ chối; đúng thì hiện số che.
7. Khoản chi: nhận chuyển tay, trả lại, nhận lại, ghi nhận; Chủ cơ sở thấy "Đã nhận" và mã giao dịch.
8. Kênh chi mất cấu hình: nút duyệt tự động bị khóa, chuyển tay vẫn chạy.

## Dữ liệu mẫu

Chạy với `VITE_USE_MOCK=true`, đăng nhập hai vai trò và mở ba màn trên.
