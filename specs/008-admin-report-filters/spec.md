# Feature Specification: Lọc thống kê Admin theo loại hình, tỉnh và số tài khoản mới (CMS)

**Feature Branch**: `008-admin-report-filters`

**Created**: 2026-12-23

**Status**: Draft

**Input**: Phần còn thiếu của UC-08.2 bước 2 và 3. Phạm vi đã được người dùng duyệt ở GATE 0 ("Chạy bản short").

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Lọc theo loại hình và tỉnh (Priority: P1)

Quản trị viên chọn loại hình, tỉnh hoặc cả hai để xem riêng phần đó ở trang tổng quan và trang báo cáo, rồi xuất đúng phần đó ra CSV.

**Why this priority**: UC-08.2 bước 2 yêu cầu tiêu chí theo loại hình và khu vực; hiện chỉ chọn được kỳ.

**Independent Test**: Chọn một loại hình và một tỉnh; doanh thu, số đơn, biểu đồ, trạng thái và tệp CSV đổi theo.

**Acceptance Scenarios**:

1. **Given** vừa mở trang tổng quan hoặc báo cáo, **Then** hai ô lọc là "Tất cả loại hình" và "Tất cả tỉnh", số là của toàn hệ thống.
2. **Given** đang xem một kỳ, **When** chọn loại hình, tỉnh hoặc cả hai, **Then** số theo cả kỳ và mọi bộ lọc đang chọn, trùng nhau giữa hai trang.
3. **Given** đã lọc, **When** tải lại trang hoặc mở liên kết đã sao chép, **Then** giữ nguyên bộ lọc.
4. **Given** đã lọc ở trang báo cáo, **When** xuất CSV, **Then** tệp chỉ gồm phần đã lọc.
5. **Given** không có địa điểm nào khớp, **Then** các số theo bộ lọc bằng 0, không báo lỗi, khung biểu đồ vẫn còn.
6. **Given** đang lọc, **When** chọn lại "Tất cả", **Then** trở về số của toàn hệ thống.

---

### User Story 2 - Tài khoản mới trong kỳ (Priority: P1)

Quản trị viên thấy số khách mới và số chủ cơ sở mới trong kỳ ở trang tổng quan.

**Why this priority**: UC-08.2 bước 3 yêu cầu; hiện chỉ có tổng đến nay.

**Independent Test**: Đổi kỳ; hai số đổi theo, còn "Người dùng" giữ nguyên.

**Acceptance Scenarios**:

1. **Given** đang xem một kỳ, **Then** có ô "Khách mới" và ô "Chủ cơ sở mới", đều ghi "trong kỳ".
2. **Given** kỳ không có ai mới, **Then** hai ô hiện 0.

---

### User Story 3 - Biết số nào không theo bộ lọc (Priority: P2)

Quản trị viên không nhầm số toàn hệ thống với số của loại hình hoặc tỉnh đang chọn.

**Why this priority**: Khách mới, chủ cơ sở mới, người dùng và hàng đợi không gắn với địa điểm nào nên không đổi khi lọc.

**Independent Test**: Lọc theo tỉnh ở trang tổng quan; có dòng nêu rõ các mục không theo bộ lọc.

**Acceptance Scenarios**:

1. **Given** trang tổng quan đang lọc theo loại hình hoặc tỉnh, **Then** có dòng ghi rõ số tài khoản và hàng đợi vẫn là của toàn hệ thống.
2. **Given** không lọc, **Then** không có dòng đó.

### Edge Cases

- Liên kết có loại hình không phải số nguyên dương, hoặc tỉnh trống hay quá dài: bỏ phần sai, giữ phần đúng.
- Liên kết có loại hình hoặc tỉnh không có trong danh sách: vẫn lọc theo giá trị đó và hiện nó trong ô, để người xem biết đang lọc gì.
- Không tải được danh sách loại hình hoặc tỉnh: các số vẫn hiện, ô lọc còn "Tất cả" và báo không tải được danh sách.
- Đổi bộ lọc liên tiếp: chỉ hiện kết quả của lần chọn sau cùng.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang tổng quan và trang báo cáo Admin MUST cho lọc theo loại hình và tỉnh, dùng riêng hoặc cùng nhau và cùng với kỳ.
- **FR-002**: Bộ lọc MUST nằm trong địa chỉ trang, để tải lại và chia sẻ được; phần sai MUST bị bỏ qua.
- **FR-003**: Tệp CSV của Admin MUST theo đúng bộ lọc đang xem.
- **FR-004**: Danh sách loại hình MUST gồm cả loại đã ngừng dùng, vì doanh thu cũ vẫn thuộc loại đó; danh sách tỉnh MUST lấy từ hệ thống.
- **FR-005**: Trang tổng quan MUST hiện số khách mới và số chủ cơ sở mới trong kỳ, thành hai số riêng, không cộng lại.
- **FR-006**: Khi đang lọc, trang tổng quan MUST nêu rõ số tài khoản và hàng đợi không theo bộ lọc.
- **FR-007**: Trang báo cáo và tổng quan của Chủ cơ sở MUST không đổi.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Chọn được một loại hình hoặc một tỉnh trong tối đa 2 lần bấm.
- **SC-002**: Với cùng kỳ và bộ lọc, doanh thu ở trang tổng quan, trang báo cáo và tệp CSV bằng nhau ở 100% ca kiểm thử.
- **SC-003**: 100% ca UC-08 cũ vẫn đạt.

## Assumptions

- Backend đã có đủ dữ liệu (`be-datn` spec 017, đã vào `develop`); không sửa backend.
- Số khách mới và chủ cơ sở mới đếm theo quy tắc của backend: khách đã xác thực email; chủ cơ sở tính theo ngày được duyệt; một người có thể nằm ở cả hai.
- "Đà Nẵng" và "Da Nang" là hai mục nếu dữ liệu có cả hai; giới hạn đã chấp nhận ở backend.
- Chế độ dữ liệu mẫu vẫn trả cùng một bộ số cho mọi bộ lọc và không có hai ô tài khoản mới.
- Ngoài phạm vi: lọc theo từng địa điểm cho Admin; báo cáo của Chủ cơ sở.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Trang tổng quan đang có 4 ô, thêm 2 ô mới | Hai hàng, mỗi hàng 3 ô ở màn rộng | CONFIRMED | Người dùng duyệt GATE 0 phạm vi "thêm hai số" | US2 |
| A-01 | GAP | Người dùng, tài khoản mới và hàng đợi không đổi khi lọc, dễ gây hiểu nhầm | Hiện một dòng ghi chú khi đang lọc | CONFIRMED | Người dùng duyệt GATE 1 | FR-006 |
