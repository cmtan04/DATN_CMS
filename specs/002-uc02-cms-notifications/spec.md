# Feature Specification: Quản lý thông báo cá nhân trên CMS

**Feature Branch**: `002-uc02-cms-notifications`

**Created**: 2026-12-18

**Status**: Draft

**Input**: Triển khai UC-02.1–02.3 trên Web CMS, theo SRS Tuần 4 §4.2 và hợp đồng UC-02 đã kiểm chứng của backend.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem thông báo cá nhân và số chưa đọc (Priority: P1)

Admin hoặc Chủ cơ sở mở chuông để xem các thông báo thuộc tài khoản đang đăng nhập.

**Why this priority**: Danh sách giúp người dùng xem các sự kiện cần xử lý, kể cả sự kiện xảy ra khi họ vắng mặt.

**Independent Test**: Đăng nhập bằng hai tài khoản CMS có dữ liệu riêng, mở chuông ở mỗi phiên và đối chiếu danh sách, thứ tự cùng số chưa đọc.

**Acceptance Scenarios**:

1. **Given** tài khoản có thông báo đã đọc và chưa đọc, **When** người dùng mở chuông, **Then** CMS hiển thị mục mới nhất trước, gồm tiêu đề, nội dung, loại sự kiện, thời điểm và trạng thái đọc. Chuông hiển thị tổng chưa đọc do hệ thống trả.
2. **Given** tài khoản chưa có thông báo, **When** người dùng mở chuông, **Then** CMS hiển thị trạng thái trống và chuông không có số chưa đọc.
3. **Given** tải danh sách thất bại, **When** người dùng mở hoặc xem lại chuông, **Then** CMS báo lỗi và có thao tác thử lại.
4. **Given** phiên hết hạn, đăng xuất hoặc đổi tài khoản, **When** giao diện hiển thị lại thông báo, **Then** dữ liệu và số chưa đọc của phiên trước biến mất.

---

### User Story 2 - Đánh dấu đã đọc (Priority: P2)

Admin hoặc Chủ cơ sở chọn một mục chưa đọc để cập nhật trạng thái. Mục nộp hồ sơ Chủ cơ sở sử dụng lối tắt xử lý hồ sơ đã có của Admin.

**Why this priority**: Trạng thái đọc giúp người dùng phân biệt việc mới với thông báo đã xem.

**Independent Test**: Đánh dấu cùng một mục hai lần và kiểm tra số chưa đọc. Thử khi mục đã bị xóa, bị từ chối hoặc mạng bị ngắt.

**Acceptance Scenarios**:

1. **Given** mục chưa đọc của người dùng, **When** thao tác được chấp nhận, **Then** mục bỏ nổi bật và số chưa đọc giảm đúng một. Chọn lặp không giảm thêm.
2. **Given** yêu cầu bị từ chối, mục không còn tồn tại hoặc mạng bị ngắt, **When** người dùng chọn mục chưa đọc, **Then** CMS báo lỗi rõ ràng, tránh xác nhận sai rằng mục đã đọc và cho phép đồng bộ lại danh sách.
3. **Given** Admin chọn thông báo thuộc loại hồ sơ Chủ cơ sở mới, **When** CMS xử lý thao tác chọn, **Then** hệ thống mở trang hồ sơ sẵn có khi mục đã đọc hoặc thao tác đánh dấu đọc thành công. Nếu cập nhật thất bại, CMS báo lỗi và giữ nguyên trang. Nội dung chữ tự do không quyết định điều hướng.

---

### User Story 3 - Nhận thông báo trực tiếp và đồng bộ lại (Priority: P3)

Admin hoặc Chủ cơ sở thấy thông báo mới trong phiên CMS mà không cần tải lại trang.

**Why this priority**: Phiên vận hành cần nhận thông báo ngay và tiếp tục làm việc sau khi kết nối gián đoạn.

**Independent Test**: Mở hai phiên CMS, phát sự kiện thật cho một tài khoản test, ngắt kết nối rồi phát thêm một sự kiện và nối lại.

**Acceptance Scenarios**:

1. **Given** phiên CMS đang kết nối, **When** thông báo của tài khoản đó đến, **Then** mục xuất hiện một lần và chuông được cập nhật mà không tải lại trang.
2. **Given** kết nối bị mất và một mục được tạo trong thời gian gián đoạn, **When** kết nối mở lại, **Then** danh sách và số chưa đọc khớp dữ liệu hiện hành, kể cả khi một mục đến từ cả hai nguồn.
3. **Given** phiên được làm mới, đăng xuất, đổi tài khoản hoặc bị thu hồi, **When** trạng thái xác thực thay đổi, **Then** kênh cũ ngừng cập nhật và phiên mới hợp lệ chỉ nhận dữ liệu của tài khoản hiện tại.

---

### Edge Cases

- Mục cũ hoặc loại chưa được CMS nhận diện vẫn có tiêu đề và nội dung. CMS dùng phân loại chung và không suy diễn lối tắt từ nội dung.
- Khi thông báo đến trong lúc tải lại danh sách hoặc đánh dấu đã đọc, một mục chỉ xuất hiện một lần và trạng thái chốt theo dữ liệu mới nhất được xác nhận.
- Bỏ qua thông báo có dữ liệu sai định dạng hoặc khác tài khoản. Phiên bị từ chối không nhận thông báo.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: CMS MUST hiển thị danh sách riêng của Admin hoặc Chủ cơ sở đang đăng nhập, theo thứ tự máy chủ trả cùng số chưa đọc của tài khoản.
- **FR-002**: CMS MUST hiển thị tiêu đề, nội dung, loại, thời điểm và trạng thái đọc, với trạng thái tải, trống, lỗi và thử lại rõ ràng trên các điểm mở chuông hiện có. Nút chuông, mục tương tác và nút thử lại phải có tên truy cập và dùng được bằng bàn phím.
- **FR-003**: CMS MUST cập nhật trạng thái và bộ đếm sau xác nhận đọc. Một hành động lặp không được giảm bộ đếm lần nữa.
- **FR-004**: CMS MUST phản hồi rõ khi việc đánh dấu đọc thất bại và đồng bộ lại khi dữ liệu không còn khớp.
- **FR-005**: CMS MUST nhận thông báo mới trong phiên web hiện tại, hợp nhất theo mã thông báo và cập nhật bộ đếm.
- **FR-006**: CMS MUST khôi phục thông báo bị bỏ lỡ bằng cách đồng bộ lịch sử khi kết nối lại, giữ trạng thái đọc và số chưa đọc đúng sau các cập nhật đồng thời.
- **FR-007**: CMS MUST giới hạn luồng thông báo theo tài khoản và phiên CMS hợp lệ, dọn dữ liệu và ngắt cập nhật từ phiên cũ khi đổi tài khoản hoặc đăng xuất.
- **FR-008**: CMS MUST mở trang hồ sơ hiện có từ thông báo hồ sơ Chủ cơ sở mới cho Admin, dựa vào loại sự kiện do hệ thống cấp. Quyền truy cập trang vẫn do cơ chế phân quyền CMS kiểm soát.

### Key Entities *(include if feature involves data)*

- **Thông báo cá nhân**: Mã mục, tài khoản nhận, tiêu đề, nội dung, loại, thời điểm tạo/cập nhật và trạng thái đọc.
- **Hộp thông báo**: Danh sách thuộc tài khoản hiện tại và số chưa đọc của cùng danh sách.
- **Phiên CMS**: Phiên của Admin hoặc Chủ cơ sở đang dùng CMS, giới hạn dữ liệu xem được và thời điểm dừng kết nối nhận trực tiếp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trong kịch bản hai tài khoản thử nghiệm, mỗi tài khoản thấy đúng toàn bộ các mục của mình, đúng thứ tự và số chưa đọc. Danh sách rỗng hiển thị số chưa đọc bằng 0.
- **SC-002**: Hai lần chọn cùng mục chỉ giảm tổng chưa đọc một lần. Trong các kịch bản bị từ chối, mục không còn tồn tại và mất mạng, mỗi lần lỗi đều có phản hồi hiển thị.
- **SC-003**: Mỗi thông báo dành cho phiên hiện tại xuất hiện đúng một lần mà không tải lại trang. Trong lượt nghiệm thu local với kết nối ổn định, mục xuất hiện trong vòng dưới 1 giây kể từ khi kích hoạt sự kiện. Sau nối lại, danh sách bao gồm mục phát sinh trong lúc mất kết nối và số chưa đọc trùng với lịch sử.
- **SC-004**: Trong kịch bản làm mới phiên, đổi tài khoản, thu hồi và đăng xuất, số thông báo từ phiên khác hiển thị là 0. Admin mở đúng trang hồ sơ từ mục nộp hồ sơ, còn Chủ cơ sở không nhận lối tắt dành cho Admin.

## Assumptions

- Dùng các điểm mở chuông, điều hướng và giao diện CMS hiện có.
- Các loại thông báo và đối tượng nhận theo ma trận sự kiện backend UC-02. Đăng ký thiết bị và nhận FCM thuộc UC-02.4 trên mobile.
- Bằng chứng tích hợp dùng server `be-datn` UC-02 và MySQL local, với tài khoản tiền tố `e2e-` và dọn dữ liệu sau khi chạy.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | CMS đang suy luận lối tắt hồ sơ từ chữ trong tiêu đề | Dùng loại sự kiện đã chốt trong hợp đồng. Giữ trang hồ sơ và phân quyền hiện hành | RESOLVED | Audit CMS UC-02.3, ma trận sự kiện backend UC-02 | FR-008 |
| C-02 | CONFLICT | Audit CMS ghi phiên không nối lại sau khi access token đổi, code hiện hành đã theo dõi access token | Giữ vòng đời xác thực UC-01, bổ sung đồng bộ sau nối lại và kiểm chứng hành vi qua điểm vào thật | RESOLVED | AppProviders, kiểm thử AuthProvider UC-01, hợp đồng luồng backend | FR-006, FR-007 |
