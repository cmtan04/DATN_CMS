# Feature Specification: Chọn kỳ cho trang tổng quan Admin (CMS)

**Feature Branch**: `007-admin-dashboard-period`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Làm tiếp" phần còn thiếu của UC-08.2 bước 2. Phạm vi đã được người dùng duyệt ở GATE 0.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem tổng quan theo kỳ (Priority: P1)

Quản trị viên mở trang tổng quan, thấy đang xem kỳ nào và đổi kỳ.

**Why this priority**: Trang luôn hiện tháng này mà không ghi kỳ; UC-08.2 bước 2 yêu cầu chọn khoảng thời gian.

**Independent Test**: Chọn "Tháng trước"; doanh thu, số đơn, biểu đồ và phân bổ trạng thái đổi theo.

**Acceptance Scenarios**:

1. **Given** vừa đăng nhập, **When** mở trang tổng quan, **Then** kỳ là từ đầu tháng này đến hôm nay và hiện trên màn hình.
2. **Given** đang ở trang tổng quan, **When** chọn kỳ nhanh hoặc hai ngày, **Then** doanh thu, số đơn, biểu đồ và phân bổ trạng thái theo kỳ đó, trùng với trang báo cáo Admin cùng kỳ.
3. **Given** đã chọn kỳ, **When** tải lại trang, **Then** vẫn đúng kỳ đó.
4. **Given** kỳ không có dữ liệu, **When** xem trang, **Then** doanh thu và số đơn bằng 0, khung biểu đồ vẫn còn.

---

### User Story 2 - Phân biệt số của kỳ và số hiện tại (Priority: P1)

Quản trị viên biết số nào theo kỳ, số nào là hiện tại.

**Why this priority**: Đổi kỳ mà số người dùng không đổi thì dễ bị hiểu là số của kỳ đó.

**Independent Test**: Đổi kỳ; các mục không đổi đều có nhãn nói rõ.

**Acceptance Scenarios**:

1. **Given** đang xem một kỳ bất kỳ, **Then** ô doanh thu ghi "trong kỳ"; ô người dùng và địa điểm ghi "đến nay"; danh sách đơn gần đây ghi không theo kỳ.

---

### User Story 3 - Hàng đợi đủ việc (Priority: P2)

Hàng đợi chờ duyệt gồm cả khoản chi trả cho Chủ cơ sở.

**Why this priority**: Tổng hiện tại thiếu khoản chi trả nên có thể bỏ sót việc.

**Independent Test**: Có một khoản chi trả chưa xong; hàng đợi tăng thêm một và ghi rõ.

**Acceptance Scenarios**:

1. **Given** có hồ sơ, yêu cầu hoàn tiền và khoản chi trả đang chờ, **When** xem hàng đợi, **Then** tổng gồm cả ba và nêu số từng loại, không đổi theo kỳ.

### Edge Cases

- Liên kết có kỳ sai: dùng tháng này, như trang báo cáo.
- Đổi kỳ liên tiếp: chỉ hiện kết quả của kỳ chọn sau cùng, không hiện số của kỳ cũ trong lúc tải.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang tổng quan Admin MUST hiện kỳ đang xem và cho đổi kỳ, cùng quy tắc với `specs/006-report-period-filter` (FR-002, FR-003, FR-004, FR-008, FR-009, FR-010).
- **FR-002**: Doanh thu, số đơn, biểu đồ và phân bổ trạng thái MUST theo kỳ đang chọn.
- **FR-003**: Số không theo kỳ MUST có nhãn nói rõ.
- **FR-004**: Hàng đợi chờ duyệt MUST gồm hồ sơ chủ cơ sở, yêu cầu hoàn tiền và khoản chi trả chưa xong.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Xem được số của tháng trước trong tối đa 2 lần bấm.
- **SC-002**: Với cùng kỳ, doanh thu ở trang tổng quan và trang báo cáo Admin bằng nhau ở 100% ca kiểm thử.
- **SC-003**: 100% số không đổi theo kỳ có nhãn.

## Assumptions

- Backend đã nhận kỳ cho trang tổng quan và đã trả số khoản chi trả đang chờ; không sửa backend.
- Chế độ dữ liệu mẫu vẫn trả cùng một bộ số cho mọi kỳ.
- Ngoài phạm vi: trang tổng quan Chủ cơ sở; số tài khoản mới trong kỳ; lọc theo loại hình, khu vực (backend chưa có).

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | UC-08.2 còn đòi tài khoản mới trong kỳ, lọc loại hình và khu vực; backend chưa có | Để sau; đổi UC-08.2 từ `PASS` thành `PARTIAL` | CONFIRMED | Người dùng duyệt GATE 0 | Tài liệu |
| C-02 | GAP | Hàng đợi thiếu khoản chi trả | Cộng thêm | CONFIRMED | Người dùng duyệt GATE 0 | FR-004 |
