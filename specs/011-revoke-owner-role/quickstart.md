# Quickstart: 011-revoke-owner-role

```powershell
npm run lint; npm test; npm run build; npx playwright test uc09-admin-users-owners.spec smoke.spec routes-ui-audit.spec
```

Bộ live dùng `be-datn` `develop` đã build, MySQL local với schema tạm và tài khoản `e2e-*`, tự xóa khi xong. Đặt `VITE_API_BASE_URL` (địa chỉ `127.0.0.1` và cổng còn trống), `BE_WORKTREE` nếu không dùng `../be-datn`, và `PLAYWRIGHT_PORT` nếu cổng 5174 đang chạy app khác; không ghi giá trị vào tài liệu.

```powershell
$env:LIVE_E2E = '1'; npx playwright test cms-revoke-owner-live.spec; Remove-Item Env:LIVE_E2E
```

| # | Kịch bản | Kết quả mong đợi |
|---|---|---|
| 1 | Danh sách có đủ chờ duyệt, đã duyệt, từ chối, và người đã duyệt nhưng `userRole` khác 1 | Chỉ người đã duyệt có `userRole` 1 có nút, ở dòng và ở hồ sơ |
| 2 | Không có gì chặn, 3 địa điểm bật, nhập lý do có khoảng trắng hai đầu, xác nhận | Một yêu cầu với lý do đã cắt; báo đã ẩn 3 địa điểm; hộp thoại và hồ sơ đóng; các danh sách ở FR-007 được đọc lại |
| 3 | Lý do trống hoặc chỉ có khoảng trắng | Lỗi tại ô nhập; không gửi |
| 4 | `payoutsWithoutAccount` khác 0 | Nêu số khoản và số tiền; vẫn gỡ được |
| 5 | Cả ba loại chặn khác 0 | Nêu đủ ba loại, đúng liên kết; không có ô lý do, không có nút xác nhận |
| 6 | Đang bị chặn, xử lý xong, "Kiểm tra lại" | Ô lý do và nút xác nhận hiện ra |
| 7 | Xem trước báo được, gửi thì `409` | Hiện `message`; chuyển sang danh sách việc còn lại |
| 8 | Đọc bản xem trước lỗi | Báo lỗi, "Thử lại"; không xác nhận được; danh sách được đọc lại |
| 9 | Gửi nhưng mất kết nối | "Chưa rõ kết quả"; đọc lại; nút xác nhận mờ cho tới khi đọc xong |
| 10 | Như 9 nhưng thật ra đã gỡ, đọc lại trả `400` | Nêu tài khoản không phải Chủ cơ sở; không xác nhận được |
| 11 | Đang gửi: bấm liên tiếp, Esc, bấm ra ngoài | Một yêu cầu; hộp thoại vẫn mở |
| 12 | Không có địa điểm nào bật; không có họ tên | Câu dành cho 0 địa điểm; hiện email; liên kết đơn không lọc |
| 13 | Gỡ người cuối cùng ở trang cuối | Danh sách lùi về trang còn dữ liệu |
| 14 | Dữ liệu mẫu: người 102, 202 và 205 | 102 bị chặn; 202 nêu khoản còn nợ, gỡ xong địa điểm bị ẩn; 205 gỡ được; người đã gỡ rời danh sách |
| 15 | Live: có đơn đã xác nhận thì bị chặn; kết thúc đơn, kiểm tra lại, gỡ | Vai trò là khách hàng, địa điểm ẩn, một thông báo có lý do; phần gỡ (từ lúc mở hộp thoại) dưới 1 phút |
| 16 | Còn đơn chưa kết thúc và `payoutsWithoutAccount` khác 0 | Nêu cả việc đang chặn và khoản còn nợ; không xác nhận được |
| 17 | Duyệt ngay trong hồ sơ đang mở | Nút "Gỡ vai trò" hiện trong hồ sơ |
| 18 | Mở từ hồ sơ, bản xem trước trả `400`, đóng hộp thoại | Hồ sơ cũng đóng |
