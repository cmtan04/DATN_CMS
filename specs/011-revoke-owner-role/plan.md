# Implementation Plan: Gỡ vai trò chủ phòng trên Web CMS

**Branch**: `011-revoke-owner-role` | **Date**: 2026-12-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/011-revoke-owner-role/spec.md`

## Summary

Thêm nút "Gỡ vai trò" vào trang chủ phòng và một hộp thoại: đọc bản xem trước, nêu việc còn chặn hoặc nhận lý do, rồi gửi yêu cầu gỡ. Lý do các lựa chọn ở [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6

**Primary Dependencies**: React 19, Ant Design 6, TanStack Query 5, Axios, React Router 7. Không thêm dependency.

**Storage**: Không có; bộ nhớ đệm TanStack Query

**Testing**: Vitest, Playwright (giả lập API và live với `be-datn` thật)

**Project Type**: web app (CMS)

**Performance Goals**: Một lần đọc khi mở hộp thoại, một yêu cầu cho mỗi lần xác nhận

**Constraints**: Không sửa `package.json`, `.env`, cấu hình; không sửa backend

**Scale/Scope**: 3 user story, 12 yêu cầu, 1 hộp thoại, 2 nút

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module, vai trò | Đạt. Nằm trong `src/modules/admin/owners`; chỉ dùng thêm khóa bộ nhớ đệm của `users`, `locations`, `unlock-requests` cùng nhóm admin |
| II. Phiên CMS | Đạt. Gọi qua Axios client chung; backend quyết định quyền |
| III. Vận hành | Đạt. Thao tác ảnh hưởng lớn có xác nhận và hiện đủ phản hồi của backend |
| IV. Giao diện, kiểu dữ liệu | Đạt. `Modal`, `Form`, `Alert` của Ant Design; TanStack Query |
| V. Đơn giản, kiểm chứng | Đạt. Dùng lại `useConfirmedAction`, `useKeepPageInRange`, `extractApiError`, `formatCurrency` |

Kiểm tra lại sau thiết kế: đạt.

## Blast radius

- Các hàm sửa trong module `owners` không có nơi gọi nào ở ngoài module.
- `cmsMockAdapter` chỉ dùng ở chế độ dữ liệu mẫu và test của nó.
- Tính năng đổi vai trò tài khoản (identity), nhưng CMS chỉ gọi API đã có; không sửa phân quyền hay phiên đăng nhập của CMS.
- `src/shared/services/mock/cmsMockService.ts` đang có một dòng sửa chưa commit không thuộc tính năng này: không chạm vào, không commit.

## Project Structure

### Documentation (this feature)

```text
specs/011-revoke-owner-role/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/revoke-owner-ui.md
└── checklists/{requirements,ux,safety}.md
```

### Source Code (repository root)

```text
src/modules/admin/owners/
├── api/owner.api.ts, owner.endpoint.ts        # hai lời gọi mới
├── types/owner.types.ts                       # kiểu dữ liệu
├── hooks/queryKeys.ts                         # khóa bản xem trước
├── hooks/useAdminOwnerQueries.ts              # canRevoke, fullName
├── hooks/useAdminOwnerManagement.ts           # onRevoke, giữ trang hợp lệ
├── config/ownerColumns.tsx                    # nút ở dòng
├── components/RevokeOwnerModal/index.tsx      # mới, kèm index.test.tsx
└── pages/AdminOwnersPage/index.tsx            # nút ở hồ sơ, mở hộp thoại; index.test.tsx mới
src/shared/services/mock/cmsMockAdapter.ts     # API dữ liệu mẫu
e2e/uc09-admin-users-owners.spec.ts            # thêm luồng
e2e/cms-revoke-owner-live.spec.ts              # mới, kèm helper seed
```

**Structure Decision**: Một component mới trong module có sẵn, còn lại sửa tại chỗ.

## Complexity Tracking

Không có vi phạm.
