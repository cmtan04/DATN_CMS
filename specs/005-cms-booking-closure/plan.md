# Implementation Plan: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

**Branch**: `005-cms-booking-closure` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/005-cms-booking-closure/spec.md`

## Summary

Màn đơn đặt phòng của Quản trị viên chuyển sang dữ liệu thật đầy đủ và có thêm hủy đơn, kết luận tranh chấp. Hộp khóa địa điểm có bước xem trước. Màn đặt phòng của Chủ cơ sở có thêm báo khách không đến. Cửa sổ hoàn tiền cho chuyển tay khi khách chưa khai tài khoản.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios, Day.js. Không thêm thư viện.

**Storage**: N/A (backend giữ dữ liệu)

**Testing**: Vitest + Testing Library; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ và schema tạm

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối

**Project Type**: Web CMS

**Performance Goals**: Hủy một đơn dưới 1 phút thao tác; hủy hàng loạt tối đa 200 đơn mỗi lượt

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; WCAG AA; số tiền và thời gian dùng `tabular-nums`; kiểm thử không gọi payOS, không gửi email

**Scale/Scope**: 3 màn mở rộng, 1 cửa sổ mở rộng, không có route mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. Hủy và kết luận chỉ ở `admin/bookings`; báo khách không đến chỉ ở `owner/bookings` |
| II. Phiên CMS | Đạt. Mọi lệnh gọi qua `axiosClient`; quyền do backend quyết định |
| III. Độ tin cậy vận hành | Đạt. Cả bốn thao tác có xác nhận nêu hậu quả và hiện lý do khi bị từ chối |
| IV. Hệ thiết kế | Đạt. Ant Design và token hiện có; dữ liệu máy chủ nằm trong TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Dùng lại `useListParams`, `useUnconfirmed`; bỏ phần tự viết trùng trong `useAdminBookings` |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

Giữ bảng màu, phông và bố cục hiện có. Không tạo token mới.

### Đơn đặt phòng (Quản trị viên)

```text
Quản lý đặt phòng                                  [! 3 đơn tranh chấp chờ kết luận]
[Tìm mã đơn, khách, chủ cơ sở] [Trạng thái v] [Bước khách không đến v] [Sắp xếp v]
Mã đơn / Địa điểm | Khách | Chủ cơ sở | Tổng tiền / Cọc | Ngày đặt | Trạng thái | [Xem]
                                                          [Không đến]
                                                          Tranh chấp

Chi tiết (520px)
  Bảng thông tin (FR-001)
  Khách không đến: Chủ cơ sở báo lúc 23/12 12:30 · Đã báo 3 / 40 đơn đã kết thúc
  Lời khách: "Tôi đến lúc 14:00, lễ tân nói hết phòng"
  Chân: [Hủy đơn]                                    [Kết luận tranh chấp]
```

### Hộp hủy đơn

```text
Hủy đơn SHB-…
  [Khách được hoàn 100% cọc: 300.000 đ. Chủ cơ sở không được chia. Không hoàn tác được.]
  [Đơn đang ghi nhận khách đã nhận phòng.]            <- chỉ khi đã nhận phòng
  (chưa cọc: "Chưa ghi nhận tiền cọc. Nếu tiền đến sau, khách được hoàn 100%.")
  Lý do * (gửi cho khách và Chủ cơ sở)   0 / 500
                                        [Quay lại] [Hủy đơn và hoàn cọc]   (chưa cọc: [Hủy đơn])
```

### Hộp kết luận

```text
Kết luận tranh chấp SHB-…
  ( ) Khách đã đến ở       Đơn hoàn tất. Không hoàn cọc cho khách, không chia cọc cho Chủ cơ sở.
  ( ) Khách không đến      Khoản chi 150.000 đ chờ duyệt cho Chủ cơ sở. Khách không được hoàn.
  Ghi chú * (gửi cho cả hai bên)          0 / 500
  Cơ sở không đón khách? Hủy đơn để hoàn 100% cọc.
                                        [Quay lại] [Gửi kết luận]
```

### Hộp khóa địa điểm (thay hộp hiện có)

```text
Khóa địa điểm vi phạm                 | đã khóa: "Hủy đơn sắp tới"
  Nhà Đang Mở
  4 đơn sắp tới · 3 đơn đã trả cọc · Tổng cọc 1.200.000 đ
  Gồm cả đơn đã tới giờ nhưng chưa ghi nhận nhận phòng; đơn đã nhận phòng không bị ảnh hưởng
  ( ) Hủy hết và hoàn 100% cọc     ( ) Giữ các đơn này          <- chỉ khi có đơn, không chọn sẵn
  Lý do * (gửi cho Chủ cơ sở; và cho khách khi hủy đơn)
                                        [Quay lại] [Khóa địa điểm]
  Kết quả: Đã hủy 3 đơn · 1 đơn lỗi · Còn 1 đơn    [Đóng] [Hủy tiếp 1 đơn]
```

### Đặt phòng (Chủ cơ sở)

Nút "Báo khách không đến" thay nút Check-in ở đơn còn báo được. Dưới nhãn "Không đến" có dòng bước xử lý. Chi tiết có thêm "Quản trị viên đã hủy" kèm lý do.

Màu: khách không đến giữ `volcano`; tranh chấp `orange`; chờ khách `gold`; đã chốt màu mặc định; luôn kèm chữ.

## Project Structure

### Documentation (this feature)

```text
specs/005-cms-booking-closure/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/cms-ui-contract.md
└── checklists/{requirements,money,security,ux}.md
```

### Source Code (repository root)

```text
src/
├── modules/
│   ├── admin/bookings/
│   │   ├── api.ts, status.ts                 # mới
│   │   ├── components/{BookingDrawer,CancelBookingModal,DecisionModal}
│   │   ├── pages/AdminBookingsPage           # viết lại bằng useListParams
│   │   └── config/, hooks/                   # xóa
│   ├── admin/locations/
│   │   ├── api/location.api.ts               # upcoming, cancelBookings
│   │   ├── components/LockLocationModal      # mới
│   │   ├── hooks/useAdminLocations.ts, useAdminLocationQueries.ts
│   │   └── pages/AdminLocationsPage
│   ├── admin/refunds/{status.ts,components/RefundModal}
│   ├── owner/bookings/{hooks,config,pages}
│   └── notifications/components/NotificationBell.tsx
└── shared/
    ├── components/LocationDetailDrawer       # nhãn nút và nút phụ do trang truyền vào
    ├── hooks/useConfirmedAction.ts           # mới
    ├── utils/{apiError,noShow}.ts            # câu báo chưa rõ kết quả; nhãn bước xử lý
    └── services/mock/cmsMockAdapter.ts
e2e/
├── cms-booking-closure.spec.ts               # giả lập
├── cms-booking-closure-live.spec.ts          # backend thật
├── helpers/cms-booking-closure-live-backend.cjs
└── uc08-reports.spec.ts, uc10-admin-moderation.spec.ts   # khớp giao diện mới
```

**Structure Decision**: `admin/bookings` theo mẫu `admin/refunds` (api, status, components, pages). Nhãn bước xử lý nằm ở `shared/utils` vì cả hai vai trò dùng.

## Complexity Tracking

Không có vi phạm.
