# Quickstart: Lọc thống kê Admin

1. Vào `/admin/dashboard`: hai ô lọc là "Tất cả", có ô "Khách mới" và "Chủ cơ sở mới".
2. Chọn một loại hình rồi một tỉnh: doanh thu, đơn, biểu đồ, địa điểm, đơn gần đây đổi; bốn số còn lại giữ nguyên và có dòng ghi chú.
3. Tải lại trang: giữ bộ lọc.
4. Mở `/admin/reports` với cùng phần sau dấu `?`: doanh thu bằng trang tổng quan. Xuất CSV: tổng bằng số trên màn hình.
5. Chọn cặp loại hình và tỉnh không có địa điểm: các số theo bộ lọc bằng 0, không có báo lỗi.
6. Mở `?locationTypeId=abc&province=Atlantis`: bỏ loại hình, ô tỉnh hiện "Atlantis", số bằng 0.

Kiểm tự động (PowerShell): `npm run lint`; `npm run build`; `npx vitest run`; `npx playwright test uc08-reports.spec.ts uc09 uc10 smoke routes-ui-audit`; bản thật chạy `uc08-reports-live` với `LIVE_E2E=1` và `BE_WORKTREE` trỏ tới `be-datn` đã build từ `develop` mới nhất.
