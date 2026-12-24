# Tasks: Yêu cầu mở khóa tài khoản trên Web CMS

**Input**: Design documents from `/specs/012-account-unlock-request/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/account-unlock-ui.md](contracts/account-unlock-ui.md)

**Tests**: Viết test trước, thấy thất bại, rồi mới viết code. Giữ và commit test. Số kịch bản là của [quickstart.md](quickstart.md).

## Phase 1: Setup

- [X] T001 Chạy các lệnh không live trong `specs/012-account-unlock-request/quickstart.md` làm mốc, ghi lại lỗi có từ trước

## Phase 2: Foundational

- [X] T002 Viết `src/modules/admin/users/api.ts` và `src/modules/admin/users/hooks/useUserStatus.ts` theo R9 và `data-model.md`: `UserStatusInput.status`, `UserStatusInput.reason`; làm mới theo R8 (FR-002, FR-011)

## Phase 3: User Story 1 - Khóa tài khoản phải có lý do (P1)

**Independent Test**: Kịch bản 1 đến 4b.

- [X] T003 [P] [US1] Tạo hai tệp test với ca thất bại cho kịch bản 1 đến 4b: `src/modules/admin/users/components/LockUserModal/index.test.tsx` và `src/modules/admin/users/pages/AdminUsersPage/index.test.tsx` (gồm cả hook ở T002, là khung nên viết trước); sửa ô lý do trong `e2e/uc09-admin-users-owners.spec.ts` (FR-001, FR-002, FR-011)
- [X] T004 [US1] Viết `src/modules/admin/users/components/LockUserModal/index.tsx`; dùng nó và `useUserStatus` trong `src/modules/admin/users/hooks/useAdminUsers.ts` và `src/modules/admin/users/pages/AdminUsersPage/index.tsx`, bỏ mutation cũ (FR-001, FR-002, FR-011)

## Phase 4: User Story 2 - Người bị khóa xin mở khóa ở màn đăng nhập (P1)

**Independent Test**: Kịch bản 5 đến 15.

- [X] T005 [US2] Tách `src/shared/components/LockNotice/index.tsx` và chuyển `NO_LOCK_REASON` theo R5; `src/modules/owner/locations/components/UnlockRequestPanel/index.tsx` dùng nó, test có sẵn đạt mà không sửa (FR-013)
- [X] T006 [P] [US2] Thêm ca thất bại cho kịch bản 5 đến 12, 14, 15 vào `src/modules/auth/pages/LoginPage/LoginPage.test.tsx`, kịch bản 13 vào tệp mới `src/shared/services/axiosClient.test.ts` (FR-003 đến FR-006, FR-014)
- [X] T007 [US2] Thêm `/auth/unlock-requests` vào `src/modules/auth/api/auth.endpoints.ts`, lời gọi vào `src/modules/auth/api/auth.api.ts`, hàm đọc `lock` từ lỗi vào `src/modules/auth/api/auth.errors.ts`, kiểu `AccountLock.reason`, `AccountLock.lockedAt`, `AccountLock.unlockRequest`, `AskUnlockInput.message` theo `data-model.md` vào `src/modules/auth/types/index.ts`; bỏ qua làm mới phiên trong `src/shared/services/axiosClient.ts` (R4) (FR-003, FR-004)
- [X] T008 [US2] Viết `src/modules/auth/pages/LoginPage/BlockedAccount.tsx` và nối vào `src/modules/auth/pages/LoginPage/index.tsx` theo R1, R2, R3 (FR-003 đến FR-006, FR-014)

## Phase 5: User Story 3 - Quản trị viên xử lý yêu cầu (P1)

**Independent Test**: Kịch bản 16 đến 22.

- [X] T009 [US3] Tách `src/modules/admin/unlock-requests/pages/AdminUnlockRequestsPage/UnlockRequestQueue.tsx` và `LocationRequests.tsx` khỏi `index.tsx`, cho `RejectModal.tsx` nhận câu chữ và hàm gửi, theo R6; test có sẵn đạt mà không sửa (FR-013)
- [X] T010 [P] [US3] Thêm ca thất bại cho kịch bản 16 đến 20 vào `src/modules/admin/unlock-requests/pages/AdminUnlockRequestsPage/accounts.test.tsx`, kịch bản 21 vào `src/modules/notifications/components/NotificationBell.test.tsx` (FR-007 đến FR-012)
- [X] T011 [US3] Thêm API và kiểu `AccountUnlockRequest.user` theo `data-model.md` vào `src/modules/admin/unlock-requests/api.ts`; viết `AccountRequests.tsx`; thêm tab và số đang chờ (R7, R8) vào `index.tsx`, đều trong `src/modules/admin/unlock-requests/pages/AdminUnlockRequestsPage/`; sửa phần dựng dữ liệu của `index.test.tsx` ở đó, `e2e/cms-location-unlock.spec.ts` và `e2e/cms-location-unlock-live.spec.ts` theo SC-004 (FR-007 đến FR-011)
- [X] T012 [US3] Thêm nhãn và đích của `ACCOUNT_UNLOCK_REQUESTED` vào `src/modules/notifications/components/NotificationBell.tsx` (FR-012)

## Phase 6: Polish

- [X] T013 [P] Thêm ca thất bại cho kịch bản 23 vào `src/shared/services/mock/cmsMockAdapter.test.ts`, rồi sửa `src/shared/services/mock/cmsMockAdapter.ts` và `src/modules/admin/users/api.ts` theo R10 (FR-015)
- [X] T014 [P] Viết `e2e/cms-account-unlock.spec.ts` (API giả lập): khóa, đăng nhập bị khóa, gửi, xử lý; kèm kịch bản 25
- [X] T015 [P] Viết `e2e/cms-account-unlock-live.spec.ts` (dùng lại dữ liệu nền có sẵn) cho kịch bản 24, chạy với backend thật (SC-001)
- [ ] T016 Chạy toàn bộ [quickstart.md](quickstart.md), so với mốc ở T001 (SC-002, SC-003, SC-004)
- [ ] T017 Cập nhật `docs/task.md` và `docs/usecase-audit.md` (UC-01.1, UC-09.2)

## Dependencies

- T001 → T002 → T003 → T004.
- T005 → T006 → T007 → T008. Độc lập với US1.
- T009 → T010 → T011 → T012. T011 cần T002.
- T013 sau T008 và T011. T014, T015 sau T012. T016 chờ hết, rồi T017.

## Parallel Opportunities

US1 và US2 không chung file. T013, T014, T015 sửa file khác nhau.

## Implementation Strategy

US1 phát hành riêng được và gỡ ngay lỗi khi khóa không có lý do. US2 và US3 phải đi cùng nhau. Mỗi story một commit code kèm test, thêm một commit tài liệu spec và một commit `docs/`.
