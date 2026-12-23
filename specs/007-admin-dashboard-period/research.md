# Research: Chọn kỳ cho trang tổng quan Admin

- **R1. Backend**: `GET /admin/dashboard` nhận `fromDate`, `toDate` và dùng cùng phép tính với `/admin/reports/overview`, nên hai trang bằng nhau khi cùng kỳ. **Quyết định**: không sửa backend.
- **R2. Số không theo kỳ**: `totalUsers`, `totalOwners`, `totalLocations`, `pendingQueues`, `recentBookings` bỏ qua kỳ. **Quyết định**: ghi nhãn. Không tự tính ở CMS vì danh sách bị phân trang.
- **R3. Khoản chi trả**: `pendingQueues.ownerPayouts` đếm mọi khoản chưa `PAID`. **Quyết định**: cộng vào hàng đợi.
- **R4. E2E cũ**: `uc08`, `uc09`, `uc10` chặn `**/admin/dashboard`, không khớp khi có tham số, và thiếu `ownerPayouts`. **Quyết định**: đổi mẫu thành `**/admin/dashboard**` và bổ sung số chi trả.
- **R5. Dữ liệu mẫu**: `cmsMockService.ts` giữ bộ số và nhãn riêng; không sửa vì người dùng đang sửa dở.
