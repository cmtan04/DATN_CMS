# Quickstart: Nối CMS với API mới (đợt 1)

## Chuẩn bị

- `be-datn` ở `develop`, đã `npm install` và `npm run build`; MySQL cục bộ cổng 3306.
- Kiểm thử thật tự tạo và xóa schema tạm, không chạm dữ liệu của ứng dụng.

## Kiểm tra tự động

```powershell
npm run lint
npm run build
npm test
npx playwright test
$env:LIVE_E2E = "1"; npx playwright test cms-api-integration-live
```

Kỳ vọng: 0 lỗi. Trước khi sửa mã, chạy lấy mốc và ghi lại các ca đã hỏng sẵn (`docs/task.md` có nêu một ca).

## Kịch bản tay

1. **Hoàn tiền**: mở `/admin/refunds?status=PENDING`, nhận chuyển một yêu cầu. Cửa sổ vẫn mở và hiện ô mã giao dịch. Nhập mã, ghi nhận. Lọc "Đã hoàn tiền" thấy yêu cầu và mã.
2. **Hỏi đáp**: khách gửi câu hỏi. Chủ cơ sở chọn thông báo, trả lời có số điện thoại thì bị từ chối và chữ đang soạn còn nguyên; bỏ số rồi gửi được.
3. **Kiểm duyệt**: Quản trị viên tìm câu đó và ẩn. Chủ cơ sở thấy nhãn "Đã ẩn", không có nút Sửa.
4. **Bộ lọc**: lọc địa điểm "Bị khóa"; đổi thứ tự người dùng; thêm địa điểm chỉ thấy mục đang bật.
5. **Liên hệ**: đơn còn 5 ngày hiện thời điểm mở; đơn còn 1 ngày hiện số và email.

Kiểm tra cả giao diện sáng, tối và chiều rộng 768px.
