# Implementation Plan: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

**Branch**: `004-cms-owner-payouts` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/004-cms-owner-payouts/spec.md`

## Summary

Thêm phần chuyển tiền tự động dùng chung cho hoàn tiền và chi trả (duyệt tất cả, lịch sử lệnh, kết luận, hủy), màn chi trả cho Quản trị viên, màn chi trả kèm tài khoản nhận tiền cho Chủ cơ sở. Cửa sổ hoàn tiền của đợt 1 được mở rộng, không viết lại.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios, Day.js. Không thêm thư viện.

**Storage**: N/A (backend giữ dữ liệu)

**Testing**: Vitest + Testing Library; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ, schema tạm và kênh chi giả trong bộ nhớ

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối

**Project Type**: Web CMS

**Performance Goals**: Kết quả hiện trong 15 giây (tự đọc lại mỗi 10 giây, chỉ khi có khoản đang chuyển tự động)

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; WCAG AA; số tiền và thời gian dùng `tabular-nums`; kiểm thử không bao giờ gọi payOS

**Scale/Scope**: 2 màn mới, 1 màn mở rộng, tối đa 200 khoản mỗi lượt duyệt

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. `admin/transfers`, `admin/payouts`, `owner/payouts`; route `/admin/payouts` và `/owner/payouts` tách riêng |
| II. Phiên CMS | Đạt. Mọi lệnh gọi qua `axiosClient`; lỗi 401, 403, 409, 503 do backend quyết định |
| III. Độ tin cậy vận hành | Đạt. Mọi thao tác chuyển, ghi nhận, trả lại, hủy, kết luận đều có xác nhận và hiện lý do |
| IV. Hệ thiết kế | Đạt. Ant Design và token hiện có; dữ liệu máy chủ nằm trong TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Không thêm thư viện; lint, build, unit, E2E giả lập, E2E thật |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

Giữ hướng của đợt 1 (bảng dày dữ liệu kèm cửa sổ chi tiết, bảng màu và phông hiện có). Không tạo token mới.

### Hoàn tiền (mở rộng)

```text
Đối soát & xử lý hoàn tiền        Số dư kênh chi: 12.500.000 đ   [Duyệt tất cả]
(bảng như đợt 1; dưới mã đơn thêm "#12")

Chi tiết
  [Cảnh báo ...]
  Bảng thông tin
  Ngân hàng nhận: [Chọn ngân hàng v]                 <- chỉ khi chưa xác định
  Lịch sử chuyển tự động (khi có lệnh)
    Lần 2 · Thành công · 23/12 10:15 · VCB ****3344 · Người nhận: LE KHACH · Mã lệnh RF-12-2-…
    Lần 1 · Lỗi: Sai số tài khoản
  Chân: [Từ chối] [Yêu cầu cập nhật tài khoản] [Nhận chuyển tay]      [Duyệt chuyển tự động]
```

### Duyệt tất cả (cửa sổ 720px, dùng chung)

```text
Duyệt chuyển tự động
  3 khoản · 1.250.000 đ          Số dư kênh chi 12.500.000 đ
  [Tiền được gửi ngay sau khi duyệt và không thu hồi được.]
  #12  500.000 đ  Vietcombank ****3344  LE KHACH        (bảng cuộn)
  Bỏ qua 1 khoản:  #15 Số tài khoản không hợp lệ
  Còn 20 khoản cho lượt sau                              <- khi có
                                   [Đóng] [Duyệt 3 khoản · 1.250.000 đ]
```

### Lệnh cần kết luận (nằm trong lịch sử)

```text
  [! Lệnh chưa rõ kết quả. Tra mã RF-12-1-ab12cd34 trên payOS rồi kết luận.]
  (o) Tiền đã chuyển   ( ) Tiền chưa chuyển
  Mã giao dịch *   Ghi chú *                              [Gửi kết luận]
  Lệnh đang xếp hàng:                                     [Hủy lệnh]
```

### Chi trả của Quản trị viên

```text
Chi trả chủ cơ sở                 Số dư kênh chi: …              [Duyệt tất cả]
[Trạng thái v]
Mã đơn #id | Chủ cơ sở | Nguồn tiền | Số tiền | Tài khoản nhận | Trạng thái | [Xem]

Chi tiết (600px)
  [Người khác đang giữ | Tài khoản đã đổi | Chưa khai tài khoản | Lỗi chuyển]
  Bảng thông tin (khách không đến: phản hồi của khách, "3 / 40 đơn")
  Lịch sử chuyển tự động · Lịch sử xử lý
  Chân như hoàn tiền; đang chuyển tay: ô mã giao dịch, [Trả lại] [Ghi nhận đã chuyển]
```

### Chi trả của Chủ cơ sở

```text
Chi trả
[Chờ chi 500.000 đ] [Đang chuyển 0 đ] [Đã nhận 3.200.000 đ]
┌ Tài khoản nhận tiền ────────────────────────────────┐
│ Vietcombank ****3344 · NGUYEN VAN A · đổi 20/12/2026 │ [Đổi tài khoản]
└ chưa có: "Khai tài khoản để nhận tiền"  [Khai tài khoản] ┘
[Trạng thái v]
Mã đơn | Địa điểm | Số tiền | Trạng thái | Tài khoản | Mã giao dịch | Thời gian
```

Màu trạng thái: chờ vàng, đang chuyển xanh dương, lỗi đỏ, đã chi xanh lá; luôn kèm chữ.

## Project Structure

### Documentation (this feature)

```text
specs/004-cms-owner-payouts/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/cms-ui-contract.md
└── checklists/{requirements,money,security,ux}.md
```

### Source Code (repository root)

```text
src/
├── app/router/AppRouter.tsx                 # 2 route mới
├── modules/
│   ├── admin/transfers/                     # mới: api.ts, labels.ts, components/{ApproveAll,TransferHistory,ChannelBalance}
│   ├── admin/refunds/                       # mở rộng api.ts, status.ts, RefundModal, AdminRefundsPage
│   ├── admin/payouts/                       # mới: api.ts, components/PayoutModal, pages/AdminPayoutsPage
│   ├── owner/payouts/                       # mới: api.ts, components/BankAccountModal, pages/OwnerPayoutsPage
│   ├── auth/utils/role.ts                   # khóa route "payouts"
│   └── notifications/components/NotificationBell.tsx
└── shared/
    ├── constants/menuConfig.tsx
    ├── hooks/useUnconfirmed.ts              # mới, thay cờ "refused" của đợt 1
    ├── components/DataToolbar               # ẩn ô tìm kiếm khi không khai báo hỗ trợ
    ├── services/banks.service.ts            # mới: danh sách ngân hàng
    ├── services/mock/cmsMockAdapter.ts
    └── utils/apiError.ts                    # nhận biết "không có phản hồi"
e2e/
├── cms-payouts.spec.ts                      # giả lập
├── cms-payouts-live.spec.ts                 # backend thật, kênh chi giả
├── helpers/cms-payouts-live-backend.cjs
└── routes-ui-audit.spec.ts                  # 2 route mới
```

**Structure Decision**: `admin/transfers` đứng riêng vì hoàn tiền và chi trả dùng cùng API, cùng cửa sổ duyệt và cùng lịch sử lệnh. Hai cửa sổ chi tiết tách nhau vì trường, nguồn dữ liệu và thao tác khác nhau.

## Complexity Tracking

Không có vi phạm.
