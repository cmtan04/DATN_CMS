# Tasks: Nối CMS với API mới (đợt 1)

**Input**: Design documents from `/specs/003-cms-api-integration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [X] T001 Cài phụ thuộc trong thư mục làm việc, chạy lint, build, unit và E2E giả lập để lấy mốc; ghi các ca hỏng sẵn vào `docs/task.md`

## Phase 2: Foundational

- [X] T002 [P] Viết test rồi tạo `extractApiError` dùng chung ở `src/shared/utils/apiError.ts` (`apiError.test.ts`), xuất từ `src/shared/utils/index.ts`; thay bản chép ở các tệp mà tính năng này sửa (FR-019)
- [X] T003 [P] Viết test rồi tạo `useListParams` ở `src/shared/hooks/useListParams.ts` (`useListParams.test.tsx`): đọc, đổi URL, về trang 1 khi đổi bộ lọc, về trang cuối khi vượt `max(1, totalPages)`, cắt `limit` theo `maxLimit`; thêm `pageSizeOptions` tùy chọn vào `src/shared/components/DataTable/index.tsx` (FR-022, R1, R7)
- [X] T004 Thêm khóa `questions` vào `RoleRouteKey` ở `src/modules/auth/utils/role.ts` (không thêm vào `CmsSection`, vì dữ liệu mẫu cũ khai báo theo kiểu đó), mục "Hỏi đáp" vào `src/shared/constants/menuConfig.tsx`, hai route vào `src/app/router/AppRouter.tsx` (FR-020, A-05)
- [X] T005 Tạo E2E thật `e2e/cms-api-integration-live.spec.ts` và `e2e/helpers/cms-api-integration-live-backend.cjs` theo mẫu `uc06`: schema tạm, tài khoản `e2e-*`, stub payOS, email và push, dữ liệu cho cả 5 story

**Checkpoint**: Khung sẵn sàng.

## Phase 3: User Story 1 - Hoàn tiền bằng chuyển khoản tay (P1) 🎯 MVP

**Goal**: Khoản hoàn kết thúc được từ CMS.

**Independent Test**: Nhận, nhập mã, ghi nhận một yêu cầu; danh sách tìm và lọc trên toàn bộ dữ liệu.

- [X] T006 [P] [US1] Viết test `src/modules/admin/refunds/components/RefundModal/index.test.tsx`: thao tác theo từng trạng thái, mã bắt buộc, cảnh báo và lời xác nhận riêng khi người khác giữ, hộp xác nhận ghi nhận, tài khoản đổi giữa lúc mở và lúc nhận, khóa nút khi dữ liệu đã cũ, không khóa khi mình đang giữ và ghi nhận bị từ chối lúc đang lọc "Chờ xử lý", giữ nội dung khi lỗi (FR-002 đến FR-008)
- [X] T007 [P] [US1] Sửa phần hoàn tiền của `e2e/uc10-admin-moderation.spec.ts` và viết ca hoàn tiền trong `e2e/cms-api-integration.spec.ts` (FR-001, SC-001)
- [X] T008 [US1] Tạo `src/modules/admin/refunds/api.ts` theo `data-model.md` `RefundRow.status` và hợp đồng, cùng `src/modules/admin/refunds/status.ts` cho nhãn, màu và thao tác được phép
- [X] T009 [US1] Tạo `src/modules/admin/refunds/components/RefundModal/index.tsx` theo `data-model.md` `RefundInput.transferReference`, `data-model.md` `RefundInput.adminNote`, `data-model.md` `RefundInput.bankUpdateReason` (FR-003 đến FR-008, FR-019)
- [X] T010 [US1] Viết lại `src/modules/admin/refunds/pages/AdminRefundsPage/index.tsx` với `useListParams`, `DataToolbar`, `DataTable`; giữ yêu cầu đang mở theo R2 (FR-001, FR-002, A-01)
- [X] T011 [US1] Đưa hoàn tiền trong `src/shared/services/mock/cmsMockAdapter.ts` và `fixtures.ts` về dạng API thật kèm các bước chuyển tay; đổi `STORAGE_KEY` sang `v3` với sẵn danh sách câu hỏi rỗng; cập nhật `cmsMockAdapter.test.ts` (FR-021, R6)

## Phase 4: User Story 2 - Chủ cơ sở trả lời câu hỏi (P1)

**Goal**: Chủ cơ sở trả lời được câu hỏi từ CMS.

**Independent Test**: Trả lời một câu chờ; số chờ giảm.

- [X] T012 [P] [US2] Viết test `src/modules/questions/pages/OwnerQuestionsPage.test.tsx`: mặc định chờ trả lời, giữ nội dung khi bị từ chối, sửa, câu ẩn (FR-009, FR-010, FR-019)
- [X] T013 [P] [US2] Bổ sung ca Chủ cơ sở và chọn thông báo vào `e2e/cms-api-integration.spec.ts`; thêm hai route mới vào `e2e/routes-ui-audit.spec.ts` (FR-009, FR-012, FR-020, FR-022)
- [X] T014 [US2] Tạo `src/modules/questions/api.ts` theo `data-model.md` `Question`, và `src/modules/questions/pages/OwnerQuestionsPage.tsx` theo `data-model.md` `QuestionInput.answer` (FR-009, FR-010, A-03, A-04)
- [X] T015 [US2] Thêm nhãn và đích mở của `QUESTION_CREATED` vào `src/modules/notifications/components/NotificationBell.tsx`, kèm test (FR-012)
- [X] T016 [US2] Thêm hỏi đáp vào `src/shared/services/mock/cmsMockAdapter.ts` và `fixtures.ts`, kèm test (làm cùng lúc với T011 nên dùng chung khóa `v3`) (FR-021)

## Phase 5: User Story 3 - Quản trị viên kiểm duyệt hỏi đáp (P2)

**Goal**: Ẩn và hiện lại câu hỏi.

**Independent Test**: Tìm, ẩn, lọc "Đã ẩn", hiện lại.

- [X] T017 [P] [US3] Bổ sung ca Quản trị viên vào `e2e/cms-api-integration.spec.ts` (FR-011)
- [X] T018 [US3] Tạo `src/modules/questions/pages/AdminQuestionsPage.tsx` (FR-011, FR-019)

## Phase 6: User Story 4 - Các màn quản lý khớp dữ liệu thật (P2)

**Goal**: Bộ lọc, nhãn và biểu mẫu đúng hợp đồng.

**Independent Test**: Lọc địa điểm, sắp xếp người dùng, tạo địa điểm.

- [X] T019 [P] [US4] Bổ sung ca bộ lọc, sắp xếp, biểu mẫu vào `e2e/cms-api-integration.spec.ts` (FR-013 đến FR-016)
- [X] T020 [P] [US4] Sửa bộ lọc trạng thái ở `src/modules/admin/locations/config/locationToolbar.config.ts` và `src/modules/owner/locations/config/locationToolbar.config.ts` (FR-013, A-06)
- [X] T021 [P] [US4] Gửi `sortOrder` và sửa nhãn vai trò ở `src/modules/admin/users/hooks/useAdminUsers.ts` (FR-014, R5)
- [X] T022 [US4] Lọc mục đã tắt và bỏ tạo tiện ích: `src/shared/types/locations.types.ts`, `src/modules/owner/locations/hooks/useCreateLocationWorkflow.ts`, `hooks/useLocationQueries.ts`, `api/location.api.ts`, `components/CreateLocationModal/`; xóa `hooks/useCreateLocationServicePicker.ts` và dòng xuất ở `hooks/index.ts`; hiện lý do từ backend khi tạo hoặc sửa lỗi (FR-015, FR-019, R4)
- [X] T023 [P] [US4] Giới hạn mã loại hình 15 ký tự ở `src/modules/admin/categories/pages/AdminCategoriesPage/index.tsx` (FR-016)

## Phase 7: User Story 5 - Thông tin liên hệ của khách (P3)

**Goal**: Chủ cơ sở hiểu khi nào thấy liên hệ.

**Independent Test**: Đơn còn 5 ngày và còn 1 ngày.

- [X] T024 [P] [US5] Viết test cho chuỗi liên hệ của đơn và khách ở `src/shared/utils/liveBooking.test.ts`; thêm ca vào `e2e/cms-api-integration.spec.ts` (FR-017, FR-018)
- [X] T025 [US5] Hiện liên hệ hoặc thời điểm mở ở `src/modules/owner/bookings/hooks/useOwnerBookings.ts` và `config/bookingColumns.tsx`; thêm `contact` vào `src/shared/types/cms.ts` (FR-017)
- [X] T026 [P] [US5] Sửa `src/modules/owner/customers/config/customerColumns.tsx` và `customerToolbar.config.ts` (FR-018)

## Phase 8: Polish & Cross-Cutting

- [ ] T027 Chạy lint, build, unit, E2E giả lập và E2E thật; chụp ảnh các màn mới ở giao diện sáng, tối và 768px theo `quickstart.md`
- [ ] T028 Cập nhật `docs/task.md` và `docs/usecase-audit.md`

## Dependencies & Execution Order

- T001 → T002–T005 → các story.
- US1, US2, US4, US5 độc lập. US3 dùng `api.ts` của US2 (T014).
- T011 và T016 cùng sửa tệp dữ liệu mẫu nên làm lần lượt. Các ca trong `cms-api-integration.spec.ts` cũng vậy.
- T027 → T028.

## Parallel Example

```text
T002 và T003 cùng lúc; T020, T021, T023 cùng lúc.
```

## Implementation Strategy

US1 trước vì là tiền của khách, dừng kiểm tra, rồi US2 và US3, sau đó US4 và US5. Mỗi story một commit.
