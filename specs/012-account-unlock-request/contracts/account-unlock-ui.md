# UI Contract: 012-account-unlock-request

## Lời gọi

| Khi | Lời gọi |
|---|---|
| Đăng nhập, "Kiểm tra lại" | `POST /auth/sign-in` như hiện nay; đọc thêm `code`, `lock` trong lỗi `401` |
| Gửi yêu cầu | `POST /auth/unlock-requests` `{ email, password, message }` → `UnlockRequest` |
| Danh sách | `GET /admin/account-unlock-requests` `{ page, limit ≤ 50, status?, search? }` |
| Số đang chờ | Cùng API danh sách của mỗi loại với `{ page: 1, limit: 1 }`, đọc `pendingCount` |
| Từ chối | `PATCH /admin/account-unlock-requests/:id/reject` `{ reason }` |
| Khóa | `PATCH /admin/users/:id/status` `{ status: 2, reason }` |
| Mở khóa | `PATCH /admin/users/:id/status` `{ status: 0 }` |

## Địa chỉ

`/admin/unlock-requests` (địa điểm), `/admin/unlock-requests?tab=accounts` (tài khoản). Thông báo `ACCOUNT_UNLOCK_REQUESTED` → địa chỉ thứ hai, nhãn "Yêu cầu mở khóa tài khoản".

## Câu chữ chính

| Nơi | Câu |
|---|---|
| Đăng nhập, tiêu đề | "Tài khoản bị khóa từ DD/MM/YYYY HH:mm" hoặc "Tài khoản đang bị khóa" |
| Đăng nhập, nút | "Gửi yêu cầu mở khóa", "Kiểm tra lại", "Dùng tài khoản khác" |
| Đăng nhập, ghi chú | "Kết quả được gửi qua email và hiện ở đây khi bạn đăng nhập lại." |
| Hộp thoại khóa | Nhãn "Lý do", ghi chú "Người này thấy lý do khi đăng nhập.", lỗi "Vui lòng nhập lý do." |
| Xác nhận mở khóa ở hàng đợi | Tên hoặc email, "chấp nhận yêu cầu", người đó đăng nhập lại được và nhận email |
| Từ chối | "Gửi cho người này qua email. Tài khoản vẫn bị khóa, họ có thể gửi lại." |
| Tab | "Địa điểm", "Tài khoản", kèm "N đang chờ" |
