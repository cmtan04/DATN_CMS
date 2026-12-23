# Feature Specification: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

**Feature Branch**: `005-cms-booking-closure`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Làm đợt 3": Quản trị viên hủy đơn, xem trước đơn bị ảnh hưởng khi khóa địa điểm, xử lý khách không đến. Nguồn: hợp đồng `013-booking-closure` của `be-datn`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Quản trị viên hủy đơn và hoàn đủ cọc (Priority: P1)

Cơ sở không phục vụ được khách. Quản trị viên tìm đơn, xem chi tiết, nhập lý do và hủy. Khách được hoàn 100% cọc.

**Why this priority**: Chưa có chỗ nào trên CMS để làm việc này; khách tự hủy có thể mất cọc dù không có lỗi.

**Independent Test**: Hủy một đơn đã trả cọc; đơn thành "Đã hủy", yêu cầu hoàn tiền xuất hiện ở "Đối soát hoàn tiền" với đúng số tiền cọc.

**Acceptance Scenarios**:

1. **Given** đơn chờ thanh toán, đã xác nhận, đã nhận phòng, hoặc khách không đến chưa chốt, **When** mở chi tiết, **Then** có nút "Hủy đơn". Đơn đã hoàn tất, đã hủy hoặc đã chốt khách không đến thì không có.
2. **Given** đơn đã trả cọc, **When** bấm "Hủy đơn", **Then** hộp xác nhận nêu số tiền cọc khách được hoàn 100%, Chủ cơ sở không được chia, lý do sẽ gửi cho cả hai bên và không hoàn tác được.
3. **Given** đơn chưa trả cọc, **When** bấm "Hủy đơn", **Then** hộp xác nhận nêu chưa ghi nhận tiền cọc, và nếu tiền đến sau thì khách được hoàn 100%.
4. **Given** lý do trống hoặc chỉ có khoảng trắng, **When** xác nhận, **Then** không gửi và báo cần nhập lý do.
5. **Given** hủy thành công đơn đã trả cọc, **When** hộp đóng, **Then** thông báo nêu số tiền hoàn và việc đang chờ khách khai tài khoản; danh sách đơn, hoàn tiền và chi trả hiện dữ liệu mới.
6. **Given** đơn vừa hoàn tất, bị hủy hoặc đã chốt ở nơi khác, **When** xác nhận hủy, **Then** nêu trạng thái mới và việc không còn hủy được, khóa nút gửi, không báo thành công.
7. **Given** đơn đã bị Quản trị viên hủy, **When** Quản trị viên hoặc Chủ cơ sở xem chi tiết, **Then** thấy đơn do Quản trị viên hủy và lý do.
8. **Given** khoản hoàn do Quản trị viên hủy mà khách chưa khai tài khoản, **When** mở yêu cầu hoàn tiền, **Then** nhận chuyển tay được và phải ghi lại ngân hàng, 4 số cuối và chủ tài khoản đã chuyển tới trước khi ghi nhận.
9. **Given** hộp hủy đang mở, **When** khách trả cọc hoặc được nhận phòng, **Then** trước khi gửi, hộp hiện số liệu mới và buộc xác nhận lại.

---

### User Story 2 - Khóa địa điểm mà không bỏ rơi khách đã đặt (Priority: P1)

Trước khi khóa, Quản trị viên thấy còn bao nhiêu đơn sắp tới, bao nhiêu tiền cọc phải hoàn, và chọn hủy hết hoặc giữ đơn.

**Why this priority**: Hiện CMS khóa ngay mà không cho biết còn khách nào sắp tới.

**Independent Test**: Khóa địa điểm có đơn sắp tới và đơn đang ở, chọn hủy hết; chỉ đơn chưa ghi nhận nhận phòng bị hủy.

**Acceptance Scenarios**:

1. **Given** địa điểm có đơn sắp tới, **When** mở hộp khóa, **Then** thấy số đơn sắp tới, số đơn đã trả cọc và tổng tiền cọc phải hoàn nếu hủy hết.
2. **Given** có đơn sắp tới, **When** chưa chọn giữ hay hủy, **Then** không khóa được.
3. **Given** chọn hủy hết, **When** xác nhận, **Then** hộp nêu lý do khóa cũng là lý do hủy gửi cho khách, và kết quả nêu số đơn đã hủy, số đơn lỗi, số đơn còn lại.
4. **Given** còn đơn chưa hủy sau một lượt, **When** xem kết quả, **Then** có nút hủy tiếp với cùng lý do.
5. **Given** chọn giữ đơn, **When** xác nhận, **Then** địa điểm bị khóa, các đơn không đổi.
6. **Given** không có đơn sắp tới, **When** mở hộp khóa, **Then** chỉ cần nhập lý do.
7. **Given** chưa đọc được số đơn, **When** mở hộp khóa, **Then** không khóa được, có lý do và nút thử lại.
8. **Given** địa điểm đã khóa vẫn còn đơn sắp tới, **When** mở chi tiết địa điểm, **Then** có thao tác "Hủy đơn sắp tới" mà không phải mở khóa.
9. **Given** có khách đặt thêm giữa lúc xem và lúc khóa, **When** khóa xong mà chưa hủy đơn, **Then** hộp vẫn mở, nêu số đơn mới và cho hủy.

---

### User Story 3 - Quản trị viên kết luận tranh chấp khách không đến (Priority: P1)

Chủ cơ sở báo khách không đến, khách nói đã đến. Quản trị viên đọc lời khách, xem tần suất báo của Chủ cơ sở rồi kết luận.

**Why this priority**: Tiền cọc bị giữ cho tới khi có kết luận; không ai khác làm được việc này.

**Independent Test**: Mở danh sách tranh chấp, kết luận một đơn theo mỗi hướng, so trạng thái đơn và khoản chi.

**Acceptance Scenarios**:

1. **Given** có đơn tranh chấp, **When** mở màn đơn đặt phòng, **Then** thấy số đơn đang tranh chấp trên toàn hệ thống và bấm vào để lọc đúng các đơn đó.
2. **Given** đơn tranh chấp, **When** mở chi tiết, **Then** thấy lời khách, ai báo khách không đến, thời điểm, tiền cọc, và số lần Chủ cơ sở báo trên tổng số đơn đã kết thúc.
3. **Given** chọn "Khách đã đến ở", **When** xác nhận kèm ghi chú, **Then** đơn hoàn tất, khách không được hoàn cọc và Chủ cơ sở không được chia cọc.
4. **Given** chọn "Khách không đến", **When** xác nhận kèm ghi chú, **Then** đơn được chốt; nếu Chủ cơ sở là người báo thì khoản chi một nửa cọc chờ duyệt ở "Chi trả chủ cơ sở".
5. **Given** chưa chọn kết luận hoặc chưa có ghi chú, **When** xác nhận, **Then** không gửi. Hộp nêu rõ ghi chú sẽ gửi cho cả hai bên.
6. **Given** thông báo "Khách báo đã đến ở", **When** Quản trị viên bấm vào, **Then** mở màn đơn đặt phòng đã lọc tranh chấp.

---

### User Story 4 - Chủ cơ sở báo khách không đến (Priority: P2)

Khách trả cọc nhưng không đến. Chủ cơ sở báo trong 24 giờ sau giờ trả phòng để được chia nửa cọc.

**Why this priority**: Không báo thì Chủ cơ sở không được chia gì. Đơn vẫn tự đóng nên không treo.

**Independent Test**: Với đơn vừa qua giờ trả phòng, báo khách không đến; đơn thành "Không đến", chờ khách phản hồi, chưa có khoản chi.

**Acceptance Scenarios**:

1. **Given** hệ thống cho biết đơn còn báo được, **When** xem danh sách hoặc chi tiết, **Then** có nút "Báo khách không đến" thay cho nút nhận phòng. Đơn khác không có.
2. **Given** bấm nút, **When** hộp xác nhận mở, **Then** nêu khách có 24 giờ để phản hồi, cọc chỉ được chia sau khi hết hạn hoặc có kết luận, vẫn cần Quản trị viên duyệt, và không tự rút lại được.
3. **Given** báo thành công, **When** hộp đóng, **Then** thông báo nêu hạn phản hồi của khách và danh sách hiện trạng thái mới.
4. **Given** đơn ở trạng thái khách không đến, **When** xem, **Then** thấy đang chờ khách phản hồi, đang tranh chấp hay đã chốt.
5. **Given** thông báo về kết luận, **When** Chủ cơ sở bấm vào, **Then** mở màn đặt phòng.

### Edge Cases

- Mất mạng hoặc quá hạn khi hủy, khóa, báo hoặc kết luận: báo chưa rõ kết quả, tải lại dữ liệu, giữ nội dung đang nhập, không tự gửi lại.
- Khóa thành công nhưng mất phản hồi khi đang hủy nhiều đơn: đọc lại số đơn còn lại rồi mới cho hủy tiếp.
- Khách nhận phòng hoặc hủy trong lúc Quản trị viên hủy hết: đơn đó được bỏ qua, không tính là lỗi.
- Khách trả tiền sau khi đơn chưa cọc bị hủy: hệ thống tự tạo yêu cầu hoàn 100%.
- Khách đang ở nhưng Chủ cơ sở chưa bấm nhận phòng: vẫn được đếm là đơn sắp tới và sẽ bị hủy; hộp khóa nêu rõ.
- Đơn cũ không có khoản cọc hợp lệ: hệ thống từ chối hủy và hiện lý do; khi hủy hàng loạt tính là lỗi.
- Người khác vừa mở khóa địa điểm: "Hủy đơn sắp tới" sẽ khóa lại; hộp nêu rõ địa điểm sẽ ở trạng thái khóa.
- Đơn hết hạn báo khi trang vẫn mở: hệ thống từ chối, hiện lý do và tải lại.
- Đơn tự đóng vì không ai báo: ghi là "Hệ thống ghi nhận"; kết luận khách không đến không tạo khoản chi.
- Từ chối khoản hoàn của đơn do Quản trị viên hủy: không có nút khi khách chưa khai tài khoản; sau khi khai thì hệ thống từ chối và hiện lý do.
- Bộ lọc trên địa chỉ trang có giá trị lạ: bỏ qua giá trị đó.
- Đơn đang mở biến khỏi trang vì bộ lọc: chi tiết không hiện thao tác cho dữ liệu đã cũ.
- Khách, địa điểm hoặc Chủ cơ sở đã bị xóa: vẫn xem và hủy được, hiện mã thay cho tên.

## Requirements *(mandatory)*

### Functional Requirements

**Đơn đặt phòng của Quản trị viên**

- **FR-001**: Chi tiết đơn MUST hiện mã đơn, khách (tên, email, điện thoại), địa điểm, Chủ cơ sở, hình thức, giờ nhận và trả, ngày đặt, tổng tiền, tiền cọc đã trả, trạng thái; thêm người hủy và lý do khi đã hủy, thêm bước xử lý khi khách không đến.
- **FR-002**: Quản trị viên MUST hủy được đơn chờ thanh toán, đã xác nhận, đã nhận phòng, và khách không đến chưa chốt, kèm lý do 1–500 ký tự.
- **FR-003**: Trước khi hủy, hộp xác nhận MUST nêu số tiền khách được hoàn (hoặc không hoàn), việc Chủ cơ sở không được chia, người nhận được lý do, và việc không hoàn tác. Đơn đã nhận phòng MUST có thêm cảnh báo khách đang được ghi nhận là đã ở. Dữ liệu MUST được đọc lại ngay trước khi gửi; tiền cọc hoặc trạng thái khác lúc xác nhận thì MUST NOT gửi mà hiện số mới. Thông báo thành công MUST lấy số tiền từ kết quả.
- **FR-004**: Danh sách MUST tìm theo mã đơn, khách, Chủ cơ sở; lọc theo trạng thái (đơn vừa tạo và đơn chờ thanh toán là hai lựa chọn riêng) và bước xử lý khách không đến; sắp theo ngày đặt và tổng tiền; giữ bộ lọc trên địa chỉ trang.
- **FR-005**: Màn đơn đặt phòng MUST hiện số đơn đang tranh chấp trên toàn hệ thống khi lớn hơn 0; bấm vào MUST lọc đúng các đơn đó và bỏ bộ lọc khác.
- **FR-006**: Quản trị viên MUST kết luận được đơn tranh chấp theo hai hướng, kèm ghi chú 1–500 ký tự; không chọn sẵn hướng nào. Hậu quả về tiền của mỗi hướng, cho cả khách và Chủ cơ sở, MUST hiện trước khi xác nhận.
- **FR-007**: Chi tiết đơn khách không đến MUST hiện ai ghi nhận (Chủ cơ sở hay hệ thống), thời điểm, lời khách nếu có, và số lần báo trên tổng số đơn đã kết thúc của Chủ cơ sở.

**Khóa địa điểm**

- **FR-008**: Hộp khóa MUST hiện số đơn sắp tới, số đơn đã trả cọc, tổng tiền cọc. Khi có đơn sắp tới, MUST buộc chọn hủy hết hoặc giữ đơn, không chọn sẵn. Sau khi khóa mà không hủy, MUST đọc lại số đơn và báo nếu nhiều hơn lúc xem; đọc lỗi thì MUST nói địa điểm đã khóa, chưa rõ còn bao nhiêu đơn, và cho thử lại.
- **FR-009**: Chưa đọc được số đơn thì MUST NOT khóa được; MUST có nút thử lại.
- **FR-010**: Khi hủy hết, kết quả MUST nêu số đơn đã hủy, số đơn lỗi và số đơn còn lại; còn đơn thì MUST hủy tiếp được mà không phải nhập lại lý do.
- **FR-011**: Địa điểm đang khóa MUST có thao tác "Hủy đơn sắp tới", dùng cùng bước xem trước, không mở khóa địa điểm. Không còn đơn sắp tới thì MUST khóa nút gửi và nói rõ.
- **FR-012**: Nút khóa hoặc mở khóa của Quản trị viên trong chi tiết địa điểm MUST gọi đúng tên thao tác sẽ xảy ra, theo dữ liệu mới nhất của địa điểm.
- **FR-013**: Mở khóa địa điểm MUST giữ như hiện nay.

**Chủ cơ sở**

- **FR-014**: Nút "Báo khách không đến" MUST chỉ hiện khi hệ thống cho phép báo đơn đó, và MUST có xác nhận nêu đủ các điều ở US4 kịch bản 2.
- **FR-015**: Chủ cơ sở MUST thấy bước xử lý của đơn khách không đến, và thấy lý do khi đơn do Quản trị viên hủy. MUST NOT thấy lời khách gửi riêng cho Quản trị viên.
- **FR-016**: CMS MUST NOT có nút hủy đơn cho Chủ cơ sở.

**Hoàn tiền và chi trả**

- **FR-017**: Yêu cầu hoàn tiền mà khách chưa khai tài khoản MUST nhận chuyển tay được; khi ghi nhận, Quản trị viên MUST ghi lại ngân hàng, 4 số cuối và chủ tài khoản đã chuyển tới; hộp xác nhận MUST hiện nội dung này và nêu khách sẽ nhận được nó. Khi khách chưa khai tài khoản, MUST NOT có nút từ chối. Yêu cầu đang chờ khách sửa tài khoản đã khai thì giữ như hiện nay.
- **FR-018**: Sau khi hủy đơn, hủy hàng loạt hoặc kết luận, dữ liệu đơn, hoàn tiền, chi trả và địa điểm MUST được đọc lại.

**Chung**

- **FR-019**: Lỗi MUST hiện lý do của hệ thống và giữ nội dung đang nhập. Khi không có phản hồi MUST báo "chưa rõ kết quả" thay vì "thất bại", và MUST NOT tự gửi lại, kể cả khi có mạng trở lại.
- **FR-020**: Trong lúc gửi, nút MUST bị khóa để không gửi hai lần. Sau lỗi chưa rõ kết quả, MUST đọc lại dữ liệu xong mới cho thao tác tiếp.
- **FR-021**: Thông báo "Khách báo đã đến ở" MUST mở danh sách tranh chấp cho Quản trị viên; thông báo kết luận MUST mở màn đặt phòng cho Chủ cơ sở.
- **FR-022**: Trạng thái MUST luôn kèm chữ, không chỉ dùng màu.

### Key Entities

- **Đơn đặt phòng**: có thêm tiền cọc đã trả, người hủy, lý do hủy, và bước xử lý khi khách không đến (chờ khách phản hồi, tranh chấp, đã chốt).
- **Đơn sắp tới của địa điểm**: số đơn chưa được ghi nhận nhận phòng và chưa qua giờ trả phòng (gồm cả đơn đã tới giờ nhận), số đơn đã trả cọc, tổng tiền cọc.
- **Kết luận tranh chấp**: khách đã ở hoặc không đến, kèm ghi chú.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Quản trị viên tìm và hủy một đơn trong dưới 1 phút.
- **SC-002**: 100% lần khóa địa điểm có đơn sắp tới đều cho thấy số đơn và tiền cọc trước khi khóa.
- **SC-003**: Đơn bị hủy khi khóa dùng đúng định nghĩa của số đơn đã xem; số chênh do đơn mới hoặc đơn đổi trạng thái giữa chừng luôn được báo trong kết quả.
- **SC-004**: Quản trị viên mở được đơn tranh chấp từ thông báo trong tối đa 2 lần bấm.
- **SC-005**: Trong mọi kịch bản kiểm thử, không thao tác nào được gửi hai lần từ một lần bấm.

## Assumptions

- `be-datn` spec 013 đã có trên `develop`; đợt này không sửa backend.
- Web khách và ứng dụng đã có nút "Tôi đã đến" trên `develop`. Khi phát hành phải đưa web khách lên trước hoặc cùng lúc với CMS.
- Màn chi trả đã hiện nguồn "Khách không đến", tần suất báo và phản hồi của khách từ đợt 2; báo cáo đã tách số đơn khách không đến.
- Chủ cơ sở muốn hủy đơn thì liên hệ Quản trị viên qua kênh hỗ trợ.
- Chuyển tay cho khách chưa khai tài khoản: Quản trị viên liên hệ khách ngoài hệ thống để lấy số tài khoản.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Spec 013 yêu cầu khách có nút "Tôi đã đến" trước khi CMS mở nút báo khách không đến | Web khách và ứng dụng đã có trên `origin/develop` ngày 2026-12-23, nên mở nút trong đợt này | CONFIRMED | `fe-datn` @ `7535d1f`, `mobile-app` @ `54e7401` | US4 |
| C-02 | CONFLICT | Đợt 1 không cho nhận chuyển tay khi đang chờ khách, vì tài khoản cũ có thể sai | Chỉ mở khi khách chưa khai tài khoản nào; khi đó không có tài khoản cũ để nhầm | CONFIRMED | Spec 013 FR-004, `claimManualRefund` | FR-017 |
| A-01 | GAP | Chọn giữ hay hủy đơn khi khóa | Không chọn sẵn; buộc chọn khi có đơn sắp tới | ASSUMED | Spec 013 FR-008 | FR-008 |
| A-02 | GAP | Khóa gấp khi chưa đọc được số đơn | Chặn và cho thử lại, vì spec 013 đòi phải thấy trước | ASSUMED | Spec 013 FR-008 | FR-009 |
| A-03 | GAP | Địa điểm đã khóa còn đơn | Thêm "Hủy đơn sắp tới" trong chi tiết; Chủ cơ sở không nhận lại thông báo khóa | ASSUMED | `updateLocationStatus` | FR-011 |
| A-04 | GAP | Chuyển tay khi khách chưa khai tài khoản | Cho phép, bắt buộc ghi ngân hàng, 4 số cuối và chủ tài khoản vào ghi chú. Không ghi đủ số vì ghi chú được gửi nguyên văn cho khách qua email | ASSUMED | Spec 013 FR-004 | FR-017 |
| A-05 | GAP | Vị trí nút báo khách không đến | Thay nút nhận phòng ở đơn còn báo được, vì khi đó đã quá giờ nhận phòng | ASSUMED | `canReportNoShow` | FR-014 |
| A-06 | GAP | Đơn đang mở bị đổi ở nơi khác | Đọc lại ngay trước khi hủy và so với số liệu đã xác nhận; vẫn còn khoảng trống dưới 1 giây vì backend chỉ nhận lý do. Không tự đọc lại định kỳ | ASSUMED | — | FR-003 |

## Clarifications

### Session 2026-12-23

- Q: Phạm vi đợt 3? → A: Người dùng chọn "Làm đợt 3" theo bảng chia đợt: hủy đơn, xem trước khi khóa địa điểm, khách không đến.
- Q: Có mở nút báo khách không đến ngay không? → A: Có, vì điều kiện của spec 013 đã đạt (C-01). Rà soát theo bảng phân loại không còn câu hỏi chặn; các lựa chọn nhỏ ghi ở A-01 đến A-06.
