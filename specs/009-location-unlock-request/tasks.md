# Tasks: Yêu cầu mở khóa, sửa địa điểm đang đóng và video (CMS)

**Input**: Design documents from `/specs/009-location-unlock-request/`

**Tests**: Bắt buộc (constitution V). Viết trước, thấy hỏng rồi mới viết mã.

## Phase 1: Setup

- [X] T001 Chạy lint, build, unit và E2E giả lập trong `quickstart.md` để lấy mốc

## Phase 2: Foundational

- [X] T002 Thêm kiểu theo `data-model.md` vào `src/shared/types/locations.types.ts`; thêm API chi tiết, gửi yêu cầu, danh sách, từ chối vào `src/shared/services/mock/cmsMockAdapter.ts` theo danh sách ở R11; ca hỏng trước trong `src/shared/services/mock/cmsMockAdapter.test.ts` cho cả vòng khóa → gửi → từ chối → gửi lại → mở khóa → bật lại (FR-015, R11)

## Phase 3: User Story 1 - Sửa khi đang đóng (P1) 🎯 MVP

- [X] T003 [US1] Ca hỏng trong `src/modules/owner/locations/hooks/useCreateLocationWorkflow.test.ts`, `src/modules/owner/locations/components/CreateLocationModal/index.test.tsx`: địa điểm khóa và ẩn nạp đủ ảnh, dịch vụ; chỉ sửa tên không gửi `media`, `services`; dịch vụ tắt vẫn tắt và có nhãn "(đang tắt)"; hai dịch vụ trùng tên; lý do khóa trong form; đọc lỗi; đọc lại giữa chừng không đổi mốc so sánh. Sửa các ca ghi lại hành vi bị gỡ: khớp theo tên và "Bật hoạt động địa điểm" trong `CreateLocationModal/index.test.tsx`, API giả `GET /locations/3` (dịch vụ thiếu `serviceId`) trong `e2e/cms-api-integration.spec.ts`
- [X] T004 [US1] `src/modules/owner/locations/`: `api/location.api.ts` đọc `/owner/location/:id` và bỏ `createUploadSignature`; `utils/createLocationRequest.ts` dùng `serviceId`, giữ `isActive`; `hooks/useCreateLocationWorkflow.ts` bỏ giới hạn trạng thái; form hiện lý do khóa, nhãn "(đang tắt)" (FR-001, FR-002, FR-003, R1, R2)

## Phase 4: User Story 2 - Xin mở khóa (P1)

- [X] T005 [US2] Ca hỏng trong `src/modules/owner/locations/components/UnlockRequestPanel/index.test.tsx`: ba trạng thái của `data-model.md`, không có lý do, lời nhắn trống và 1000 ký tự, gửi một lần, `409` đọc lại, đổi địa điểm không mang lời nhắn, địa điểm vừa mở khóa. Thêm `src/modules/owner/locations/pages/OwnerLocationsPage/index.test.tsx`: hàng và ngăn của địa điểm bị khóa không có nút bật, có nút yêu cầu
- [X] T006 [US2] Tạo `UnlockRequestPanel/{index.tsx,styles.scss}`; thêm khóa `lock(id)` và đổi `all` trong `hooks/queryKeys.ts`; hook gửi yêu cầu trong `hooks/useLocationQueries.ts` (FR-003, FR-004, FR-009, R3, R4)
- [X] T007 [US2] `config/locationColumns.tsx`, `hooks/useLocationManagement.ts` và `pages/OwnerLocationsPage`: nút "Yêu cầu mở khóa" cho hàng bị khóa, bỏ nút bật ở hàng và ngăn chi tiết (FR-005); ngăn chi tiết theo hàng mới nhất trong danh sách

## Phase 5: User Story 3 - Quản trị viên xử lý (P1)

- [X] T008 [US3] Ca hỏng trong `src/modules/admin/unlock-requests/pages/AdminUnlockRequestsPage/index.test.tsx`: mặc định đang chờ, "Tất cả" không có nút thao tác ở hàng đã xử lý, tối đa 50 mỗi trang, tìm, số đang chờ, xem địa điểm có ảnh và video, mở khóa có xác nhận, từ chối cần lý do, `409` đọc lại, khóa nút khi đang đọc, hết mục thì về trang trước, đọc lỗi
- [X] T009 [US3] Tạo `src/modules/admin/unlock-requests/`; thêm `getLocation` vào `src/modules/admin/locations/api/location.api.ts`; `children` cho `src/shared/components/LocationDetailDrawer/index.tsx` (FR-006, FR-007, FR-008, FR-009, R5, R6, R10)
- [X] T010 [US3] Gắn đường dẫn, thanh bên và quyền: `src/app/router/AppRouter.tsx`, `src/shared/constants/menuConfig.tsx`, `src/modules/auth/utils/role.ts`; thêm trang vào `e2e/routes-ui-audit.spec.ts` (FR-006, FR-014)

## Phase 6: User Story 4 và 5 - Video, thứ tự, ảnh bìa (P2, P3)

- [X] T011 [US4] [US5] Ca hỏng cho `src/shared/services/upload.service.ts` (tệp mới `upload.service.test.ts`), validator và bước ảnh: từng lý do từ chối kể cả kéo thả, nội dung xin chữ ký (`video` + `general`, `image` + `location`), video mới gửi lên có `type: "video"`, địa điểm cũ 10 tệp sửa dịch vụ vẫn lưu được, địa điểm cũ 10 tệp bỏ một còn 9, nhãn và nút ảnh bìa, đổi chỗ
- [X] T012 [US4] Ảnh và video trong `src/shared/services/upload.service.ts`, `utils/createLocationRequest.ts`, `CreateLocationMediaServicesStep`; cập nhật chỗ thay thế hàm tải trong `hooks/useCreateLocation.test.tsx` và `CreateLocationModal/index.test.tsx` (FR-010, FR-011, R7, R8)
- [X] T013 [US5] Đổi thứ tự và chọn bìa trong `CreateLocationMediaServicesStep/{index.tsx,styles.scss}` (FR-012, R9)

## Phase 7: User Story 6 - Thông báo (P2)

- [X] T014 [US6] Ca hỏng trong `src/modules/notifications/components/NotificationBell.test.tsx` rồi thêm nhãn và đích trong `NotificationBell.tsx` (FR-013, R4)

## Phase 8: Polish & Cross-Cutting

- [X] T015 `e2e/cms-location-unlock.spec.ts` với API giả lập: US1–US6, kể cả sai vai trò (FR-014)
- [X] T016 `e2e/cms-location-unlock-live.spec.ts` theo vòng ở SC-003 trên backend thật với schema tạm và dữ liệu `e2e-*`; xin chữ ký video và ảnh trên backend thật với cấu hình Cloudinary giả, còn lời gọi tới Cloudinary được chặn và trả địa chỉ giả
- [X] T017 Xem ảnh chụp trang, ngăn chi tiết và form ở 375px, 768px, 1440px, sáng và tối
- [X] T018 Chạy đủ `quickstart.md`; cập nhật `docs/usecase-audit.md` (UC-07.3, UC-07.4, UC-07.5, UC-10.1) và `docs/task.md`

## Dependencies

T001 → T002 → T003 → T004 → T005 → T006 → T007; T008 → T009 → T010 sau T002; T011 → T012 → T013 sau T004; T014 sau T006 và T009; T015–T018 sau cùng.
