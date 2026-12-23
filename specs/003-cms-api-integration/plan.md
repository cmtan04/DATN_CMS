# Implementation Plan: Nối CMS với API mới (đợt 1)

**Branch**: `003-cms-api-integration` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/003-cms-api-integration/spec.md`

## Summary

Viết lại màn hoàn tiền theo quy trình chuyển tay của backend, thêm hai màn hỏi đáp, và sửa các bộ lọc, nhãn, biểu mẫu đang lệch hợp đồng. Dùng lại `DataToolbar`, `DataTable`, `PageHeader` và TanStack Query. Ba danh sách mới dùng chung một hook giữ tìm, lọc, sắp xếp và trang trên URL.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios, Day.js. Không thêm thư viện.

**Storage**: N/A (backend giữ dữ liệu)

**Testing**: Vitest + Testing Library; Playwright với API giả lập; Playwright với backend thật trên MySQL cục bộ, schema tạm

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối

**Project Type**: Web CMS

**Performance Goals**: Mỗi lần đổi bộ lọc gọi API một lần

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; WCAG AA; số tiền và thời gian dùng `tabular-nums`

**Scale/Scope**: 2 màn mới, 1 màn viết lại, 6 màn sửa nhỏ

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. `modules/questions` theo mẫu `modules/reviews`; route tách `/admin/questions` và `/owner/questions` |
| II. Phiên CMS | Đạt. Mọi lệnh gọi qua `axiosClient`; giao diện hiện lỗi 401, 403, 409 của backend |
| III. Độ tin cậy vận hành | Đạt. Xác nhận trước khi ghi nhận đã chuyển, trả lại, từ chối, ẩn; hiện lý do từ backend |
| IV. Hệ thiết kế | Đạt. Dùng Ant Design và token hiện có; dữ liệu máy chủ nằm trong TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Không thêm thư viện; lint, build, unit, E2E giả lập và E2E thật |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

`ui-ux-pro-max` gợi ý bảng dày dữ liệu kèm xem chi tiết (Data-Dense + Drill-Down), phông Inter. CMS đang đúng kiểu này nên giữ bảng màu và phông hiện có, không tạo token mới.

### Màn hoàn tiền

```text
Đối soát & xử lý hoàn tiền
[Tìm mã đơn, khách, địa điểm, ngân hàng...] [Trạng thái v]        [Ngày yêu cầu: Mới nhất v]
Mã đơn | Khách | Địa điểm | Số tiền hoàn (tỷ lệ) | Tài khoản nhận | Trạng thái | [Xem]
                                                             1-10 trên 42  < 1 2 3 >

Chi tiết (cửa sổ 600px)
  [Cảnh báo: người khác đang giữ | Lỗi chuyển gần nhất]   <- khi có
  Bảng thông tin: đơn, khách, thời gian, số tiền, tài khoản nhận (nút sao chép số tài khoản, số tiền chỉ khi đang chuyển tay)
  Đang chuyển tay: ô "Mã giao dịch ngân hàng" *, ô "Ghi chú"
  Chân: [Từ chối] [Yêu cầu cập nhật tài khoản]                    [Nhận chuyển tay]
        [Trả lại]                                          [Ghi nhận đã chuyển]
  Ghi nhận -> hộp xác nhận nêu số tiền, tài khoản, mã giao dịch
```

Màu trạng thái: chờ xử lý vàng; đang chuyển tự động và chuyển tay xanh dương; chuyển lỗi đỏ; chờ khách cập nhật cam; đã hoàn xanh lá; từ chối và đã hủy xám. Luôn có chữ, không dựa vào màu.

### Màn hỏi đáp

```text
Chủ cơ sở                                         Quản trị viên
Hỏi đáp                    3 câu chờ trả lời      Kiểm duyệt hỏi đáp
[Chờ trả lời | Đã trả lời | Tất cả] [Địa điểm v]  [Tìm nội dung, địa điểm...] [Hiển thị v]
┌ Khách · Địa điểm · 23/12/2026 10:15 · [Đã ẩn] ┐ Khách | Địa điểm | Câu hỏi và trả lời | Thời gian | Trạng thái | [Ẩn/Hiện lại]
│ Phòng có bếp không ạ?                         │
│ └ Trả lời: Có, bếp đủ dụng cụ.        [Sửa]   │
│ hoặc ô soạn trả lời  0/1000          [Trả lời]│
└───────────────────────────────────────────────┘
```

Màn của Chủ cơ sở là danh sách thẻ vì cần đọc trọn câu và soạn ngay tại chỗ. Màn của Quản trị viên là bảng vì cần lướt nhanh.

### Chỗ sửa nhỏ

- Đơn của Chủ cơ sở: dưới tên khách thêm dòng `0912… · email`, hoặc "Liên hệ mở lúc 14:00 24/12".
- Khách hàng: ô liên hệ "Chưa mở" có chú giải.
- Biểu mẫu địa điểm: ô chọn tiện ích không còn dòng "Tạo mới".

## Project Structure

### Documentation (this feature)

```text
specs/003-cms-api-integration/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
├── contracts/cms-ui-contract.md
└── checklists/{requirements,ux,money}.md
```

### Source Code (repository root)

```text
src/
├── app/router/AppRouter.tsx                     # 2 route mới
├── modules/
│   ├── admin/refunds/                           # api.ts, status.ts, components/RefundModal, pages/
│   ├── admin/{users,locations,categories}/      # sửa nhỏ
│   ├── auth/utils/role.ts                       # khóa route "questions"
│   ├── notifications/components/NotificationBell.tsx
│   ├── owner/{bookings,customers,locations}/    # sửa nhỏ
│   └── questions/                               # api.ts, pages/{Owner,Admin}QuestionsPage.tsx
└── shared/
    ├── constants/menuConfig.tsx
    ├── hooks/useListParams.ts                   # mới, dùng ở 3 danh sách
    ├── services/mock/{cmsMockAdapter,fixtures}.ts
    ├── types/locations.types.ts
    └── utils/apiError.ts                        # một bản extractApiError dùng chung
e2e/
├── uc10-admin-moderation.spec.ts                # sửa phần hoàn tiền
├── cms-api-integration.spec.ts                  # giả lập
├── cms-api-integration-live.spec.ts             # backend thật
└── helpers/cms-api-integration-live-backend.cjs
```

**Structure Decision**: Giữ cấu trúc module hiện có. `questions` đứng riêng như `reviews` vì hai vai trò dùng chung API và kiểu dữ liệu.

## Complexity Tracking

Không có vi phạm.
