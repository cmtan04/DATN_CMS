# Data Model: 012-account-unlock-request

Chỉ là dữ liệu trên giao diện; nguồn là API ở [contract backend](../../../be-datn/specs/023-account-unlock-request/contracts/account-unlock-api.md) (repo `be-datn`).

## `UnlockRequest` (đã có, `src/shared/types/locations.types.ts`)

`id`, `message`, `status`, `rejectReason`, `createdAt`, `decidedAt`. Dùng lại nguyên.

## `AccountLock`

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `reason` | `string \| null` | `null`: hiện "Không có lý do được lưu" |
| `lockedAt` | `string \| null` | `null`: không nêu thời điểm |
| `unlockRequest` | `UnlockRequest \| null` | `PENDING`: không có ô gửi; `REJECTED`: hiện lý do từ chối và ô gửi; còn lại: ô gửi |

## `BlockedAccount` state

`credentials` (`LoginRequest`: email đã cắt, mật khẩu, `rememberMe`) và `lock`. Có khi và chỉ khi lần đăng nhập gần nhất trả `lock`. Bỏ khi đăng nhập được, khi chọn tài khoản khác, khi bị từ chối vì lý do khác, hoặc khi rời trang.

## `AskUnlockInput`

`email`, `password`, `message` (bắt buộc, cắt khoảng trắng, tối đa 1000).

## `AccountUnlockRequest` = `UnlockRequest` +

`user`: `id`, `fullName | null`, `email`, `phoneNumber | null`, `userRole`, `status` (2 là bị khóa), `lockReason | null`, `lockedAt | null`.

## `UserStatusInput`

`isLocked`, gửi đi thành `status`: 2 khóa, 0 mở khóa. `reason`: bắt buộc khi khóa, cắt khoảng trắng, tối đa 500; không gửi khi mở khóa.
