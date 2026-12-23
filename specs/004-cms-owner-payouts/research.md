# Research: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

Khảo sát bằng cách đọc trực tiếp mã CMS và backend trên `origin/develop` (`463a580`).

## R1. "Chưa rõ trạng thái" sau thao tác lỗi

- **Decision**: Hook `useUnconfirmed(dataUpdatedAt)` ghi thời điểm thao tác lỗi. Chưa rõ khi lần đọc thành công gần nhất cũ hơn thời điểm đó. Dùng cho cả hoàn tiền và chi trả, thay điều kiện `refused && (!row || reading || isError)` của đợt 1; với hoàn tiền vẫn thêm điều kiện "không còn dòng trong danh sách".
- **Rationale**: Tự đọc lại mỗi 10 giây làm điều kiện cũ bật tắt liên tục. Mốc thời gian vẫn đúng khi mất mạng (đọc bị tạm dừng) và khi đọc lỗi, vì cả hai không đổi `dataUpdatedAt`. `invalidateQueries` hủy lần đọc đang chạy nên không có kết quả cũ về muộn.
- Cờ đặt ở cấp trang và nhận lỗi từ mọi thao tác tiền (duyệt, duyệt tất cả, nhận, ghi nhận, trả lại, kết luận, hủy); cửa sổ đóng mở lại không làm mất cờ. Với khoản chi, so với lần đọc của chi tiết. Lần đọc cùng mili giây coi là chưa rõ (`dataUpdatedAt <= failedAt`).
- **Giới hạn**: đọc lại được không chứng minh lệnh đã xong, vì backend có thể còn xử lý sau khi CMS hết thời hạn. Vì vậy lỗi loại "chưa rõ kết quả" còn để lại cảnh báo trên khoản theo FR-008. Thao tác tiếp theo vẫn được backend xếp hàng và từ chối nếu trùng.
- Lớp phủ đang tải của bảng chỉ hiện khi đọc lần đầu, đổi bộ lọc, hoặc chưa rõ trạng thái, không hiện khi tự đọc lại.
- **Alternatives considered**: Giữ điều kiện cũ và tạm dừng tự đọc khi mở cửa sổ: màn hình đứng yên đúng lúc người dùng đang chờ kết quả.

## R2. Tự cập nhật

- **Decision**: `refetchInterval` 10 giây khi trang đang hiện có khoản `PROCESSING` tự động, hoặc khi cửa sổ mở một khoản như vậy. Không có thì không gọi.
- **Rationale**: Backend không phát sự kiện thành công cho Quản trị viên; SSE chỉ có cảnh báo. Lệnh thường xong ngay sau duyệt, phần còn lại do lịch mỗi phút của backend.
- Hoàn tiền không có API chi tiết. Khi khoản đang mở rời danh sách vì đã có kết quả, lịch sử lệnh vẫn đọc được; cửa sổ dựa vào lệnh mới nhất để báo "Lệnh đã có kết quả, đóng và mở lại để xem".

## R3. Duyệt và mất phản hồi

- **Decision**: Không tự thử lại. Lỗi không có phản hồi hiện "Chưa rõ kết quả. Đang tải lại trạng thái, đừng chuyển tay lúc này." Mọi lỗi 5xx cũng thuộc loại này, trừ `503` có `message` dạng JSON của backend. Lỗi còn lại hiện lý do của backend. Cả hai đều tải lại danh sách, lịch sử, bản xem trước.
- Lệnh gọi có tra payOS (`approve`, `approve-all`, `approval-preview`, `balance`, `resolve`, và `claim` của cả hoàn tiền lẫn chi trả) dùng thời hạn 60 giây. 60 giây không phải mức trần của `approve-all`: các khoản từng lỗi được tra lần lượt; quá hạn thì rơi vào "chưa rõ kết quả"; mặc định của `axiosClient` là 10 giây, bằng đúng thời hạn một lần gọi payOS của backend, nên sẽ báo lỗi trước khi backend trả lời.
- **Rationale**: Khóa duy nhất trên lệnh chuyển ở backend chặn lệnh thứ hai; rủi ro còn lại là người dùng tưởng thất bại rồi chuyển tay. `claim` bị từ chối khi khoản đang chuyển tự động.
- `assertNoLiveTransfer` của backend bỏ qua kiểm tra khi kênh chi chưa cấu hình, đã đổi, hoặc payOS không trả lời. Đó là lúc chuyển tay thành nút chính, nên CMS thêm bước tự kiểm tra (FR-030).

## R4. Mã đối chiếu (`fingerprint`)

- Lấy từ dòng danh sách (hoàn tiền), chi tiết (chi trả) hoặc bản xem trước, gửi nguyên văn. Mã đổi khi backend khởi động lại, nên 409 không nhất thiết là số tiền đã đổi; chỉ hiện lý do của backend và tải lại.
- Hộp xác nhận chụp lại dữ liệu lúc mở. Dữ liệu nền đổi trong lúc hộp mở thì mã cũ được gửi và backend từ chối: đúng ý, vì người dùng đồng ý với số liệu họ thấy.

## R5. Kênh chi

- `GET /admin/transfers/balance` trả `configured`. Đọc khi mở màn hoàn tiền hoặc chi trả, giữ 60 giây, tải lại sau mỗi lần duyệt.
- Đọc lỗi hoặc đang đọc: khóa nút duyệt tự động kèm lý do, chuyển tay vẫn dùng được.

## R6. Chi tiết khoản chi

- **Decision**: Cửa sổ đọc `GET /admin/payouts/:id`, không giữ bản sao như hoàn tiền. `claim`, `confirm`, `release` trả về cùng dạng chi tiết nên ghi thẳng vào bộ nhớ đệm. Gọi `cancelQueries` trước khi ghi rồi đọc lại, để phản hồi `GET` cũ không ghi đè.
- `bank` khác `null` khi `PROCESSING` và không tự động nghĩa là được thao tác; `null` nghĩa là người khác giữ. Được thao tác mà `claimedBy` khác mình là tiếp quản khoản của người không còn hoạt động (A-06).
- Khoản tự động cũng có thể trả `bank` đầy đủ và `bankAccountChangedSinceClaim`; cả hai chỉ dùng khi `automatic` là `false`.
- Đọc chi tiết lỗi thì vẫn hiện dữ liệu đã có, để ghi nhận được khoản đã chuyển tay.
- `claimVersion` gửi kèm khi ghi nhận hoặc trả lại, lấy từ chi tiết đang hiện.
- Không gộp phần chuyển tay của hai cửa sổ thành một: khoản chi có `claimVersion`, lý do trả lại và API chi tiết; hoàn tiền có ghi chú và không có API chi tiết.

## R7. Tài khoản Chủ cơ sở

- `PUT /owner/bank-account` trả `403` khi sai mật khẩu và `429` khi thử quá nhiều. `axiosClient` chỉ xử lý riêng `401`, nên không bị đăng xuất.
- Mật khẩu chỉ nằm trong biểu mẫu, xóa sau mỗi lần gửi và khi đóng. Biến của `useMutation` được giữ trong bộ nhớ đệm, nên đặt `gcTime: 0` và gọi `reset()` sau khi xong.
- Danh sách ngân hàng công khai, giữ suốt phiên.

## R8. Thanh công cụ không có ô tìm

- `DataToolbar` luôn vẽ ô tìm kiếm. Thêm cờ tùy chọn `searchable?: boolean` (mặc định có) vào cấu hình. Ô sắp xếp đã tự ẩn khi `sortOptions` rỗng. Các màn cũ không đổi.

## R9. Kiểm thử với backend thật

- Bộ chạy đặt `PAYOS_PAYOUT_*` rỗng rồi thay các hàm của `PayosPayoutService` bằng bản giả trong bộ nhớ, giống `FakePayos` ở `uc12-bank-transfer-live-db.e2e-spec.ts`. Bộ chạy từ chối khởi động nếu dịch vụ thật có khóa.
- Kịch bản đổi được qua IPC: thành công, từ chối, mất phản hồi, mất kênh, số dư.

## R10. Dữ liệu mẫu

- Thêm khoản chi, tài khoản, lệnh chuyển, số dư vào `cmsMockAdapter`; đổi `STORAGE_KEY` sang `v4`. Khoản duyệt tự động thành công ở lần đọc sau 5 giây. Mẫu cũ `payouts` trong `fixtures.ts` thuộc màn khác, giữ nguyên.

## R11. Bộ lọc trên URL

- `useListParams` chuyển nguyên giá trị lọc cho API. Thêm kiểm tra: chỉ nhận giá trị có trong lựa chọn của bộ lọc khi bộ lọc khai báo lựa chọn tĩnh. `options` rỗng nghĩa là không kiểm tra (địa điểm và trạng thái trả lời ở màn hỏi đáp), có test giữ hành vi cũ.
