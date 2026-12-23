# UI Contract: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

Nguồn backend: `be-datn/specs/013-booking-closure/contracts/booking-closure-api.md`.

| Màn / thao tác | API | Gửi | Khi thành công |
|---|---|---|---|
| `/admin/bookings` | `GET /admin/bookings` | `page, limit, search, status, noShowState, sortBy, sortOrder` | Bảng; `meta.disputedCount > 0` hiện nút lọc |
| Hủy đơn | đọc lại `GET /admin/bookings?search=<bookingCode>` không kèm bộ lọc khác, so số liệu, rồi `POST /admin/bookings/:id/cancel` (60 giây) | `{ reason }` | Đóng; "Đã hủy đơn. Khách được hoàn X, chờ khách khai tài khoản." hoặc "Đã hủy đơn. Chưa ghi nhận tiền cọc; nếu tiền đến sau, khách được hoàn 100%." |
| Kết luận | `POST /admin/bookings/:id/no-show-decision` | `{ guestStayed, note }` | Đóng; "Đã gửi kết luận." |
| Mở hộp khóa | `GET /admin/locations/:id/upcoming-bookings` | — | Số đơn, số đã cọc, tổng cọc |
| Khóa | `PATCH /admin/locations/:id/status` (60 giây khi hủy đơn) | `{ isLocked: true, lockReason, cancelBookings? }` | Không hủy: đọc lại số đơn, đóng nếu không tăng, ngược lại hiện số mới; đọc lỗi thì báo đã khóa, chưa rõ số đơn, có nút thử lại. Có hủy: hiện kết quả |
| Hủy đơn sắp tới, Hủy tiếp | như trên | `{ isLocked: true, lockReason, cancelBookings: true }` | Hiện kết quả |
| Mở khóa | như trên | `{ isLocked: false }` | Như hiện nay |
| `/owner/bookings` | `GET /owner/bookings` | như hiện nay | Thêm bước xử lý và nút báo |
| Báo khách không đến | `POST /owner/bookings/:bookingCode/no-show` | không có nội dung | "Đã báo khách không đến. Khách có thể phản hồi tới HH:mm DD/MM/YYYY." |
| Nhận chuyển tay khi chưa có tài khoản | `POST /admin/refunds/:id/manual-claim` | — | Hiện ô ghi nhận; bắt buộc ghi ngân hàng, 4 số cuối, chủ tài khoản |

## Đọc lại sau mỗi thao tác, kể cả khi lỗi

| Thao tác | Khóa |
|---|---|
| Hủy, kết luận, khóa | `["admin","bookings"]`, `["admin","refunds"]`, `["admin","payouts"]`, `["admin-locations"]`; khóa thêm số đơn sắp tới |
| Báo khách không đến | `["owner","bookings"]`, `["owner","calendar"]` |

## Lỗi

| Phản hồi | Hiển thị |
|---|---|
| `400`, `404`, `409` | Lý do của backend; hộp vẫn mở, giữ nội dung |
| `503` có lý do | Lý do của backend |
| Không phản hồi, 5xx khác | "Chưa rõ kết quả. Đang tải lại dữ liệu, hãy kiểm tra trước khi làm lại." |

## Thông báo

| Loại | Vai trò | Nhãn | Mở |
|---|---|---|---|
| `NO_SHOW_DISPUTED` | Quản trị viên | Tranh chấp khách không đến | `/admin/bookings?noShowState=DISPUTED` |
| `NO_SHOW_DECIDED` | Chủ cơ sở | Kết luận khách không đến | `/owner/bookings` |
