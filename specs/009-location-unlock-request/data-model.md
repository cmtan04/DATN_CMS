# Data Model: Yêu cầu mở khóa (CMS)

Hợp đồng API: `be-datn` [018 location-unlock-api.md](https://github.com/cmtan04/DATN_BE/blob/develop/specs/018-location-unlock-request/contracts/location-unlock-api.md).

- **UnlockRequest**: `id`, `message`, `status` (`PENDING` | `APPROVED` | `REJECTED`), `rejectReason`, `createdAt`, `decidedAt`.
- **ManagedLocationDetail** (`GET /owner/location/:id`, `GET /admin/locations/:id`): `LocationListItem` không có `thumbnailMedia`, thêm `media[]`, `services[]` có `serviceId`, `lockReason`, `lockedAt`, `unlockRequest`.
- **AdminUnlockRequest**: `UnlockRequest` thêm `location` {`id`, `name`, `isLocked`, `lockReason`, `lockedAt`} và `owner` {`id`, `fullName`, `email`, `phoneNumber`}. Danh sách có thêm `pendingCount`.
- **Form**: `serviceConfig[id]` thêm `isActive`. `images` giữ tên cũ nhưng chứa cả video.

## Phần yêu cầu của chủ cơ sở

| `unlockRequest` | Hiện | Gửi được |
|---|---|---|
| `null` | Lý do khóa, ô lời nhắn | Có |
| `PENDING` | Thêm lời nhắn, thời điểm, "Đang chờ" | Không |
| `REJECTED` | Thêm lời nhắn, lý do từ chối | Có |

`isLocked: false` sau khi đọc lại: bỏ lý do khóa và ô lời nhắn, chỉ còn một dòng báo địa điểm đã được mở khóa.
