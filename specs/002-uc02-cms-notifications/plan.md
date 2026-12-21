# Implementation Plan: Quản lý thông báo cá nhân trên CMS

**Branch**: `002-uc02-cms-notifications` | **Date**: 2026-12-18 | **Spec**: [spec.md](spec.md)

**Input**: Đặc tả UC-02.1–02.3, SRS Tuần 4 §4.2 và NFR-02, hợp đồng backend UC-02 đã kiểm chứng trên MySQL local.

## Summary

Bổ sung dữ liệu loại thông báo và bộ đếm vào chuông CMS, phản hồi cập nhật đã đọc và đồng bộ lịch sử sau khi nối lại. Dùng module thông báo hiện tại với snapshot theo tài khoản, EventSource của ứng dụng và cùng một nguồn dữ liệu cho các bề mặt chuông.

## Technical Context

**Language/Version**: TypeScript 6 và React 19.

**Primary Dependencies**: Vite 8, Ant Design 6, TanStack Query 5, Axios, React Router 7 và EventSource trình duyệt.

**Storage**: Lịch sử ghi ở backend, snapshot trong QueryClient của CMS theo user ID.

**Testing**: Vitest, Playwright Chromium giả lập và live full-stack với `be-datn` cùng MySQL local cổng 3306.

**Target Platform**: Web CMS cho Admin và Chủ cơ sở.

**Project Type**: Ứng dụng web Vite.

**Performance Goals**: Danh sách mới sau khi nối lại. Trong lượt live local với kết nối ổn định, đo từ lúc gửi yêu cầu kích hoạt sự kiện thật đến lúc mục hiển thị. Khoảng đo gồm cả xử lý trước khi phát, dùng làm cận trên cho mục tiêu <1 giây của NFR-02.

**Constraints**: Giữ phân quyền CMS, xử lý token qua vòng đời hiện có, không ghi credential ra log và không đưa vào query key. Dùng API tương thích hiện tại, không sửa tệp cấu hình bảo vệ.

**Scale/Scope**: Một kết nối đang hoạt động mỗi phiên CMS, các biến thể chuông hiện có, ba câu chuyện UC-02.1–02.3.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Kiểm tra ở đầu và sau thiết kế |
|---|---|
| I. Module-Isolated Architecture & Role Separation | Đạt. Module notifications giữ API và dữ liệu. Lối tắt chỉ áp dụng cho Admin và dùng route đã bảo vệ. |
| II. Strict CMS Session Isolation & Auth Hygiene | Đạt. Dùng Axios, AuthProvider và EventSource xác định audience, giới hạn cache theo tài khoản và loại bỏ cập nhật từ phiên đã dọn. |
| III. Operational Reliability for Real-Time & QR Workflows | Đạt. Tự nối lại, lấy lại mục bị lỡ, kiểm thử lỗi mạng và lỗi phiên. |
| IV. Design System Consistency & Type Safety | Đạt. Dùng Ant Design và SCSS hiện có, ưu tiên truy cập bàn phím, đưa trạng thái server vào TanStack Query. |
| V. Pragmatic Verification & Simplicity | Đạt. Tái sử dụng tooling và có các lượt unit, mocked/live E2E, lint, typecheck, build và review độc lập. |

## Project Structure

### Documentation (this feature)

```text
specs/002-uc02-cms-notifications/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── cms-notifications.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/providers/AppProviders.tsx
├── modules/notifications/
│   ├── api/notificationsApi.ts
│   └── hooks/{queryKeys,useNotifications,useNotificationStream}.ts
└── shared/
    ├── types/cms.ts
    └── components/{SideBar,Header}/
e2e/
├── uc02-notifications.spec.ts
└── uc02-notifications-live.spec.ts
```

**Structure Decision**: Giữ điểm vào SSE hiện hành. Thay đổi code tập trung trong module notifications, model dùng chung và các điểm mở chuông hiện có. Mở rộng kiểm thử cho đường gọi API, cập nhật cạnh tranh, giao diện và phân quyền. Chuẩn bị live theo [quickstart.md](quickstart.md).

## Complexity Tracking

Không có ngoại lệ constitution.
