# Research: Gỡ vai trò chủ phòng trên Web CMS

`cms-datn` chưa có trong code graph nên khảo sát bằng tìm kiếm trực tiếp. Không nơi nào ngoài `src/modules/admin/owners` dùng `useAdminOwnerManagement`, `getOwnerColumns`, `mapOwnerToRecord` hay `adminOwnerQueryKeys`.

## R1. Khung hộp thoại

- **Decision**: Component mới `RevokeOwnerModal`, theo cách làm của `LockLocationModal`: đọc trước bằng `useQuery` (`staleTime: 0`, `gcTime: 0`), gửi bằng `useConfirmedAction`, chỉ cho xác nhận khi lần đọc mới nhất đã xong và thành công. Lần đọc đặt thêm `retry: false` và `networkMode: "always"`.
- **Rationale**: `useConfirmedAction` đã gửi đúng một lần, không gửi lại khi có mạng, đọc lại dù kết quả thế nào, và nói "Chưa rõ kết quả" khi không có trả lời (FR-008, FR-009). Mặc định, một lần đọc lỗi `400` được thử lại 3 lần trong khoảng 7 giây, còn khi mất mạng thì chờ mãi không báo lỗi; hộp thoại đã có nút "Thử lại".
- **Alternatives considered**: `modal.confirm` như luồng từ chối hồ sơ: không hợp vì nội dung phải đổi theo số liệu đọc lại.

## R2. Phản hồi 409

- **Decision**: Hiện `message` của backend, rồi dựa vào lần đọc lại để hiện danh sách việc còn lại. Không dùng `blockers` trong thân lỗi.
- **Rationale**: Một nguồn số liệu duy nhất; lần đọc lại vốn đã có và mới hơn.
- **Alternatives considered**: Ghi `blockers` vào bộ nhớ đệm: thêm đường dữ liệu thứ hai mà không thêm thông tin.

## R3. Ai có nút

- **Decision**: `mapOwnerToRecord` thêm `canRevoke`: `userRole` là 1 và `ownerRequestStatus` là 2.
- **Rationale**: Chỉ dựa vào trạng thái hồ sơ thì có thể hiện nút cho tài khoản không còn vai trò; backend sẽ từ chối bằng `400`.
- **Hồ sơ đang mở**: là bản chụp của dòng, không tự đổi theo danh sách. Khi duyệt trong hồ sơ, đặt `canRevoke` thành `true` cùng lúc với trạng thái. Khi bản xem trước trả `400` hoặc `404`, đóng hộp thoại thì đóng luôn hồ sơ.

## R4. Vai trò đã bị gỡ từ trước

- **Decision**: Khi đọc bản xem trước lỗi, đọc lại các danh sách chủ phòng (`adminOwnerQueryKeys.lists()`), hiện `message` của backend và nút "Thử lại".
- **Rationale**: Lỗi `400`/`404` nghĩa là danh sách đang hiện đã cũ. Khóa của bản xem trước nằm dưới `adminOwnerQueryKeys.all` nhưng không dưới `lists()`: đọc lại danh sách không kéo theo bản xem trước nên không tự lặp, còn sau mỗi lần xác nhận thì làm mới `all` để đọc lại cả hai.

## R5. Liên kết xử lý

- **Decision**: Đơn: `/admin/bookings?search=<họ tên>`, không có họ tên thì `/admin/bookings`. Chi trả: `/admin/payouts`.
- **Rationale**: Ô tìm ở trang đơn khớp với họ tên chủ cơ sở, không khớp với email của họ. Trang chi trả không có ô tìm.
- **Giới hạn**: Tìm theo tên có thể ra thêm đơn của khách hoặc chủ khác trùng tên.

## R6. Trang cuối trở nên trống

- **Decision**: Dùng `useKeepPageInRange` có sẵn trong `useAdminOwnerManagement`.
- **Rationale**: Gỡ xong thì người đó rời danh sách, `page` có thể vượt số trang.

## R7. Dữ liệu mẫu

- **Decision**: Thêm hai đường dẫn vào `cmsMockAdapter`, tính từ đơn, khoản chi trả, tài khoản nhận tiền và địa điểm mẫu. Danh sách mẫu bỏ qua `ownerRequestStatus` 0 như backend.
- **Rationale**: Dữ liệu mẫu có sẵn đủ cả người bị chặn (102), người gỡ được mà không có địa điểm (205), và người gỡ được có địa điểm đang bật cùng khoản còn nợ (202). Không đổi khóa lưu trữ vì không thêm trường mới.
