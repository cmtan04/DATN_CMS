# Feature Specification: Chọn kỳ và địa điểm cho báo cáo (CMS)

**Feature Branch**: `006-report-period-filter`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Làm tiếp" bộ lọc khoảng ngày cho báo cáo CMS. Nguồn: SRS UC-08.1 bước 2, UC-08.3 bước 1; phạm vi đã được người dùng duyệt ở GATE 0.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem báo cáo theo kỳ (Priority: P1)

Chủ cơ sở hoặc Quản trị viên mở "Xem báo cáo", thấy rõ đang xem kỳ nào và đổi sang tuần, tháng, quý, năm hoặc khoảng ngày tự chọn.

**Why this priority**: Hiện báo cáo luôn là tháng này mà không ghi kỳ, nên không xem lại được tháng trước.

**Independent Test**: Chọn một khoảng ngày; chỉ số, biểu đồ và hai bảng đổi theo đúng khoảng đó.

**Acceptance Scenarios**:

1. **Given** vừa mở trang, **When** chưa chọn gì, **Then** kỳ là từ đầu tháng này đến hôm nay và hai ngày này hiện trên màn hình.
2. **Given** đang ở trang báo cáo, **When** chọn nhanh "Tuần này", "Tháng này", "Tháng trước", "Quý này" hoặc "Năm nay", **Then** báo cáo đổi theo kỳ đó; tuần bắt đầu từ thứ Hai, kỳ hiện tại kết thúc ở hôm nay.
3. **Given** đang ở trang báo cáo, **When** chọn ngày bắt đầu và kết thúc, **Then** báo cáo tính cả hai ngày đó.
4. **Given** đang chọn ngày, **When** khoảng dài hơn 366 ngày hoặc có ngày tương lai, **Then** không chọn được.
5. **Given** kỳ dài hơn 62 ngày, **When** xem biểu đồ, **Then** mỗi điểm là một tháng và nhãn có năm.
6. **Given** kỳ không có giao dịch, **When** xem báo cáo, **Then** các chỉ số bằng 0, không báo lỗi.
7. **Given** đã chọn kỳ, **When** tải lại trang hoặc gửi liên kết cho đồng nghiệp cùng quyền, **Then** vẫn đúng kỳ đó.

---

### User Story 2 - Xuất CSV đúng bộ lọc (Priority: P1)

Người dùng xuất CSV và nhận đúng dữ liệu của kỳ, địa điểm đang chọn.

**Why this priority**: Tệp khác kỳ với màn hình sẽ gây đối soát sai.

**Independent Test**: Chọn tháng trước, xuất CSV; tổng doanh thu trong tệp bằng số trên màn hình.

**Acceptance Scenarios**:

1. **Given** đã chọn kỳ, **When** xuất CSV, **Then** tệp chỉ có dữ liệu của kỳ đó và tên tệp ghi ngày bắt đầu, ngày kết thúc.
2. **Given** kỳ không có dữ liệu, **When** xuất CSV, **Then** tệp chỉ có hàng tiêu đề.

---

### User Story 3 - Chủ cơ sở lọc theo địa điểm (Priority: P2)

Chủ cơ sở có nhiều địa điểm xem riêng từng nơi.

**Why this priority**: SRS UC-08.1 yêu cầu; chủ chỉ có một địa điểm không cần dùng.

**Independent Test**: Chọn một địa điểm; báo cáo và CSV chỉ còn địa điểm đó.

**Acceptance Scenarios**:

1. **Given** Chủ cơ sở mở báo cáo, **When** chưa chọn địa điểm, **Then** báo cáo gồm mọi địa điểm của họ.
2. **Given** chọn một địa điểm, **When** xem hoặc xuất CSV, **Then** chỉ gồm địa điểm đó trong kỳ đang chọn.
3. **Given** đang lọc một địa điểm, **When** xóa lựa chọn, **Then** quay lại mọi địa điểm, giữ nguyên kỳ.
4. **Given** Quản trị viên mở báo cáo, **Then** không có ô chọn địa điểm.

### Edge Cases

- Liên kết có ngày sai, thiếu một ngày, ngày tương lai, ngược thứ tự hoặc quá 366 ngày: dùng tháng này, không báo lỗi.
- Liên kết có địa điểm không hợp lệ: bỏ qua; địa điểm của chủ khác: mọi số bằng 0, không lộ dữ liệu.
- Đổi kỳ liên tiếp: chỉ hiện kết quả của kỳ chọn sau cùng; trong lúc tải không hiện số của kỳ cũ.
- Không tải được danh sách địa điểm: báo cáo và chọn kỳ vẫn dùng được.
- Ngày đầu tháng: "Tháng này" chỉ có một ngày.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Trang báo cáo của Chủ cơ sở và Quản trị viên MUST hiện kỳ đang xem và cho đổi kỳ.
- **FR-002**: Kỳ mặc định MUST là từ ngày 1 tháng này đến hôm nay.
- **FR-003**: MUST có lựa chọn nhanh: tuần này, tháng này, tháng trước, quý này, năm nay; và tự chọn hai ngày.
- **FR-004**: MUST không cho chọn ngày tương lai hoặc khoảng dài hơn 366 ngày (tính cả hai đầu).
- **FR-005**: Chỉ số, biểu đồ, bảng địa điểm và bảng khách hàng MUST cùng theo một bộ lọc.
- **FR-006**: CSV MUST theo đúng bộ lọc trên màn hình; tên tệp ghi kỳ.
- **FR-007**: Chủ cơ sở MUST lọc được theo một địa điểm của mình, gồm cả địa điểm đang ẩn hoặc bị khóa.
- **FR-008**: Bộ lọc MUST giữ nguyên khi tải lại trang; giá trị sai trên liên kết MUST quay về mặc định.
- **FR-009**: Trong lúc tải kỳ mới MUST không hiện số của kỳ cũ.
- **FR-010**: Ô lọc MUST có nhãn đọc được bằng trình đọc màn hình, dùng được bằng bàn phím, hiện tiếng Việt và không tràn ở màn hình 375px.

### Key Entities

- **Bộ lọc báo cáo**: ngày bắt đầu, ngày kết thúc, địa điểm (không bắt buộc, chỉ Chủ cơ sở).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Xem được báo cáo tháng trước trong tối đa 2 lần bấm.
- **SC-002**: Với cùng bộ lọc, tổng doanh thu trong CSV bằng số trên màn hình ở 100% ca kiểm thử.
- **SC-003**: 100% liên kết có bộ lọc sai vẫn mở được báo cáo tháng này.
- **SC-004**: Không lựa chọn nào trên màn hình khiến máy chủ từ chối vì kỳ không hợp lệ.

## Assumptions

- Backend đã nhận `fromDate`, `toDate`, `locationId` cho cả xem và xuất; không sửa backend.
- "Hôm nay" theo giờ máy người dùng, coi như giờ Việt Nam, giống các màn khác của CMS.
- Doanh thu và số đơn chưa phát sinh ở ngày tương lai, nên kết thúc kỳ ở hôm nay không làm thiếu số.
- Danh sách chọn có tối đa 100 địa điểm mỗi chủ.
- Chế độ dữ liệu mẫu (mock) vẫn trả cùng một bộ số cho mọi kỳ.
- Ngoài phạm vi: trang tổng quan (kể cả UC-08.2 bước 2), lọc theo loại hình hoặc khu vực, xuất Excel, chi tiết giao dịch trong CSV.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | UC-08.2 yêu cầu chọn kỳ ở trang tổng quan Admin | Để sau; lần này chỉ trang báo cáo | CONFIRMED | Người dùng duyệt GATE 0 | Phạm vi |
| A-01 | GAP | Backend mặc định tính cả tháng, gồm ngày chưa tới | Kết thúc ở hôm nay; tỷ lệ lấp đầy của tháng hiện tại khi xem theo tháng tính đến hôm nay | CONFIRMED | `toTrendSeries` vốn đã ẩn ngày tương lai | FR-002, FR-004 |
| A-02 | GAP | SRS không nêu "Tháng trước" | Thêm vào vì là kỳ hay xem nhất khi đối soát | CONFIRMED | UC-08.1 bước 2 | FR-003 |
