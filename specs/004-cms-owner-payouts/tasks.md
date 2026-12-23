# Tasks: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

**Input**: Design documents from `/specs/004-cms-owner-payouts/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Bắt buộc (constitution V, quy tắc `[PASS]` của workspace). Viết trước, thấy hỏng rồi mới viết mã.

**Organization**: Theo user story; mỗi story kiểm được riêng.

## Phase 1: Setup

- [ ] T001 Chạy lint, build, unit và E2E giả lập để lấy mốc; ghi ca hỏng sẵn vào `docs/task.md`

## Phase 2: Foundational

- [ ] T002 [P] Viết test rồi tạo `useUnconfirmed` ở `src/shared/hooks/useUnconfirmed.ts` (`useUnconfirmed.test.tsx`): chưa rõ tới lần đọc thành công sau thao tác lỗi; vẫn chưa rõ khi mất mạng hoặc đọc lỗi; tự đọc lại không bật tắt (FR-027, R1); cùng tệp giữ danh sách khoản có thao tác "chưa rõ kết quả" (FR-008)
- [ ] T003 [P] Viết test rồi thêm nhận biết "không có phản hồi" vào `src/shared/utils/apiError.ts` với câu báo chưa rõ kết quả: mất mạng, quá hạn, 502/504 dạng HTML, 500; `503` có lý do thì không (FR-008, FR-026, R3)
- [ ] T004 [P] Viết test rồi cho `src/shared/components/DataToolbar/index.tsx` và `src/shared/types/toolbar.ts` bỏ ô tìm khi `searchable: false`; `src/shared/hooks/useListParams.ts` bỏ qua giá trị lọc lạ, trừ bộ lọc có `options` rỗng (FR-031, R8, R11)
- [ ] T005 [P] Tạo `src/shared/services/banks.service.ts`: danh sách ngân hàng, giữ suốt phiên (FR-003, FR-019)
- [ ] T006 Tạo `src/modules/admin/transfers/api.ts` theo `data-model.md` `Transfer`, `ApprovalPreview`, `ChannelBalance`, dùng cho cả hai loại khoản, thời hạn 60 giây; và `src/modules/admin/transfers/labels.ts` cho nhãn trạng thái, nhãn lý do bỏ qua (FR-007, FR-009, R3, R5)
- [ ] T007 Tạo bộ chạy `e2e/helpers/cms-payouts-live-backend.cjs` (schema tạm, kênh chi giả, từ chối khởi động khi có khóa thật, dọn sạch) và khung `e2e/cms-payouts-live.spec.ts` (R9)

**Checkpoint**: Khung sẵn sàng.

## Phase 3: User Story 1 - Duyệt hoàn tiền tự động (P1) 🎯 MVP

**Goal**: Duyệt một khoản hoàn và thấy kết quả.

**Independent Test**: Duyệt một yêu cầu, danh sách tự thành "Đã hoàn tiền".

- [ ] T008 [P] [US1] Bổ sung test `src/modules/admin/refunds/components/RefundModal/index.test.tsx`: xác nhận nêu đủ dữ liệu, chọn ngân hàng khi chưa rõ, kênh chi chưa cấu hình, bị từ chối vì dữ liệu đổi, mất phản hồi, bấm lặp, tự đọc lại không khóa nút, đóng mở lại vẫn còn cờ, có lệnh lỗi thì phải tích trước khi nhận chuyển tay, ngân hàng không nhận chuyển khoản thì có hướng dẫn (FR-001 đến FR-005, FR-008, FR-026, FR-027, FR-030)
- [ ] T009 [P] [US1] Viết test `src/modules/admin/transfers/components/TransferHistory/index.test.tsx`: thứ tự, trạng thái, tên người nhận, lỗi (FR-007)
- [ ] T010 [P] [US1] Viết ca duyệt một khoản và tự cập nhật trong `e2e/cms-payouts.spec.ts` và `e2e/cms-payouts-live.spec.ts` (FR-006, SC-001, SC-004)
- [ ] T011 [US1] Tạo `src/modules/admin/transfers/components/TransferHistory/index.tsx` (chỉ hiển thị) (FR-007)
- [ ] T012 [US1] Mở rộng `src/modules/admin/refunds/api.ts` theo `data-model.md` `RefundRow.bankBin`, `RefundRow.fingerprint`, `ApproveInput.bankBin`; `src/modules/admin/refunds/status.ts` thêm thao tác duyệt; thời hạn 60 giây cho `manual-claim`; tự đọc lại 10 giây (FR-001, FR-004, FR-006, R2)
- [ ] T013 [US1] Sửa `src/modules/admin/refunds/components/RefundModal/index.tsx`: duyệt tự động, chọn ngân hàng, lịch sử lệnh, thay cờ cũ bằng `useUnconfirmed` ở cấp trang, tích kiểm tra payOS (FR-001 đến FR-005, FR-007, FR-008, FR-027, FR-030, A-01, A-03)
- [ ] T014 [US1] Sửa `src/modules/admin/refunds/pages/AdminRefundsPage/index.tsx`: số dư (`src/modules/admin/transfers/components/ChannelBalance/index.tsx`), mã khoản, lớp phủ tải theo R1, giữ cờ chưa rõ ở cấp trang cho mọi thao tác tiền (FR-005, FR-006, FR-008, FR-027, A-05)
- [ ] T015 [US1] Thêm số dư, duyệt, lịch sử lệnh của hoàn tiền vào `src/shared/services/mock/cmsMockAdapter.ts`, đổi `STORAGE_KEY` sang `v4` với sẵn khoản chi và tài khoản, kèm test (FR-029, R10)

## Phase 4: User Story 2 - Duyệt nhiều khoản một lần (P1)

**Goal**: Xem trước rồi duyệt mọi khoản đủ điều kiện.

**Independent Test**: 3 khoản đủ điều kiện, 1 khoản bị bỏ qua.

- [ ] T016 [P] [US2] Viết test `src/modules/admin/transfers/components/ApproveAll/index.test.tsx`: mọi điều kiện khóa, số còn thiếu, khoản bỏ qua, khoản còn lại, đọc mới mỗi lần mở, bị từ chối thì xem lại, mất phản hồi thì mọi khoản đã gửi bị đánh dấu chưa rõ (FR-008 đến FR-011, FR-027)
- [ ] T017 [P] [US2] Bổ sung ca duyệt tất cả vào `e2e/cms-payouts.spec.ts` và `e2e/cms-payouts-live.spec.ts` (SC-002, SC-003)
- [ ] T018 [US2] Tạo `src/modules/admin/transfers/components/ApproveAll/index.tsx`, gắn vào màn hoàn tiền; lỗi báo về cờ của trang (FR-008 đến FR-011, FR-027, R1)
- [ ] T019 [US2] Thêm bản xem trước và duyệt tất cả vào `src/shared/services/mock/cmsMockAdapter.ts`, kèm test (FR-029)

## Phase 5: User Story 3 - Chủ cơ sở khai tài khoản và theo dõi tiền (P1)

**Goal**: Chủ cơ sở nhận được tiền và biết tiền ở đâu.

**Independent Test**: Khai tài khoản, đối chiếu ba tổng.

- [ ] T020 [US3] Thêm khóa route `payouts` cho Chủ cơ sở ở `src/modules/auth/utils/role.ts`, menu ở `src/shared/constants/menuConfig.tsx`, route ở `src/app/router/AppRouter.tsx`, và `e2e/routes-ui-audit.spec.ts`; làm cùng T025 để bản build không hỏng (FR-028, A-04)
- [ ] T021 [P] [US3] Viết test `src/modules/owner/payouts/components/BankAccountModal/index.test.tsx` và `src/modules/owner/payouts/pages/OwnerPayoutsPage/index.test.tsx`: chưa khai, sai mật khẩu giữ các ô khác và xóa mật khẩu, mật khẩu không còn trong bộ nhớ đệm, số khoản đi theo tài khoản cũ, ba tổng (FR-019 đến FR-022, FR-026)
- [ ] T022 [P] [US3] Bổ sung ca Chủ cơ sở vào `e2e/cms-payouts.spec.ts` và `e2e/cms-payouts-live.spec.ts` (SC-005)
- [ ] T023 [US3] Tạo `src/modules/owner/payouts/api.ts` theo `data-model.md` `OwnerPayout`, `BankAccount` (FR-019, FR-022)
- [ ] T024 [US3] Tạo `src/modules/owner/payouts/components/BankAccountModal/index.tsx` theo `data-model.md` `BankAccountInput.bankBin`, `BankAccountInput.accountNumber`, `BankAccountInput.accountHolder`, `BankAccountInput.currentPassword` (FR-019 đến FR-021, R7)
- [ ] T025 [US3] Tạo `src/modules/owner/payouts/pages/OwnerPayoutsPage/index.tsx` (FR-021, FR-022)
- [ ] T026 [US3] Thêm ngân hàng, tài khoản và khoản chi của Chủ cơ sở vào `src/shared/services/mock/cmsMockAdapter.ts`, kèm test (FR-029)

## Phase 6: User Story 4 - Quản trị viên chi trả cho Chủ cơ sở (P1)

**Goal**: Khoản chi kết thúc được từ CMS, tự động hoặc bằng tay.

**Independent Test**: Một khoản tự động và một khoản chuyển tay cùng tới "Đã chi".

- [ ] T027 [P] [US4] Viết test `src/modules/admin/payouts/components/PayoutModal/index.test.tsx`: thao tác theo trạng thái, số tài khoản chỉ hiện sau khi nhận, người khác giữ, tài khoản đã đổi, chưa khai tài khoản, tiếp quản khoản của người giữ cũ, khoản tự động không lộ số tài khoản và không cảnh báo đổi tài khoản, đọc chi tiết lỗi vẫn ghi nhận được, `GET` cũ về muộn, khách không đến, xác nhận ghi nhận, trả lại phải tích, mất phản hồi, mã trùng (FR-001, FR-002, FR-013 đến FR-018, FR-026, FR-027, FR-030)
- [ ] T028 [P] [US4] Bổ sung ca chi trả vào `e2e/cms-payouts.spec.ts` và `e2e/cms-payouts-live.spec.ts` (FR-012 đến FR-018)
- [ ] T029 [US4] Tạo `src/modules/admin/payouts/api.ts` theo `data-model.md` `AdminPayoutRow`, `AdminPayoutDetail`; thời hạn 60 giây cho `claim`; `cancelQueries` trước khi ghi bộ nhớ đệm (FR-012, FR-018, R3, R6)
- [ ] T030 [US4] Tạo `src/modules/admin/payouts/components/PayoutModal/index.tsx` theo `data-model.md` `ConfirmInput.transferReference`, `ReleaseInput.reason`, `ReleaseInput.notTransferred` (FR-001 đến FR-005, FR-007, FR-008, FR-013 đến FR-018, FR-027, FR-030, A-06, R6)
- [ ] T031 [US4] Tạo `src/modules/admin/payouts/pages/AdminPayoutsPage/index.tsx` với số dư và "Duyệt tất cả", giữ cờ chưa rõ ở cấp trang; tự đọc lại 10 giây; route, khóa route, menu của Quản trị viên và `e2e/routes-ui-audit.spec.ts` (FR-006, FR-008, FR-027, FR-009 đến FR-012, FR-028, A-04)
- [ ] T032 [US4] Thêm khoản chi của Quản trị viên vào `src/shared/services/mock/cmsMockAdapter.ts`, kèm test (FR-029)

## Phase 7: User Story 5 - Xử lý lệnh chưa rõ kết quả (P2)

**Goal**: Khoản tiền không kẹt.

**Independent Test**: Kết luận một lệnh đã cảnh báo.

- [ ] T033 [P] [US5] Bổ sung test `src/modules/admin/transfers/components/TransferHistory/index.test.tsx`: chỉ hiện khi cần kết luận, mã bắt buộc theo lựa chọn, giữ nội dung khi bị từ chối, hủy có xác nhận, lỗi báo về cờ của trang (FR-008, FR-023, FR-024, FR-026, FR-027)
- [ ] T034 [P] [US5] Bổ sung ca kết luận và hủy vào `e2e/cms-payouts.spec.ts` và `e2e/cms-payouts-live.spec.ts`, gồm "Tiền chưa chuyển" trước và sau 24 giờ (FR-023, FR-024)
- [ ] T035 [US5] Thêm kết luận và hủy vào `src/modules/admin/transfers/components/TransferHistory/index.tsx` theo `data-model.md` `ResolveInput.outcome`, `ResolveInput.transferReference`, `ResolveInput.note`, cùng dữ liệu mẫu; lỗi báo về cờ của trang, xong thì tải lại danh sách và chi tiết của cả hai màn (FR-008, FR-023, FR-024, FR-027, FR-029, R1)

## Phase 8: User Story 6 - Mở đúng màn từ thông báo (P3)

**Goal**: Cảnh báo dẫn tới nơi xử lý.

**Independent Test**: Chọn từng loại thông báo.

- [ ] T036 [US6] Viết test rồi thêm nhãn, đích mở và tải lại dữ liệu cho các loại ở hợp đồng vào `src/modules/notifications/components/NotificationBell.tsx`, kèm ca trong `e2e/cms-payouts.spec.ts` (FR-025, A-05)

## Phase 9: Polish & Cross-Cutting

- [ ] T037 Chạy lint, build, unit, E2E giả lập và E2E thật (cả của đợt 1); chụp ảnh các màn mới ở giao diện sáng, tối và 768px theo `quickstart.md`
- [ ] T038 Cập nhật `docs/task.md` và `docs/usecase-audit.md`

## Dependencies & Execution Order

- T001 → T002–T007 → các story.
- US2 gắn vào màn của US1. US4 cần T011, T014 (US1), T018 (US2) và T020 (US3). US5 cần T011, T029 đến T031. US6 cần T012, T023, T029, T031.
- Các việc sửa `cmsMockAdapter.ts`, `cms-payouts.spec.ts`, `cms-payouts-live.spec.ts` làm lần lượt giữa các story.
- T037 → T038.

## Parallel Example

```text
T002, T003, T004, T005 cùng lúc. Trong mỗi story, các việc viết test [P] cùng lúc.
```

## Implementation Strategy

US1 rồi US2 (hoàn tiền tự động), US3 (tài khoản), US4 (chi trả), US5, US6. Mỗi story một commit.
