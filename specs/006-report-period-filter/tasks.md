# Tasks: Chọn kỳ và địa điểm cho báo cáo (CMS)

**Input**: Design documents from `/specs/006-report-period-filter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [X] T001 Chạy lint, build, unit và E2E giả lập `uc08`, `smoke` để lấy mốc; ca hỏng sẵn thì ghi vào `docs/task.md`

## Phase 2: Foundational

- [X] T002 Viết test rồi tạo `src/shared/hooks/useReportFilter.ts` (`useReportFilter.test.tsx`): đọc và ghi địa chỉ trang, kiểm `ReportFilter.fromDate`, `ReportFilter.toDate`, `ReportFilter.locationId` theo `data-model.md`, sai thì về mặc định (FR-002, FR-008)
- [X] T003 Viết test rồi tạo `src/shared/components/ReportPeriodPicker/index.tsx` và `styles.scss` (`index.test.tsx`): năm kỳ chọn nhanh, chặn ngày theo `ReportFilter.toDate` của `data-model.md`, tiếng Việt, nhãn cho trình đọc màn hình (FR-001, FR-003, FR-004, FR-010)
- [X] T004 [P] Tạo `e2e/helpers/uc08-live-backend.cjs`: hai chủ, hai địa điểm, đơn hoàn tất ở tháng này và tháng trước

**Checkpoint**: Khung sẵn sàng.

## Phase 3: User Story 1 - Xem báo cáo theo kỳ (P1) 🎯 MVP

**Goal**: Cả hai trang xem được theo kỳ.

**Independent Test**: Chọn "Tháng trước"; số và biểu đồ đổi, tải lại trang vẫn giữ.

- [X] T005 [US1] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: tham số gửi đi, tải lại, liên kết sai, không hiện số kỳ cũ; đổi mẫu chặn cũ để khớp khi có tham số (R4, R6)
- [X] T006 [P] [US1] `getReports` nhận bộ lọc và khóa truy vấn có bộ lọc trong `src/modules/admin/reports/{api/reportsApi.ts,hooks/useAdminReports.ts}`; gắn ô kỳ vào `src/modules/admin/reports/pages/AdminReportsPage/index.tsx` (FR-001, FR-005, FR-009)
- [X] T007 [P] [US1] Làm như T006 cho `src/modules/owner/reports/{api/reportsApi.ts,hooks/useOwnerReports.ts,pages/OwnerReportsPage/index.tsx}`

**Checkpoint**: US1 dùng được riêng.

## Phase 4: User Story 2 - Xuất CSV đúng bộ lọc (P1)

**Goal**: CSV khớp màn hình.

**Independent Test**: "Tháng trước" rồi xuất; tệp chỉ có số tháng trước.

- [X] T008 [US2] Thêm ca hỏng vào `e2e/uc08-reports.spec.ts`: yêu cầu xuất có đúng bộ lọc, tên tệp ghi kỳ
- [X] T009 [US2] `exportCsv` nhận bộ lọc và tên tệp ghi kỳ ở `reportsApi.ts` và trang của cả `src/modules/admin/reports` lẫn `src/modules/owner/reports` (FR-006)

## Phase 5: User Story 3 - Lọc theo địa điểm (P2)

**Goal**: Chủ cơ sở xem riêng từng nơi.

**Independent Test**: Chọn một địa điểm; báo cáo và CSV chỉ còn nơi đó.

- [X] T010 [US3] Viết test hỏng trong `src/modules/owner/reports/pages/OwnerReportsPage/index.test.tsx`: chọn, xóa, giữ kỳ, lỗi tải danh sách không chặn báo cáo
- [X] T011 [US3] Thêm ô địa điểm vào `src/modules/owner/reports/pages/OwnerReportsPage/index.tsx`, dùng lại `useLocationList`, gửi `ReportFilter.locationId` theo `data-model.md` (FR-007, R5)

## Phase 6: Polish

- [X] T012 Viết và chạy `e2e/uc08-reports-live.spec.ts` theo sáu kịch bản của `quickstart.md`
- [X] T013 Chạy toàn bộ `quickstart.md`; xem trang ở 375px và 1440px, sáng và tối; `npm run lint`, `npm run build` 0 lỗi
- [X] T014 Cập nhật `docs/usecase-audit.md` (UC-08.1, UC-08.3; nêu phần còn thiếu của UC-08.2) và `docs/task.md`

## Dependencies & Execution Order

- T001 → T002 → T003 → US1 → US2 → US3 → T012 → T013 → T014.
- US2 và US3 sửa cùng trang với US1 nên chạy sau US1.

## Parallel Example

T004 chạy cùng T002, T003. T006 và T007 khác thư mục nên chạy song song.

## Implementation Strategy

Xong US1 là dùng được (MVP). US2 phải đi cùng US1 trong một PR để màn hình và CSV không lệch kỳ.

## Phase 7: Convergence

- [X] T015 Giữ ngày bắt đầu đang chọn dở khi trang vẽ lại, trong `src/shared/components/ReportPeriodPicker/index.tsx` per US1/AC3 (contradicts)
- [X] T016 Cho bỏ lọc địa điểm bằng bàn phím và báo tiếng Việt khi không có kết quả, trong `src/modules/owner/reports/pages/OwnerReportsPage/index.tsx` per FR-010 (partial)
- [X] T017 Thêm ca kỳ trống và so khớp đúng số tiền trong `e2e/uc08-reports.spec.ts`, `e2e/uc08-reports-live.spec.ts` per US1/AC6 (partial)
