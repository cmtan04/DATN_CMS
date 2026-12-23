# Implementation Plan: Yêu cầu mở khóa, sửa địa điểm đang đóng và video (CMS)

**Branch**: `009-location-unlock-request` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)

## Summary

Form sửa đọc `GET /owner/location/:id`. Ngăn chi tiết của chủ cơ sở thêm phần yêu cầu mở khóa. Thêm trang `/admin/unlock-requests`. Bước ảnh nhận video, đổi thứ tự, chọn bìa.

## Technical Context

**Language/Version**: TypeScript 6, React 19

**Primary Dependencies**: Ant Design 6, TanStack Query 5, React Router 7, Axios. Không thêm thư viện.

**Storage**: N/A

**Testing**: Vitest; Playwright với API giả lập; Playwright với backend thật, MySQL cục bộ và schema tạm. Tải lên Cloudinary được thay bằng bản giả ở mọi ca tự động

**Target Platform**: Trình duyệt desktop và máy tính bảng, sáng và tối; không tràn ở 375px

**Constraints**: Không đổi `package.json`, `vite.config.ts`, `tsconfig*`, `.env*`; không đụng `cmsMockService.ts`

**Scale/Scope**: 1 trang mới, 2 component mới, sửa form và ngăn chi tiết. Phát hành sau `be-datn` 018

## Constitution Check

| Nguyên tắc | Kết quả |
|---|---|
| I. Tách module và vai trò | Đạt. Trang mới ở `admin/unlock-requests`, dùng lại API của `admin/locations`; phần của chủ cơ sở ở `owner/locations` |
| II. Phiên CMS | Đạt. Gọi qua `axiosClient`; tệp gửi thẳng Cloudinary như ảnh hiện nay |
| III. Độ tin cậy vận hành | Đạt. Mở khóa có xác nhận, từ chối có lý do, lỗi backend hiện nguyên văn |
| IV. Hệ thiết kế | Đạt. Ant Design, SCSS theo module, TanStack Query |
| V. Kiểm chứng và tối giản | Đạt. Dùng lại `useConfirmedAction`, `useListParams`, `DataTable`, `LocationDetailDrawer` |

## UI Design

Giữ màu, phông, bố cục hiện có. Icon của `@ant-design/icons`.

```text
Chủ cơ sở: ngăn chi tiết địa điểm bị khóa
┌ Địa điểm bị khóa từ 23/12/2026 10:00 ──────────────┐
│ Lý do: Ảnh không đúng thực tế                       │
└─────────────────────────────────────────────────────┘
┌ Yêu cầu trước bị từ chối: Vẫn còn ảnh cũ ──────────┐   (nếu có)
Lời nhắn cho quản trị viên
[                                             0/1000 ]
[Gửi yêu cầu mở khóa]
— khi đang chờ: "Đang chờ quản trị viên xử lý · gửi 23/12/2026 11:00" và lời nhắn

Admin: Yêu cầu mở khóa                       12 đang chờ
[Tìm địa điểm, chủ cơ sở...]  [Đang chờ ▾]
| Địa điểm · Lý do khóa | Chủ cơ sở · liên hệ | Lời nhắn | Gửi lúc | Trạng thái | Xem địa điểm · Mở khóa · Từ chối (hai nút sau chỉ khi đang chờ) |

Form: Ảnh và video
[Kéo thả hoặc bấm để chọn]  Tối đa 8 tệp, ít nhất 1 ảnh, tối đa 1 video. Ảnh ≤ 10 MB, video ≤ 50 MB.
[ảnh] a.jpg  [Ảnh bìa]            ↑ ↓ xóa
[ảnh] b.jpg  Đặt làm ảnh bìa      ↑ ↓ xóa
[video] c.mp4                     ↑ ↓ xóa
```

## Project Structure

```text
src/shared/types/locations.types.ts                 # kiểu chi tiết, yêu cầu
src/shared/services/upload.service.ts               # ảnh và video
src/shared/services/mock/cmsMockAdapter.ts
src/shared/components/LocationDetailDrawer/         # children
src/modules/owner/locations/{api,hooks,utils,config,pages}
src/modules/owner/locations/components/UnlockRequestPanel/     # mới
src/modules/owner/locations/components/CreateLocationModal/
src/modules/admin/unlock-requests/{api.ts,index.ts,pages/AdminUnlockRequestsPage/}  # mới
src/modules/admin/locations/api/location.api.ts     # chi tiết
src/modules/notifications/components/NotificationBell.tsx
src/app/router/AppRouter.tsx, src/shared/constants/menuConfig.tsx, src/modules/auth/utils/role.ts
e2e/cms-location-unlock.spec.ts, e2e/cms-location-unlock-live.spec.ts
```

## Rủi ro

- CMS mới chạy với backend cũ: form sửa không đọc được ảnh và dịch vụ (`404`), các phần khác vẫn sửa được. Phát hành backend trước.
- Tải video thật lên Cloudinary chỉ kiểm được bằng tay. Phần xin chữ ký video được kiểm trên backend thật với cấu hình Cloudinary giả, vì đây là chỗ backend có thể từ chối.
