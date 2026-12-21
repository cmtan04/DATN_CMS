# Data Model — UC-02 Web CMS

| Đối tượng | Thuộc tính | Quy tắc |
|---|---|---|
| NotificationItem | `id`, `userId`, `type`, `title`, `message`, `isRead`, `createdAt`, `updatedAt` | Một mục theo ID. Thứ tự `createdAt DESC, id DESC`. Loại không nhận diện hiển thị Chung. |
| NotificationList | `items`, `unreadCount` | Snapshot backend và bộ đếm cùng một lần đọc. Người nhận phải là tài khoản hiện tại. |
| CMS notification session | `userId`, access token phiên hiện tại, audience `cms` | Key truy vấn chứa user ID. Credential chỉ dùng để xác thực request. Kết nối cũ không được cập nhật cache. |

### Thay đổi trạng thái

- Danh sách bắt đầu ở trạng thái tải. Thành công trả mục và số đếm. Lỗi có cảnh báo cùng thao tác thử lại.
- SSE tạo mục mới hoặc nhắc đồng bộ. Một mục trùng ID không tạo bản sao, không lùi `isRead` và không tăng bộ đếm lần nữa.
- Sau PATCH thành công, chỉ lần chuyển từ chưa đọc sang đã đọc làm giảm số đếm. Snapshot sau đó xác nhận dữ liệu. Lỗi hoặc phản hồi trả về sau khi đổi phiên không thay đổi trạng thái hiển thị của phiên mới.
- Khi mở lại SSE, lấy snapshot để bù mục bị lỡ. Đăng xuất hoặc đổi tài khoản ngừng nguồn cũ và ẩn dữ liệu cũ.
