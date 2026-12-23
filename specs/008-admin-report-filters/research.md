# Research: Lọc thống kê Admin theo loại hình, tỉnh và số tài khoản mới

- **R1. Backend**: `/admin/dashboard`, `/admin/reports/overview`, `/admin/reports/export` nhận `locationTypeId`, `province` và dùng cùng phép tính. Tổng quan trả thêm `newUsers`, `newOwners`. **Quyết định**: không tính gì ở CMS.
- **R2. Danh sách loại hình**: `GET /locations/location-types` trả cả loại đã ngừng dùng; `useLocationTypes` của `admin/locations` đã có. **Quyết định**: dùng lại, thêm "(ngừng dùng)" sau tên khi `isActive` là `false`.
- **R3. Danh sách tỉnh**: `GET /admin/reports/provinces` trả mảng chuỗi. **Quyết định**: gọi qua `reportsApi.getProvinces`, chấp nhận kết quả không phải mảng như danh sách rỗng, giống `AdminCategoriesPage`.
- **R4. Địa chỉ trang**: `useReportFilter` dùng chung với Chủ cơ sở. Backend bỏ qua tham số lạ của Chủ cơ sở, nhưng khóa truy vấn sẽ đổi vô ích. **Quyết định**: `OwnerReportsPage` chỉ lấy kỳ và địa điểm; hai trang Admin chỉ lấy kỳ, loại hình, tỉnh. `locationId` trong liên kết Admin vẫn bị bỏ qua như ca kiểm thử hiện có.
- **R5. Giới hạn**: backend từ chối loại hình lớn hơn 2147483647 và tỉnh dài hơn 255 ký tự. **Quyết định**: coi là sai và bỏ qua, để liên kết hỏng không thành trang lỗi.
- **R6. Giá trị ngoài danh sách**: `Select` hiện số thô khi thiếu lựa chọn. **Quyết định**: thêm mục "Loại hình #id" hoặc chính tên tỉnh, kể cả khi danh sách đang tải. So tỉnh đúng từng ký tự: "ha noi" trong liên kết hiện thành mục riêng, số vẫn đúng.
- **R7. Dữ liệu mẫu**: đường dẫn lạ trả `{ data: [] }`. **Quyết định**: thêm danh sách tỉnh vào `cmsMockAdapter.ts`. `cmsMockService.ts` vẫn trả 4 ô nên lưới giữ 4 cột khi chỉ có 4 ô.
- **R9. Chữ "toàn sàn", "toàn hệ thống"**: có ở tiêu đề biểu đồ và mô tả hai trang dù đang lọc. **Quyết định**: bỏ.
- **R10. Tải lại danh sách bị lỗi**: TanStack Query giữ dữ liệu cũ nhưng vẫn đặt `isError`. **Quyết định**: chỉ báo lỗi khi chưa từng tải được (`isLoadingError`).
- **R8. E2E cũ**: dữ liệu giả của tổng quan thiếu `newUsers`, `newOwners`; ca "admins have no place filter" vẫn đúng vì ô mới không có nhãn "Địa điểm".
