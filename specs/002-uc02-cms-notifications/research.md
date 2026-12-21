# Research — UC-02.1–02.3 Web CMS

## Một kết nối theo phiên CMS

**Decision** — Giữ `AppProviders` làm điểm mở EventSource, theo dõi access token hiện hành và gửi `audience=cms`. Mở lại hoặc khôi phục kết nối thì đồng bộ danh sách. Trình duyệt nối lại khi EventSource ở trạng thái CONNECTING. Khi nguồn báo lỗi và đã chuyển sang CLOSED, chạy một lần đồng bộ qua Axios để trình xử lý 401 hiện có có thể làm mới hoặc kết thúc phiên.

**Rationale** — Kiểm tra đồ thị tại worktree xác nhận `AppProviders` và `CmsLayout` là điểm vào, truy vấn có sẵn dùng `GET /notifications/me` và `PATCH /notifications/:id/read`. Trace chưa phân giải các import qua alias. Đối chiếu code xác nhận `AppProviders.NotificationStream` gọi `useNotificationStream`, `CmsLayout` dựng `SideBar`, và cả `SideBar` lẫn `Header` gọi hai hook danh sách/đánh dấu đọc. UC-01 đã theo dõi thay đổi access token và dọn cache khi đăng xuất. EventSource không chuyển mã HTTP lỗi cho hook. [WHATWG EventSource processing model](https://html.spec.whatwg.org/multipage/server-sent-events.html#processing-model)

**Alternatives considered** — Timer reconnect riêng sẽ trùng với trình duyệt. Thêm cách làm mới token trong module thông báo sẽ lặp logic Axios và AuthProvider.

## Snapshot và cập nhật trực tiếp

**Decision** — Dùng một truy vấn theo user ID, nhận snapshot có bộ đếm từ backend. Kết quả GET là nguồn xác nhận. Với SSE hợp lệ và PATCH thành công, thực hiện cập nhật xác nhận theo ID sau khi hủy truy vấn cũ đang chạy, rồi đồng bộ snapshot. Truyền AbortSignal đến Axios, giữ thời gian và thứ tự của mục cũ khi cập nhật trạng thái đọc, bỏ qua sự kiện tạo trùng hoặc sai tài khoản. Chặn cập nhật từ callback cũ kể cả callback đã bắt đầu chờ trước khi dọn luồng.

**Rationale** — Cache toàn cục hiện nhận một mảng và UI tự đếm. Snapshot GET chạy đồng thời có thể ghi đè mục mới, lùi trạng thái đọc hoặc làm xuất hiện dữ liệu của phiên trước. Hủy request có tín hiệu, ghi theo ID và tải lại giữ cùng một nguồn trạng thái server.

**Alternatives considered** — Chỉ prepend sẽ bỏ lỡ sự kiện khi nối lại. Chỉ tải lại sau mỗi sự kiện làm chậm hiển thị theo độ trễ của một lượt HTTP.

## Chuông thông báo và điều hướng

**Decision** — Giữ chuông, popover và điều hướng có sẵn. Điều chỉnh cả hook và hai bề mặt đang dùng hook. Tên loại tiếng Việt lấy theo loại sự kiện, dùng nhóm Chung cho loại cũ/chưa nhận diện. Mục `OWNER_APPLICATION_SUBMITTED` mở `/admin/owners` nếu vai trò hiện tại là Admin. Một mục đã đọc có thể mở lối tắt mà không cần gọi PATCH lần nữa.

**Rationale** — `SideBar` dùng chung phần nội dung giữa trạng thái mở rộng và thu gọn. `Header` còn được export và có logic tương tự. So khớp chữ tự do đang bỏ sót hồ sơ tiếng Việt và có thể điều hướng nhầm. Đây là chỉnh hành vi trên giao diện hiện có.

**Alternatives considered** — Thêm trang thông báo riêng hoặc trình điều hướng cho mọi loại sự kiện vượt phạm vi các lối tắt hiện có.

## Kiểm thử full-stack

**Decision** — Dùng Playwright của CMS cùng backend commit `d2cc1d1` hoặc bản kế thừa đã kiểm chứng. Dựng schema local riêng và phát sự kiện nộp hồ sơ qua API thật trong kịch bản Admin. Dùng phiên Owner để kiểm tra tài khoản độc lập và một sự kiện dành cho Owner. Chuẩn bị fixture qua kết nối local, giữ tiền tố `e2e-` và kiểm chứng schema đã được dọn.

**Rationale** — Test đã có chạy với route giả lập UC-01. Helper UC-01 dùng đường dẫn cố định tới repo bên cạnh và chỉ dọn tiền tố UC-01. UC-02 cần một lượt live có phạm vi dữ liệu/tài khoản và đường dẫn backend rõ ràng, chạy được từ worktree.

**Alternatives considered** — Dùng fixture sẵn trong database chia sẻ khiến khó chứng minh cách ly và dọn dữ liệu sạch. SSE giả lập thích hợp với kiểm thử xác định, còn nghiệm thu cần luồng backend thực.
