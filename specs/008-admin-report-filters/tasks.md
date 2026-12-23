# Tasks: Lọc thống kê Admin theo loại hình, tỉnh và số tài khoản mới (CMS)

**Input**: Design documents from `/specs/008-admin-report-filters/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [X] T001 Chạy lint, build, unit và E2E giả lập `uc08`, `uc09`, `uc10`, `smoke`, `routes-ui-audit` để lấy mốc

## Phase 2: Foundational

- [X] T002 Thêm ca hỏng vào `src/shared/hooks/useReportFilter.test.tsx` rồi đọc `ReportFilter.locationTypeId`, `ReportFilter.province` trong `src/shared/hooks/useReportFilter.ts` theo `data-model.md`; `src/modules/owner/reports/pages/OwnerReportsPage/index.tsx` chỉ gửi kỳ và địa điểm (FR-002, FR-007, R4, R5)

## Phase 3: User Story 1 - Lọc theo loại hình và tỉnh (P1) 🎯 MVP

**Goal**: Hai trang Admin và tệp CSV theo cùng bộ lọc.

**Independent Test**: Chọn loại hình và tỉnh; số ở hai trang và tệp đổi theo, tải lại vẫn giữ.

- [X] T003 [US1] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: tham số gửi đi ở cả hai trang và CSV, tải lại, bỏ lọc, giá trị sai, giá trị ngoài danh sách, không khớp địa điểm nào, không tải được danh sách, không hiện số của bộ lọc cũ
- [X] T004 [US1] Thêm `getProvinces` vào `src/modules/admin/reports/api/reportsApi.ts`, `useReportProvinces` vào `src/modules/admin/reports/hooks/useAdminReports.ts` và danh sách tỉnh mẫu vào `src/shared/services/mock/cmsMockAdapter.ts` (FR-004, R3, R7)
- [X] T005 [US1] Tạo `src/modules/admin/reports/components/AdminReportFilter/{index.tsx,styles.scss}` (FR-001, R2, R6)
- [X] T006 [US1] Gắn bộ lọc vào `AdminReportsPage` và `AdminDashboardPage`; truyền bộ lọc qua hook và api của `src/modules/admin/{reports,dashboard}` (FR-001, FR-003)

## Phase 4: User Story 2 và 3 - Tài khoản mới và ghi chú (P1, P2)

**Goal**: Thấy khách mới, chủ cơ sở mới; biết số nào không theo bộ lọc.

**Independent Test**: Đổi kỳ thì hai ô đổi; lọc theo tỉnh thì hiện dòng ghi chú.

- [X] T007 [US2] [US3] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: hai ô và nhãn "Trong kỳ", số 0, ghi chú chỉ hiện khi lọc; thêm hai số vào dữ liệu giả của `e2e/uc09-admin-users-owners.spec.ts`, `e2e/uc10-admin-moderation.spec.ts` (R8)
- [X] T008 [US2] [US3] Thêm hai ô trong `src/modules/admin/dashboard/api/dashboardApi.ts`, lưới 3 cột trong `src/modules/admin/dashboard/components/DashboardSummary/index.tsx`, ghi chú trong `src/modules/admin/dashboard/pages/AdminDashboardPage/index.tsx` (FR-005, FR-006)

## Phase 5: Polish & Cross-Cutting

- [X] T009 Thêm loại hình, tỉnh vào `e2e/helpers/uc08-live-backend.cjs` và ca thật vào `e2e/uc08-reports-live.spec.ts`: tổng quan, báo cáo, CSV bằng nhau khi lọc; hai ô tài khoản mới (SC-002). Không đổi số mong đợi của ca cũ (SC-003)
- [X] T010 Xem ảnh chụp hai trang ở 375px, 768px và 1440px, sáng và tối
- [ ] T011 Chạy đủ lệnh trong `quickstart.md`; đổi UC-08.2 thành `PASS` cùng bảng đếm trong `docs/usecase-audit.md`, cập nhật `docs/task.md`

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009, T010 → T011. T009 và T010 chạy song song được.

## Implementation Strategy

MVP là US1. US2 và US3 cùng sửa trang tổng quan nên làm chung một lượt.
