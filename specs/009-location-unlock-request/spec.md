# Feature Specification: Yêu cầu mở khóa, sửa địa điểm đang đóng và video (CMS)

**Feature Branch**: `009-location-unlock-request`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Phòng bị khóa thì phải có cách để chủ phòng liên hệ admin mở khóa, cho phép chỉnh sửa phòng khi đang bị khóa, và upload video." Người dùng chọn bản full. API đã có ở `be-datn` spec 018.

"Đóng" trong tài liệu này là đang ẩn hoặc đang bị khóa.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sửa mọi thông tin khi địa điểm đang đóng (Priority: P1)

Chủ cơ sở mở form sửa của địa điểm đang ẩn hoặc bị khóa và sửa được mọi thứ, kể cả ảnh và dịch vụ.

**Why this priority**: Thường bị khóa vì ảnh hoặc dịch vụ sai. Hiện hai phần đó không sửa được khi bị khóa, nên không thể khắc phục.

**Independent Test**: Khóa một địa điểm, đăng nhập chủ cơ sở, thay ảnh và dịch vụ, lưu; mở lại thấy đúng, địa điểm vẫn bị khóa.

**Acceptance Scenarios**:

1. **Given** địa điểm đang đóng, **When** mở form sửa, **Then** ảnh, video và dịch vụ đang lưu hiện đủ và sửa được.
2. **Given** chỉ sửa tên rồi lưu, **Then** ảnh và dịch vụ không bị gửi lại và không đổi.
3. **Given** địa điểm có dịch vụ đang tắt, **When** sửa dịch vụ khác rồi lưu, **Then** dịch vụ tắt vẫn còn và vẫn tắt.
4. **Given** địa điểm bị khóa, **When** mở form, **Then** thấy lý do khóa ngay trong form.
5. **Given** không đọc được dữ liệu đang lưu, **Then** ảnh và dịch vụ không cho sửa và nêu cách thử lại; các phần khác vẫn sửa được.

---

### User Story 2 - Xem lý do khóa và xin mở khóa (Priority: P1)

Chủ cơ sở thấy vì sao bị khóa và gửi lời nhắn cho quản trị viên ngay trên CMS.

**Why this priority**: Đây là yêu cầu gốc. Hiện không có cách nào liên hệ.

**Independent Test**: Mở địa điểm bị khóa, gửi lời nhắn; trạng thái chuyển thành đang chờ. Quản trị viên từ chối; thấy lý do và gửi lại được.

**Acceptance Scenarios**:

1. **Given** địa điểm bị khóa, **Then** hàng trong danh sách có nút "Yêu cầu mở khóa" thay cho nút bật hoạt động (nút đó luôn bị từ chối).
2. **Given** mở chi tiết địa điểm bị khóa, **Then** thấy lý do, thời điểm khóa và ô nhập lời nhắn.
3. **When** gửi lời nhắn 1–1000 ký tự, **Then** báo đã gửi, hiện "Đang chờ" cùng lời nhắn, không còn ô nhập.
4. **Given** yêu cầu bị từ chối, **Then** thấy lý do từ chối và gửi yêu cầu mới được.
5. **Given** địa điểm vừa được mở khóa hoặc đã có yêu cầu gửi từ tab khác, **When** gửi, **Then** báo lỗi của hệ thống và đọc lại trạng thái thật; lời nhắn đang nhập không mất nếu vẫn gửi được.
6. **Given** địa điểm bị khóa từ trước khi có tính năng, **Then** ghi "Không có lý do được lưu" và vẫn gửi được.

---

### User Story 3 - Quản trị viên xử lý yêu cầu (Priority: P1)

Quản trị viên có một trang liệt kê yêu cầu, xem lại địa điểm rồi mở khóa hoặc từ chối.

**Why this priority**: Thiếu trang này thì yêu cầu gửi đi không ai xử lý.

**Independent Test**: Có hai yêu cầu; mở khóa một, từ chối một kèm lý do; cả hai rời hàng chờ.

**Acceptance Scenarios**:

1. **Given** mở trang "Yêu cầu mở khóa", **Then** mặc định là yêu cầu đang chờ, cũ nhất trước, có tổng số đang chờ, địa điểm, chủ cơ sở kèm liên hệ, lý do khóa, lời nhắn, thời điểm gửi.
2. **When** bấm "Xem địa điểm", **Then** thấy đủ ảnh, video, mô tả, địa chỉ, giá và dịch vụ hiện tại dù địa điểm đang bị khóa.
3. **When** chọn mở khóa và xác nhận, **Then** địa điểm mở khóa, yêu cầu thành đã chấp nhận, rời hàng chờ.
4. **When** từ chối, **Then** bắt buộc nhập lý do tối đa 500 ký tự.
5. **Given** quản trị viên khác đã xử lý, **When** từ chối, **Then** báo yêu cầu đã được xử lý và đọc lại danh sách.
6. **When** đổi trạng thái lọc hoặc tìm theo địa điểm, tên, email, **Then** danh sách theo bộ lọc, giữ khi tải lại trang; số đang chờ không đổi theo bộ lọc. Chỉ yêu cầu đang chờ có nút mở khóa và từ chối.

---

### User Story 4 - Tải video (Priority: P2)

Chủ cơ sở thêm một video cạnh các ảnh.

**Why this priority**: SRS UC-07.4 yêu cầu ảnh và video. Web và ứng dụng khách đã phát được video.

**Independent Test**: Chọn 2 ảnh và 1 video MP4, lưu; mở lại vẫn đủ 3 tệp.

**Acceptance Scenarios**:

1. **When** chọn video MP4, WebM hoặc MOV tối đa 50 MB, **Then** được nhận và lưu cùng ảnh.
2. **When** chọn sai định dạng, video trên 50 MB, ảnh trên 10 MB, từ 2 video, quá 8 tệp, hoặc không có ảnh nào, **Then** bị từ chối trước khi tải lên và nêu đúng lý do, dù chọn hay kéo thả.
3. **Given** tải tệp hoặc lưu thất bại, **Then** báo lỗi, giữ nguyên mọi thứ đã nhập để thử lại.
4. **Given** địa điểm cũ có hơn 8 tệp, **When** xóa bớt một tệp, **Then** không tệp nào khác tự biến mất; nếu không đụng tới tệp thì vẫn sửa và lưu được dịch vụ.

---

### User Story 5 - Sắp thứ tự và chọn ảnh bìa (Priority: P3)

Chủ cơ sở đổi thứ tự tệp và chọn ảnh bìa.

**Why this priority**: SRS UC-07.4 bước 4 yêu cầu, CMS đang thiếu. Cùng chỗ với US4 nên làm chung rẻ hơn.

**Independent Test**: Có 3 ảnh; đặt ảnh thứ ba làm bìa, lưu; danh sách hiện ảnh đó.

**Acceptance Scenarios**:

1. **Then** ảnh đầu tiên trong danh sách tệp có nhãn "Ảnh bìa", kể cả khi có video đứng trước.
2. **When** bấm "Đặt làm ảnh bìa" ở một ảnh, **Then** ảnh đó lên đầu; video không có nút này.
3. **When** bấm đưa lên hoặc đưa xuống, **Then** đổi chỗ với tệp kề; dùng được bằng bàn phím.

---

### User Story 6 - Thông báo dẫn đúng chỗ (Priority: P2)

**Independent Test**: Bấm thông báo yêu cầu mới (quản trị viên) và yêu cầu bị từ chối (chủ cơ sở).

**Acceptance Scenarios**:

1. **Given** quản trị viên bấm thông báo có yêu cầu mới, **Then** mở trang yêu cầu với dữ liệu mới.
2. **Given** chủ cơ sở bấm thông báo bị từ chối, **Then** mở danh sách địa điểm đang bị khóa với dữ liệu mới.
3. **Then** hai loại thông báo có nhãn tiếng Việt.

### Edge Cases

- Mất mạng hoặc không có phản hồi khi gửi, từ chối, mở khóa: không khẳng định thất bại; đọc lại trạng thái thật.
- Bấm gửi hai lần liên tiếp: chỉ gửi một.
- Chuyển nhanh giữa hai địa điểm: không hiện lý do hoặc yêu cầu của địa điểm trước, lời nhắn đang nhập không sang địa điểm khác.
- Địa điểm được mở khóa khi ngăn chi tiết đang mở: sau khi đọc lại, phần yêu cầu biến mất.
- Lời nhắn, lý do dài hoặc nhiều dòng: xuống dòng, không tràn ở 375px.
- Trang cuối của hàng chờ hết mục sau khi xử lý: về trang trước.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Form sửa MUST nạp ảnh, video, dịch vụ của địa điểm ở mọi trạng thái, và chỉ gửi phần đã đổi.
- **FR-002**: Lưu dịch vụ MUST giữ trạng thái tắt của dịch vụ đang tắt và nhận diện dịch vụ bằng mã, không bằng tên.
- **FR-003**: Khi địa điểm bị khóa, chi tiết và form của chủ cơ sở MUST hiện lý do khóa; không có lý do thì nói rõ.
- **FR-004**: Chủ cơ sở MUST gửi được yêu cầu mở khóa khi địa điểm bị khóa và không có yêu cầu đang chờ; MUST thấy trạng thái, lời nhắn và lý do từ chối của yêu cầu mới nhất.
- **FR-005**: Địa điểm bị khóa MUST NOT có nút bật hoạt động ở danh sách và chi tiết của chủ cơ sở.
- **FR-006**: Quản trị viên MUST có trang yêu cầu mở khóa trong thanh bên, có lọc trạng thái, tìm, phân trang và số đang chờ.
- **FR-007**: Quản trị viên MUST xem được đủ nội dung địa điểm trước khi quyết định, ngay từ trang đó.
- **FR-008**: Mở khóa MUST có bước xác nhận; từ chối MUST có lý do 1–500 ký tự.
- **FR-009**: Sau mỗi thao tác, dù thành công hay lỗi, dữ liệu liên quan MUST được đọc lại; danh sách địa điểm của quản trị viên cũng vậy. Khi đang đọc lại, nút thao tác bị khóa.
- **FR-010**: Khi tạo mới hoặc khi danh sách tệp thay đổi, form địa điểm MUST nhận tối đa 8 tệp gồm ít nhất 1 ảnh (JPEG, PNG, WebP ≤ 10 MB) và tối đa 1 video (MP4, WebM, MOV ≤ 50 MB), kiểm tra trước khi tải lên.
- **FR-011**: Form MUST NOT tự bỏ tệp vượt giới hạn; phải báo lỗi để người dùng tự chọn.
- **FR-012**: Chủ cơ sở MUST đổi được thứ tự tệp và chọn ảnh bìa.
- **FR-013**: `LOCATION_UNLOCK_REQUESTED` và `LOCATION_UNLOCK_REJECTED` MUST có nhãn và trang đích.
- **FR-014**: Trang của vai trò này MUST NOT mở được bằng vai trò kia.
- **FR-015**: Chế độ dữ liệu mẫu MUST chạy được các luồng trên mà không cần backend.

## Success Criteria *(mandatory)*

- **SC-001**: Chủ cơ sở gửi được yêu cầu trong tối đa 3 thao tác kể từ danh sách địa điểm (không tính gõ chữ).
- **SC-002**: Ở mọi ca kiểm thử sửa một trường, 0 ảnh và 0 dịch vụ bị mất hoặc đổi trạng thái.
- **SC-003**: Vòng khóa → sửa → gửi → từ chối → gửi lại → mở khóa → bật lại chạy trọn trên backend thật.
- **SC-004**: 100% ca UC-07, UC-10 cũ vẫn đạt, trừ ca ghi lại đúng giới hạn cũ mà tính năng này gỡ bỏ.

## Assumptions

- Dùng nguyên API của `be-datn` spec 018, không sửa backend.
- Mở khóa xong địa điểm vẫn ẩn; chủ cơ sở tự bật lại.
- Yêu cầu đã chấp nhận không hiện ở phía chủ cơ sở, vì địa điểm không còn bị khóa.
- Ngoài phạm vi: trao đổi qua lại nhiều tin; đếm yêu cầu ở trang tổng quan; cắt hoặc nén video; trang riêng cho lịch sử yêu cầu của chủ cơ sở. Thông báo khóa và mở khóa là loại chung, không phân biệt được nên không có trang đích.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Trang riêng hay cột trong trang địa điểm cho quản trị viên | Trang riêng `/admin/unlock-requests` | CONFIRMED | Phạm vi đã nêu khi chọn bản full | US3 |
| A-01 | GAP | SRS UC-07.4 bước 4 đòi sắp thứ tự và chọn ảnh bìa, CMS chưa có, người dùng chưa nhắc | Làm luôn ở US5 | CONFIRMED | SRS UC-07.4 | FR-012 |
| A-02 | GAP | Trang yêu cầu mở ra hiện gì | Mặc định đang chờ; chọn "Tất cả" để xem hết | CONFIRMED | Trang hàng chờ | US3 |
| A-04 | GAP | Mở khóa là thao tác trên địa điểm, nên người mở khóa từ danh sách cũ không được báo rằng người khác vừa từ chối | Chấp nhận: quyết định sau cùng thắng, địa điểm được mở | CONFIRMED | Phân tích độc lập | US3 |
| C-02 | CONFLICT | Backend từ chối ký video với mục đích `location` | Ký với mục đích `general`, không sửa backend; video nằm ở thư mục `video` thay vì `locations` | CONFIRMED | `cloudinary.service.ts` | US4 |
| A-03 | GAP | Lưu lỗi sau khi đã tải tệp lên | Lần thử sau tải lại tệp mới; tệp thừa nằm lại Cloudinary | CONFIRMED | Cách làm hiện tại với ảnh | US4 |
