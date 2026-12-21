# Rà soát giao diện UC-01 trên Web CMS

**Trạng thái Spec Kit** [SẴN SÀNG]

- `/login` dành cho Admin và Owner. Sidebar có đăng xuất và mục **Tài khoản cá nhân**, mở hộp thoại hồ sơ và đổi mật khẩu (UC-01.1–.4). [Sidebar](../src/shared/components/SideBar/index.tsx) · [Hộp thoại tài khoản](../src/modules/auth/components/AccountSettingsModal/index.tsx)
- `/forgot-password` có các bước email, OTP và mật khẩu mới (UC-01.5). `/register-owner` có bước nhập hồ sơ, xác thực OTP và thông báo chờ duyệt (UC-01.7). Đăng ký Customer (UC-01.6) thuộc Web khách hàng và mobile theo SRS. [Điều hướng CMS](../src/app/router/AppRouter.tsx)

## Phát hiện

1. **UC-01.5 và UC-01.7 — Tiêu đề gần như chìm vào nền tối.** Chromium ghi nhận chữ `#0f172a` trên nền thẻ `rgb(16, 24, 39)`, tỷ lệ tương phản khoảng 1,00:1. Cả hai tiêu đề khó đọc ngay khi mở trang. Dùng màu chữ từ theme để phù hợp với nền thẻ. [Khôi phục mật khẩu](../src/modules/auth/pages/ForgotPasswordPage/styles.scss#L23) · [Đăng ký Chủ cơ sở](../src/modules/auth/pages/OwnerRegisterPage/styles.scss#L23)

**Kiểm chứng.** Playwright đạt 4/4 ca với API giả lập. Các trang công khai đã được mở bằng Chromium ở độ rộng 320, 390 và 1440 px.
