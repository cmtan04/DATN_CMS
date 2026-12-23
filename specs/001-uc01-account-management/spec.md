# Feature Specification: Quản lý tài khoản cá nhân trên Web CMS (UC-01)

**Feature Branch**: `001-uc01-account-management`

**Created**: 2026-12-17

**Superseded in part (2026-12-23)**: UC-01.7 was removed from the CMS; owners register on the web and mobile apps.

**Status**: Draft

**Input**: User description: "Hoàn thiện nhóm Use Case UC-01 (UC-01.1 Đăng nhập, UC-01.2 Đăng xuất, UC-01.3 Đổi mật khẩu, UC-01.4 Cập nhật hồ sơ cá nhân, UC-01.5 Quên mật khẩu, UC-01.7 Đăng ký làm Chủ cơ sở) trên StayHub Web CMS đồng bộ với hợp đồng nghiệp vụ của Backend API."

## Scope & Out of Scope

- **In Scope**: `UC-01.1` (Đăng nhập cổng CMS & duy trì phiên), `UC-01.2` (Đăng xuất & hủy phiên), `UC-01.3` (Đổi mật khẩu), `UC-01.4` (Xem & cập nhật hồ sơ cá nhân), `UC-01.5` (Khôi phục mật khẩu qua Email OTP), `UC-01.7` (Đăng ký trở thành Chủ cơ sở qua Email OTP dành cho đối tác chưa đăng nhập trên Web CMS).
- **Out of Scope**: `UC-01.6` (Đăng ký tài khoản Khách hàng — chỉ áp dụng trên Desktop Web Portal và Mobile App); màn hình phê duyệt hồ sơ Chủ cơ sở của Quản trị viên (`UC-09.3` / `UC-09.4`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đăng nhập cổng CMS & cô lập quyền truy cập (Priority: P1)

Quản trị viên (Admin) và Chủ cơ sở (Owner) đăng nhập vào StayHub Web CMS bằng email và mật khẩu để truy cập đúng phân hệ quản trị tương ứng, đồng thời tự động duy trì phiên khi đang làm việc và từ chối sạch sẽ các tài khoản Khách hàng (Customer) hoặc tài khoản chưa đủ điều kiện.

**Why this priority**: Mọi nghiệp vụ vận hành của Admin và Owner trên Web CMS đều yêu cầu phiên làm việc được xác thực đúng phạm vi cổng quản trị; nếu lộ phiên Khách hàng hoặc không thu hồi sạch khi hết hạn sẽ gây rủi ro bảo mật nghiêm trọng.

**Independent Test**: Có thể kiểm thử độc lập bằng cách đăng nhập với 3 loại tài khoản (Admin, Owner, Customer), tài khoản bị khóa/chưa xác thực email, và mô phỏng phiên truy cập hết hạn trong lúc thao tác.

**Acceptance Scenarios**:

1. **Given** người dùng đang ở trang đăng nhập CMS, **When** nhập email và mật khẩu hợp lệ của Admin hoặc Owner và gửi biểu mẫu, **Then** hệ thống yêu cầu xác thực đúng phạm vi cổng CMS, tải hồ sơ người dùng và điều hướng vào bảng điều khiển tương ứng với vai trò (Quản trị viên hoặc Chủ cơ sở).
2. **Given** người dùng nhập sai mật khẩu, email chưa xác thực, hoặc tài khoản đang bị khóa, **When** gửi biểu mẫu đăng nhập, **Then** hệ thống hiển thị thông báo lỗi cụ thể tương ứng lý do từ chối và giữ nguyên ở màn hình đăng nhập.
3. **Given** tài khoản Khách hàng (hoặc vai trò không thuộc cổng CMS) cố gắng đăng nhập vào Web CMS, **When** hệ thống kiểm tra quyền truy cập, **Then** hệ thống từ chối đăng nhập, dọn sạch mọi dữ liệu phiên lưu trên trình duyệt ngay lập tức, giữ người dùng ở trang đăng nhập và hiển thị thông báo từ chối quyền truy cập rõ ràng.
4. **Given** người dùng CMS đang thao tác và phiên ngắn hạn hết hạn, **When** thực hiện yêu cầu tiếp theo trong lúc mã làm mới còn hiệu lực, **Then** hệ thống tự động gia hạn phiên liền mạch và giữ nguyên kết nối thông báo thời gian thực.
5. **Given** mã làm mới phiên đã hết hạn hoặc bị thu hồi từ máy chủ, **When** ứng dụng thực hiện làm mới phiên, **Then** hệ thống dọn sạch dữ liệu phiên cục bộ, xóa bộ nhớ đệm dữ liệu người dùng và đưa người dùng về màn hình đăng nhập.

---

### User Story 2 - Đăng xuất & vô hiệu hóa phiên làm việc (Priority: P1)

Admin hoặc Owner đang đăng nhập trên Web CMS thực hiện đăng xuất để chấm dứt hoàn toàn phiên làm việc trên máy chủ và xóa sạch dữ liệu phiên, bộ nhớ đệm cũng như kết nối thông báo thời gian thực trên trình duyệt.

**Why this priority**: Đảm bảo phiên đã đăng xuất không thể bị tái sử dụng bởi bất kỳ yêu cầu nào còn sót lại hoặc trên thiết bị dùng chung.

**Independent Test**: Có thể kiểm thử độc lập từ trạng thái đã đăng nhập trên thanh điều hướng bên bằng thao tác xác nhận đăng xuất, kể cả khi máy chủ báo phiên đã hết hạn trước đó.

**Acceptance Scenarios**:

1. **Given** Admin hoặc Owner đang đăng nhập và có phiên hợp lệ, **When** nhấn nút Đăng xuất và xác nhận trong hộp thoại, **Then** hệ thống gửi yêu cầu thu hồi phiên hiện tại kèm mã làm mới tới máy chủ, đóng luồng thông báo thời gian thực, xóa sạch dữ liệu phiên và bộ nhớ đệm truy vấn cục bộ, rồi chuyển về trang đăng nhập.
2. **Given** phiên làm việc đã hết hạn hoặc máy chủ thu hồi gặp lỗi mạng khi người dùng nhấn xác nhận Đăng xuất, **When** hoàn tất thao tác, **Then** ứng dụng vẫn bảo đảm xóa sạch dữ liệu phiên và bộ nhớ đệm trên trình duyệt, rồi đưa người dùng về trang đăng nhập.
3. **Given** người dùng đã đăng xuất xong, **When** quay lại đường dẫn quản trị trước đó (như trang tổng quan), **Then** hệ thống chặn truy cập và điều hướng về trang đăng nhập.

---

### User Story 3 - Xem & cập nhật hồ sơ cá nhân (Priority: P2)

Admin hoặc Owner truy cập hộp thoại cài đặt tài khoản từ thanh điều hướng bên để xem thông tin cá nhân hiện tại và cập nhật họ tên, số điện thoại hoặc ảnh đại diện.

**Why this priority**: Cần thiết cho việc định danh chính xác nhân sự vận hành và đồng bộ hồ sơ cá nhân trên hệ thống mà không làm gián đoạn luồng làm việc hiện tại.

**Independent Test**: Có thể kiểm thử độc lập bằng cách mở phần thông tin tài khoản ở thanh bên (ở cả trạng thái mở rộng và thu gọn), chỉnh sửa họ tên, số điện thoại, tải ảnh đại diện hợp lệ và kiểm tra tên hiển thị trên thanh bên cập nhật ngay.

**Acceptance Scenarios**:

1. **Given** Admin hoặc Owner đang ở bất kỳ màn hình CMS nào, **When** chọn vùng hồ sơ cá nhân trên thanh điều hướng bên, **Then** hệ thống mở hộp thoại quản lý tài khoản hiển thị chính xác họ tên, email (chỉ đọc), số điện thoại và ảnh đại diện hiện tại.
2. **Given** người dùng chỉnh sửa họ tên hợp lệ, số điện thoại đúng định dạng Việt Nam và/hoặc tải lên ảnh đại diện mới (JPEG/PNG/WebP), **When** nhấn lưu thay đổi, **Then** hệ thống xác nhận thành công, cập nhật lại dữ liệu hồ sơ dùng chung và hiển thị ngay thông tin mới trên thanh điều hướng bên.
3. **Given** người dùng bỏ trống họ tên, nhập sai định dạng số điện thoại, hoặc tải tệp ảnh không đúng định dạng/vượt kích thước cho phép, **When** gửi hoặc chọn ảnh, **Then** hệ thống hiển thị thông báo lỗi rõ ràng tại trường tương ứng và không lưu dữ liệu sai lệch.
4. **Given** người dùng không thay đổi bất kỳ thông tin nào so với dữ liệu hiện tại, **When** nhấn lưu, **Then** hệ thống hiển thị thông báo không có thông tin nào thay đổi và không gửi yêu cầu cập nhật rỗng.

---

### User Story 4 - Đổi mật khẩu tài khoản CMS (Priority: P2)

Admin hoặc Owner tự thay đổi mật khẩu đăng nhập trong hộp thoại cài đặt tài khoản khi đang có phiên đăng nhập hợp lệ.

**Why this priority**: Đáp ứng yêu cầu bảo mật định kỳ và tự chủ quản lý thông tin xác thực cho tài khoản quản trị/chủ cơ sở.

**Independent Test**: Có thể kiểm thử độc lập từ tab Đổi mật khẩu trong hộp thoại tài khoản với các tình huống hợp lệ, mật khẩu yếu, xác nhận không khớp và sai mật khẩu hiện tại.

**Acceptance Scenarios**:

1. **Given** người dùng mở tab Đổi mật khẩu trong hộp thoại tài khoản, **When** nhập đúng mật khẩu hiện tại, mật khẩu mới đạt chuẩn (tối thiểu 6 ký tự, có ít nhất 1 chữ cái và 1 chữ số) và xác nhận trùng khớp rồi gửi, **Then** hệ thống cập nhật mật khẩu thành công, hiển thị thông báo và đặt lại biểu mẫu.
2. **Given** người dùng nhập mật khẩu mới dưới 6 ký tự, thiếu chữ cái hoặc chữ số, hoặc ô xác nhận không trùng khớp, **When** kiểm tra biểu mẫu, **Then** hệ thống chặn gửi và hiển thị thông báo lỗi ngay tại trường nhập.
3. **Given** người dùng nhập sai mật khẩu hiện tại, **When** gửi yêu cầu đổi mật khẩu, **Then** hệ thống giữ nguyên hộp thoại và hiển thị thông báo lỗi từ máy chủ.

---

### User Story 5 - Khôi phục mật khẩu qua Email OTP (Priority: P2)

Người dùng Admin hoặc Owner chưa đăng nhập nhưng quên mật khẩu có thể yêu cầu gửi mã OTP 6 chữ số về email đã đăng ký, xác thực mã OTP và đặt lại mật khẩu mới ngay từ trang đăng nhập CMS.

**Why this priority**: Loại bỏ sự phụ thuộc thủ công vào quản trị viên khi đối tác hoặc nhân sự quên mật khẩu, đồng bộ với luồng OTP 5 phút của hệ thống.

**Independent Test**: Có thể kiểm thử độc lập bằng cách đi từ liên kết "Quên mật khẩu?" trên trang đăng nhập qua 3 bước: gửi email nhận OTP, nhập mã OTP 6 chữ số (kèm đếm ngược gửi lại), và đặt mật khẩu mới.

**Acceptance Scenarios**:

1. **Given** người dùng ở trang đăng nhập CMS, **When** chọn liên kết "Quên mật khẩu?", **Then** hệ thống điều hướng sang màn hình khôi phục mật khẩu.
2. **Given** người dùng nhập email đã đăng ký và gửi yêu cầu nhận mã, **When** hệ thống phát hành OTP đặt lại mật khẩu thành công, **Then** giao diện chuyển sang bước xác thực OTP 6 chữ số kèm bộ đếm thời gian chờ gửi lại mã.
3. **Given** người dùng nhập email chưa từng đăng ký trên hệ thống, **When** yêu cầu gửi OTP, **Then** hệ thống thông báo không tìm thấy tài khoản phù hợp và giữ người dùng ở bước nhập email.
4. **Given** người dùng nhập sai hoặc hết hạn mã OTP 6 chữ số, **When** xác thực OTP, **Then** hệ thống hiển thị thông báo lỗi và cho phép yêu cầu gửi lại mã mới sau khi hết thời gian chờ.
5. **Given** người dùng đã xác thực OTP hợp lệ, **When** nhập mật khẩu mới đạt chuẩn và xác nhận trùng khớp rồi gửi đặt lại, **Then** hệ thống thông báo đổi mật khẩu thành công và cung cấp đường dẫn quay về trang đăng nhập CMS.

---

### User Story 6 - Đăng ký trở thành Chủ cơ sở qua Email OTP (Priority: P2)

Khách vãng lai / đối tác chưa đăng nhập trên Web CMS truy cập luồng đăng ký Chủ cơ sở từ trang đăng nhập, điền đầy đủ thông tin tài khoản và hồ sơ cơ sở kinh doanh, xác thực Email OTP dành cho đăng ký Chủ cơ sở và gửi hồ sơ chờ Quản trị viên duyệt.

**Why this priority**: Hoàn thiện cổng tiếp nhận đối tác trực tiếp trên Web CMS theo SRS `UC-01.7`, giúp đối tác tự nộp hồ sơ kèm Email OTP hợp lệ để Quản trị viên xét duyệt tại `UC-09.3`/`UC-09.4`.

**Independent Test**: Có thể kiểm thử độc lập bằng cách đi từ liên kết đăng ký Chủ cơ sở trên trang đăng nhập, điền thông tin cá nhân + cơ sở, gửi và nhập OTP 6 chữ số, gửi hồ sơ và kiểm tra màn hình xác nhận trạng thái chờ duyệt.

**Acceptance Scenarios**:

1. **Given** đối tác chưa đăng nhập đang ở trang đăng nhập CMS, **When** chọn liên kết "Đăng ký trở thành Chủ cơ sở", **Then** hệ thống điều hướng đến trang đăng ký đối tác.
2. **Given** đối tác điền đầy đủ họ tên, email, số điện thoại, mật khẩu đạt chuẩn, tên cơ sở kinh doanh, địa chỉ cơ sở (cùng liên kết tài liệu định danh và mô tả nếu có) và yêu cầu gửi mã OTP, **When** hệ thống gửi mã OTP xác thực Chủ cơ sở thành công, **Then** giao diện chuyển sang bước nhập mã OTP 6 chữ số (hiệu lực 5 phút, hỗ trợ đếm ngược gửi lại).
3. **Given** đối tác nhập mã OTP hợp lệ và xác nhận hoàn tất đăng ký, **When** hệ thống tiếp nhận hồ sơ thành công, **Then** hệ thống tạo tài khoản ở trạng thái chờ duyệt Chủ cơ sở, gửi thông báo tới Quản trị viên và hiển thị màn hình kết quả hướng dẫn chờ phê duyệt cùng nút quay về trang đăng nhập.
4. **Given** email đã tồn tại trên hệ thống hoặc đã có hồ sơ Chủ cơ sở đang chờ duyệt/đã duyệt, **When** yêu cầu gửi OTP hoặc nộp hồ sơ, **Then** hệ thống từ chối và hiển thị thông báo xung đột rõ ràng cho người dùng.
5. **Given** đối tác bỏ trống trường bắt buộc, nhập sai định dạng số điện thoại/mật khẩu/URL tài liệu định danh, hoặc nhập sai mã OTP, **When** thao tác, **Then** hệ thống hiển thị lỗi rõ ràng tại trường hoặc bước tương ứng và không gửi hồ sơ chưa xác thực.

---

### Edge Cases

- Khi người dùng mở đồng thời nhiều yêu cầu cùng lúc bị hết hạn phiên truy cập, cơ chế làm mới phiên chỉ thực hiện một lần duy nhất rồi dùng phiên mới cho các yêu cầu đang chờ; nếu làm mới thất bại, toàn bộ phiên và bộ nhớ đệm bị dọn sạch và chuyển về màn hình đăng nhập.
- Khi người dùng nhấn "Quên mật khẩu?" hoặc "Đăng ký trở thành Chủ cơ sở" trong khi đang có phiên Admin/Owner hợp lệ trên trình duyệt, tuyến công khai tự động điều hướng về bảng điều khiển tương ứng của vai trò đang đăng nhập.
- Khi người dùng nhập họ tên, số điện thoại hoặc thông tin cơ sở có khoảng trắng dư ở hai đầu, hệ thống tự động chuẩn hóa loại bỏ khoảng trắng thừa trước khi kiểm tra và gửi đi.
- Khi người dùng hủy tải ảnh đại diện mới hoặc quá trình tải ảnh lên dịch vụ lưu trữ thất bại, ảnh đại diện hiện tại của hồ sơ được giữ nguyên và hiển thị thông báo lỗi cho phép thử lại.
- Khi người dùng cố gắng gửi biểu mẫu khôi phục mật khẩu hoặc đăng ký Chủ cơ sở với mã OTP đã quá 5 phút hoặc đã sử dụng, hệ thống từ chối và cho phép yêu cầu mã OTP mới mà không làm mất dữ liệu biểu mẫu đã điền.

## Requirements *(mandatory)*

### Functional Requirements

#### Đăng nhập & Bảo mật phiên CMS (`UC-01.1`, `UC-01.2`)

- **FR-001**: Hệ thống PHẢI gửi phạm vi cổng quản trị (`cms`) khi thực hiện đăng nhập trên Web CMS để máy chủ phân tách rõ phiên CMS với phiên người dùng cuối.
- **FR-002**: Hệ thống PHẢI đọc đầy đủ thông tin hồ sơ người dùng (gồm họ tên, số điện thoại và ảnh đại diện lồng trong hồ sơ) ngay sau khi đăng nhập hoặc khôi phục phiên, đồng thời bảo đảm hiển thị tương thích tại thanh điều hướng bên và phần đầu trang CMS.
- **FR-003**: Khi tài khoản đăng nhập không có vai trò Admin hoặc Owner hợp lệ cho CMS (hoặc bị máy chủ từ chối quyền cổng CMS), hệ thống PHẢI lập tức xóa sạch dữ liệu phiên lưu cục bộ, giữ nguyên tại màn hình đăng nhập với thông báo từ chối quyền truy cập (và chuyển hướng trang báo lỗi không đủ quyền nếu một phiên không hợp lệ cố truy cập trực tiếp tuyến quản trị).
- **FR-004**: Khi phiên làm mới hết hạn hoặc bị thu hồi trong quá trình sử dụng, hệ thống PHẢI tự động dọn sạch dữ liệu phiên cục bộ, xóa bộ nhớ đệm dữ liệu và chuyển người dùng về trang đăng nhập.
- **FR-005**: Khi người dùng xác nhận đăng xuất, hệ thống PHẢI gọi thao tác hủy phiên phía máy chủ (kèm mã làm mới hiện có nếu tồn tại), đồng thời luôn xóa sạch dữ liệu phiên cục bộ, xóa toàn bộ bộ nhớ đệm truy vấn và ngắt kết nối luồng thông báo thời gian thực kể cả khi yêu cầu hủy phiên gặp lỗi hoặc phiên đã hết hạn trước đó.
- **FR-006**: Luồng nhận thông báo thời gian thực PHẢI đồng bộ phản ứng theo trạng thái mã phiên hiện hành (đóng kết nối ngay khi đăng xuất hoặc mất phiên, và thiết lập lại khi phiên được gia hạn).

#### Hồ sơ cá nhân & Đổi mật khẩu (`UC-01.3`, `UC-01.4`)

- **FR-007**: Thanh điều hướng bên (ở cả trạng thái mở rộng và thu gọn) PHẢI cung cấp lối mở hộp thoại cài đặt tài khoản cho cả Admin và Owner đang đăng nhập.
- **FR-008**: Hộp thoại cài đặt tài khoản PHẢI hiển thị biểu mẫu cập nhật hồ sơ cá nhân gồm: email (chỉ đọc), họ tên (bắt buộc, tối đa 255 ký tự), số điện thoại (bắt buộc, đúng định dạng số điện thoại Việt Nam `/^(\+84|0)[0-9]{8,10}$/` trong giới hạn lưu trữ tối đa 50 ký tự) và ảnh đại diện (tùy chọn, hỗ trợ tải ảnh JPEG/PNG/WebP trong giới hạn dung lượng máy chủ tối đa 10 MB lên hệ thống lưu trữ). Tuyệt đối KHÔNG bổ sung trường tiểu sử cá nhân.
- **FR-009**: Sau khi cập nhật hồ sơ cá nhân thành công, hệ thống PHẢI đồng bộ ngay thông tin mới vào trạng thái phiên hiện hành và thanh điều hướng bên; nếu người dùng gửi biểu mẫu khi chưa thay đổi bất kỳ trường nào, hệ thống PHẢI hiển thị cảnh báo không có thay đổi và không gửi yêu cầu cập nhật rỗng.
- **FR-010**: Tab Đổi mật khẩu trong hộp thoại tài khoản PHẢI yêu cầu mật khẩu hiện tại, mật khẩu mới (tối thiểu 6 ký tự, tối đa 255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số) và xác nhận mật khẩu mới trùng khớp; khi thành công phải thông báo rõ ràng và xóa trắng các ô nhập, khi thất bại phải hiển thị thông báo lỗi cụ thể từ máy chủ.

#### Khôi phục mật khẩu (`UC-01.5`)

- **FR-011**: Màn hình đăng nhập CMS PHẢI liên kết trực tiếp nút "Quên mật khẩu?" tới tuyến công khai khôi phục mật khẩu (chỉ truy cập khi chưa đăng nhập).
- **FR-012**: Luồng khôi phục mật khẩu PHẢI thực hiện đầy đủ 3 bước: (1) nhập email và yêu cầu gửi OTP khôi phục mật khẩu, (2) nhập mã OTP 6 chữ số kèm bộ đếm chờ gửi lại (60 giây) để xác thực và nhận mã xác nhận đặt lại, (3) nhập mật khẩu mới đạt chuẩn (tối thiểu 6 ký tự, tối đa 255 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số) và xác nhận trùng khớp để hoàn tất đặt lại mật khẩu.
- **FR-013**: Hệ thống PHẢI hiển thị thông báo lỗi rõ ràng từ máy chủ khi email chưa đăng ký, OTP sai/hết hạn hoặc mật khẩu mới không hợp lệ, đồng thời cung cấp nút quay lại bước trước hoặc quay về trang đăng nhập khi hoàn tất.

#### Đăng ký trở thành Chủ cơ sở (`UC-01.7`)

- **FR-014**: Màn hình đăng nhập CMS PHẢI cung cấp liên kết rõ ràng tới tuyến công khai đăng ký làm Chủ cơ sở (chỉ truy cập khi chưa đăng nhập).
- **FR-015**: Biểu mẫu đăng ký làm Chủ cơ sở PHẢI thu thập: họ tên (bắt buộc, tối đa 255 ký tự), email (bắt buộc, đúng định dạng email, tối đa 255 ký tự), số điện thoại (bắt buộc, đúng định dạng Việt Nam, tối đa 50 ký tự), mật khẩu (bắt buộc, tối thiểu 6 ký tự có chữ cái và chữ số, tối đa 255 ký tự) cùng xác nhận mật khẩu, tên cơ sở kinh doanh (bắt buộc, tối đa 255 ký tự), địa chỉ cơ sở kinh doanh (bắt buộc, tối đa 500 ký tự), liên kết tài liệu định danh (tùy chọn, URL hợp lệ tối đa 500 ký tự) và mô tả ngắn (tùy chọn, tối đa 2000 ký tự).
- **FR-016**: Trước khi gửi hồ sơ đăng ký Chủ cơ sở, hệ thống PHẢI thực hiện gửi và xác thực mã Email OTP 6 chữ số dành riêng cho mục đích đăng ký Chủ cơ sở (`OWN`), có bộ đếm chờ gửi lại (60 giây), và chỉ gửi hoàn tất đăng ký khi bước OTP đã xác thực thành công.
- **FR-017**: Khi đăng ký Chủ cơ sở thành công, hệ thống PHẢI hiển thị trạng thái hồ sơ đang chờ Quản trị viên phê duyệt và nút quay về trang đăng nhập CMS (không tự động đăng nhập vào giao diện Owner khi hồ sơ chưa được duyệt).

### Key Entities

- **CMS Account Session**: Đại diện cho trạng thái phiên làm việc trên Web CMS, gắn với vai trò quản trị (`Admin` hoặc `Owner`), phạm vi cổng `cms`, cặp mã truy cập/làm mới và thông tin người dùng hiện tại.
- **User Profile**: Thông tin định danh cá nhân gắn liền với tài khoản CMS, gồm họ tên, số điện thoại và ảnh đại diện, không bao gồm trường mô tả/tiểu sử cá nhân.
- **OTP Verification Flow**: Tiến trình xác thực qua thư điện tử gồm địa chỉ email, mục đích (`RESET` cho khôi phục mật khẩu, `OWN` cho đăng ký Chủ cơ sở), mã OTP 6 chữ số và mã xác nhận tạm thời sau xác thực.
- **Owner Registration Application**: Hồ sơ đăng ký trở thành Chủ cơ sở do đối tác chưa đăng nhập gửi lên từ Web CMS, gồm thông tin tài khoản liên hệ và thông tin cơ sở kinh doanh chờ Quản trị viên xét duyệt.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% lượt đăng nhập hợp lệ bằng tài khoản Admin hoặc Owner truy cập được vào đúng bảng điều khiển vai trò trong vòng 1 lượt thao tác, và 100% tài khoản Khách hàng bị chặn với không còn bất kỳ dữ liệu phiên nào lưu trên trình duyệt.
- **SC-002**: 100% thao tác đăng xuất (kể cả khi phiên máy chủ đã hết hạn) hoàn tất dọn sạch dữ liệu phiên cục bộ, bộ nhớ đệm và kết nối thông báo thời gian thực, đưa người dùng về màn hình đăng nhập.
- **SC-003**: Người dùng Admin và Owner hoàn tất cập nhật hồ sơ cá nhân hoặc đổi mật khẩu trong tối đa 3 bước thao tác từ bất kỳ màn hình nào của CMS, với dữ liệu mới phản ánh ngay trên giao diện sau khi lưu.
- **SC-004**: Người dùng quên mật khẩu hoàn thành luồng nhận OTP, xác thực và đặt lại mật khẩu thành công hoặc nhận thông báo lỗi chính xác ở 100% tình huống ngoại lệ (email không tồn tại, OTP sai/hết hạn, mật khẩu yếu).
- **SC-005**: Đối tác chưa đăng nhập hoàn tất gửi hồ sơ đăng ký Chủ cơ sở kèm xác thực Email OTP hợp lệ và thấy thông báo xác nhận chờ duyệt ở 100% trường hợp hợp lệ, đồng thời bị chặn gửi khi thiếu trường bắt buộc, sai định dạng hoặc sai OTP.
- **SC-006**: Toàn bộ 6 Use Case thuộc phạm vi CMS trong nhóm `UC-01` (`UC-01.1`–`UC-01.5`, `UC-01.7`) đạt kiểm chứng tự động (kiểm thử đơn vị và kiểm thử đầu-cuối trình duyệt) với tỷ lệ vượt qua 100% và không phát sinh lỗi kiểm tra kiểu tĩnh hay quy tắc mã nguồn.

## Assumptions

- Máy chủ Backend API (`be-datn`) đã triển khai đầy đủ và ổn định các điểm kết nối xác thực, người dùng, OTP, đăng ký Chủ cơ sở và cấp chữ ký tải ảnh lên dịch vụ lưu trữ theo hợp đồng `uc01-auth-user-otp.md`.
- Việc tải ảnh đại diện khi người dùng đã đăng nhập (`UC-01.4`) sử dụng dịch vụ cấp chữ ký tải ảnh hiện có của hệ thống; đối với người dùng chưa đăng nhập ở `UC-01.7`, trường tài liệu định danh tiếp nhận dưới dạng đường dẫn URL tùy chọn.
- Ngôn ngữ hiển thị trên toàn bộ giao diện Web CMS là tiếng Việt có dấu thống nhất với các màn hình hiện hữu.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| Q-01 | CONFLICT | Phạm vi phiên CMS vs ứng dụng người dùng cuối | Đăng nhập trên Web CMS bắt buộc gửi phạm vi `cms`; tài khoản Customer bị chặn truy cập và xóa sạch token | CONFIRMED | `be-datn` `Q-01` | FR-001, FR-003, US1 |
| Q-02 | GAP | Hình thức đăng ký làm Chủ cơ sở trên Web CMS | Web CMS triển khai luồng đăng ký công khai cho đối tác chưa đăng nhập kèm xác thực Email OTP mục đích `OWN`, bắt buộc `businessName` + `businessAddress`, tùy chọn `identityDocUrl` + `description` | CONFIRMED | `be-datn` `Q-02` | FR-014..FR-017, US6 |
| Q-03 | CONFLICT | Trường `bio` trong hồ sơ cá nhân | Tuân thủ ERD Tuần 5: chỉ hỗ trợ `fullName`, `phoneNumber`, `avatarUrl`; không thêm trường `bio` | CONFIRMED | `be-datn` `Q-03` | FR-008, US3 |
| C-01 | CONFLICT | Cấu trúc dữ liệu người dùng từ máy chủ (nested `profile`) vs kiểu dữ liệu cũ trên CMS (flat) | Chuẩn hóa đọc dữ liệu từ `user.profile` đồng thời giữ tương thích hiển thị tại mọi vị trí trong CMS | CONFIRMED | `be-datn` `uc01-auth-user-otp.md` & `cms-datn` codebase | FR-002, FR-009, US1, US3 |
| C-02 | GAP | Tài liệu định danh ở màn hình đăng ký Chủ cơ sở chưa đăng nhập | Do dịch vụ cấp chữ ký tải tệp yêu cầu phiên đăng nhập, trường tài liệu định danh trên form công khai tiếp nhận URL hợp lệ tùy chọn | CONFIRMED | `be-datn` `CloudinaryController` | FR-015, US6 |
