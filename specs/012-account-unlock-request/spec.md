# Feature Specification: Yêu cầu mở khóa tài khoản trên Web CMS

**Feature Branch**: `012-account-unlock-request`

**Created**: 2026-12-24

**Status**: Approved (2026-12-24)

**Input**: User description: "check lại cái yêu cầu mở khóa: dùng cho cả user bị admin khóa tài khoản", "Làm CMS". Người dùng đã chọn lộ trình full. Quy tắc nghiệp vụ đã chốt ở spec 023 của `be-datn`; spec này chỉ là phần giao diện CMS.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Khóa tài khoản phải có lý do (Priority: P1)

Quản trị viên khóa một tài khoản và buộc phải ghi lý do, vì người bị khóa sẽ đọc lý do này.

**Why this priority**: Backend mới từ chối việc khóa không có lý do; CMS hiện tại ghi "không bắt buộc" nên sẽ báo lỗi.

**Independent Test**: Khóa một người dùng khi để trống và khi có lý do.

**Acceptance Scenarios**:

1. **Given** hộp thoại khóa đang mở, **When** xác nhận với lý do trống hoặc chỉ có khoảng trắng, **Then** báo lỗi ngay tại ô nhập và không gửi gì.
2. **Given** đã nhập lý do, **When** xác nhận thành công, **Then** hộp thoại đóng, có thông báo thành công, danh sách và hồ sơ đang mở cho thấy tài khoản bị khóa.
3. **Given** không nhận được trả lời, **When** xác nhận, **Then** báo chưa rõ kết quả, hộp thoại vẫn mở với lý do đã nhập, danh sách được đọc lại, hồ sơ đang mở đóng lại.
4. **Given** tài khoản của chính mình, **When** xem dòng hoặc hồ sơ, **Then** vẫn không khóa được như trước.

---

### User Story 2 - Người bị khóa xin mở khóa ở màn đăng nhập (Priority: P1)

Chủ cơ sở (hoặc Quản trị viên) bị khóa đăng nhập đúng mật khẩu, đọc được lý do, gửi lời nhắn xin mở khóa và quay lại xem kết quả.

**Why this priority**: Đây là kênh duy nhất của người bị khóa; họ không vào được bên trong.

**Independent Test**: Đăng nhập bằng tài khoản bị khóa, gửi yêu cầu, kiểm tra lại khi yêu cầu đang chờ, bị từ chối và được chấp nhận.

**Acceptance Scenarios**:

1. **Given** tài khoản bị khóa đã xác thực email, **When** đăng nhập đúng mật khẩu, **Then** thay cho ô đăng nhập là lý do, thời điểm khóa và ô gửi yêu cầu.
2. **Given** đang ở đó, **When** gửi lời nhắn, **Then** thấy yêu cầu đang chờ kèm lời nhắn và thời điểm gửi; không còn ô gửi; vẫn chưa đăng nhập.
3. **Given** yêu cầu trước bị từ chối, **When** đăng nhập lại, **Then** thấy lý do từ chối, lời nhắn cũ và gửi lại được.
4. **Given** đang xem trạng thái khóa, **When** bấm "Kiểm tra lại", **Then** trạng thái được đọc mới; nếu tài khoản đã được mở khóa thì vào thẳng CMS.
5. **Given** đang xem trạng thái khóa, **When** chọn dùng tài khoản khác, **Then** trở lại ô đăng nhập trống cả email lẫn mật khẩu, không còn thông tin của tài khoản trước.
6. **Given** sai mật khẩu, hoặc tài khoản bị khóa nhưng chưa xác thực email, **When** đăng nhập, **Then** chỉ có câu báo lỗi như trước, không có lý do và không có ô gửi yêu cầu.
7. **Given** lời nhắn trống hoặc chỉ có khoảng trắng, **When** gửi, **Then** báo lỗi tại ô nhập và không gửi gì.

---

### User Story 3 - Quản trị viên xử lý yêu cầu (Priority: P1)

Quản trị viên mở trang "Yêu cầu mở khóa", chuyển sang phần tài khoản, đọc lý do khóa và lời nhắn, rồi mở khóa hoặc từ chối.

**Why this priority**: Không có phần này thì yêu cầu không được xử lý.

**Independent Test**: Hai yêu cầu tài khoản; mở khóa một, từ chối một.

**Acceptance Scenarios**:

1. **Given** có yêu cầu đang chờ ở cả hai loại, **When** mở trang, **Then** thấy hai phần "Địa điểm" và "Tài khoản", mỗi phần có số đang chờ của nó.
2. **Given** ở phần "Tài khoản", **When** xem danh sách, **Then** thấy họ tên, email, số điện thoại, vai trò, lý do khóa, lời nhắn, thời điểm gửi, trạng thái; mặc định là các yêu cầu đang chờ; lọc theo trạng thái, tìm theo tên hoặc email và chuyển trang được.
3. **Given** yêu cầu đang chờ, **When** mở khóa và xác nhận, **Then** tài khoản được mở, yêu cầu rời danh sách đang chờ, số đang chờ giảm.
4. **Given** yêu cầu đang chờ, **When** từ chối kèm lý do, **Then** yêu cầu rời danh sách đang chờ; lý do trống thì báo lỗi tại ô nhập.
5. **Given** người khác vừa xử lý yêu cầu, **When** mở khóa hoặc từ chối, **Then** không làm hỏng kết quả đã có, và danh sách được đọc lại.
6. **Given** thông báo "Yêu cầu mở khóa tài khoản" ở chuông, **When** bấm, **Then** tới đúng phần "Tài khoản" với dữ liệu mới.
7. **Given** mở khóa một tài khoản có yêu cầu đang chờ từ trang "Quản lý người dùng", **When** quay lại trang yêu cầu, **Then** yêu cầu đó không còn đang chờ.

### Edge Cases

- Tài khoản bị khóa trước khi có tính năng: không có lý do hoặc thời điểm khóa; nói rõ không có lý do được lưu, vẫn gửi được.
- Bấm gửi khi đã có yêu cầu đang chờ (gửi ở web hoặc ứng dụng), hoặc khi tài khoản vừa được mở khóa: hiện câu của hệ thống; "Kiểm tra lại" cho thấy trạng thái đúng.
- Mất mạng khi gửi: báo chưa rõ kết quả, giữ lời nhắn; gửi lại không tạo yêu cầu thứ hai vì backend chỉ nhận một yêu cầu đang chờ.
- Mất mạng hoặc gửi quá nhiều lần khi "Kiểm tra lại": giữ nguyên phần đang xem và hiện lỗi.
- Mật khẩu vừa đổi hoặc tài khoản chuyển sang ngừng hoạt động khi "Kiểm tra lại": trở lại ô đăng nhập với câu báo lỗi.
- Khách hàng bị khóa đăng nhập ở CMS: thấy lý do và gửi được như mọi tài khoản; khi được mở khóa, "Kiểm tra lại" báo không có quyền vào CMS.
- Còn phiên cũ trong trình duyệt khi gửi yêu cầu bị từ chối do sai mật khẩu: không làm mới phiên, không đăng xuất, chỉ báo lỗi.
- Người gửi không có họ tên hoặc số điện thoại: hiện dấu gạch hoặc bỏ dòng đó.
- Người gửi không còn bị khóa khi xem lịch sử: nêu "Hiện không bị khóa" thay cho lý do.
- Xử lý yêu cầu cuối cùng của trang cuối: danh sách lùi về trang còn dữ liệu.
- Tải lại trang (F5) ở phần "Tài khoản": vẫn ở phần đó. Tải lại màn đăng nhập: trở lại ô đăng nhập, vì mật khẩu không được lưu.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Khóa tài khoản MUST có lý do, tối đa 500 ký tự, bỏ khoảng trắng hai đầu; hộp thoại MUST nói lý do được cho người bị khóa thấy.
- **FR-002**: Mỗi lần xác nhận khóa, mở khóa, từ chối hoặc gửi yêu cầu MUST gửi đúng một yêu cầu và không tự gửi lại khi có mạng trở lại; hộp thoại MUST NOT đóng được khi đang gửi; phần trạng thái khóa MUST NOT cho thao tác khác khi đang gửi hoặc đang kiểm tra lại.
- **FR-003**: Khi đăng nhập bị từ chối vì tài khoản bị khóa và hệ thống có trả thông tin khóa, màn đăng nhập MUST hiện lý do, thời điểm khóa và yêu cầu mới nhất; khi không có thông tin đó MUST chỉ hiện câu báo lỗi.
- **FR-004**: Ở đó MUST gửi được lời nhắn bắt buộc, tối đa 1000 ký tự, khi chưa có yêu cầu đang chờ, bằng email và mật khẩu vừa nhập, không phải nhập lại.
- **FR-005**: Mật khẩu MUST chỉ nằm trong bộ nhớ của trang và MUST được bỏ khi rời phần này; MUST NOT ghi vào bộ nhớ trình duyệt, bộ đệm dữ liệu, địa chỉ trang hay nhật ký.
- **FR-006**: "Kiểm tra lại" MUST đăng nhập lại bằng thông tin vừa nhập: vào CMS nếu được, cập nhật trạng thái nếu còn bị khóa, trở lại ô đăng nhập nếu bị từ chối vì lý do khác, giữ nguyên nếu không có trả lời hoặc bị giới hạn số lần.
- **FR-007**: Trang "Yêu cầu mở khóa" MUST có hai phần địa điểm và tài khoản, mỗi phần nêu số đang chờ không phụ thuộc bộ lọc; phần đang xem MUST nằm trong địa chỉ trang.
- **FR-008**: Phần tài khoản MUST có danh sách, lọc, tìm, phân trang như US3-2 và nút "Mở khóa", "Từ chối" chỉ ở yêu cầu đang chờ.
- **FR-009**: Mở khóa MUST có bước xác nhận nêu người được mở khóa; từ chối MUST có lý do, tối đa 500 ký tự.
- **FR-010**: Ở trang yêu cầu, MUST NOT xử lý được bằng danh sách cũ, đang đọc lại hoặc đọc lỗi.
- **FR-011**: Sau khi khóa, mở khóa, từ chối, dù kết quả thế nào, danh sách người dùng và yêu cầu mở khóa MUST được đọc lại. Khi không rõ kết quả MUST nói là chưa rõ.
- **FR-012**: Chuông MUST có nhãn cho thông báo mới và đưa Quản trị viên tới phần tài khoản với dữ liệu mới.
- **FR-013**: Yêu cầu mở khóa địa điểm và phần gửi yêu cầu của Chủ cơ sở cho địa điểm MUST giữ nguyên hành vi.
- **FR-014**: Mọi thao tác MUST dùng được bằng bàn phím; khi ô đăng nhập và phần trạng thái khóa thay chỗ nhau, tiêu điểm MUST chuyển tới phần vừa hiện.
- **FR-015**: Chế độ dữ liệu mẫu MUST hỗ trợ: đăng nhập bằng tài khoản mẫu bị khóa, gửi yêu cầu, xem hàng đợi, mở khóa và từ chối.

### Key Entities

- **Trạng thái khóa**: lý do, thời điểm khóa, yêu cầu mới nhất của lần khóa này.
- **Yêu cầu mở khóa tài khoản**: lời nhắn, trạng thái, lý do từ chối, thời điểm gửi và xử lý, người gửi.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người bị khóa gửi được yêu cầu trong dưới 1 phút kể từ lúc đăng nhập, không phải nhập lại email hay mật khẩu.
- **SC-002**: 0 lần khóa tài khoản bị hệ thống từ chối vì thiếu lý do.
- **SC-003**: 0 lần mật khẩu xuất hiện trong bộ nhớ trình duyệt hoặc địa chỉ trang.
- **SC-004**: Mọi kiểm thử có từ trước vẫn đạt; chỉ được sửa ca khóa tài khoản dùng ô lý do "không bắt buộc" và ca liên kết của chuông, kèm phần dựng dữ liệu cho hai lời gọi đếm mới, và giới hạn phép kiểm số đang chờ vào đúng tab "Địa điểm" ở hai bộ E2E mở khóa địa điểm.

## Assumptions

- Cần API của `be-datn` spec 023 ([cmtan04/DATN_BE#37](https://github.com/cmtan04/DATN_BE/pull/37), chưa hợp nhất). Backend phải lên trước CMS.
- Ngoài phạm vi: xem lý do khóa ở trang "Quản lý người dùng" (API danh sách không trả), web và ứng dụng khách hàng, gửi email (backend đã làm), lọc danh sách người dùng theo vai trò.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | CMS ghi lý do khóa "không bắt buộc", SRS và backend bắt buộc | Bắt buộc | CONFIRMED | `be-datn` spec 023 C-01 | FR-001 |
| C-02 | GAP | Người bị khóa biết kết quả ở đâu | Màn đăng nhập và email | CONFIRMED | Người dùng, 2026-12-24 | FR-003 |
| A-01 | GAP | Hàng đợi tài khoản nằm ở đâu | Cùng trang "Yêu cầu mở khóa", tách hai phần; không thêm mục menu | CONFIRMED | Người dùng giao làm hết và merge, 2026-12-24 | FR-007 |
| A-02 | GAP | Phần trạng thái khóa hiện thế nào | Thay chỗ ô đăng nhập, có "Kiểm tra lại" và "Dùng tài khoản khác" | CONFIRMED | Người dùng giao làm hết và merge, 2026-12-24 | FR-003, FR-006 |
| A-03 | GAP | Giữ mật khẩu để gửi yêu cầu | Chỉ trong bộ nhớ của trang, bỏ khi rời đi | CONFIRMED | Người dùng giao làm hết và merge, 2026-12-24 | FR-005 |
| A-04 | GAP | Khách hàng bị khóa thử đăng nhập ở CMS | Cho gửi yêu cầu như mọi tài khoản, không chặn riêng | CONFIRMED | Người dùng giao làm hết và merge, 2026-12-24 | Edge Cases |
