# Research: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

Khảo sát bằng cách đọc trực tiếp mã CMS (`714fa4b`) và backend trên `origin/develop` (`463a580`).

## R1. Dữ liệu màn đơn đặt phòng

- **Decision**: Thay `useAdminBookings` và `LocationRecord` bằng kiểu `AdminBookingRow` cùng `useListParams`, như màn hoàn tiền. Khóa truy vấn `["admin", "bookings"]`.
- **Rationale**: Bản ghi chung `LocationRecord` không có chỗ cho tiền cọc, bước xử lý, lời khách. Phần đọc địa chỉ trang trong hook cũ trùng `useListParams`.
- Bộ lọc trạng thái giữ giá trị chữ trên địa chỉ (`no_show`, `confirmed`…) để liên kết cũ còn dùng được, đổi sang số khi gọi. `pending` gửi `1` như hiện nay; thêm `created` gửi `0`, vì backend chỉ lọc đúng một trạng thái.
- Backend không có API chi tiết một đơn; chi tiết lấy từ dòng danh sách và theo dòng mới nhất cùng `id`. Khi dòng rời danh sách, giữ bản cũ để đọc nhưng ẩn thao tác.

## R2. Gọi thao tác

- **Decision**: Hook dùng chung `useConfirmedAction({ mutationFn, fallback, refresh, onDone })`: `networkMode: "always"`, không thử lại, luôn đọc lại các khóa `refresh`, báo lỗi bằng `extractActionError`.
- **Rationale**: Bốn thao tác có cùng quy tắc FR-018 đến FR-020. `useMoneyMutation` có câu "đừng chuyển tiền ngoài hệ thống" không đúng ngữ cảnh và chỉ đọc lại dữ liệu tiền.
- **Hủy đơn**: backend chỉ từ chối trạng thái 3, 4 và 6 đã chốt. Đơn 1→2 hoặc 2→5 vẫn hủy được với kết quả tiền khác, nên ngay trong `mutationFn` phải gọi thẳng `GET /admin/bookings?search=<bookingCode>`, không kèm bộ lọc khác, lấy dòng cùng `id` rồi so `status`, `noShowState`, `depositAmount` với bản đã xác nhận; khác thì hiện số mới và đòi bấm lại. Đọc lỗi hoặc không thấy dòng thì không gửi; trạng thái không còn hủy được thì nêu trạng thái mới. Không dùng `refetch()` của danh sách: bộ lọc đang bật làm mất dòng, và khi mất mạng TanStack Query tạm dừng rồi chạy tiếp lúc có mạng, tức là tự gửi lệnh hủy muộn.
- `extractActionError` dùng lại `isOutcomeUnknown`: `503` có lý do nghĩa là chưa làm gì.
- Gửi lại sau khi mất phản hồi không gây hại: backend khóa đơn, hủy hoặc kết luận lần hai trả `409`; khóa lần hai không báo lại Chủ cơ sở và chỉ hủy đơn còn lại. Vẫn khóa nút tới khi đọc lại xong (`useUnconfirmed.isStale`).

## R3. Thời hạn

- Hủy một đơn đóng liên kết payOS (tới 10 giây mỗi liên kết); hủy hàng loạt chạy tuần tự tối đa 200 đơn. Cả hai dùng thời hạn 60 giây (`PAYOS_TIMEOUT`), mặc định 10 giây sẽ báo sai là chưa rõ kết quả.

## R4. Xem trước khi khóa

- `GET /admin/locations/:id/upcoming-bookings` đọc mới mỗi lần mở hộp (`staleTime: 0`, `gcTime: 0`) và sau mỗi lượt hủy.
- `remaining` gồm cả đơn lỗi và đơn vượt 200. Phản hồi chỉ có `bookings` khi `cancelBookings = true`.
- "Hủy tiếp" gọi lại cùng `PATCH` với `isLocked: true, cancelBookings: true` và lý do đã nhập. Backend coi đây là tiếp tục, không báo lại Chủ cơ sở.
- Khóa mà không hủy thì đọc lại số đơn sau khi khóa: đặt phòng chỉ bị chặn khi khóa đã lưu, nên có thể có đơn chen vào.
- Hai lượt liền mà số còn lại không giảm thì vẫn cho hủy tiếp; kết quả nêu số đơn lỗi để người dùng tự quyết.

## R5. Tiền của mỗi kết luận

- Khách không đến và `noShowReportedByOwner`: khoản chi bằng nửa cọc, làm tròn xuống theo đồng (`createOwnerPayout`). Hộp ghi "một nửa cọc" kèm số ước tính.
- Đơn do hệ thống đóng: không có khoản chi. Hộp ghi rõ.
- Khách đã ở: hoàn tất, không có khoản chi, không hoàn tiền.

## R6. Chuyển tay khi khách chưa khai tài khoản

- `manual-claim` nhận trạng thái `NEEDS_BANK_INFO`; `manual-release` trả về trạng thái này khi tài khoản rỗng. `COMPLETED` không đòi tài khoản.
- CMS mở `claim` khi `NEEDS_BANK_INFO` và tài khoản rỗng. Lúc ghi nhận, ghi chú là bắt buộc và nhãn là "Tài khoản đã chuyển tới". Khách khai trong lúc đó thì câu trả lời của `claim` mang tài khoản mới, và mọi thứ như bình thường.
- `settleRefund` gửi nguyên văn `adminNote` cho khách qua thông báo và email, nên chỉ ghi 4 số cuối. Hộp xác nhận hiện ghi chú thay cho dòng tài khoản rỗng.
- Tài khoản rỗng chỉ có ở đơn do Quản trị viên hủy và tiền đến muộn; backend luôn từ chối `REJECTED` cho cả hai, nên ẩn nút từ chối. Sau khi khách khai, danh sách không cho biết ai hủy nên vẫn dựa vào `409`.
- `adminNote` của đơn do Quản trị viên hủy trùng lý do hủy; ẩn dòng ghi chú khi trùng.

## R7. Thông báo

- `NO_SHOW_DISPUTED` mở `/admin/bookings?noShowState=DISPUTED`; `NO_SHOW_DECIDED` mở `/owner/bookings`. `NotificationBell` lấy khóa truy vấn từ đường dẫn nên phải bỏ phần sau dấu `?`; khóa của Chủ cơ sở đổi từ `owner-bookings` sang `["owner", "bookings"]`.

## R8. Nút trong chi tiết địa điểm

- Chi tiết địa điểm lấy dòng mới nhất cùng `id` thay vì bản chụp, và ẩn thao tác khi danh sách chưa đọc lại xong.
- `LocationDetailDrawer` dùng chung cho hai vai trò và ghi "Kích hoạt" cho địa điểm đang ẩn, trong khi với Quản trị viên nút này khóa địa điểm. Trang Quản trị viên truyền nhãn và nút phụ; phía Chủ cơ sở không đổi.

## R9. Kiểm thử với backend thật

- Dùng `cms-api-integration-live-backend.cjs` với phần mở rộng riêng: đơn có khoản cọc `PAID` thật, địa điểm riêng có đơn sắp tới, đơn đang ở. Bộ chạy đã rỗng khóa payOS chi và chặn email. Đơn seed không có liên kết payOS đang mở nên không gọi ra ngoài.
- Đơn chưa cọc trong dữ liệu mẫu để ở trạng thái 1 và còn hạn giữ chỗ; trạng thái 2, 5, 6 mà không có khoản `PAID` thì backend trả `400`.
- Lịch mỗi phút của backend đóng đơn quá 24 giờ; dữ liệu mẫu đặt giờ trả phòng cách hiện tại 1 giờ để không bị ảnh hưởng.
- Hai đơn tranh chấp do Chủ cơ sở báo, mỗi đơn có khoản cọc `PAID` và lời khách, được tạo sẵn cho kịch bản 7 và 8.
- Kịch bản 3 đổi đơn 1→2 phải kèm chuyển khoản cọc sang `PAID`, nếu không backend trả `400`.

## R10. Dữ liệu mẫu

- `cmsMockAdapter` trả đơn theo dạng API cho cả hai vai trò, thêm hủy, kết luận, báo, xem trước, khóa kèm hủy; đổi `STORAGE_KEY` sang `v5`.
