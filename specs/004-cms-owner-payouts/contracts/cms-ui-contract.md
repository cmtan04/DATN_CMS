# UI Contract: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

## Route

| Route | Vai trò | Tham số URL |
|---|---|---|
| `/admin/refunds` | Quản trị viên | như đợt 1 |
| `/admin/payouts` | Quản trị viên | `page`, `limit`, `status` |
| `/owner/payouts` | Chủ cơ sở | `page`, `limit`, `status` (`PENDING`, `PROCESSING`, `PAID`) |

`limit` tối đa 100. Chủ cơ sở gửi `status=FAILED` sẽ bị backend trả `400`, nên giá trị lạ trên URL bị bỏ qua.

## API được gọi

| Thao tác | Lệnh gọi | Sau khi xong |
|---|---|---|
| Số dư kênh chi | `GET /admin/transfers/balance` | |
| Xem trước | `GET /admin/{refunds\|payouts}/approval-preview` | |
| Duyệt tất cả | `POST /admin/{refunds\|payouts}/approve-all` `{ids, fingerprint}` | Đóng, tải lại danh sách và số dư |
| Duyệt một khoản | `POST /admin/{refunds\|payouts}/:id/approve` `{fingerprint, bankBin?}` | Đóng, tải lại danh sách và số dư |
| Lịch sử lệnh | `GET /admin/{refunds\|payouts}/:id/transfers` | |
| Kết luận | `POST /admin/transfers/:id/resolve` | Tải lại lịch sử, danh sách, chi tiết |
| Hủy lệnh | `POST /admin/transfers/:id/cancel` | Như trên |
| Khoản chi | `GET /admin/payouts`, `GET /admin/payouts/:id` | |
| Chuyển tay | `POST /admin/payouts/:id/{claim\|confirm\|release}` | Nhận chuyển tay: ghi phản hồi vào chi tiết. Ghi nhận và trả lại: dữ liệu đọc trước đó bị coi là cũ. Cả ba đọc lại chi tiết và danh sách |
| Chủ cơ sở | `GET /owner/payouts`, `GET\|PUT /owner/bank-account`, `GET /banks` | |

## Lỗi

| Mã | Hiển thị |
|---|---|
| Không có phản hồi; mọi `5xx` trừ `503` có lý do của backend | Chưa rõ kết quả; tải lại trạng thái; không mời chuyển tiền tới khi đọc lại được |
| `400`, `403`, `409`, `429`, `503` | Lý do từ backend; giữ nội dung đang nhập (trừ mật khẩu); tải lại dữ liệu |

## Khả dụng của nút

| Nút | Điều kiện hiện | Điều kiện khóa |
|---|---|---|
| Duyệt chuyển tự động | Khoản chờ hoặc lỗi, có tài khoản | Kênh chi chưa cấu hình hoặc chưa đọc được; chưa chọn ngân hàng; chưa rõ trạng thái; đang gửi |
| Nhận chuyển tay | Khoản chờ hoặc lỗi, có tài khoản | Chưa rõ trạng thái; đang gửi; chưa đọc được lịch sử lệnh; có lệnh lỗi mà chưa tích đã kiểm tra trên payOS |
| Ghi nhận đã chuyển | Đang chuyển tay | Đang gửi; hoặc người khác giữ (chi trả) |
| Trả lại | Đang chuyển tay | Chưa tích xác nhận (tiếp quản: đã đối chiếu sao kê); chưa rõ trạng thái; đang gửi; hoặc người khác giữ (chi trả) |
| Hủy lệnh | Lệnh `QUEUED` | Đang gửi |
| Gửi kết luận | `needsResolution` | Đang gửi |

## Thông báo

| Loại | Vai trò | Mở |
|---|---|---|
| `TRANSFER_ALERT` | Quản trị viên | `/admin/payouts` khi nội dung có "chi cho chủ cơ sở", còn lại `/admin/refunds` |
| `BANK_ACCOUNT_CHANGED` | Quản trị viên | `/admin/payouts` |
| `REFUND_REQUESTED` | Quản trị viên | `/admin/refunds` |
| `OWNER_PAYOUT`, `BANK_ACCOUNT_CHANGED` | Chủ cơ sở | `/owner/payouts` |
