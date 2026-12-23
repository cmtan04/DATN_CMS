# Implementation Plan: Chọn kỳ và địa điểm cho báo cáo (CMS)

**Branch**: `006-report-period-filter` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/006-report-period-filter/spec.md`

## Summary

Hai trang báo cáo có thêm ô chọn kỳ; trang của Chủ cơ sở có thêm ô chọn địa điểm. Bộ lọc nằm trên địa chỉ trang và được gửi cho cả API xem lẫn API xuất CSV. Backend đã hỗ trợ sẵn.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios, Day.js. Không thêm thư viện.

**Storage**: N/A

**Testing**: Vitest + Testing Library; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ và schema tạm

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối; không tràn ở 375px

**Project Type**: Web CMS

**Performance Goals**: Mỗi lần đổi bộ lọc gọi đúng một lần API báo cáo

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; không đụng `cmsMockService.ts` (người dùng đang sửa dở)

**Scale/Scope**: 2 trang, 1 hook và 1 component dùng chung, không có route mới

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. Phần chung ở `src/shared`; ô địa điểm chỉ ở `owner/reports` |
| II. Phiên CMS | Đạt. Gọi qua `axiosClient`; backend giới hạn dữ liệu theo chủ |
| III. Độ tin cậy vận hành | Không liên quan |
| IV. Hệ thiết kế | Đạt. `RangePicker`, `Select` của Ant Design; dữ liệu máy chủ trong TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Lựa chọn nhanh và giới hạn ngày dùng tính năng có sẵn của `RangePicker` |

Kiểm lại sau thiết kế: không vi phạm.

## UI Design

Giữ màu, phông, bố cục hiện có. Không tạo token mới.

```text
Xem báo cáo                                                    [Xuất báo cáo CSV]
[01/12/2026 → 23/12/2026 (lịch)]   [Tất cả địa điểm v]   <- ô địa điểm: chỉ Chủ cơ sở
   Tuần này | (hai tháng lịch, bắt đầu từ T2)
   Tháng này
   Tháng trước
   Quý này
   Năm nay
Chỉ số · Biểu đồ · Bảng (như hiện nay)
```

- Ô kỳ không xóa trống được; về mặc định bằng "Tháng này". Ô địa điểm gõ để tìm, xóa được.
- Màn hẹp: hai ô xuống dòng, rộng 100%.

## Project Structure

### Documentation (this feature)

```text
specs/006-report-period-filter/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md  tasks.md
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── shared/
│   ├── hooks/useReportFilter.ts (+ test)                    # mới: đọc, kiểm, ghi bộ lọc trên địa chỉ
│   └── components/ReportPeriodPicker/{index.tsx,styles.scss} (+ test)   # mới
└── modules/
    ├── admin/reports/{api/reportsApi.ts,hooks/useAdminReports.ts,pages/AdminReportsPage}
    └── owner/reports/{api/reportsApi.ts,hooks/useOwnerReports.ts,pages/OwnerReportsPage} (+ test)
e2e/
├── uc08-reports.spec.ts                       # thêm ca bộ lọc
├── uc08-reports-live.spec.ts                  # mới
└── helpers/uc08-live-backend.cjs              # mới: đơn ở hai kỳ, hai địa điểm, hai chủ
docs/{task.md,usecase-audit.md}
```

**Structure Decision**: Phần chung ở `src/shared` vì hai vai trò dùng cùng quy tắc kỳ. Không gộp hai `ReportsDashboard` đang gần giống nhau: ngoài phạm vi.

## Complexity Tracking

Không có vi phạm.
