# Feature Specification: Nối CMS với API mới (đợt 1)

**Feature Branch**: `003-cms-api-integration`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Ghép API cho CMS, đợt 1": sửa các màn đang sai với backend mới, hoàn tiền chuyển tay, hỏi đáp với chủ cơ sở, liên hệ của khách. Nguồn: hợp đồng `012-auto-refund-payout` (phần chuyển tay), `014-cms-ui-gaps`, `015-host-qa` của `be-datn`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Hoàn tiền bằng chuyển khoản tay (Priority: P1)

Quản trị viên tìm yêu cầu hoàn tiền, nhận chuyển, chuyển khoản ngoài hệ thống, rồi ghi nhận bằng mã giao dịch.

**Why this priority**: Thao tác hoàn tất hiện luôn bị từ chối, nên không khoản hoàn nào kết thúc được từ CMS. Đây là tiền của khách.

**Independent Test**: Với một yêu cầu đang chờ, nhận chuyển, nhập mã giao dịch và xác nhận. Yêu cầu chuyển sang "Đã hoàn tiền" và hiện mã.

**Acceptance Scenarios**:

1. **Given** yêu cầu "Chờ xử lý" hoặc "Chuyển lỗi", **When** Quản trị viên bấm "Nhận chuyển tay", **Then** yêu cầu thành "Đang chuyển tay" và cửa sổ vẫn mở, hiện số tiền cùng tài khoản nhận mới nhất và ô nhập mã giao dịch.
2. **Given** yêu cầu do mình đang giữ, **When** nhập mã giao dịch, bấm ghi nhận và xác nhận lại số tiền, tài khoản, mã, **Then** yêu cầu thành "Đã hoàn tiền". Bỏ trống mã thì không gửi được.
3. **Given** yêu cầu do mình đang giữ, **When** bấm "Trả lại" và xác nhận chưa chuyển tiền, **Then** yêu cầu rời trạng thái chuyển tay.
4. **Given** yêu cầu do quản trị viên khác giữ, **When** mở chi tiết, **Then** màn hình cảnh báo không chuyển tiền. Hệ thống từ chối thao tác thì lý do được hiện và cửa sổ giữ nguyên nội dung đã nhập.
5. **Given** tài khoản nhận sai, **When** gửi yêu cầu khách cập nhật kèm lý do, **Then** yêu cầu thành "Chờ khách cập nhật tài khoản". Có thể rút lại khi khách đã từng khai tài khoản.
6. **Given** yêu cầu chờ xử lý, chuyển lỗi hoặc chờ khách cập nhật, **When** từ chối kèm lý do, **Then** yêu cầu thành "Từ chối" và lý do hiện khi mở lại.
7. **Given** có hơn một trang yêu cầu, **When** tìm, lọc, sắp xếp hoặc chuyển trang, **Then** kết quả tính trên toàn bộ dữ liệu.

---

### User Story 2 - Chủ cơ sở trả lời câu hỏi (Priority: P1)

Chủ cơ sở xem câu hỏi của khách về các địa điểm của mình và trả lời công khai.

**Why this priority**: Số điện thoại không còn công khai, nên hỏi đáp là cách duy nhất để khách hỏi trước khi đặt.

**Independent Test**: Khách gửi câu hỏi; Chủ cơ sở mở màn Hỏi đáp, trả lời; câu hỏi rời danh sách chờ và số chờ giảm một.

**Acceptance Scenarios**:

1. **Given** có câu hỏi chờ, **When** mở màn Hỏi đáp, **Then** mặc định hiện các câu chờ trả lời, mới nhất trước, kèm tổng số câu chờ của mọi địa điểm.
2. **Given** một câu chờ, **When** gửi câu trả lời 1–1000 ký tự, **Then** câu trả lời được lưu và số chờ giảm.
3. **Given** câu trả lời có số điện thoại, email hoặc liên kết, **When** gửi, **Then** lý do từ chối hiện ra và nội dung đang soạn không mất.
4. **Given** câu đã trả lời, **When** sửa câu trả lời, **Then** nội dung mới thay nội dung cũ.
5. **Given** câu bị Quản trị viên ẩn, **When** xem danh sách, **Then** câu có nhãn "Đã ẩn" và không trả lời hoặc sửa được.
6. **Given** thông báo "Có câu hỏi mới", **When** Chủ cơ sở chọn thông báo, **Then** CMS mở màn Hỏi đáp.

---

### User Story 3 - Quản trị viên kiểm duyệt hỏi đáp (Priority: P2)

Quản trị viên tìm câu hỏi và ẩn hoặc hiện lại.

**Why this priority**: Bộ lọc tự động không bắt được mọi trường hợp, ví dụ số viết bằng chữ.

**Independent Test**: Tìm một câu theo nội dung, ẩn, lọc "Đã ẩn" thấy câu đó, rồi hiện lại.

**Acceptance Scenarios**:

1. **Given** nhiều câu hỏi, **When** tìm theo nội dung hỏi, đáp hoặc tên địa điểm, **Then** chỉ các câu khớp hiện ra.
2. **Given** một câu đang hiện, **When** ẩn và xác nhận, **Then** câu có nhãn "Đã ẩn". Hiện lại thì nhãn mất.

---

### User Story 4 - Các màn quản lý khớp với dữ liệu thật (Priority: P2)

**Why this priority**: Các màn này đang báo lỗi, hiện sai hoặc cho chọn thứ hệ thống sẽ từ chối.

**Independent Test**: Lần lượt lọc địa điểm, sắp xếp người dùng và tạo địa điểm, đối chiếu với dữ liệu.

**Acceptance Scenarios**:

1. **Given** màn địa điểm của Quản trị viên hoặc Chủ cơ sở, **When** lọc theo "Đang hoạt động", "Tạm ngưng" hoặc "Bị khóa", **Then** chỉ địa điểm đúng trạng thái hiện ra. Không còn "Chờ duyệt".
2. **Given** màn người dùng, **When** đổi thứ tự ngày tham gia, **Then** danh sách đổi theo. Nhãn vai trò đúng với từng tài khoản.
3. **Given** biểu mẫu địa điểm, **When** chọn loại hình hoặc tiện ích, **Then** chỉ có mục đang bật. Loại hình đã tắt mà địa điểm đang dùng vẫn hiện, có ghi "đã ngừng".
4. **Given** biểu mẫu địa điểm, **When** gõ tên tiện ích không có, **Then** không có nút tạo mới.
5. **Given** thêm loại hình, **When** nhập mã, **Then** không nhập được quá 15 ký tự. Trùng mã hoặc đang được dùng thì lý do từ hệ thống hiện ra.

---

### User Story 5 - Thông tin liên hệ của khách (Priority: P3)

**Why this priority**: Hệ thống nay ẩn email và số của khách; thiếu giải thích thì Chủ cơ sở tưởng dữ liệu bị mất.

**Independent Test**: Xem một đơn còn 5 ngày và một đơn còn 1 ngày tới giờ nhận phòng.

**Acceptance Scenarios**:

1. **Given** đơn đã mở liên hệ, **When** xem danh sách đơn, **Then** số điện thoại và email của khách hiện ra.
2. **Given** đơn chưa tới lúc mở, **When** xem danh sách đơn, **Then** hiện thời điểm sẽ mở.
3. **Given** đơn không còn mở được, **When** xem danh sách đơn, **Then** không hiện liên hệ hoặc thời điểm.
4. **Given** khách chưa có đơn đang mở, **When** xem danh sách khách hàng, **Then** ô liên hệ ghi "Chưa mở" kèm giải thích.
5. **Given** màn khách hàng, **When** đọc gợi ý ô tìm kiếm, **Then** gợi ý chỉ nêu tên khách.

### Edge Cases

- Hai quản trị viên cùng nhận một yêu cầu: người sau thấy lý do từ chối, danh sách được tải lại.
- Mất mạng sau khi nhận chuyển: mở lại yêu cầu vẫn thấy đang giữ và nhập mã được.
- Mã giao dịch đã dùng cho khoản khác: lý do hiện ra, mã đã nhập giữ nguyên.
- Khách chưa khai tài khoản nhận: không rút yêu cầu cập nhật được.
- Khách đổi tài khoản trong lúc Quản trị viên đang mở yêu cầu: sau khi nhận chuyển, màn hình hiện tài khoản mới.
- Người giữ đã nghỉ: người thay phải đối chiếu sao kê hoặc hỏi người giữ trước khi trả lại.
- Đang lọc theo trạng thái mà thao tác làm yêu cầu rời danh sách: cửa sổ đang mở không biến mất.
- Trang hiện tại vượt số trang sau khi dữ liệu giảm: quay về trang cuối còn dữ liệu.
- Danh sách trống hoặc tải lỗi: có thông điệp riêng; lỗi có nút thử lại.
- Đơn khách không có tên: hiện "Khách #mã".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Danh sách hoàn tiền MUST tìm, lọc, sắp xếp và phân trang trên toàn bộ dữ liệu.
- **FR-002**: CMS MUST hiện đúng tám trạng thái hoàn tiền: Chờ xử lý, Đang chuyển tự động, Đang chuyển tay, Chuyển lỗi, Chờ khách cập nhật tài khoản, Đã hoàn tiền, Từ chối, Đã hủy.
- **FR-003**: CMS MUST chỉ hiện các thao tác hợp lệ với trạng thái theo bảng ở mục Key Entities.
- **FR-004**: Quản trị viên MUST nhận chuyển tay trước khi thấy ô ghi nhận và nút sao chép tài khoản. Tài khoản và số tiền hiện sau khi nhận MUST là dữ liệu hệ thống vừa trả về. Ghi nhận MUST có mã giao dịch 1–100 ký tự và một bước xác nhận nêu số tiền, tài khoản, mã.
- **FR-005**: Trả lại yêu cầu MUST cần tích chọn "Tôi chắc chắn chưa chuyển tiền". Khi người khác đang giữ, lời xác nhận MUST là đã đối chiếu sao kê hoặc hỏi người giữ.
- **FR-006**: Yêu cầu khách cập nhật tài khoản và từ chối MUST có lý do 1–500 ký tự.
- **FR-007**: Chi tiết hoàn tiền MUST hiện lý do từ chối hoặc lý do yêu cầu cập nhật, mã giao dịch và lỗi chuyển khi có.
- **FR-008**: Khi yêu cầu đang chuyển tay do quản trị viên khác giữ, CMS MUST cảnh báo không chuyển tiền.
- **FR-009**: Chủ cơ sở MUST xem, lọc (chờ trả lời, đã trả lời, tất cả; theo địa điểm), trả lời và sửa câu trả lời.
- **FR-010**: Màn Hỏi đáp của Chủ cơ sở MUST hiện tổng số câu chờ.
- **FR-011**: Quản trị viên MUST tìm, lọc theo ẩn hoặc hiện, ẩn và hiện lại câu hỏi; ẩn cần xác nhận.
- **FR-012**: Thông báo câu hỏi mới MUST mở màn Hỏi đáp của Chủ cơ sở.
- **FR-013**: Bộ lọc địa điểm MUST gồm Đang hoạt động, Tạm ngưng, Bị khóa.
- **FR-014**: Danh sách người dùng MUST sắp xếp theo ngày tham gia hai chiều và hiện đúng vai trò.
- **FR-015**: Biểu mẫu địa điểm MUST chỉ cho chọn mục đang bật, trừ loại hình địa điểm đang dùng; MUST không cho tạo tiện ích.
- **FR-016**: Mã loại hình MUST giới hạn 15 ký tự.
- **FR-017**: Danh sách đơn của Chủ cơ sở MUST hiện liên hệ khi đã mở, hoặc thời điểm mở.
- **FR-018**: Danh sách khách hàng MUST giải thích khi liên hệ chưa mở; gợi ý tìm kiếm MUST khớp với khả năng tìm.
- **FR-019**: Mọi thao tác ghi ở các màn trên MUST hiện lý do từ hệ thống khi thất bại, không mất nội dung đang nhập và không gửi hai lần khi bấm liên tiếp.
- **FR-020**: Các màn mới MUST chỉ mở được bởi đúng vai trò.
- **FR-021**: Chế độ dữ liệu mẫu MUST vẫn dùng được với màn hoàn tiền và hỏi đáp.
- **FR-022**: Số dòng mỗi trang ở màn hoàn tiền và hai màn hỏi đáp MUST không vượt mức hệ thống cho phép, kể cả khi sửa trên URL.

### Key Entities

- **Yêu cầu hoàn tiền**: mã đơn, khách, địa điểm, số tiền, tài khoản nhận, trạng thái, người đang giữ, mã giao dịch, ghi chú.

  | Trạng thái | Thao tác |
  |---|---|
  | Chờ xử lý, Chuyển lỗi | Nhận chuyển tay · Yêu cầu cập nhật tài khoản · Từ chối |
  | Chờ khách cập nhật tài khoản | Rút yêu cầu (khi đã có tài khoản) · Từ chối |
  | Đang chuyển tay | Ghi nhận đã chuyển · Trả lại |
  | Đang chuyển tự động, Đã hoàn tiền, Từ chối, Đã hủy | Không có |

- **Câu hỏi**: địa điểm, người hỏi, nội dung, câu trả lời, thời điểm hỏi và trả lời, trạng thái ẩn.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Quản trị viên hoàn tất một khoản hoàn tiền, từ lúc mở yêu cầu tới lúc ghi nhận, trong tối đa 4 lần bấm (không tính lúc chuyển khoản).
- **SC-002**: 100% trạng thái hoàn tiền hiện đúng tên; không trạng thái nào hiện thành "Chờ xử lý" khi không phải vậy.
- **SC-003**: Không lựa chọn nào trên các bộ lọc của các màn trong phạm vi khiến hệ thống báo lỗi.
- **SC-004**: Chủ cơ sở trả lời một câu hỏi từ thông báo trong dưới 1 phút.
- **SC-005**: Khi thao tác bị từ chối, 100% trường hợp người dùng thấy lý do và không phải nhập lại.

## Assumptions

- Backend `develop` đã có 012–015 và đã chạy migration.
- Ngoài phạm vi, để đợt 2: duyệt và theo dõi chuyển tiền tự động, chi trả và tài khoản nhận tiền của Chủ cơ sở. Đợt 3: hủy đơn, xem trước khi khóa địa điểm, khách không đến.
- Không đổi backend, thư viện hay tệp cấu hình.
- Đã thấy nhưng không sửa ở đây: biểu mẫu địa điểm đọc `canHaveMultiLocation` trong khi API trả `canHaveMultiRoom`, nên giới hạn số lượng 1 không có tác dụng trên giao diện.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| A-01 | GAP | Bộ lọc ngân hàng ở màn hoàn tiền không có trên API | Bỏ; ô tìm kiếm đã tìm được tên ngân hàng và số tài khoản | ASSUMED | Hợp đồng 014 | FR-001 |
| A-02 | GAP | Yêu cầu do quản trị viên khác giữ | Vẫn hiện nút kèm cảnh báo; hệ thống từ chối nếu người giữ còn hoạt động. Khóa nút sẽ kẹt yêu cầu khi người giữ đã nghỉ | ASSUMED | `mayActFor` của backend | FR-008 |
| A-03 | GAP | Số câu chờ hiện ở đâu | Trên màn Hỏi đáp, không gắn ở thanh bên để khỏi gọi API ở mọi trang | ASSUMED | — | FR-010 |
| A-04 | GAP | Mặc định của màn Hỏi đáp | Chủ cơ sở: "Chờ trả lời". Quản trị viên: tất cả | ASSUMED | — | US2, US3 |
| A-05 | GAP | Vị trí menu | Mục "Hỏi đáp" ngay dưới mục đánh giá, ở cả hai vai trò | ASSUMED | — | US2, US3 |
| A-06 | GAP | Lọc theo loại hình ở danh sách địa điểm | Vẫn gồm loại đã tắt, vì có thể còn địa điểm dùng | ASSUMED | Hợp đồng 014 | FR-015 |
| A-07 | GAP | Backend cho nhận chuyển khi đang chờ khách cập nhật tài khoản | CMS không hiện nút này: tài khoản còn lại chính là tài khoản đang bị nghi sai. Muốn chuyển thì rút yêu cầu trước | ASSUMED | Phân tích độc lập | FR-003 |
| C-01 | CONFLICT | UC-10.4 cũ: từ "Chờ" hoàn tất ngay | Theo hợp đồng 012: phải nhận chuyển tay trước | CONFIRMED | Spec 012 đã duyệt | FR-004 |
| C-02 | CONFLICT | UC-07: Chủ cơ sở tạo tiện ích trong biểu mẫu | Theo hợp đồng 014: chỉ Quản trị viên | CONFIRMED | Spec 014 đã duyệt | FR-015 |

## Clarifications

### Session 2026-12-23

- Q: Phạm vi đợt 1? → A: Người dùng chọn "Chạy đợt 1": sửa màn sai, hoàn tiền chuyển tay, hỏi đáp, liên hệ. Rà soát theo bảng phân loại không còn câu hỏi chặn; các chọn lựa nhỏ ghi ở A-01 đến A-07.
