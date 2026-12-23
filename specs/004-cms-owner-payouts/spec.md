# Feature Specification: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

**Feature Branch**: `004-cms-owner-payouts`

**Created**: 2026-12-23

**Status**: Draft

**Input**: "Làm đợt 2": duyệt và theo dõi chuyển tiền tự động, chi trả cho Chủ cơ sở, tài khoản nhận tiền của Chủ cơ sở. Nguồn: hợp đồng `012-auto-refund-payout` của `be-datn`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Duyệt hoàn tiền tự động (Priority: P1)

Quản trị viên duyệt một yêu cầu hoàn tiền; hệ thống tự chuyển khoản cho khách và cập nhật kết quả.

**Why this priority**: Chuyển tay từng khoản vừa chậm vừa dễ gõ sai tài khoản. Khách đang chờ tiền.

**Independent Test**: Duyệt một yêu cầu "Chờ xử lý", xác nhận; yêu cầu thành "Đang chuyển tự động" rồi "Đã hoàn tiền" mà không cần tải lại trang.

**Acceptance Scenarios**:

1. **Given** kênh chi đã cấu hình và yêu cầu "Chờ xử lý" hoặc "Chuyển lỗi", **When** bấm "Duyệt chuyển tự động", **Then** hộp xác nhận nêu số tiền, ngân hàng, số tài khoản, chủ tài khoản và cảnh báo tiền được gửi ngay, không thu hồi được.
2. **Given** hộp xác nhận, **When** đồng ý, **Then** yêu cầu thành "Đang chuyển tự động" và tự đổi sang kết quả cuối khi có.
3. **Given** hệ thống không nhận ra ngân hàng khách khai, **When** duyệt, **Then** Quản trị viên phải chọn ngân hàng trước.
4. **Given** số tiền hoặc tài khoản đã đổi từ lúc mở, **When** duyệt, **Then** hệ thống từ chối, lý do hiện ra và dữ liệu mới được tải để xem lại.
5. **Given** kênh chi chưa cấu hình, **When** mở yêu cầu, **Then** nút duyệt tự động bị khóa kèm lý do, chuyển tay vẫn dùng được.
6. **Given** yêu cầu đã có lệnh chuyển, **When** mở chi tiết, **Then** thấy từng lần chuyển: thời điểm, trạng thái, tài khoản, tên người nhận do ngân hàng trả về, lỗi nếu có.

---

### User Story 2 - Duyệt nhiều khoản một lần (Priority: P1)

Quản trị viên xem trước rồi duyệt mọi khoản hoàn tiền, hoặc mọi khoản chi trả, đang chờ.

**Why this priority**: Đây là lý do có kênh chi tự động khi số khoản nhiều.

**Independent Test**: Có 3 khoản đủ điều kiện và 1 khoản sai tài khoản. Bản xem trước hiện 3 khoản, tổng tiền và 1 khoản bị bỏ qua kèm lý do; duyệt thì đúng 3 khoản được chuyển.

**Acceptance Scenarios**:

1. **Given** có khoản đang chờ, **When** mở "Duyệt tất cả", **Then** thấy từng khoản, tổng số khoản, tổng tiền, số dư kênh chi và các khoản bị bỏ qua kèm lý do.
2. **Given** bản xem trước, **When** duyệt, **Then** đúng các khoản đã hiện được duyệt, và màn hình báo số khoản cùng tổng tiền.
3. **Given** một khoản đổi sau khi xem trước, **When** duyệt, **Then** không khoản nào được duyệt; bản xem trước mới được tải và phải xem lại.
4. **Given** số dư ít hơn tổng tiền hoặc không đọc được số dư, **When** xem trước, **Then** nút duyệt bị khóa và nêu lý do; thiếu tiền thì nêu số còn thiếu.
5. **Given** hơn 200 khoản đủ điều kiện, **When** xem trước, **Then** màn hình cho biết còn bao nhiêu khoản cho lượt sau.

---

### User Story 3 - Chủ cơ sở khai tài khoản và theo dõi tiền (Priority: P1)

Chủ cơ sở khai tài khoản ngân hàng nhận tiền và xem các khoản mình được chia.

**Why this priority**: Chưa khai tài khoản thì không khoản chi trả nào thực hiện được. CMS chưa có màn này.

**Independent Test**: Khai tài khoản với mật khẩu đúng; tài khoản hiện ở dạng che số. Danh sách khoản chi và ba tổng số khớp dữ liệu.

**Acceptance Scenarios**:

1. **Given** chưa khai tài khoản, **When** mở màn "Chi trả", **Then** thấy lời nhắc khai tài khoản để nhận tiền.
2. **Given** biểu mẫu tài khoản, **When** chọn ngân hàng, nhập số, tên chủ tài khoản và mật khẩu hiện tại rồi lưu, **Then** tài khoản mới hiện ra, số tài khoản chỉ lộ 4 ký tự cuối.
3. **Given** mật khẩu sai, **When** lưu, **Then** lý do hiện ra, các ô khác giữ nguyên và tài khoản cũ không đổi.
4. **Given** còn khoản đang chuyển theo tài khoản cũ, **When** đổi tài khoản, **Then** màn hình báo số khoản vẫn đi theo tài khoản cũ.
5. **Given** có khoản chi, **When** xem danh sách, **Then** thấy đơn, địa điểm, số tiền, trạng thái, tài khoản nhận, mã giao dịch, thời điểm; và ba tổng: chờ chi, đang chuyển, đã nhận.

---

### User Story 4 - Quản trị viên chi trả cho Chủ cơ sở (Priority: P1)

Quản trị viên xem các khoản phải chi, duyệt chuyển tự động hoặc chuyển tay rồi ghi nhận.

**Why this priority**: Tiền của Chủ cơ sở hiện không trả được từ CMS.

**Independent Test**: Một khoản duyệt tự động tới "Đã chi"; một khoản nhận chuyển tay, ghi mã giao dịch, cũng tới "Đã chi".

**Acceptance Scenarios**:

1. **Given** có khoản chi, **When** mở màn "Chi trả chủ cơ sở", **Then** thấy đơn, Chủ cơ sở, nguồn tiền (phí hủy hoặc khách không đến), số tiền, tài khoản che số, trạng thái; lọc được theo trạng thái.
2. **Given** khoản "Chờ chi" hoặc "Chuyển lỗi" của Chủ cơ sở đã khai tài khoản, **When** duyệt tự động và xác nhận, **Then** khoản được chuyển và tự cập nhật kết quả.
3. **Given** cùng khoản đó, **When** nhận chuyển tay, **Then** chỉ khi đó số tài khoản đầy đủ mới hiện để sao chép; nhập mã giao dịch và xác nhận thì khoản thành "Đã chi".
4. **Given** khoản đang chuyển tay, **When** trả lại kèm lý do và xác nhận chưa chuyển tiền, **Then** khoản về hàng chờ.
5. **Given** Chủ cơ sở đổi tài khoản sau khi khoản được nhận chuyển tay, **When** mở khoản đó, **Then** có cảnh báo: đã chuyển thì ghi nhận bình thường, chưa chuyển thì trả lại rồi nhận lại.
6. **Given** Chủ cơ sở chưa khai tài khoản, **When** mở khoản chi, **Then** không có nút chuyển và lý do được nêu.
7. **Given** khoản do khách không đến, **When** mở khoản, **Then** thấy khách có phản hồi hay không và số lần Chủ cơ sở báo khách không đến trên tổng đơn đã kết thúc. Khoản này không nằm trong "Duyệt tất cả".
8. **Given** khoản do người khác đang giữ, **When** mở, **Then** có cảnh báo không chuyển tiền và không thấy số tài khoản đầy đủ.
9. **Given** người giữ khoản không còn là quản trị viên hoạt động, **When** mở, **Then** xử lý tiếp được nhưng có cảnh báo người đó có thể đã chuyển tiền, cần đối chiếu sao kê; trả lại phải tích xác nhận đã đối chiếu.

---

### User Story 5 - Xử lý lệnh chuyển chưa rõ kết quả (Priority: P2)

Quản trị viên xem trên payOS rồi kết luận lệnh đã gửi tiền hay chưa, hoặc hủy lệnh chưa gửi.

**Why this priority**: Ít xảy ra, nhưng khi xảy ra thì khoản tiền kẹt cho tới khi có người kết luận.

**Independent Test**: Với một lệnh đã được cảnh báo, kết luận "Tiền đã chuyển" kèm mã; khoản nguồn hoàn tất.

**Acceptance Scenarios**:

1. **Given** lệnh cần kết luận, **When** mở khoản nguồn, **Then** thấy cảnh báo, mã lệnh để tra trên payOS và hai lựa chọn "Tiền đã chuyển", "Tiền chưa chuyển".
2. **Given** chọn "Tiền đã chuyển", **When** gửi, **Then** phải có mã giao dịch và ghi chú; khoản nguồn hoàn tất.
3. **Given** chọn "Tiền chưa chuyển", **When** gửi kèm ghi chú, **Then** khoản nguồn về "Chuyển lỗi" để duyệt lại. Khi payOS không có dữ liệu về lệnh, hệ thống chỉ chấp nhận sau 24 giờ kể từ lần gửi cuối; sớm hơn thì từ chối kèm lý do.
4. **Given** kết luận trái với payOS, **When** gửi, **Then** lý do từ chối hiện ra, nội dung đã nhập giữ nguyên.
5. **Given** lệnh đang xếp hàng chưa gửi, **When** hủy và xác nhận, **Then** khoản nguồn về "Chuyển lỗi".

---

### User Story 6 - Mở đúng màn từ thông báo (Priority: P3)

**Why this priority**: Cảnh báo chuyển tiền cần được xử lý sớm; hiện chọn thông báo không dẫn tới đâu.

**Independent Test**: Chọn từng loại thông báo về tiền và kiểm tra màn được mở.

**Acceptance Scenarios**:

1. **Given** cảnh báo chuyển tiền, **When** Quản trị viên chọn, **Then** mở màn hoàn tiền hoặc màn chi trả, tùy khoản được nêu.
2. **Given** thông báo khoản chi hoặc đổi tài khoản, **When** Chủ cơ sở chọn, **Then** mở màn "Chi trả".

### Edge Cases

- Mất phản hồi sau khi duyệt: màn hình không khẳng định là thất bại, tải lại trạng thái; duyệt lại lần nữa không tạo lệnh thứ hai vì hệ thống từ chối.
- Hai quản trị viên cùng duyệt một khoản, hoặc một người duyệt tự động và một người nhận chuyển tay: người sau thấy lý do từ chối.
- Máy chủ khởi động lại làm mã đối chiếu cũ hết hiệu lực: hệ thống từ chối, danh sách tải lại, duyệt lại được.
- Lệnh thành công nhưng tên người nhận khác tên đã khai: vẫn là "Đã hoàn tiền" hoặc "Đã chi", và lịch sử chuyển hiện tên ngân hàng trả về.
- Lệnh cũ trên payOS có thể còn hiệu lực: hệ thống từ chối duyệt lại hoặc nhận chuyển tay khi còn tra được lệnh đó. Nếu kênh chi đã mất cấu hình, đã đổi hoặc payOS không trả lời thì hệ thống không chặn được việc nhận chuyển tay; CMS phải yêu cầu Quản trị viên tự kiểm tra (FR-030).
- Máy chủ trung gian trả lỗi thay cho hệ thống (502, 504, trang HTML): coi là chưa rõ kết quả, không phải thất bại.
- Mất phản hồi rồi đọc lại vẫn thấy khoản đang chờ: hệ thống có thể còn đang xử lý, nên cảnh báo vẫn giữ trên khoản đó.
- Không khoản nào đủ điều kiện: bản xem trước nói rõ, nút duyệt bị khóa.
- Mã giao dịch đã dùng cho khoản khác: lý do hiện ra, mã đã nhập giữ nguyên.
- Đang ghi nhận chuyển tay mà mất mạng: mở lại vẫn thấy đang giữ và nhập được mã.
- Đổi mật khẩu sai nhiều lần khi khai tài khoản: hệ thống giới hạn số lần, lý do hiện ra.
- Đang chuyển tự động lâu hơn vài phút: màn hình tiếp tục tự cập nhật, không cho thao tác khác ngoài hủy lệnh chưa gửi hoặc kết luận lệnh đã cảnh báo.

## Requirements *(mandatory)*

### Functional Requirements

**Chuyển tự động**

- **FR-001**: Quản trị viên MUST duyệt chuyển tự động được từng khoản hoàn tiền và từng khoản chi trả ở trạng thái chờ hoặc chuyển lỗi.
- **FR-002**: Trước khi duyệt, CMS MUST hiện hộp xác nhận nêu số tiền, tài khoản nhận và cảnh báo không thu hồi được. Khoản hoàn tiền MUST hiện đủ số tài khoản; khoản chi trả hiện số đã che vì hệ thống chỉ cung cấp dạng này trước khi nhận chuyển tay.
- **FR-003**: Khi ngân hàng của khách chưa xác định, CMS MUST yêu cầu chọn ngân hàng; khi đã xác định, MUST không cho đổi. Ngân hàng đã biết nhưng không nhận chuyển khoản cũng ở dạng chưa xác định; khi hệ thống từ chối vì lý do này, CMS MUST hướng dẫn chuyển tay hoặc yêu cầu khách cập nhật tài khoản.
- **FR-004**: Duyệt MUST gắn với đúng số tiền và tài khoản đang hiện. Hệ thống báo đã đổi thì CMS MUST tải dữ liệu mới và buộc xác nhận lại.
- **FR-005**: Khi kênh chi chưa cấu hình, CMS MUST khóa duyệt tự động, nêu lý do, và giữ nguyên đường chuyển tay.
- **FR-006**: CMS MUST tự cập nhật khoản đang chuyển tự động và đang hiện trên màn hình tới khi có kết quả, không cần tải lại trang.
- **FR-007**: Chi tiết khoản MUST hiện lịch sử các lần chuyển tự động, mới nhất trước.
- **FR-008**: CMS MUST không bao giờ tự gửi lại một lệnh duyệt. Khi không nhận được phản hồi của hệ thống, kể cả khi máy chủ trung gian trả lỗi, CMS MUST nói là chưa rõ kết quả và tải lại trạng thái, không nói là thất bại. Cảnh báo MUST giữ trên khoản đó tới khi khoản rời trạng thái chờ hoặc lỗi, hoặc rời trang.

**Duyệt tất cả**

- **FR-009**: Bản xem trước MUST hiện từng khoản, số khoản, tổng tiền, số dư, khoản bị bỏ qua kèm lý do bằng tiếng Việt và số khoản còn lại ngoài lượt này.
- **FR-010**: CMS MUST chỉ gửi duyệt đúng danh sách của bản xem trước đang hiện. Bản xem trước MUST được tải mới mỗi lần mở và sau mỗi lần bị từ chối.
- **FR-011**: Nút duyệt MUST bị khóa khi không có khoản nào, kênh chi chưa cấu hình, không đọc được số dư, số dư thiếu, hoặc bản xem trước đang tải.

**Chi trả**

- **FR-012**: Quản trị viên MUST xem danh sách khoản chi, lọc theo trạng thái, phân trang trên toàn bộ dữ liệu.
- **FR-013**: CMS MUST chỉ hiện các thao tác hợp lệ theo bảng ở mục Key Entities.
- **FR-014**: Số tài khoản đầy đủ của khoản chi MUST chỉ hiện để chuyển tiền sau khi nhận chuyển tay, không hiện ở khoản đang chuyển tự động. Ghi nhận MUST có mã giao dịch 1–100 ký tự và bước xác nhận nêu số tiền, tài khoản, mã.
- **FR-015**: Trả lại khoản chi MUST có lý do 1–500 ký tự và tích chọn xác nhận chưa chuyển tiền.
- **FR-016**: CMS MUST cảnh báo khi người khác đang giữ khoản, khi tiếp quản khoản của người giữ cũ, và khi Chủ cơ sở đổi tài khoản sau lúc nhận chuyển tay (chỉ với khoản chuyển tay).
- **FR-017**: Khoản do khách không đến MUST hiện nguồn tiền, phản hồi của khách và số lần Chủ cơ sở báo khách không đến.
- **FR-018**: Chi tiết khoản chi MUST hiện lịch sử nhận, trả lại, ghi nhận kèm người thực hiện và thời điểm.

**Chủ cơ sở**

- **FR-019**: Chủ cơ sở MUST khai và đổi được tài khoản nhận tiền với mật khẩu hiện tại. Số tài khoản 6–19 chữ số hoặc chữ cái; tên chủ tài khoản 1–100 ký tự, viết hoa.
- **FR-020**: Mật khẩu MUST bị xóa khỏi biểu mẫu sau mỗi lần gửi và MUST không được lưu ở đâu.
- **FR-021**: CMS MUST báo số khoản vẫn đi theo tài khoản cũ sau khi đổi.
- **FR-022**: Chủ cơ sở MUST xem được danh sách khoản chi, lọc theo chờ chi, đang chuyển, đã nhận, cùng ba tổng tương ứng.

**Lệnh chưa rõ và phần chung**

- **FR-023**: Quản trị viên MUST kết luận được lệnh hệ thống đánh dấu cần kết luận; ghi chú 1–500 ký tự luôn bắt buộc, mã giao dịch bắt buộc khi "Tiền đã chuyển".
- **FR-024**: Quản trị viên MUST hủy được lệnh chưa gửi, có xác nhận.
- **FR-025**: Các thông báo về tiền MUST mở đúng màn theo vai trò.
- **FR-026**: Mọi thao tác ghi MUST hiện lý do từ hệ thống khi thất bại, không mất nội dung đang nhập (trừ mật khẩu) và không gửi hai lần khi bấm liên tiếp.
- **FR-027**: Khi chưa đọc lại được trạng thái sau một thao tác lỗi, CMS MUST không mời chuyển tiền, nhưng MUST vẫn cho ghi nhận khoản đã chuyển tay.
- **FR-028**: Các màn mới MUST chỉ mở được bởi đúng vai trò.
- **FR-029**: Chế độ dữ liệu mẫu MUST dùng được với mọi màn trong phạm vi.
- **FR-030**: Khoản từng có lệnh chuyển tự động bị lỗi thì trước khi nhận chuyển tay, CMS MUST nêu mã các lệnh đó và buộc tích xác nhận đã kiểm tra trên payOS là tiền chưa đi. Chưa đọc được lịch sử lệnh thì MUST khóa nhận chuyển tay.
- **FR-031**: Giá trị lọc không hợp lệ trên địa chỉ trang MUST bị bỏ qua.

### Key Entities

- **Khoản hoàn tiền**: như đợt 1, thêm ngân hàng đã xác định hay chưa và mã đối chiếu.
- **Khoản chi trả**: đơn, Chủ cơ sở, nguồn tiền, số tiền, tài khoản nhận, trạng thái, tự động hay chuyển tay, người giữ, phiên nhận, mã giao dịch, lịch sử.
- **Lệnh chuyển**: thuộc một khoản; lần thứ mấy, trạng thái, tài khoản, mã lệnh, mã ngân hàng, tên người nhận, lỗi, cần kết luận hay không.
- **Tài khoản nhận tiền**: một tài khoản cho mỗi Chủ cơ sở.

  | Khoản | Trạng thái | Thao tác |
  |---|---|---|
  | Hoàn tiền | Chờ xử lý, Chuyển lỗi | Duyệt chuyển tự động · Nhận chuyển tay · Yêu cầu cập nhật tài khoản · Từ chối |
  | Hoàn tiền | Đang chuyển tự động | Hủy lệnh chưa gửi · Kết luận lệnh đã cảnh báo |
  | Hoàn tiền | Các trạng thái khác | Như đợt 1 |
  | Chi trả | Chờ chi, Chuyển lỗi (đã có tài khoản) | Duyệt chuyển tự động · Nhận chuyển tay |
  | Chi trả | Đang chuyển tự động | Hủy lệnh chưa gửi · Kết luận lệnh đã cảnh báo |
  | Chi trả | Đang chuyển tay | Ghi nhận đã chuyển · Trả lại |
  | Chi trả | Đã chi, hoặc chưa có tài khoản | Không có |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Duyệt tự động một khoản, từ lúc mở khoản, trong tối đa 2 lần bấm khi ngân hàng đã xác định.
- **SC-002**: Duyệt 50 khoản đủ điều kiện trong tối đa 2 lần bấm kể từ màn danh sách.
- **SC-003**: 100% trường hợp mất phản hồi, bấm lặp hoặc hai người cùng thao tác không tạo ra lệnh chuyển thứ hai cho cùng một khoản.
- **SC-004**: Kết quả chuyển tự động hiện trên màn hình trong vòng 15 giây sau khi hệ thống ghi nhận.
- **SC-005**: Chủ cơ sở khai xong tài khoản nhận tiền trong dưới 1 phút.
- **SC-006**: Khi thao tác bị từ chối, 100% trường hợp người dùng thấy lý do.

## Assumptions

- Backend `develop` đã có 012–015 và đã chạy migration.
- Không đổi backend, thư viện hay tệp cấu hình.
- Khi backend có khóa kênh chi thật, duyệt trên CMS chuyển tiền thật. Mọi kiểm thử tự động dùng kênh chi giả và schema tạm.
- Ngoài phạm vi, để đợt 3: hủy đơn từ CMS, xem trước khi khóa địa điểm, xác nhận hay bác khiếu nại khách không đến. Đợt này chỉ hiện thông tin của khoản do khách không đến.
- Màn danh sách khoản chi không có ô tìm kiếm vì API chưa hỗ trợ.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| A-01 | GAP | Duyệt tự động và chuyển tay cùng tồn tại | Có kênh chi thì "Duyệt chuyển tự động" là nút chính, chuyển tay là nút phụ. Chưa có kênh chi thì ngược lại | ASSUMED | Hợp đồng 012 | FR-001, FR-005 |
| A-02 | GAP | Có đòi nhập lại mật khẩu khi duyệt tiền không | Không; hộp xác nhận nêu đủ số tiền và tài khoản. Backend cũng không nhận mật khẩu ở bước này | ASSUMED | Hợp đồng 012 | FR-002 |
| A-03 | GAP | Sau khi duyệt một khoản | Đóng cửa sổ, báo "Đã duyệt, đang chuyển"; danh sách tự cập nhật mỗi 10 giây khi có khoản đang chuyển tự động | ASSUMED | — | FR-006 |
| A-04 | GAP | Tên và chỗ đặt menu | Quản trị viên: "Chi trả chủ cơ sở" dưới "Đối soát hoàn tiền". Chủ cơ sở: "Chi trả" trên "Xem báo cáo"; tài khoản nhận tiền nằm ngay trong màn này | ASSUMED | — | US3, US4 |
| A-05 | GAP | Cảnh báo chuyển tiền không mang liên kết | Chọn màn theo câu chữ của thông báo ("chi cho chủ cơ sở" là chi trả, còn lại là hoàn tiền); hai danh sách hiện thêm mã khoản "#12" để đối chiếu | ASSUMED | `alert` của backend | FR-025 |
| A-06 | GAP | Khoản chi do người khác giữ | Backend trả tài khoản đầy đủ thì được thao tác, không trả thì chỉ xem. Được thao tác mà người giữ không phải mình nghĩa là tiếp quản, phải cảnh báo có thể đã chuyển tiền | ASSUMED | `mayHandle` của backend | FR-013, FR-016 |
| C-01 | CONFLICT | Hợp đồng ghi lý do bỏ qua của chi trả chỉ có `NO_BANK_ACCOUNT` | Mã nguồn có thêm `NO_SHOW_REVIEW`; hiện cả hai | CONFIRMED | `bank-transfer.service.ts` | FR-009, FR-017 |
| C-02 | CONFLICT | Đợt 1 khóa bảng mỗi khi tải lại | Tự cập nhật 10 giây một lần sẽ làm bảng nhấp nháy và cửa sổ báo "chưa rõ" sai. Chỉ coi là chưa rõ khi chưa có lần đọc thành công nào sau thao tác lỗi | CONFIRMED | Mã đợt 1 | FR-006, FR-027 |

## Clarifications

### Session 2026-12-23

- Q: Phạm vi đợt 2? → A: Người dùng chọn "làm đợt 2" theo bảng chia đợt: duyệt và theo dõi chuyển tiền tự động, chi trả, tài khoản Chủ cơ sở. Rà soát theo bảng phân loại không còn câu hỏi chặn; các chọn lựa nhỏ ghi ở A-01 đến A-06.
