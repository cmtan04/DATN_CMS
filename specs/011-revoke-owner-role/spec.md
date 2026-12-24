# Feature Specification: Gỡ vai trò chủ phòng trên Web CMS

**Feature Branch**: `011-revoke-owner-role`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "cms vẫn chưa có cái không cho làm chủ phòng nữa à". Người dùng đã duyệt lộ trình full ở GATE 0. Quy tắc nghiệp vụ đã chốt ở spec 021 của `be-datn`; spec này chỉ là phần giao diện. SRS chưa có ca sử dụng này; spec 021 đề xuất UC-09.5.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Gỡ vai trò của chủ phòng không còn việc dở dang (Priority: P1)

Quản trị viên mở trang "Quản lý chủ phòng", chọn một chủ phòng, xem việc gỡ ảnh hưởng tới gì, nhập lý do và xác nhận.

**Why this priority**: Đây là toàn bộ yêu cầu. Hiện chỉ có thể khóa cả tài khoản, khiến người đó mất luôn quyền đặt phòng như khách.

**Independent Test**: Chủ phòng không còn việc dở dang và có địa điểm đang bật; gỡ rồi xem danh sách.

**Acceptance Scenarios**:

1. **Given** người trong danh sách đang là chủ phòng đã được duyệt, **When** xem dòng của họ hoặc mở hồ sơ, **Then** có nút "Gỡ vai trò".
2. **Given** hồ sơ đang chờ duyệt hoặc đã bị từ chối, **When** xem dòng hoặc hồ sơ, **Then** không có nút "Gỡ vai trò".
3. **Given** bấm "Gỡ vai trò" và không có gì chặn, **When** hộp thoại mở, **Then** thấy tên và email người đó, số địa điểm sẽ bị ẩn, hệ quả của việc gỡ, ô nhập lý do và nút xác nhận.
4. **Given** đã nhập lý do, **When** xác nhận thành công, **Then** hộp thoại và hồ sơ đóng lại, có thông báo thành công nêu số địa điểm đã ẩn, và người đó không còn trong danh sách.
5. **Given** lý do trống hoặc chỉ có khoảng trắng, **When** xác nhận, **Then** báo lỗi ngay tại ô nhập và không gửi gì.
6. **Given** còn khoản chi trả chưa chuyển vì người đó chưa khai báo tài khoản nhận tiền, **When** hộp thoại mở, **Then** nêu số khoản và tổng tiền còn nợ, và vẫn gỡ được.

---

### User Story 2 - Biết vì sao chưa gỡ được (Priority: P1)

Khi còn khách hoặc tiền phụ thuộc vào chủ phòng, Quản trị viên thấy rõ còn gì và đi tới đúng nơi xử lý.

**Why this priority**: Phần lớn chủ phòng đang hoạt động sẽ rơi vào trường hợp này; chỉ báo "không được" thì Quản trị viên không biết làm gì tiếp.

**Independent Test**: Chủ phòng có một đơn đã xác nhận; mở hộp thoại; xử lý đơn; kiểm tra lại rồi gỡ.

**Acceptance Scenarios**:

1. **Given** còn đơn chưa kết thúc, khoản chi trả đang chuyển hoặc khoản chưa trả, **When** hộp thoại mở, **Then** liệt kê đúng từng loại còn lại kèm số lượng (và số tiền với khoản chi trả), không có ô lý do và không có nút xác nhận.
2. **Given** đang bị chặn, **When** bấm liên kết cạnh từng loại, **Then** tới trang đơn đặt phòng hoặc trang chi trả của Quản trị viên.
3. **Given** việc dở dang vừa được xử lý ở nơi khác, **When** bấm "Kiểm tra lại", **Then** số liệu được đọc lại và ô lý do cùng nút xác nhận hiện ra.
4. **Given** hộp thoại báo gỡ được nhưng một đơn mới vừa vào, **When** xác nhận, **Then** hiện lý do bị chặn từ hệ thống, hộp thoại chuyển sang danh sách việc còn lại, và người đó vẫn là chủ phòng.

---

### User Story 3 - Không hiểu sai khi có lỗi (Priority: P2)

Khi mất mạng hoặc hệ thống lỗi, Quản trị viên không bị báo sai là đã gỡ hay chưa gỡ.

**Why this priority**: Thao tác không hoàn tác trực tiếp được.

**Independent Test**: Cho hệ thống lỗi ở bước đọc và ở bước xác nhận.

**Acceptance Scenarios**:

1. **Given** không đọc được thông tin trước khi gỡ, **When** hộp thoại mở, **Then** báo lỗi, có nút "Thử lại", và không xác nhận được.
2. **Given** đã gửi nhưng không nhận được trả lời, **When** xác nhận, **Then** báo chưa rõ kết quả, đọc lại thông tin, và không xác nhận lại được cho tới khi đọc xong.
3. **Given** vai trò đã bị gỡ từ trước (người khác vừa gỡ, hoặc lần gửi trước thật ra đã xong), **When** hộp thoại đọc thông tin, **Then** nêu rằng tài khoản không phải Chủ cơ sở, không xác nhận được, và danh sách được đọc lại.
4. **Given** đang gửi, **When** bấm xác nhận liên tiếp hoặc tìm cách đóng hộp thoại, **Then** chỉ gửi một yêu cầu và hộp thoại vẫn mở.

### Edge Cases

- Chủ phòng không có địa điểm nào đang bật: nói rõ không có địa điểm nào bị ẩn, vẫn gỡ được.
- Vừa bị chặn vừa còn nợ do chưa có tài khoản nhận tiền: nêu cả hai.
- Chủ phòng chưa có họ tên: hiện email; liên kết tới trang đơn không lọc sẵn.
- Vừa duyệt hồ sơ ngay trong hồ sơ đang mở: nút "Gỡ vai trò" hiện ra ở đó.
- Hồ sơ đang mở của người vừa bị người khác gỡ: đóng hộp thoại báo lỗi thì hồ sơ cũng đóng.
- Gỡ người cuối cùng của trang cuối danh sách: danh sách lùi về trang còn dữ liệu.
- Tài khoản đang bị khóa: vẫn gỡ được, tài khoản vẫn bị khóa (theo backend).
- Người đã bị gỡ gửi hồ sơ mới: hiện lại ở trạng thái chờ duyệt như hồ sơ thường.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang "Quản lý chủ phòng" MUST có nút "Gỡ vai trò" ở dòng và ở hồ sơ, khi và chỉ khi tài khoản đang có vai trò chủ phòng và hồ sơ đã duyệt.
- **FR-002**: Trước khi xác nhận, hệ thống MUST đọc mới và hiện: số đơn chưa kết thúc, số khoản và số tiền chi trả theo từng loại nếu khác 0, số địa điểm sẽ bị ẩn.
- **FR-003**: Khi bị chặn, hộp thoại MUST nêu từng loại việc còn lại kèm liên kết tới nơi xử lý và nút "Kiểm tra lại", và MUST NOT cho xác nhận. Liên kết đơn MUST lọc sẵn theo họ tên chủ phòng nếu có.
- **FR-004**: Khoản còn nợ do chưa có tài khoản nhận tiền MUST được nêu trước khi xác nhận và MUST NOT chặn.
- **FR-005**: Hộp thoại MUST nêu hệ quả: người đó trở lại là khách hàng, bị đăng xuất khỏi mọi thiết bị, các địa điểm bị ẩn; họ có thể gửi hồ sơ đăng ký lại.
- **FR-006**: Lý do MUST bắt buộc, tối đa 500 ký tự, bỏ khoảng trắng hai đầu; hộp thoại MUST nói rõ lý do được gửi cho người đó.
- **FR-007**: Hệ thống MUST chỉ báo đã gỡ sau khi backend xác nhận. Khi đó MUST đóng hộp thoại và hồ sơ đang mở, và đọc lại danh sách chủ phòng, người dùng, địa điểm, yêu cầu mở khóa.
- **FR-008**: Khi backend từ chối, hệ thống MUST hiện đúng lý do backend trả về rồi đọc lại thông tin ở FR-002. Khi không rõ kết quả, MUST nói là chưa rõ, không nói là thất bại.
- **FR-009**: Mỗi lần xác nhận MUST gửi đúng một yêu cầu, không tự gửi lại khi có mạng trở lại; MUST NOT xác nhận được bằng số liệu cũ hoặc đang đọc lại.
- **FR-010**: Hộp thoại MUST dùng được bằng bàn phím; nút chỉ có biểu tượng MUST có nhãn "Gỡ vai trò".
- **FR-011**: Chế độ dữ liệu mẫu MUST hỗ trợ xem trước, bị chặn và gỡ thành công.
- **FR-012**: Luồng duyệt và từ chối hồ sơ có sẵn MUST giữ nguyên.

### Key Entities

- **Chủ phòng**: tài khoản có vai trò chủ phòng và hồ sơ đã duyệt.
- **Bản xem trước**: việc còn chặn, khoản còn nợ không chặn, số địa điểm sẽ bị ẩn; chỉ đúng tại lúc đọc.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Gỡ xong vai trò của một chủ phòng không còn việc dở dang trong dưới 1 phút, không rời trang.
- **SC-002**: 100% lần bị chặn đều nêu đúng số việc còn lại và có đường tới nơi xử lý.
- **SC-003**: 0 lần báo đã gỡ khi backend chưa xác nhận.
- **SC-004**: Mọi kiểm thử có từ trước của trang chủ phòng vẫn đạt mà không phải sửa kỳ vọng.

## Assumptions

- Cần hai API của `be-datn` spec 021, đã có trên `develop`. Backend kiểm tra lại mọi điều kiện lúc xác nhận; giao diện không tự quyết định.
- Ngoài phạm vi: xem lại lịch sử gỡ (backend chưa có API), gỡ nhiều người cùng lúc, hủy đơn ngay trong hộp thoại, nút ở trang "Người dùng", hoàn tác riêng (muốn làm lại thì duyệt hồ sơ mới).
- Giao diện gọi là "chủ phòng" theo trang hiện tại; câu lỗi từ backend dùng "Chủ cơ sở" và được giữ nguyên văn.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | GAP | Còn đơn hoặc khoản chi trả thì sao | Chặn, nêu số lượng, không tự hủy đơn | CONFIRMED | `be-datn` spec 021 C-01 | FR-003 |
| C-02 | CONFLICT | Khoản nợ của người chưa có tài khoản nhận tiền | Không chặn, nêu số tiền trước khi xác nhận | CONFIRMED | `be-datn` spec 021 Q-01 | FR-004 |
| A-01 | GAP | Vị trí nút | Cả ở dòng và trong hồ sơ, giống nút duyệt và từ chối | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-001 |
| A-02 | GAP | Khi bị chặn có cho nhập lý do sẵn không | Không; chỉ hiện việc cần xử lý | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-003 |
| A-03 | GAP | Trang chi trả không lọc được theo người | Liên kết tới trang chi trả không lọc sẵn | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-003 |
| A-04 | GAP | Có bắt gõ lại tên để xác nhận không | Không; lý do bắt buộc là đủ, vì duyệt lại được | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-006 |
