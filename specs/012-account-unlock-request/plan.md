# Implementation Plan: Yêu cầu mở khóa tài khoản trên Web CMS

**Branch**: `012-account-unlock-request` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/012-account-unlock-request/spec.md`

## Summary

Bắt buộc lý do khi khóa tài khoản; màn đăng nhập hiện lý do và cho gửi yêu cầu; trang "Yêu cầu mở khóa" thêm phần tài khoản. Lý do các lựa chọn ở [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: React 19, Ant Design 6, TanStack Query 5, Axios, React Router 7. Không thêm dependency.

**Storage**: Không có; bộ nhớ đệm TanStack Query

**Testing**: Vitest, Playwright (giả lập API và live với `be-datn` thật)

**Project Type**: web app (CMS)

**Performance Goals**: Trang yêu cầu thêm hai lời gọi đếm nhẹ (`limit=1`); chỉ đọc danh sách của phần đang mở

**Constraints**: Không sửa `package.json`, `.env`, cấu hình; không sửa backend; cần backend spec 023

**Scale/Scope**: 3 user story, 15 yêu cầu, 4 component mới, 2 component tách ra dùng chung

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module, vai trò | Đạt. `auth`, `admin/users`, `admin/unlock-requests` sửa tại chỗ; phần dùng chung giữa `owner` và `auth` đặt ở `src/shared` |
| II. Phiên CMS | Đạt. Qua Axios client chung; gửi yêu cầu không tạo phiên; `401` của nó không đụng tới phiên (R4); mật khẩu không lưu (R3) |
| III. Vận hành | Đạt. Khóa, mở khóa, từ chối có xác nhận và hiện phản hồi của backend |
| IV. Giao diện, kiểu dữ liệu | Đạt. `Tabs`, `Modal`, `Form`, `Alert` của Ant Design; token `--cms-*` có sẵn; TanStack Query |
| V. Đơn giản, kiểm chứng | Đạt. Dùng lại `useConfirmedAction`, `useListParams`, `useKeepPageInRange`, `UnlockRequest` |

Kiểm tra lại sau thiết kế: đạt.

## Giao diện

Không đổi bảng màu, font hay bố cục. Phần trạng thái khóa nằm trong thẻ đăng nhập 440px hiện có, dùng `Alert` đỏ (lý do), xanh (đang chờ), vàng (bị từ chối) như phần của địa điểm. Hàng đợi tài khoản dùng đúng bảng của địa điểm, thay cột đầu.

## Blast radius

- `axiosClient`: thêm một đường dẫn vào danh sách bỏ qua làm mới phiên; không đổi các đường dẫn khác.
- `LoginPage`: luồng đăng nhập thường giữ nguyên; `AuthProvider` không đổi.
- `UnlockRequestPanel` và `AdminUnlockRequestsPage` được tách phần dùng chung; test có sẵn giữ nguyên.
- `NotificationBell`: thêm một loại, không đổi loại cũ.
- Tính năng chạm vào đăng nhập và khóa tài khoản (auth), nên cần duyệt ở GATE 2.
- `src/shared/services/mock/cmsMockService.ts` đang có một dòng sửa chưa commit không thuộc tính năng này: không chạm vào, không commit.

## Thứ tự phát hành

1. Hợp nhất [cmtan04/DATN_BE#37](https://github.com/cmtan04/DATN_BE/pull/37), chạy migration, bật backend.
2. Phát hành CMS. Giữa hai bước, khóa tài khoản không có lý do sẽ báo lỗi.

## Project Structure

### Documentation (this feature)

```text
specs/012-account-unlock-request/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/account-unlock-ui.md
└── checklists/{requirements,ux,security}.md
```

### Source Code (repository root)

```text
src/shared/
├── components/LockNotice/                       # tách từ UnlockRequestPanel (R5)
├── services/axiosClient.ts                      # R4, kèm axiosClient.test.ts mới
└── services/mock/cmsMockAdapter.ts              # R10, kèm test
src/modules/auth/
├── api/{auth.api,auth.endpoints,auth.errors}.ts # gửi yêu cầu, đọc lock
├── types/index.ts                               # AccountLock, AskUnlockInput
└── pages/LoginPage/{index,BlockedAccount}.tsx   # kèm LoginPage.test.tsx
src/modules/admin/users/
├── api.ts                                       # đổi trạng thái
├── hooks/{useUserStatus,useAdminUsers}.ts
├── components/LockUserModal/index.tsx           # test ở trang dùng nó
└── pages/AdminUsersPage/index.tsx               # kèm test
src/modules/admin/unlock-requests/
├── api.ts                                       # API tài khoản
└── pages/AdminUnlockRequestsPage/
    ├── index.tsx                                # tiêu đề, tab
    ├── UnlockRequestQueue.tsx                   # tách từ index.tsx (R6)
    ├── LocationRequests.tsx, AccountRequests.tsx
    └── RejectModal.tsx                          # nhận câu chữ và hàm gửi
src/modules/owner/locations/components/UnlockRequestPanel/index.tsx
src/modules/notifications/components/NotificationBell.tsx
e2e/cms-account-unlock.spec.ts, e2e/cms-account-unlock-live.spec.ts
e2e/uc09-admin-users-owners.spec.ts              # lý do bắt buộc
e2e/cms-location-unlock.spec.ts, e2e/cms-location-unlock-live.spec.ts  # số đang chờ của đúng tab
```

**Structure Decision**: Sửa trong các module có sẵn; chỉ tách phần thật sự dùng ở hai nơi.

## Complexity Tracking

Không có vi phạm.
