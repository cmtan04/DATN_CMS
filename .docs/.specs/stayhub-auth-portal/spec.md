# Đặc tả Thiết kế: Cổng Đăng Nhập & Xác Thực StayHub CMS

## 1. Tổng quan & Mục tiêu

- **Dự án Stitch**: `StayHub CMS - Hệ thống Quản lý Đặt chỗ & Khách sạn`
- **Project ID**: `13416173372182206839`
- **Screen ID**: `7f6b2c96e4344c868bf92a27a1fc9b79`
- **Design System ID**: `assets/066d5353d3074cb9bbe7f6cc68aa9a0a` (**Executive Hospitality Console**)
- **Mục tiêu**: Thiết kế màn hình Đăng nhập (Auth Portal) cho hệ thống CMS quản lý khách sạn và đặt phòng StayHub, áp dụng phong cách hiện đại với hiệu ứng *Dashboard Preview Background*, phục vụ đa vai trò (Quản trị viên sàn - Admin và Chủ cơ sở lưu trú - Owner).

---

## 2. Thiết kế Thị giác & Bảng màu

### 2.1 Bảng màu chủ đạo (Color Palette)
- **Nền chính (Canvas Background)**: `#F8FAFC` / `#FFFFFF` (Trắng / Slate sáng dịu mắt).
- **Sidebar & Thương hiệu (Brand & Navigation)**: `#0F172A` (Deep Navy) & `#1E293B` (Slate Navy).
- **Màu tương tác & Nhấn (Primary Accent)**: `#2563EB` (Royal Blue) & `#1D4ED8`.
- **Viền & Ngăn cách (Borders & Dividers)**: `#E2E8F0` (Slate 200).
- **Trạng thái (Semantic Colors)**:
  - Thành công / Khả dụng: `#10B981` (Emerald).
  - Cảnh báo / Chờ duyệt: `#F59E0B` (Amber).
  - Lỗi / Từ chối: `#EF4444` (Rose Red).

### 2.2 Kiểu dáng & Bo góc (Shapes & Radius)
- Bo góc vừa phải (Moderate roundness):
  - Form inputs, nút bấm, badges: `8px`.
  - Cards & Module containers: `10px` - `12px`.
  - Status dots / Micro chips: `9999px` (Pill shape).
- Font chữ: `Inter` (sans-serif), phân cấp rõ rệt từ tiêu đề đến nhãn nhập liệu.

---

## 3. Kiến trúc Giao diện (Layer Architecture)

```mermaid
flowchart TD
    subgraph Layer1["Lớp Nền: Dashboard Preview Background"]
        Sidebar["Sidebar Deep Navy (#0F172A)<br/>Logo StayHub + Menu Navigation"]
        Metrics["Hàng KPI Cards mờ ảo<br/>Doanh thu, Tỷ lệ lấp đầy, Đơn mới"]
        Charts["Biểu đồ Xu hướng & Bảng phòng cần xử lý"]
        BlurOverlay["Lớp phủ Kính mờ (Backdrop-blur: 16px)"]
    end

    subgraph Layer2["Lớp Tiền cảnh: Centered Login Card"]
        Header["Logo Badge + Tiêu đề 'StayHub CMS' + Phụ đề"]
        Form["Form Email + Mật khẩu (show/hide) + Remember me + Quên MK"]
        RoleNotice["Banner thông minh: Tự động phân quyền Admin / Owner"]
        SubmitBtn["Nút Đăng nhập hệ thống (Navy #0F172A)"]
        TrustFooter["SSL 256-bit Encryption + Trạng thái hệ thống 99.9%"]
    end

    Layer1 --> Layer2
```

### 3.1 Lớp Nền (Background Layer)
- Giả lập toàn bộ không gian làm việc của StayHub CMS phía sau lớp kính mờ viền sương (`backdrop-filter: blur(16px)` trên `rgba(248, 250, 252, 0.72)`).
- Hiển thị menu điều hướng chuyên nghiệp, dàn số liệu KPI thực tế (Doanh thu 1.25 tỷ VNĐ, Tỷ lệ lấp đầy 87.5%, 342 đơn mới) tạo sự trực quan và ấn tượng về quy mô hệ thống.

### 3.2 Lớp Tiền Cảnh (Foreground Login Card)
- Khối Card màu trắng nổi khối với đổ bóng `box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.18)`.
- Chiều rộng cố định tối đa `440px`, canh giữa màn hình chuẩn Desktop.
- Input Email & Mật khẩu có icon trực quan, hỗ trợ nút toggle mắt xem mật khẩu.
- Banner thông báo tự động điều hướng theo quyền hạn (Admin chuyển về `/admin/dashboard`, Owner chuyển về `/owner/dashboard`).
- Chứng chỉ an toàn SSL 256-bit và nhãn trạng thái vận hành ổn định.

---

## 4. Tài nguyên & Liên kết Dự án

- **Stitch Project**: `projects/13416173372182206839`
- **Stitch Screen**: `projects/13416173372182206839/screens/7f6b2c96e4344c868bf92a27a1fc9b79`
- **Ảnh chụp giao diện**: [Screenshot](https://lh3.googleusercontent.com/aida/AEtjO1UQCBfKZ9F6sN1AyObWgaFn4qmqGvr3leQJBqYxxUmyC83uQOu7XvmUpwghUnQQGAJVLnwhcN9f_W3QBMLeBvA00PdKlLpOHUSlF7TtluNyhL6kwuQAI4R1_XLOgLPvsGx4lh3k425NvZlsU8QjMlsy8pA1UsCZaVdPvn-gLp8re8U4J2hgRX-OZSM3DfWwsrZvExy_DUMM8wk8OsUCFStjhe6xpE_u2SPpCyoKwbKoP0YrCechsIkdYs6E)
