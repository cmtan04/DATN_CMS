# Hợp đồng CMS Notifications — UC-02

| Tương tác | Hành vi CMS |
|---|---|
| `GET /notifications/me?includeUnreadCount=true` | Dùng Axios với phiên CMS. Hiển thị `{ items, unreadCount }`, giữ thứ tự backend. 401 theo vòng đời auth hiện tại. Lỗi tải khác có phản hồi và thử lại. |
| `PATCH /notifications/:id/read` | Gửi cho mục chưa đọc. 200 cập nhật trạng thái và số đếm. 403/404 báo lỗi và đồng bộ lại danh sách. Lỗi mạng giữ trạng thái đã xác nhận. |
| `GET /notifications/stream/:userId` | EventSource truyền `token` và `audience=cms`. Xử lý payload `NotificationItem` đúng người nhận. Khi mở lại, đồng bộ qua GET để khôi phục mục đã lỡ. |
| `OWNER_APPLICATION_SUBMITTED` | Với Admin, chuyển đến `/admin/owners` sau khi đánh dấu đọc thành công hoặc khi mục đã đọc. Chủ cơ sở không thấy lối tắt này. |
| Loại cũ hoặc chưa nhận diện | Nhãn Chung, hiển thị nội dung và hoạt động đọc như thông báo thường. |

## Giao diện

Nguồn hợp đồng là `be-datn/specs/002-uc02-notification-management/contracts/notifications-api.md` và `notification-events.md` tại backend đã kiểm chứng. UI trình bày trạng thái tải, trống, lỗi, chưa đọc và bộ đếm trên chuông hiện có. Nút chuông, mục tương tác và thử lại có tên truy cập và thao tác bàn phím.
