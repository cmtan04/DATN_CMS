# Contract: Gỡ vai trò chủ phòng

## API dùng

Nguồn: `be-datn/specs/021-revoke-owner-role/contracts/owner-revocation-api.md`. Mọi lời gọi qua `axiosClient`.

| Lời gọi | Khi nào | Phản hồi |
|---|---|---|
| `GET /admin/owners/:userId/revocation` | Mở hộp thoại, "Kiểm tra lại", "Thử lại", sau mọi lần xác nhận (sau khi thành công có thể có thêm một lần đọc thừa, kết quả bị bỏ qua) | `OwnerRevocationPreview`; `400` không phải Chủ cơ sở; `404` không có tài khoản |
| `POST /admin/owners/:userId/revoke` với `{ "reason": string }` | Xác nhận | `200` `RevokeOwnerResult`; `400`, `404`, `409` có `message` tiếng Việt |

## Nội dung hiển thị

| Chỗ | Nguyên văn |
|---|---|
| Nút ở dòng (nhãn) và ở hồ sơ | Gỡ vai trò |
| Tiêu đề hộp thoại | Gỡ vai trò chủ phòng |
| Hệ quả | Người này trở lại là khách hàng và bị đăng xuất khỏi mọi thiết bị. Muốn làm chủ phòng lại, họ phải gửi hồ sơ mới. |
| Địa điểm, khi khác 0 | {n} địa điểm đang bật sẽ bị ẩn. |
| Địa điểm, khi bằng 0 | Không có địa điểm nào đang bật. |
| Còn nợ, không chặn | Còn nợ {n} khoản, tổng {tiền}, vì chưa có tài khoản nhận tiền. Gỡ vai trò không xóa khoản nợ này. |
| Bị chặn, tiêu đề | Chưa thể gỡ vai trò |
| Bị chặn, từng loại | {n} đơn chưa kết thúc · {n} khoản chi trả đang chuyển ({tiền}) · {n} khoản chi trả chưa trả ({tiền}) |
| Liên kết | Xem đơn; Xem chi trả |
| Ô nhập | Lý do; ghi chú "Gửi cho người này."; lỗi "Vui lòng nhập lý do." |
| Nút | Gỡ vai trò; Kiểm tra lại (khi bị chặn); Thử lại (khi lỗi đọc); Quay lại |
| Lỗi đọc dự phòng | Không đọc được thông tin trước khi gỡ. |
| Lỗi gửi dự phòng | Không gỡ được vai trò. |
| Thành công, có địa điểm bị ẩn | Đã gỡ vai trò chủ phòng. Đã ẩn {n} địa điểm. |
| Thành công, không có | Đã gỡ vai trò chủ phòng. |
