# Research: Yêu cầu mở khóa tài khoản trên Web CMS

`cms-datn` chưa có trong code graph nên khảo sát bằng tìm kiếm trực tiếp.

## R1. Trạng thái khóa ở màn đăng nhập

- **Decision**: Component `BlockedAccount` thay chỗ `Form` đăng nhập khi `signIn` ném lỗi có `response.data.code === "AUTH_ACCOUNT_BLOCKED"` và có `lock`. `LoginPage` giữ `blocked = { credentials, lock }` bằng `useState`. `AuthProvider` không đổi: nó vẫn ném lỗi gốc cho trang.
- **Rationale**: Lỗi gốc đã đủ thông tin; không thêm gì vào context mà cả ứng dụng dùng. Hai `Form` không lồng nhau. Khi chuyển phần: xóa ô mật khẩu (form giữ giá trị sau khi bị gỡ khỏi trang) và gọi `clearError`. Câu lỗi chung chỉ hiện ở phần trạng thái khóa khi "Kiểm tra lại" hoặc gửi thất bại, vì tiêu đề của phần này đã nói tài khoản bị khóa.
- **Alternatives considered**: Hiện thêm dưới ô đăng nhập: thẻ quá dài, và sửa email trong lúc đó làm lý do không còn đúng người.

## R2. "Kiểm tra lại"

- **Decision**: Gọi lại đúng hàm đăng nhập của trang với `credentials` đang giữ. Thành công thì đi tiếp như đăng nhập thường. Lỗi có `lock` thì thay `lock`. Lỗi có trả lời `4xx` khác `429` thì về ô đăng nhập, giữ email. Còn lại (`429`, `5xx`, không trả lời) giữ nguyên phần đang xem. Lỗi không đến từ lời gọi API (ví dụ vai trò không được vào CMS) cũng về ô đăng nhập. Câu lỗi lấy từ `authError`. Khi đang gửi hoặc đang kiểm tra lại thì khóa mọi nút của phần này, gồm cả "Dùng tài khoản khác".
- **Rationale**: Backend không có API đọc trạng thái khóa riêng; đăng nhập là cách duy nhất và cũng xử lý luôn trường hợp đã được mở khóa.

## R3. Mật khẩu

- **Decision**: Nằm trong state của `LoginPage`, không vào TanStack Query cache hay `localStorage`. Bỏ khi rời phần này hoặc rời trang. Gửi yêu cầu bằng một hàm `async` thường, không dùng mutation.
- **Rationale**: FR-005. Mutation cache giữ `variables`, hàm gửi và lỗi (có thân yêu cầu) khoảng 5 phút sau khi rời trang. Hàm thường gửi đúng một lần và không gửi lại khi có mạng; câu lỗi vẫn lấy từ `extractActionError`.

## R4. `401` của API gửi yêu cầu

- **Decision**: Thêm `/auth/unlock-requests` vào `isSkippedAuthEndpoint` của `axiosClient`.
- **Rationale**: Không thêm thì `401` do sai mật khẩu bị hiểu là hết phiên: client làm mới token hoặc xóa phiên đang lưu.

## R5. Dùng chung phần gửi yêu cầu

- **Decision**: Tách phần hiển thị của `UnlockRequestPanel` (lý do, yêu cầu mới nhất, ô lời nhắn) thành `src/shared/components/LockNotice`; panel địa điểm và `BlockedAccount` cùng dùng. `NO_LOCK_REASON` chuyển sang đó, nơi cũ import lại.
- **Rationale**: Hai nơi giống nhau cả dữ liệu lẫn câu chữ. Test có sẵn của panel giữ nguyên để bảo vệ (FR-013).

## R6. Hàng đợi

- **Decision**: Tách bảng, bộ lọc, mở khóa, từ chối của `AdminUnlockRequestsPage` thành component `UnlockRequestQueue` nhận cấu hình của từng loại: khóa cache, hàm đọc, hàm từ chối, cột riêng, câu chữ, thao tác mở khóa, và ngăn xem chi tiết (chỉ địa điểm có). Trang chỉ còn tiêu đề, tab và hai cấu hình.
- **Rationale**: Hai API cùng khuôn (`UnlockRequest`, `meta`, `pendingCount`). Chép lại khoảng 200 dòng thì các xử lý khó (dữ liệu cũ, đóng hộp thoại khi người khác đã xử lý, lùi trang) phải sửa hai nơi.
- **Alternatives considered**: Trang và mục menu riêng: thêm một mục gần trùng tên.

## R7. Tab và số đang chờ

- **Decision**: `Tabs` của Ant Design với `?tab=accounts`; không có hoặc giá trị lạ là "Địa điểm". Đổi tab thì bỏ hết tham số khác. Chỉ dựng nội dung của tab đang mở, bằng cách chỉ đưa `children` cho tab đó (mặc định `Tabs` giữ lại tab đã xem, khi đó hàng đợi bị ẩn vẫn đọc theo địa chỉ chung). Số đang chờ của mỗi tab đọc riêng (`limit=1`), khóa cache dưới `unlockRequestsKey` nên được đọc lại cùng danh sách; chỉ hiện khi API trả một con số. Thẻ số ở tiêu đề trang bỏ, thay bằng số ở tab với cùng câu "N đang chờ".
- **Rationale**: Tham số `page`, `search`, `status` của loại này vô nghĩa với loại kia.

## R8. Khóa cache và làm mới

- **Decision**: Yêu cầu tài khoản nằm dưới `unlockRequestsKey` (`["admin","unlock-requests"]`): danh sách ở `[..., "accounts", params]`. Khóa, mở khóa tài khoản làm mới `["admin-users"]` và `unlockRequestsKey`.
- **Rationale**: Chuông đã làm mới theo đường dẫn trang, tức đúng tiền tố này, nên phần tài khoản được đọc lại mà không cần thêm gì.

## R9. Khóa và mở khóa tài khoản

- **Decision**: `src/modules/admin/users/api.ts` có một hàm đổi trạng thái; hook `useUserStatus` bọc bằng `useConfirmedAction`. Khóa dùng component `LockUserModal` (theo `RejectModal`); mở khóa dùng `modal.confirm` ở cả hai trang.
- **Rationale**: `modal.confirm` hiện tại không kiểm tra được ô nhập và tự gửi lại khi có mạng trở lại.
- **Hồ sơ đang mở** là bản chụp của dòng: khi thành công thì đổi trạng thái, khi lỗi thì đóng hồ sơ để không mời thao tác theo trạng thái cũ.
- **Giới hạn**: Trạng thái "ngừng hoạt động" vẫn hiện là "đang hoạt động" ở trang người dùng như trước; không thuộc phạm vi.

## R10. Dữ liệu mẫu

- **Decision**: Thêm vào `cmsMockAdapter`: đăng nhập bị từ chối khi email là của người mẫu `LOCKED`; `POST /auth/unlock-requests`; hai API quản trị; `PATCH /admin/users/:id/status`. Trạng thái mới là trường tùy chọn như `unlockRequests`. Trang người dùng đọc danh sách từ `cmsMockService`, nên khi đổi trạng thái ở chế độ mẫu thì ghi cả hai nơi; hai nơi dùng chung mã số (105 bị khóa ở cả hai).
- **Rationale**: Không phải chuyển nguồn dữ liệu của trang người dùng. `cmsMockService.ts` đang có sửa đổi chưa commit không thuộc tính năng này: không chạm vào, không commit.
