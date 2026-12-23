# Implementation Plan: Chọn kỳ cho trang tổng quan Admin (CMS)

**Branch**: `007-admin-dashboard-period` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/007-admin-dashboard-period/spec.md`

## Summary

Trang tổng quan Admin dùng lại `useReportFilter` và `ReportPeriodPicker` của spec 006, gửi kỳ cho `GET /admin/dashboard`, ghi nhãn các số không theo kỳ và cộng khoản chi trả vào hàng đợi.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios, Day.js. Không thêm thư viện.

**Storage**: N/A

**Testing**: Vitest; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ và schema tạm

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối; không tràn ở 375px

**Project Type**: Web CMS

**Performance Goals**: Mỗi lần đổi kỳ gọi đúng một lần API tổng quan

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; không đụng `cmsMockService.ts` (người dùng đang sửa dở)

**Scale/Scope**: 1 trang; không có component, hook hay route mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. Chỉ sửa `admin/dashboard`, phần chung lấy từ `src/shared` |
| II. Phiên CMS | Đạt. Gọi qua `axiosClient` |
| III. Độ tin cậy vận hành | Không liên quan |
| IV. Hệ thiết kế | Đạt. Dùng lại `ReportPeriodPicker`, `KpiMetricCard` |
| V. Kiểm chứng và tối giản | Đạt. Không thêm lớp trừu tượng |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

Giữ màu, phông, bố cục hiện có.

```text
Dashboard Quản trị
[01/12/2026 → 23/12/2026 (lịch)]
| Tổng doanh thu | Người dùng              | Địa điểm           | Hàng đợi chờ duyệt                 |
| 100.000 ₫      | 12                      | 5                  | 6                                  |
| 1 đơn trong kỳ | 3 chủ cơ sở · đến nay   | Đến nay            | 1 hồ sơ · 2 hoàn tiền · 3 chi trả  |
Biểu đồ và phân bổ trạng thái: theo kỳ
Đơn đặt gần đây (mọi kỳ)
```

- Tiêu đề "Hoạt động hệ thống gần đây" đổi thành "Đơn đặt gần đây (mọi kỳ)", vì danh sách chỉ gồm đơn.
- "Hàng đợi chờ duyệt" tự nói là việc đang chờ, không cần thêm "đến nay".

## Project Structure

### Documentation (this feature)

```text
specs/007-admin-dashboard-period/
├── spec.md  plan.md  research.md  quickstart.md  tasks.md
└── checklists/requirements.md
```

Không có `data-model.md`: kỳ dùng đúng định nghĩa ở `specs/006-report-period-filter/data-model.md`.

### Source Code (repository root)

```text
src/modules/admin/dashboard/
├── api/dashboardApi.ts                    # nhận kỳ, nhãn, chi trả
├── hooks/useAdminDashboard.ts             # khóa truy vấn có kỳ
├── pages/AdminDashboardPage/index.tsx     # gắn ô kỳ
└── components/DashboardSummary/index.tsx  # tiêu đề danh sách
e2e/
├── uc08-reports.spec.ts                   # thêm ca tổng quan
├── uc08-reports-live.spec.ts              # so với trang báo cáo
└── uc09-admin-users-owners.spec.ts, uc10-admin-moderation.spec.ts   # mẫu chặn và dữ liệu giả
docs/{task.md,usecase-audit.md}
```

**Structure Decision**: Sửa tại chỗ; không gộp với trang tổng quan của Chủ cơ sở.

## Complexity Tracking

Không có vi phạm.
