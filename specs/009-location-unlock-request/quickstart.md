# Quickstart: Yêu cầu mở khóa (CMS)

1. Admin khóa một địa điểm kèm lý do.
2. Chủ cơ sở vào `/owner/locations?status=locked`: hàng có nút "Yêu cầu mở khóa", không có nút bật.
3. Mở form sửa: thấy lý do, ảnh và dịch vụ; thêm một video, đổi ảnh bìa, lưu.
4. Bấm "Yêu cầu mở khóa", gửi lời nhắn: chuyển thành đang chờ.
5. Admin vào `/admin/unlock-requests`: xem địa điểm, từ chối kèm lý do.
6. Chủ cơ sở bấm thông báo, thấy lý do từ chối, gửi lại.
7. Admin mở khóa; chủ cơ sở bật hoạt động lại được.

Kiểm tự động (PowerShell): `npm run lint`; `npm run build`; `npx vitest run`; `npx playwright test cms-location-unlock.spec.ts cms-api-integration.spec.ts cms-booking-closure.spec.ts uc02-notifications.spec.ts uc07 uc10 smoke routes-ui-audit`; bản thật chạy `cms-location-unlock-live` với `LIVE_E2E=1` và `BE_WORKTREE` trỏ tới `be-datn` đã build từ `develop`.

Kiểm bằng tay: tải một video lên Cloudinary thật rồi mở trên web và ứng dụng khách.
