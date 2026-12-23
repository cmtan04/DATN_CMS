# UI Contract: Nối CMS với API mới (đợt 1)

Hợp đồng API gốc nằm ở `be-datn`: `specs/012-auto-refund-payout/contracts/auto-transfer-api.md`, `specs/014-cms-ui-gaps/contracts/`, `specs/015-host-qa/contracts/host-qa-api.md`. Tệp này ghi phần CMS dùng.

## Route

| Route | Vai trò | Tham số URL |
|---|---|---|
| `/admin/refunds` | admin | `search`, `status`, `sortBy=date\|amount`, `sortOrder`, `page`, `limit` |
| `/admin/questions` | admin | `search`, `isHidden=true\|false`, `page`, `limit` |
| `/owner/questions` | owner | `answered=true\|false\|all` (thiếu là `false`), `locationId`, `page`, `limit` |

Sai vai trò thì xử lý như các route hiện có.

## Lệnh gọi

| Thao tác | Lệnh gọi | Lỗi cần hiện |
|---|---|---|
| Danh sách hoàn tiền | `GET /admin/refunds` | Tải lỗi + thử lại |
| Nhận chuyển tay | `POST /admin/refunds/:id/manual-claim` → toàn bộ yêu cầu; thay số tiền, tài khoản, trạng thái đang hiện | 409 |
| Trả lại | `POST /admin/refunds/:id/manual-release` `{ notTransferred: true }` | 403, 409 |
| Ghi nhận đã chuyển | `PATCH /admin/refunds/:id` `{ status: 'COMPLETED', transferReference, adminNote? }` | 400, 403, 409 |
| Từ chối | `PATCH /admin/refunds/:id` `{ status: 'REJECTED', adminNote }` | 400, 409 |
| Yêu cầu cập nhật tài khoản | `POST /admin/refunds/:id/request-bank-update` `{ reason }` | 400, 409 |
| Rút yêu cầu | `POST /admin/refunds/:id/cancel-bank-update` | 409 |
| Câu hỏi của Chủ cơ sở | `GET /owner/questions` → thêm `unansweredCount` | Tải lỗi + thử lại |
| Trả lời, sửa | `PATCH /owner/questions/:id/answer` `{ answer }` | 400, 403, 409 |
| Câu hỏi của Quản trị viên | `GET /admin/location-questions` | Tải lỗi + thử lại |
| Ẩn, hiện lại | `PATCH /admin/location-questions/:id/visibility` `{ isHidden }` | 404 |
| Địa điểm | `GET /admin/locations`, `GET /owner/location` với `status=active\|hidden\|locked` | — |
| Người dùng | `GET /admin/users` với `sortOrder` | — |

`limit` tối đa 50 ở hai màn hỏi đáp, 100 ở các màn khác.

`answered=all` chỉ có trên URL của CMS; khi gọi API thì bỏ tham số `answered`.

## Thông báo

| Loại | Nhãn | Chọn thì mở |
|---|---|---|
| `QUESTION_CREATED` | Câu hỏi mới | `/owner/questions` khi là Chủ cơ sở |
| `OWNER_APPLICATION_SUBMITTED` | (đã có) | `/admin/owners` |
