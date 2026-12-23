# Data Model: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

Kiểu dữ liệu phía CMS, đúng với phản hồi của backend. Ngày giờ là chuỗi ISO.

## AdminBookingRow

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `id`, `bookingCode`, `bookingType`, `createdAt` | | |
| `status` | 0–6 | 0 vừa tạo (nhãn "Mới tạo"); 1 chờ thanh toán; 2 đã xác nhận; 3 đã hủy; 4 hoàn tất; 5 đã nhận phòng; 6 khách không đến |
| `noShowState` | `NoShowState` \| null | Chỉ có khi `status = 6` |
| `noShowAt` | string \| null | |
| `noShowReportedByOwner` | boolean | `false`: hệ thống tự ghi nhận |
| `arrivalNote` | string \| null | Lời khách, chỉ Quản trị viên thấy |
| `cancelReason`, `cancelledByAdmin` | string \| null, boolean | |
| `startDate`, `endDate`, `startTime`, `endTime` | string \| null | Theo giờ dùng `startTime`, `endTime` |
| `totalAmount`, `depositAmount` | number | `depositAmount = 0`: chưa trả cọc |
| `location` | `{id, name \| null}` | |
| `guest` | `{id, fullName, email, phone}` | Các trường chữ có thể `null` |
| `owner` | `{id \| null, fullName \| null, reportedNoShowCount, finishedCount}` | |

`meta` có thêm `disputedCount` (toàn hệ thống).

| `NoShowState` | Nhãn |
|---|---|
| `WAITING_GUEST` | Chờ khách phản hồi |
| `DISPUTED` | Tranh chấp |
| `CLOSED` | Đã chốt |

## Thao tác theo trạng thái (Quản trị viên)

| `status` | Hủy đơn | Kết luận |
|---|---|---|
| 0, 1 | Có, chưa có cọc để hoàn | Không |
| 2, 5 | Có, hoàn 100% | Không |
| 6, `WAITING_GUEST` | Có | Không |
| 6, `DISPUTED` | Có | Có |
| 6, `CLOSED`; 3; 4 | Không | Không |

## UpcomingBookings

`count`, `paidCount`, `depositTotal`.

## LockResult

`id`, `isLocked`, `isActive`, `bookings?` (`{cancelled, failed: number[], remaining}`, chỉ khi hủy đơn).

## OwnerBooking (thêm vào)

`noShowState`, `noShowAt`, `canReportNoShow`, `cancelledByAdmin`, `cancelReason` (chỉ khi Quản trị viên hủy); `statusCounts.no_show`.

## Kết quả

| Thao tác | Trả về |
|---|---|
| Hủy | `bookingCode`, `bookingStatus`, `refundAmount`, `refundRequestId` \| null |
| Kết luận | `id`, `status`, `noShowState` |
| Báo khách không đến | `bookingCode`, `status`, `noShowState`, `guestDeadline` |

## Dữ liệu nhập

| Trường | Quy tắc |
|---|---|
| `CancelInput.reason` | 1–500 ký tự sau khi bỏ khoảng trắng hai đầu |
| `DecisionInput.guestStayed` | Bắt buộc chọn, không có mặc định |
| `DecisionInput.note` | 1–500 ký tự |
| `LockInput.lockReason` | 1–500 ký tự |
| `LockInput.cancelBookings` | Bắt buộc chọn khi `UpcomingBookings.count > 0`; không gửi khi bằng 0 |
| `RefundCompleteInput.adminNote` | 1–500 ký tự, bắt buộc khi khoản hoàn không có tài khoản; ngân hàng, 4 số cuối, chủ tài khoản |
