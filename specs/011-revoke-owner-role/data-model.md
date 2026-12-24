# Data Model: Gỡ vai trò chủ phòng trên Web CMS

Không có bảng mới. Kiểu dữ liệu ở `src/modules/admin/owners/types/owner.types.ts`.

## OwnerRevocationPreview (chỉ đọc)

| Trường | Kiểu | Ý nghĩa |
|---|---|---|
| `canRevoke` | boolean | `false` thì bị chặn; không tự tính lại ở giao diện |
| `openBookings` | number | Đơn chưa kết thúc; chặn khi khác 0 |
| `processingPayouts` | `{ count, amount }` | Khoản đang chuyển; chặn khi khác 0 |
| `payablePayouts` | `{ count, amount }` | Khoản chưa trả, đã có tài khoản nhận tiền; chặn khi khác 0 |
| `payoutsWithoutAccount` | `{ count, amount }` | Còn nợ, chưa có tài khoản nhận tiền; không chặn |
| `activeLocations` | number | Địa điểm đang bật sẽ bị ẩn |

`amount` tính bằng VND.

## RevokeOwnerInput

| Trường | Kiểu | Ràng buộc |
|---|---|---|
| `reason` | string | Bắt buộc, bỏ khoảng trắng hai đầu, 1–500 ký tự |

## RevokeOwnerResult

`{ id: number, userRole: 2, hiddenLocations: number }`

## OwnerLocationRecord (thêm trường)

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `canRevoke` | boolean | `userRole` là 1 và `ownerRequestStatus` là 2 |
| `fullName` | string, có thể thiếu | Họ tên đã bỏ khoảng trắng; dùng cho liên kết tới đơn |

## Trạng thái hộp thoại

```text
đang đọc ──ok, canRevoke──▶ nhập lý do ──xác nhận──▶ đang gửi ──200──▶ đóng
   │  ▲                         ▲                       │
   │  └──── Kiểm tra lại ── bị chặn ◀──canRevoke=false──┤ lỗi: báo rồi đọc lại
   └──lỗi──▶ lỗi đọc ── Thử lại ──▶ đang đọc ◀──────────┘
```
