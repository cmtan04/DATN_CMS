# Research: Nối CMS với API mới (đợt 1)

Khảo sát bằng cách đọc trực tiếp mã CMS và backend trên `origin/develop`.

## R1. Trạng thái trên URL

- **Decision**: Hook `useListParams(config)` trả `page`, `limit`, `keyword`, `filterValues`, `sortBy`, `sortOrder` và các hàm đổi, khớp với thuộc tính của `DataToolbar`.
- **Rationale**: Năm hook hiện có lặp cùng một đoạn khoảng 90 dòng. Ba danh sách mới sẽ là bản chép thứ sáu tới thứ tám.
- **Alternatives considered**: Chép tiếp: thêm khoảng 270 dòng lặp. Chuyển cả năm hook cũ sang: ngoài phạm vi, dễ gây lỗi hồi quy.

## R2. Cửa sổ hoàn tiền sau khi thao tác

- **Decision**: Trang giữ bản sao yêu cầu đang mở. Nhận chuyển thành công thì trộn toàn bộ phản hồi của `manual-claim` vào bản sao: số tiền, tài khoản, trạng thái, người giữ, `updatedAt`. Giữa bản sao và dòng trong danh sách, bên có `updatedAt` mới hơn thắng.
- Thao tác khác thành công thì đóng cửa sổ. Thao tác bị từ chối thì tải lại danh sách; nếu yêu cầu không còn trong danh sách, các nút bị khóa và có lời nhắc mở lại yêu cầu. Ngoại lệ: đang chuyển tay do chính mình giữ thì không khóa, vì tiền có thể đã chuyển và phải sửa được mã giao dịch; chỉ khóa khi dòng tải lại cho thấy trạng thái hoặc người giữ đã đổi.
- Tài khoản không đổi được khi đang chuyển tay (`PUT /transactions/refund-account` chỉ nhận ở `NEEDS_BANK_INFO`), nên dữ liệu trả về lúc nhận là dữ liệu cuối.
- **Rationale**: API không có chi tiết từng yêu cầu. Đang lọc "Chờ xử lý" thì yêu cầu rời danh sách ngay khi được nhận, mà bước tiếp theo nằm trong chính cửa sổ đó.
- **Alternatives considered**: Tìm lại theo mã đơn: thêm một lệnh gọi mà không chắc trả về một dòng.

## R3. Lỗi khi ghi

- **Decision**: Lỗi hiện bằng thông báo với lý do từ backend, cửa sổ và biểu mẫu giữ nguyên, danh sách được tải lại.
- **Rationale**: Lỗi 409 nghĩa là dữ liệu trên màn hình đã cũ. Tải lại giúp các nút khớp trạng thái thật.
- Các thao tác không tự thử lại. `manual-claim` gọi lại bởi cùng người cho cùng kết quả, nên mất mạng thì bấm lại được.

## R4. Danh mục đã tắt

- **Decision**: Lọc `isActive !== false` ở biểu mẫu; thêm lại loại hình địa điểm đang dùng với đuôi "(đã ngừng)".
- **Rationale**: Backend trả cả mục đã tắt và từ chối `400` khi gắn mới, nhưng cho giữ loại đang dùng.
- Sửa địa điểm không gửi danh sách tiện ích (`useCreateLocationWorkflow`), nên không cần xử lý tiện ích đã tắt khi sửa.

## R5. Nhãn vai trò

- **Decision**: Dùng hằng `ADMIN_USER_ROLE`, `OWNER_USER_ROLE`, `CUSTOMER_USER_ROLE` của `modules/auth/utils/role`.
- **Rationale**: Bảng nhãn viết số trực tiếp nên bị đảo so với `UserRole` của backend (0 quản trị, 2 khách).

## R6. Dữ liệu mẫu

- **Decision**: Dữ liệu mẫu trả đúng dạng API thật cho hoàn tiền và hỏi đáp, gồm lọc, phân trang và các bước chuyển tay. Bỏ các nhánh `isMockModeEnabled()` trong màn hoàn tiền. Đổi `STORAGE_KEY` của dữ liệu mẫu sang `v3`, vì bản đã lưu trong trình duyệt có dạng cũ.
- **Rationale**: Nhánh riêng khiến màn hình chạy hai luồng khác nhau, và luồng mẫu đang che lỗi của luồng thật.

## R7. Thứ tự và tìm kiếm

- `sortBy=date` của hoàn tiền là ngày tạo yêu cầu, nên nhãn là "Ngày yêu cầu", không phải "Thời gian hủy".
- `search` của câu hỏi và hoàn tiền không phân biệt dấu tiếng Việt chữ thường, chữ hoa ở backend; CMS chỉ gửi nguyên văn đã cắt khoảng trắng.
- Trang vượt quá `max(1, totalPages)` thì đặt lại về trang cuối.
- Hỏi đáp nhận tối đa 50 dòng mỗi trang, các danh sách khác 100. `useListParams` nhận `maxLimit` và cắt giá trị trên URL; `DataTable` nhận `pageSizeOptions` tùy chọn, mặc định như cũ.
