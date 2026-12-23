# Quickstart: Chọn kỳ cho trang tổng quan Admin

1. Vào `/admin/dashboard`: thấy kỳ từ đầu tháng đến hôm nay.
2. Chọn "Tháng trước": doanh thu, số đơn, biểu đồ, trạng thái đổi; người dùng, địa điểm, hàng đợi, đơn gần đây giữ nguyên và có nhãn.
3. Tải lại trang: vẫn là tháng trước.
4. Mở `/admin/reports`, chọn "Tháng trước": doanh thu bằng trang tổng quan.
5. Thêm một khoản chi trả chưa xong: hàng đợi tăng một.

Kiểm tự động (PowerShell): `npx vitest run`; `npx playwright test uc08-reports.spec.ts`; bản thật chạy `uc08-reports-live` với `LIVE_E2E=1` và `BE_WORKTREE`.
