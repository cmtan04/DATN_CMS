# Data Model: Nối CMS với API mới (đợt 1)

CMS không lưu dữ liệu. Đây là các dạng đọc từ API.

## RefundRow

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id` | number | |
| `bookingCode`, `locationName` | string \| null | `null` khi đơn hoặc địa điểm đã xóa |
| `userId`, `userFullName`, `userEmail` | number, string \| null, string \| null | Tên hiển thị: tên, email, rồi "Khách #id" |
| `totalAmount`, `refundAmount`, `cancellationFee`, `refundPercentage` | number | |
| `bankName`, `accountNumber`, `accountHolder` | string | `accountNumber` rỗng: khách chưa khai |
| `reason` | string \| null | Lý do hủy |
| `status` | `PENDING` \| `PROCESSING` \| `MANUAL` \| `FAILED` \| `NEEDS_BANK_INFO` \| `COMPLETED` \| `REJECTED` \| `CANCELLED` | |
| `adminNote` | string \| null | Lý do từ chối, lý do yêu cầu cập nhật, hoặc ghi chú |
| `manualBy` | number \| null | Người đang giữ, chỉ có nghĩa khi `status = MANUAL` |
| `transferReference`, `transferError` | string \| null | |
| `cancelledAt`, `checkInAt`, `processedAt` | string \| null | |
| `createdAt`, `updatedAt` | string | `updatedAt` quyết định bản nào mới hơn (R2) |

### Đầu vào

| Field | Quy tắc |
|---|---|
| `RefundInput.transferReference` | Bắt buộc khi ghi nhận, cắt khoảng trắng, 1–100 ký tự |
| `RefundInput.adminNote` | Bắt buộc khi từ chối, tùy chọn khi ghi nhận, tối đa 500 ký tự |
| `RefundInput.bankUpdateReason` | Bắt buộc, 1–500 ký tự |

### Chuyển trạng thái

```text
PENDING, FAILED ──nhận──> MANUAL ──ghi nhận──> COMPLETED
       │                    └──trả lại──> PENDING | FAILED | NEEDS_BANK_INFO
       ├──yêu cầu cập nhật──> NEEDS_BANK_INFO ──rút──> FAILED
       │                          └──khách khai lại──> PENDING
       └──từ chối (cả NEEDS_BANK_INFO)──> REJECTED
```

## Question

| Field | Kiểu | Ghi chú |
|---|---|---|
| `id`, `locationId` | number | |
| `locationName` | string \| null | |
| `content` | string | |
| `answer`, `answeredAt` | string \| null | Có `answeredAt` là đã trả lời |
| `createdAt` | string | |
| `isHidden` | boolean | |
| `asker` | `{ fullName: string \| null, avatarUrl: string \| null }` | |

Đầu vào `QuestionInput.answer`: cắt khoảng trắng, 1–1000 ký tự. Việc chặn thông tin liên hệ do backend quyết định.

## Mở rộng kiểu đã có

- `LocationTypeResponse.isActive?`, `ServiceCatalogItem.isActive?`: boolean, thiếu thì coi là đang bật.
- Đơn của Chủ cơ sở: `contactOpensAt: string | null`.
- Bản ghi hiển thị của đơn: `contact?: string` (chuỗi đã ghép để hiện).
