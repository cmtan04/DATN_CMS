# Implementation Plan: Lọc thống kê Admin theo loại hình, tỉnh và số tài khoản mới (CMS)

**Branch**: `008-admin-report-filters` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/008-admin-report-filters/spec.md`

## Summary

`useReportFilter` đọc thêm `locationTypeId` và `province` từ địa chỉ. Một component `AdminReportFilter` gồm ô kỳ có sẵn và hai ô chọn, dùng cho cả hai trang Admin. Trang tổng quan thêm hai ô số và một dòng ghi chú khi lọc.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios. Không thêm thư viện.

**Storage**: N/A

**Testing**: Vitest; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ và schema tạm

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối; không tràn ở 375px

**Project Type**: Web CMS

**Performance Goals**: Mỗi lần đổi bộ lọc gọi đúng một lần API số liệu

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; không đụng `cmsMockService.ts` (người dùng đang sửa dở)

**Scale/Scope**: 2 trang, 1 component mới; không có route mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. Component mới ở `admin/reports`; `admin/dashboard` dùng lại, như trang Chủ cơ sở dùng `owner/locations` |
| II. Phiên CMS | Đạt. Gọi qua `axiosClient` |
| III. Độ tin cậy vận hành | Không liên quan |
| IV. Hệ thiết kế | Đạt. `Select` của Ant Design, `ReportPeriodPicker`, `KpiMetricCard`; danh sách lấy bằng TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Dùng lại hook loại hình; không thêm lớp trừu tượng |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

Giữ màu, phông, bố cục hiện có; ô chọn giống ô "Địa điểm" ở báo cáo của Chủ cơ sở.

```text
Dashboard Quản trị
[01/12/2026 → 23/12/2026 (lịch)] [Tất cả loại hình ▾] [Tất cả tỉnh ▾]
Số tài khoản và hàng đợi là của toàn hệ thống, không theo loại hình hay tỉnh.   (chỉ khi đang lọc)
| Tổng doanh thu        | Khách mới  | Chủ cơ sở mới      |
| 120.000 ₫             | 4          | 1                  |
| 2 đơn đặt trong kỳ    | Trong kỳ   | Trong kỳ           |
| Người dùng            | Địa điểm   | Hàng đợi chờ duyệt |
| 25                    | 2          | 6                  |
| 5 chủ cơ sở · đến nay | Đến nay    | 1 hồ sơ · 2 hoàn tiền · 3 chi trả |
```

- Màn rộng 3 ô mỗi hàng, máy tính bảng 2, điện thoại 1. Dưới 768px ô chọn rộng hết hàng.
- Hai ô chọn gõ để tìm được, có nhãn cho trình đọc màn hình, chọn lại "Tất cả" bằng bàn phím được.

## Project Structure

### Documentation (this feature)

```text
specs/008-admin-report-filters/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
└── checklists/requirements.md
```

Không có `contracts/`: dùng hợp đồng của `be-datn`, `specs/017-admin-report-filters/contracts/admin-report-filters-api.md`.

### Source Code (repository root)

```text
src/shared/hooks/useReportFilter.ts, useReportFilter.test.tsx   # thêm loại hình, tỉnh
src/shared/services/mock/cmsMockAdapter.ts                      # danh sách tỉnh cho dữ liệu mẫu
src/modules/admin/reports/
├── api/reportsApi.ts                       # nhận bộ lọc; getProvinces
├── hooks/useAdminReports.ts                # khóa có bộ lọc; useReportProvinces
├── components/AdminReportFilter/           # MỚI: ô kỳ, loại hình, tỉnh
└── pages/AdminReportsPage/index.tsx
src/modules/admin/dashboard/
├── api/dashboardApi.ts                     # nhận bộ lọc, hai ô số
├── hooks/useAdminDashboard.ts
├── components/DashboardSummary/index.tsx   # lưới 3 cột khi có 6 ô
└── pages/AdminDashboardPage/index.tsx      # bộ lọc, dòng ghi chú
src/modules/owner/reports/pages/OwnerReportsPage/index.tsx      # chỉ gửi kỳ và địa điểm
e2e/uc08-reports.spec.ts, uc08-reports-live.spec.ts, helpers/uc08-live-backend.cjs
e2e/uc09-admin-users-owners.spec.ts, uc10-admin-moderation.spec.ts   # thêm hai số vào dữ liệu giả
docs/{task.md,usecase-audit.md}
```

**Structure Decision**: Một component chung cho hai trang Admin, vì hai trang phải có cùng bộ lọc. Không gộp với trang Chủ cơ sở.

## Complexity Tracking

Không có vi phạm.
