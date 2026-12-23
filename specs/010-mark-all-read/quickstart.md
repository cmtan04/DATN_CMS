# Quickstart: 010-mark-all-read

```powershell
npm run lint; npm test; npm run build; npx playwright test uc02-notifications.spec
```

Bộ live dùng `be-datn` nhánh `020-mark-all-read` đã build, chạy trên MySQL local với schema tạm và tài khoản `e2e-*`, xóa khi xong. Đặt trước `VITE_API_BASE_URL` (địa chỉ `127.0.0.1` và cổng còn trống), `UC02_MYSQL_USER`, `UC02_MYSQL_PASSWORD`; không ghi giá trị vào tài liệu.

```powershell
$env:LIVE_E2E = '1'; $env:UC02_BE_WORKTREE = 'D:\DATN\.worktrees\be-mark-all-read'; npx playwright test uc02-notifications-live.spec; Remove-Item Env:LIVE_E2E, Env:UC02_BE_WORKTREE
```

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Có thông báo chưa đọc, bấm nút | Một yêu cầu; hết dấu chưa đọc; số về 0; nút mất |
| 2 | Thông báo đang hiện đã đọc hết, `unreadCount` vẫn lớn hơn 0 | Vẫn có nút |
| 3 | `unreadCount` bằng 0 | Không có nút |
| 4 | API trả lỗi, `404`, mất mạng hoặc phản hồi sai | Đúng câu lỗi ở FR-004; mọi thứ giữ nguyên; bấm lại được |
| 5 | Bấm liên tiếp khi đang gửi | Một yêu cầu |
| 6 | Đăng xuất rồi đăng nhập lại (tài khoản khác, và cùng tài khoản) khi đang gửi; yêu cầu cũ xong hoặc lỗi | Danh sách và nút của phiên mới không đổi, không hiện lỗi |
| 7 | Có thông báo mới sau khi bấm | Thông báo mới chưa đọc; nút hiện lại |
| 8 | Live: ba thông báo chưa đọc, bấm nút, tải lại trang | Danh sách từ hệ thống báo `unreadCount` bằng 0 |
| 9 | Thông báo mới đến qua SSE khi đang gửi, rồi lần tải lại lỗi | Thông báo mới vẫn chưa đọc |
| 10 | Bấm nút bằng bàn phím | Nghe được kết quả; vị trí bàn phím ở lại trong bảng |
