---
description: "Implementation tasks for Web CMS notifications"
---

# Tasks: Quản lý thông báo cá nhân trên CMS

**Input**: Tài liệu trong `specs/002-uc02-cms-notifications/`.

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [hợp đồng](contracts/cms-notifications.md).

**Tests**: Unit, mocked E2E và live full-stack theo định nghĩa PASS của workspace. Viết kiểm chứng trước phần code tương ứng.

**Organization**: Các pha theo thứ tự UC-02.1, UC-02.2 và UC-02.3. Mỗi câu chuyện có kiểm chứng riêng.

## Format: `[ID] [P?] [Story] Description`

- `[P]` chỉ công việc trên tệp riêng, không phụ thuộc tác vụ cùng pha.
- `[US1]`, `[US2]` và `[US3]` tương ứng ba câu chuyện trong đặc tả.
- Đường dẫn tính từ gốc `cms-datn` trừ khi nêu rõ khác.

## Phase 1: Setup

- [X] T001 Xác nhận phiên bản backend và worktree CMS. Chạy scripts test, lint và build hiện có trong `package.json`, cùng hai bộ Playwright đã có ở `e2e/smoke.spec.ts` và `e2e/uc01-account.spec.ts`. Các lệnh UC-02 mới trong `specs/002-uc02-cms-notifications/quickstart.md` thuộc T018.
- [X] T002 [P] Chuẩn bị harness Playwright live tại `e2e/uc02-notifications-live.spec.ts`, chạy theo flag và URL local. Dùng helper fixture cùng repo ở `e2e/helpers/uc02-live-db.ts` hoặc gộp nếu đủ ngắn. Dùng schema riêng, tài khoản `e2e-`, tắt trace chứa credential và xác nhận dọn schema.

## Phase 2: Foundational

- [X] T003 Định nghĩa kiểu [`NotificationItem.id`, `NotificationItem.userId`, `NotificationItem.type`, `NotificationItem.title`, `NotificationItem.message`, `NotificationItem.isRead`, `NotificationItem.createdAt`, `NotificationItem.updatedAt`, `NotificationList.items` và `NotificationList.unreadCount`](data-model.md) trong `src/shared/types/cms.ts`. Chuẩn hóa nhãn Chung cho loại cũ hoặc chưa nhận diện.
- [X] T004 Xác định key theo [`CMS notification session.userId`](data-model.md) trong `src/modules/notifications/hooks/queryKeys.ts`. Kiểm chứng hai key khác tài khoản, bỏ qua phiên chưa xác định người dùng, tránh đưa access token vào cache key.

## Phase 3: User Story 1 - Xem thông báo cá nhân (P1)

**Goal**: Đúng danh sách và tổng chưa đọc cho phiên hiện tại. Hiện rõ trạng thái tải, trống, lỗi và thử lại.

**Independent Test**: Hai tài khoản hoặc hai fixture riêng, các mục có cùng thời điểm và bộ đếm tương ứng với từng danh sách.

### Tests for User Story 1

- [X] T005 [P] [US1] Kiểm thử yêu cầu GET với bộ đếm và AbortSignal ở `src/modules/notifications/api/notificationsApi.test.ts`. [FR-001, SC-001]
- [X] T006 [P] [US1] Kiểm thử danh sách, phân loại, badge, trống, lỗi và thử lại qua chuông ở `e2e/uc02-notifications.spec.ts`. Bao phủ chuông mở rộng và thu gọn. [FR-001, FR-002, SC-001]

### Implementation for User Story 1

- [X] T007 [US1] Đọc kết quả [`NotificationList.items` và `NotificationList.unreadCount`](data-model.md) từ GET opt-in trong `src/modules/notifications/api/notificationsApi.ts`. Dùng scoped key và AbortSignal trong `src/modules/notifications/hooks/useNotifications.ts`. [FR-001, FR-007]
- [X] T008 [US1] Gắn trạng thái dữ liệu, nhãn loại, badge, trạng thái lỗi/thử lại và thao tác bàn phím vào `src/shared/components/SideBar/index.tsx` và `src/shared/components/Header/index.tsx`. Dùng giao diện và style tương ứng hiện có. [FR-002, SC-001]

## Phase 4: User Story 2 - Đánh dấu đã đọc (P2)

**Goal**: Cập nhật đọc đúng một lần. Thông báo lỗi và sử dụng lối tắt Admin theo loại.

**Independent Test**: Một mục của tài khoản, một lỗi quyền, một mục đã xóa và một lỗi mạng. Lặp thao tác đọc và đối chiếu trạng thái cuối.

### Tests for User Story 2

- [X] T009 [P] [US2] Kiểm thử đồng bộ sau PATCH, lỗi 403/404 và phản hồi muộn của phiên cũ ở `src/modules/notifications/hooks/useNotifications.test.tsx`. [FR-003, FR-004, FR-007, SC-002]
- [X] T010 [P] [US2] Bổ sung kiểm thử lặp, phản hồi lỗi, lối tắt Admin dựa trên loại và chặn lối tắt cho Owner ở `e2e/uc02-notifications.spec.ts`. [FR-003, FR-004, FR-008, SC-002, SC-004]

### Implementation for User Story 2

- [X] T011 [US2] Tái sử dụng PATCH trong `src/modules/notifications/api/notificationsApi.ts`, áp dụng xác nhận [`NotificationItem.isRead` và `NotificationList.unreadCount`](data-model.md) ở `src/modules/notifications/hooks/useNotifications.ts`. Hủy snapshot cũ, tránh cập nhật cache sau khi phiên đã dọn và đồng bộ lại, kể cả 403/404. [FR-003, FR-004, FR-007]
- [X] T012 [US2] Dùng `NotificationItem.type` theo [mô hình](data-model.md) để mở hồ sơ Admin và hiển thị lỗi trong `src/shared/components/SideBar/index.tsx` và `src/shared/components/Header/index.tsx`. Bỏ PATCH lặp với mục đã đọc. [FR-004, FR-008]

## Phase 5: User Story 3 - Nhận trực tiếp và đồng bộ lại (P3)

**Goal**: Cập nhật tức thì qua phiên CMS và bù mục lỡ sau nối lại.

**Independent Test**: Hai phiên, một mục trùng, mất kết nối có mục phát sinh, đổi token và một phiên bị thu hồi.

### Tests for User Story 3

- [X] T013 [P] [US3] Kiểm thử mở/kết nối lại, terminal CLOSED dẫn đến một lần GET qua auth hiện có, đổi token mở nguồn mới, yêu cầu GET đang chạy khi nhận SSE, sự kiện sai định dạng/trùng/sai tài khoản và sự kiện sau cleanup trong `src/modules/notifications/hooks/useNotificationStream.test.tsx`. [FR-005–FR-007, SC-003, SC-004]
- [X] T014 [P] [US3] Kiểm thử mất kết nối, phục hồi, đổi tài khoản và đăng xuất ở `e2e/uc02-notifications.spec.ts` bằng kênh giả lập. [FR-005–FR-007]
- [X] T015 [P] [US3] Hoàn thiện lượt live qua `e2e/uc02-notifications-live.spec.ts`. Phát sự kiện qua API nghiệp vụ thật, xác minh DOM, PATCH, SSE, khôi phục sau ngắt, cách ly Admin/Owner và dọn dữ liệu. Trong kịch bản kết nối local ổn định, đo từ trước lúc gửi request kích hoạt sự kiện đến lúc mục xuất hiện và yêu cầu <1 giây. [FR-001–FR-008, SC-001–SC-004]

### Implementation for User Story 3

- [X] T016 [US3] Tái sử dụng vòng đời AppProviders và cập nhật `src/modules/notifications/hooks/useNotificationStream.ts` theo [`CMS notification session.userId`, `CMS notification session.audience` và `CMS notification session.access token`](data-model.md). Đồng bộ khi mở/nối lại, thử GET qua auth hiện có khi terminal CLOSED, kiểm tra phiên và đóng nguồn cũ. [FR-006, FR-007]
- [X] T017 [US3] Xác thực và hợp nhất theo [`NotificationItem.id`, `NotificationItem.userId`, `NotificationItem.createdAt`, `NotificationItem.isRead` và `NotificationList.unreadCount`](data-model.md) trong `src/modules/notifications/hooks/useNotificationStream.ts`. Hủy snapshot cũ và đồng bộ lại sau cập nhật, giữ thứ tự và chặn quyết định từ callback hết hiệu lực. [FR-005–FR-007]

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T018 Chạy đủ lượt trong `specs/002-uc02-cms-notifications/quickstart.md` sau lần sửa cuối, xác minh dọn dữ liệu và thu manual/Playwright evidence cho các trạng thái giao diện.
- [X] T019 Sau converge và review độc lập, ghi kết quả tại `docs/task.md` và `docs/usecase-audit.md`. Chỉ cập nhật PASS và mốc NEXT khi đủ năm điều kiện workspace.

## Dependencies & Execution Order

- Setup và foundational đi trước ba câu chuyện. T002 chuẩn bị fixture cho T015.
- US1 hoàn tất trước các tác vụ tích hợp US2 và US3 vì hai câu chuyện dùng chung danh sách. Các bộ test độc lập với hành vi câu chuyện khác.
- US2 và US3 dùng chung đồng bộ snapshot. Làm xong cập nhật đọc trước T017 để kiểm thử tương tác giữa hai nguồn.
- T018 và T019 chạy sau cả ba câu chuyện. Converge xử lý các thiếu sót trước khi hoàn tất review.

### Parallel Opportunities

- T005 và T006 có thể soạn cùng lúc vì khác tệp. T009 và T010 có thể soạn cùng lúc sau khi phần danh sách sẵn sàng.
- T013, T014 và T015 có thể soạn cùng lúc trên ba tệp riêng sau khi harness live sẵn sàng.

## Implementation Strategy

1. Hoàn thành US1 và xác nhận chuông phản ánh snapshot. Đây là lát cắt MVP.
2. Hoàn thành US2 và xác nhận phản hồi khi việc đánh dấu đọc bị từ chối.
3. Hoàn thành US3 rồi chạy lại ba câu chuyện, gồm kiểm chứng mã tài khoản và việc đồng bộ sau nối lại.
4. Nghiệm thu đầy đủ theo Gate 2 và điều kiện PASS của workspace.
