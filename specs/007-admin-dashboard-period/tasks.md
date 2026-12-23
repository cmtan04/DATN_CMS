# Tasks: Chọn kỳ cho trang tổng quan Admin (CMS)

**Input**: Design documents from `/specs/007-admin-dashboard-period/`

**Prerequisites**: plan.md, spec.md, research.md

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [ ] T001 Chạy lint, build, unit và E2E giả lập `uc08`, `uc09`, `uc10`, `smoke` để lấy mốc

## Phase 2: Foundational

- [ ] T002 Đổi mẫu chặn và thêm `ownerPayouts` vào dữ liệu giả của `e2e/uc08-reports.spec.ts`, `e2e/uc09-admin-users-owners.spec.ts`, `e2e/uc10-admin-moderation.spec.ts` (R4)

## Phase 3: User Story 1 - Xem tổng quan theo kỳ (P1) 🎯 MVP

**Goal**: Trang tổng quan xem được theo kỳ.

**Independent Test**: Chọn "Tháng trước"; số và biểu đồ đổi, tải lại vẫn giữ.

- [ ] T003 [US1] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: kỳ mặc định, tham số gửi đi, tải lại, liên kết sai, kỳ trống, không hiện số kỳ cũ
- [ ] T004 [US1] `getDashboard` nhận kỳ và khóa truy vấn có kỳ trong `src/modules/admin/dashboard/{api/dashboardApi.ts,hooks/useAdminDashboard.ts}`; gắn ô kỳ vào `src/modules/admin/dashboard/pages/AdminDashboardPage/index.tsx` (FR-001, FR-002)

## Phase 4: User Story 2 và 3 - Nhãn và hàng đợi (P1, P2)

**Goal**: Phân biệt số của kỳ với số hiện tại; hàng đợi đủ ba loại.

**Independent Test**: Đổi kỳ, mục không đổi đều có nhãn; hàng đợi gồm khoản chi trả.

- [ ] T005 [US2] [US3] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: "trong kỳ", "đến nay", "mọi kỳ", tổng và từng loại của hàng đợi
- [ ] T006 [US2] [US3] Sửa nhãn và hàng đợi trong `src/modules/admin/dashboard/api/dashboardApi.ts`, tiêu đề danh sách trong `src/modules/admin/dashboard/components/DashboardSummary/index.tsx` (FR-003, FR-004)

## Phase 5: Polish & Cross-Cutting

- [ ] T007 Thêm ca thật vào `e2e/uc08-reports-live.spec.ts`: tổng quan bằng báo cáo ở tháng này và tháng trước (SC-002)
- [ ] T008 Xem ảnh chụp ở 375px và 1440px, sáng và tối
- [ ] T009 Lint, build, unit, E2E giả lập và thật; đổi UC-08.2 thành `PARTIAL` cùng bảng đếm trong `docs/usecase-audit.md` (C-01), cập nhật `docs/task.md`

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007, T008 → T009. T007 và T008 chạy song song được.

## Implementation Strategy

MVP là US1. US2 và US3 sửa cùng tệp nên làm chung một lượt.
