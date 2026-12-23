# Feature Specification: Nút đánh dấu tất cả thông báo là đã đọc

**Feature Branch**: `010-mark-all-read`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "tôi muốn có thêm phần Đánh dấu tất cả là đã đọc ở cả 3 phân hệ"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đọc hết bằng một nút (Priority: P1)

Chủ cơ sở hoặc Quản trị viên có nhiều thông báo chưa đọc, mở bảng thông báo mở từ chuông và bấm "Đánh dấu tất cả là đã đọc" thay vì bấm từng cái.

**Why this priority**: Đây là toàn bộ yêu cầu.

**Independent Test**: Tài khoản có thông báo chưa đọc, bấm nút một lần, xem danh sách và số chưa đọc.

**Acceptance Scenarios**:

1. **Given** còn thông báo chưa đọc, **When** mở bảng thông báo mở từ chuông, **Then** có nút "Đánh dấu tất cả là đã đọc".
2. **Given** có nút, **When** bấm, **Then** mọi thông báo hết dấu chưa đọc, số chưa đọc về 0 và nút biến mất, không hỏi lại và không rời trang.
3. **Given** số chưa đọc lớn hơn 0 nhưng các thông báo đang hiện đều đã đọc, **When** mở bảng thông báo mở từ chuông, **Then** vẫn có nút, và bấm nút đưa số chưa đọc về 0.
4. **Given** không còn thông báo chưa đọc, **When** mở bảng thông báo mở từ chuông, **Then** không có nút.
5. **Given** vừa đánh dấu tất cả, **When** có thông báo mới, **Then** thông báo đó là chưa đọc và nút hiện lại.

---

### User Story 2 - Biết khi thao tác không thành công (Priority: P2)

Khi mất mạng hoặc hệ thống lỗi, người dùng biết thao tác chưa xong và bấm lại được.

**Why this priority**: Không được báo đã đọc khi chưa lưu.

**Independent Test**: Cho hệ thống trả lỗi, bấm nút, rồi cho chạy lại và bấm lần nữa.

**Acceptance Scenarios**:

1. **Given** hệ thống lỗi, **When** bấm nút, **Then** hiện thông báo nổi báo lỗi, danh sách và số chưa đọc giữ nguyên, nút còn đó.
2. **Given** thao tác đang chạy, **When** bấm liên tiếp, **Then** chỉ gửi một yêu cầu.

### Edge Cases

- Đăng xuất hoặc đổi tài khoản khi thao tác đang chạy: kết quả cũ không được áp vào danh sách của phiên mới, và không hiện lỗi của phiên cũ.
- Đang đọc một thông báo thì bấm nút: số chưa đọc không xuống dưới 0.
- Thông báo mới đến trong lúc đang xử lý: vẫn là chưa đọc cho tới khi hệ thống nói khác.
- Danh sách CMS chỉ hiện 100 thông báo mới nhất; nút vẫn đánh dấu cả thông báo cũ hơn.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Bảng thông báo mở từ chuông MUST có nút "Đánh dấu tất cả là đã đọc" khi và chỉ khi số chưa đọc lớn hơn 0.
- **FR-002**: Bấm nút MUST đánh dấu mọi thông báo chưa đọc của phía quản lý trong một yêu cầu, kể cả thông báo chưa tải về. Thông báo chung của tài khoản cũng thành đã đọc ở phía kia.
- **FR-003**: Danh sách và số chưa đọc MUST chỉ đổi sau khi hệ thống xác nhận, chỉ cho những thông báo đã có trong danh sách lúc bấm, rồi được tải lại từ hệ thống.
- **FR-004**: Khi lỗi, hệ thống MUST luôn báo đúng câu "Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại.", không hiện câu lỗi kỹ thuật, và giữ nguyên trạng thái.
- **FR-005**: Nút MUST không gửi yêu cầu thứ hai khi yêu cầu đầu chưa xong, và MUST cho thấy đang xử lý.
- **FR-006**: Kết quả và lỗi MUST bị bỏ qua khi phiên đã đổi, kể cả khi đăng nhập lại đúng tài khoản cũ; nút của phiên mới MUST dùng được ngay.
- **FR-007**: Nút MUST dùng được bằng bàn phím và trình đọc màn hình; khi nút biến mất, vị trí bàn phím ở lại trong bảng thông báo. Khi xong, trình đọc màn hình MUST đọc "Đã đánh dấu tất cả là đã đọc".
- **FR-008**: Cách đọc từng thông báo và mở trang liên quan MUST giữ nguyên.
- **FR-009**: Chế độ dữ liệu mẫu MUST hỗ trợ nút này.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Số chưa đọc về 0 bằng 1 lần bấm sau khi mở bảng thông báo mở từ chuông, dù có hơn 100 thông báo.
- **SC-002**: 0 lần hiện "đã đọc" khi hệ thống chưa xác nhận.
- **SC-003**: Mọi kiểm thử thông báo có từ trước vẫn đạt mà không phải sửa kỳ vọng, trừ bộ live vốn đã sai từ spec 019 của `be-datn` (kết quả hồ sơ Chủ cơ sở không còn ở CMS).

## Assumptions

- Cần API đánh dấu tất cả của `be-datn` (spec 020). Phát hành backend trước.
- Phạm vi "tất cả", tách phía và không hoàn tác theo các quyết định đã duyệt (BE A-01, BE A-02, BE A-03) ở spec 020 của `be-datn`.
- Tab hoặc thiết bị khác đang mở thấy thay đổi ở lần tải lại kế tiếp.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| A-01 | GAP | Vị trí nút | Hàng riêng ở đầu bảng, nằm ngoài vùng cuộn. | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-001 |
| A-02 | GAP | Hết thông báo chưa đọc thì sao | Ẩn nút, không để nút mờ | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-001 |
| A-03 | GAP | Có báo thành công không | Không hiện thông báo nổi; dấu chưa đọc và số trên chuông tự mất, trình đọc màn hình vẫn được báo | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | US1, FR-007 |
| A-04 | GAP | Tab khác đã đăng nhập tài khoản B mà tab này còn hiện A: bấm nút sẽ đánh dấu thông báo của B, vì hai tab dùng chung phiên | Chấp nhận: hiếm gặp, chỉ mất dấu chưa đọc, không mất thông báo | CONFIRMED | Người dùng duyệt Gate 2, 2026-12-24 | FR-006 |
