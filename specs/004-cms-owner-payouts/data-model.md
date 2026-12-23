# Data Model: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

Kiểu dữ liệu phía CMS, đúng với phản hồi của backend. Ngày giờ là chuỗi ISO.

## RefundRow (thêm vào đợt 1)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `bankBin` | string \| null | `null`: chưa xác định ngân hàng, hoặc ngân hàng không nhận chuyển khoản (chọn ngân hàng nào cũng bị `400`) |
| `fingerprint` | string | Gửi nguyên văn khi duyệt |

## Transfer

`id`, `attempt`, `referenceId`, `status`, `amount`, `bankName`, `accountNumberMasked`, `accountHolder`, `gatewayId`, `bankReference`, `recipientName`, `needsResolution`, `errorMessage`, `approvedBy`, `resolvedBy`, `resolveNote`, `createdAt`, `completedAt`.

| `status` | Nhãn |
|---|---|
| `QUEUED` | Đang xếp hàng (hủy được) |
| `SENDING`, `SENT` | Đang chuyển; kết luận được khi `needsResolution` |
| `SUCCEEDED` | Thành công |
| `FAILED` | Lỗi |

## ApprovalPreview

`ids`, `fingerprint`, `count`, `totalAmount`, `balance`, `configured`, `remaining`, `items[{id, amount, bankName, accountNumberMasked, accountHolder}]`, `skipped[{id, reason}]`.

| `reason` | Nhãn |
|---|---|
| `BANK_UNKNOWN` | Chưa xác định ngân hàng, duyệt riêng để chọn |
| `BANK_UNSUPPORTED` | Ngân hàng không nhận chuyển khoản |
| `ACCOUNT_INVALID` | Số tài khoản không hợp lệ |
| `NO_BANK_ACCOUNT` | Chủ cơ sở chưa khai tài khoản |
| `NO_SHOW_REVIEW` | Khách không đến, cần xem và duyệt riêng |

## ChannelBalance

`configured`, `balance` (number \| null), `accountNumberMasked` (string \| null).

## AdminPayoutRow

`id`, `bookingCode`, `ownerId`, `ownerName`, `ownerEmail`, `source` (`CANCELLATION` \| `NO_SHOW`), `guestReplied?`, `ownerReportedNoShowCount`, `ownerFinishedCount`, `amount`, `status`, `hasBankAccount`, `bankAccountChangedAt`, `bankName`, `accountNumberMasked`, `accountHolder`, `automatic`, `fingerprint` (string \| null), `transferError`, `claimVersion`, `claimedBy`, `claimedAt`, `bankAccountChangedSinceClaim`, `transferReference`, `paidAt`, `createdAt`.

| `status` | Quản trị viên | Chủ cơ sở |
|---|---|---|
| `PENDING` | Chờ chi | Chờ chi |
| `PROCESSING` | Đang chuyển tự động / Đang chuyển tay (theo `automatic`) | Đang chuyển |
| `FAILED` | Chuyển lỗi | (backend trả `PENDING`) |
| `PAID` | Đã chi | Đã nhận |

## AdminPayoutDetail

`AdminPayoutRow` thêm `bank` (`{bankBin, bankName, accountNumber, accountHolder}` \| `null`) và `history[{action, claimVersion, adminId, adminName, at, bankName, accountNumberMasked, accountHolder, reason}]`; `action`: `CLAIM`, `RELEASE`, `CONFIRM`.

## OwnerPayout

`id`, `bookingCode`, `locationName`, `amount`, `status`, `accountNumberMasked`, `transferReference`, `paidAt`, `createdAt`. Danh sách kèm `summary {pendingAmount, processingAmount, paidAmount}`.

## BankAccount

`bankBin`, `bankName`, `accountNumberMasked`, `accountHolder`, `changedAt`; sau khi lưu có thêm `processingPayouts`. Chưa khai: `null`.

## Dữ liệu nhập

| Trường | Quy tắc |
|---|---|
| `BankAccountInput.bankBin` | Bắt buộc, chọn từ danh sách |
| `BankAccountInput.accountNumber` | `^[0-9A-Za-z]{6,19}$` sau khi bỏ khoảng trắng |
| `BankAccountInput.accountHolder` | 1–100 ký tự, viết hoa |
| `BankAccountInput.currentPassword` | Bắt buộc, không lưu |
| `ApproveInput.bankBin` | Chỉ khi `RefundRow.bankBin` là `null` |
| `ConfirmInput.transferReference` | 1–100 ký tự |
| `ReleaseInput.reason` | 1–500 ký tự |
| `ReleaseInput.notTransferred` | Phải tích |
| `ResolveInput.outcome` | `SENT` \| `NOT_SENT` |
| `ResolveInput.transferReference` | 1–100 ký tự, bắt buộc khi `SENT`, không gửi khi `NOT_SENT` |
| `ResolveInput.note` | 1–500 ký tự |
