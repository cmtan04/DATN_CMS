# Data Model: Lọc thống kê Admin

Mở rộng `ReportFilter` ở `specs/006-report-period-filter/data-model.md`. Không lưu ở máy chủ; đọc từ địa chỉ trang.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `locationTypeId` | số nguyên 1–2147483647, không bắt buộc | Chỉ trang Admin; sai thì bỏ |
| `province` | chuỗi 1–255 ký tự sau khi cắt khoảng trắng, không bắt buộc | Chỉ trang Admin; sai thì bỏ |

Mỗi trường được kiểm riêng: một trường sai không làm mất trường khác.

## Số trên trang tổng quan

| Ô hoặc phần | Theo kỳ | Theo loại hình, tỉnh |
|---|---|---|
| Tổng doanh thu, số đơn, biểu đồ, trạng thái | Có | Có |
| Khách mới, Chủ cơ sở mới | Có | Không |
| Địa điểm, Đơn đặt gần đây | Không | Có |
| Người dùng, Hàng đợi chờ duyệt | Không | Không |
