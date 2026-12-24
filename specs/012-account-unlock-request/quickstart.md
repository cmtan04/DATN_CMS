# Quickstart: 012-account-unlock-request

```powershell
npm run lint; npm test; npm run build; npx playwright test
```

Bộ live dùng `be-datn` nhánh `023-account-unlock-request` (hoặc `develop` sau khi hợp nhất) đã build, MySQL local với schema tạm và tài khoản `e2e-*`, tự xóa khi xong. Đặt `VITE_API_BASE_URL` (`127.0.0.1` và cổng còn trống), `BE_WORKTREE` nếu không dùng `../be-datn`, `PLAYWRIGHT_PORT` nếu cổng 5174 bận; không ghi giá trị vào tài liệu.

```powershell
$env:LIVE_E2E = '1'; npx playwright test cms-account-unlock-live.spec cms-location-unlock-live.spec; Remove-Item Env:LIVE_E2E
```

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Khóa với lý do trống, chỉ khoảng trắng; ô nhập giới hạn 500 | Lỗi tại ô nhập; không gửi |
| 2 | Khóa với lý do có khoảng trắng hai đầu | Một `PATCH` với lý do đã cắt; hộp thoại đóng; hồ sơ đang mở hiện "Bị khóa"; đọc lại người dùng và yêu cầu |
| 3 | Khóa, không có trả lời; bấm liên tiếp, Esc khi đang gửi | "Chưa rõ kết quả"; một yêu cầu; hộp thoại và lý do còn nguyên; hồ sơ đang mở đóng lại |
| 4 | Dòng và hồ sơ của chính mình | Nút khóa mờ |
| 4b | Mở khóa từ trang người dùng: thành công; không có trả lời | Xác nhận nêu tên; một `PATCH` `{ status: 0 }`; đọc lại người dùng và yêu cầu; "Chưa rõ kết quả" |
| 5 | Đăng nhập tài khoản bị khóa có `lock` | Lý do, thời điểm; ô đăng nhập biến mất; tiêu điểm ở phần mới; `localStorage` không có token và mật khẩu |
| 6 | `lock` có `reason`, `lockedAt` rỗng | "Không có lý do được lưu"; "Tài khoản đang bị khóa" |
| 7 | `401` sai mật khẩu; `AUTH_ACCOUNT_BLOCKED` không có `lock` | Chỉ câu báo lỗi, ô đăng nhập còn nguyên |
| 8 | Gửi lời nhắn có khoảng trắng hai đầu | `POST` đúng email, mật khẩu, lời nhắn đã cắt; hiện đang chờ; không còn ô gửi |
| 9 | Lời nhắn trống; ô nhập giới hạn 1000 | Lỗi tại ô nhập; không gửi |
| 10 | `lock.unlockRequest` bị từ chối | Lý do từ chối, lời nhắn cũ, ô gửi |
| 11 | "Kiểm tra lại": thành công; `lock` mới; `401` khác; `429`; mất mạng | Vào CMS; cập nhật; về ô đăng nhập giữ email, bỏ mật khẩu; tiêu điểm ở ô email; giữ nguyên kèm lỗi (hai ca cuối); khi đang kiểm tra mọi nút khác bị khóa |
| 12 | "Dùng tài khoản khác" | Ô đăng nhập, email và mật khẩu trống, không còn lý do hay câu lỗi cũ, tiêu điểm ở ô email |
| 13 | Gửi bị `401` khi trình duyệt còn `refreshToken` cũ | Không gọi `/auth/refresh-token`; token cũ còn nguyên |
| 14 | Gửi bị `409`; gửi không có trả lời | Câu của hệ thống; "Chưa rõ kết quả"; lời nhắn còn nguyên; khi đang gửi mọi nút khác bị khóa |
| 15 | Bộ đệm truy vấn và mutation sau khi gửi thành công và thất bại | Không chứa mật khẩu |
| 16 | Mở trang yêu cầu; `?tab=accounts`; đổi tab khi đang có `search`, `page` | Đúng phần; hai số đang chờ; tham số cũ bị bỏ |
| 17 | Phần tài khoản: lọc, tìm, trang, người không có họ tên, người không còn bị khóa | Đúng tham số gửi đi; hiện như spec |
| 18 | Mở khóa từ hàng đợi | Xác nhận nêu tên; `PATCH` `{ status: 0 }`; đọc lại danh sách, số đang chờ, người dùng |
| 19 | Từ chối: trống, có lý do, `409` | Lỗi tại ô; `PATCH` đúng; câu của hệ thống và hộp thoại tự đóng khi yêu cầu đã xử lý |
| 20 | Danh sách đang đọc lại hoặc lỗi | Nút mờ hoặc không có |
| 21 | Bấm thông báo mới ở chuông | Đánh dấu đã đọc, tới `?tab=accounts`, đọc lại |
| 22 | Toàn bộ test có sẵn của hàng đợi và phần gửi yêu cầu địa điểm | Đạt; chỉ sửa phần SC-004 cho phép; phép kiểm trang và bộ lọc bỏ qua lời gọi đếm (`limit=1`) |
| 23 | Dữ liệu mẫu: đăng nhập người 105, gửi, đăng nhập Quản trị viên, từ chối, gửi lại, mở khóa | Đúng từng trạng thái; mở khóa xong người 105 không còn bị báo khóa |
| 24 | Live: khóa Chủ cơ sở, họ gửi yêu cầu, Quản trị viên từ chối, gửi lại, mở khóa, "Kiểm tra lại" | Đúng dữ liệu trong DB; Chủ cơ sở vào được CMS |
| 25 | Chỉ dùng bàn phím ở màn đăng nhập và hàng đợi; giao diện sáng, tối, 375px | Làm được hết; không tràn ngang; tương phản đạt WCAG AA |
