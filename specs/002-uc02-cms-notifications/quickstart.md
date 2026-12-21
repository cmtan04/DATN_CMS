# Quickstart — Kiểm chứng UC-02 CMS

## Kiểm tra cục bộ

Tại worktree CMS, dùng phiên bản Node theo repo và trình duyệt Chromium của Playwright.

```powershell
npm ci
npm test
npm run lint
npx tsc -b
npm run build
npm run test:e2e -- e2e/uc02-notifications.spec.ts
```

Kiểm tra cả chuông mở rộng và thu gọn. Chạy test với hai tài khoản giả lập, kết quả rỗng, lỗi tải và thử lại, đánh dấu đọc thành công/lặp/lỗi, thông báo trùng, token đổi, kết nối lại và phiên bị dọn.

## Live full-stack

1. Dựng backend thật từ worktree UC-02 đã nghiệm thu và MySQL local cổng 3306. Cấp cấu hình DB qua môi trường test. Chạy migration trên schema riêng và chỉ seed tài khoản có tiền tố `e2e-`.
2. Đặt `VITE_API_BASE_URL` tới backend local. Bật `LIVE_E2E=1` theo harness và chạy `npm run test:e2e -- e2e/uc02-notifications-live.spec.ts`.
3. Đăng nhập Admin và Owner. Phát sự kiện nộp hồ sơ test qua API thật cho Admin. Đối chiếu badge, danh sách, lối tắt hồ sơ và trạng thái đã đọc sau khi tải lại. Xác nhận kênh cũ đã đóng sau khi ngắt kết nối, sau đó phát sự kiện thứ hai từ ngoài phiên trình duyệt và kiểm tra lịch sử đồng bộ khi kết nối lại.
4. Kiểm tra riêng phiên Owner, sự kiện dành cho tài khoản này và kết thúc phiên từ luồng thật. Đối chiếu không có mục của Admin trong phiên Owner. Với kết nối local ổn định và kênh SSE đã mở, đo từ trước lúc gửi yêu cầu tạo sự kiện thật tới lúc mục xuất hiện trong chuông. Ghi thời gian bằng cùng đồng hồ đơn điệu của bộ test và đạt khi dưới 1 giây. Kịch bản mất kết nối kiểm tra phục hồi dữ liệu riêng. Ghi kết quả độc lập và ảnh theo kịch bản. Tắt trace có thể ghi URL SSE chứa token hoặc mật khẩu fixture trong lượt live.
5. Sau lượt chạy, đóng server thử nghiệm và xác nhận schema cùng dữ liệu test đã được dọn. Giữ file test trong repo. Ghi kết quả theo định nghĩa PASS trong audit và bàn giao.

Xem [hợp đồng](contracts/cms-notifications.md) và [mô hình](data-model.md) để xác định kết quả mong đợi.
