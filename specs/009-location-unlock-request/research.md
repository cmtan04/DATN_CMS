# Research: Yêu cầu mở khóa (CMS)

Đọc mã trực tiếp; `codebase-memory-mcp` không kết nối được.

## R1. Nguồn dữ liệu của form sửa

Đổi `locationsApi.getLocationDetail` từ `/locations/:id` (từ chối địa điểm đóng) sang `/owner/location/:id`. Chỉ form dùng hàm này. Bỏ nhánh `extrasProblem` "Bật hoạt động địa điểm...". Các trường còn lại vẫn lấy từ hàng trong danh sách như hiện tại.

## R2. Dịch vụ

API mới có `serviceId`, nên `toServiceValues` không cần danh mục và không còn khớp theo tên. Trạng thái tắt đi theo `serviceConfig[id].isActive`; `toServicePayload` gửi `config?.isActive ?? true` (hiện luôn gửi `true`, sẽ bật lại dịch vụ tắt). Dịch vụ đã ngừng toàn hệ thống không có trong câu trả lời và backend tự giữ. Dịch vụ tắt hiện nhãn "(đang tắt)". Bỏ chọn rồi chọn lại một dịch vụ đang tắt vẫn giữ tắt vì cấu hình còn trong form. `isActive` không có ô nhập nên đọc nhãn bằng `Form.useWatch(..., { form, preserve: true })`.

## R3. Hai truy vấn chi tiết

Form đọc một lần mỗi lần mở (`staleTime: Infinity`, `gcTime: 0`) để không đè dữ liệu đang nhập. Phần yêu cầu mở khóa cần đọc lại sau mỗi thao tác. Dùng hai khóa khác nhau: `detail(id)` và `lock(id)`, cùng một hàm API. Làm mới `all` vẫn đọc lại `detail(id)` đang mở, làm lệch mốc so sánh; giữ mốc của lần nạp đầu. Ngăn chi tiết chỉ gọi khi địa điểm bị khóa.

## R4. Khóa truy vấn và thông báo

`NotificationBell` làm mới theo địa chỉ trang: `/owner/locations` → `["owner","locations"]`. Khóa hiện là `["owner-locations"]` nên không trúng. Đổi `locationQueryKeys.all` thành `["owner","locations"]`; nơi khác không dùng chuỗi này. Trang mới dùng `["admin","unlock-requests"]`. Khóa `["admin-locations"]` giữ nguyên, `src/modules/admin/bookings/api.ts` đang dùng.

## R5. Mở khóa từ hàng chờ

Dùng lại `locationApi.updateLocationStatus(id, { isLocked: false })`; backend tự chấp nhận yêu cầu. Dùng `useConfirmedAction` (không gửi lại khi có mạng, luôn đọc lại, phân biệt lỗi không rõ kết quả). Mở khóa lặp lại không gây hại. Từ chối đè lên yêu cầu đã xử lý trả `409`.

## R6. Xem địa điểm

`LocationDetailDrawer` nhận `LocationRecord`; `mapLocationToRecord` của Admin nhận được câu trả lời chi tiết (thiếu `thumbnailMedia` thì không có ảnh bìa). Thêm prop `children` cho ngăn, đặt dưới `notice`: phần thêm của Admin gồm bộ ảnh (`Image.PreviewGroup`), `<video controls preload="metadata">`, mô tả, địa chỉ, dịch vụ. Có bộ ảnh thì không hiện ô "Chưa có hình ảnh minh họa".

## R7. Tải video

`uploadImageWithSignature` thành `uploadWithSignature(file, purpose, resourceType)` trong cùng tệp; giữ `uploadImageWithSignature` làm lối gọi cũ cho ảnh đại diện. Bảng giới hạn theo loại: ảnh 10 MB, video 50 MB, trùng `cloudinary.service.ts` của backend; giới hạn trong chữ ký vẫn được kiểm lại. Backend trả `400` khi ký video với `purpose: "location"`, nên video ký với `"general"`, ảnh vẫn `"location"`. Tệp vừa chọn có kiểu `video/mp4`, còn tệp đã lưu có kiểu `video`: xác định loại bằng `startsWith("video")`, không so bằng. `locationsApi.createUploadSignature` không có nơi gọi, xóa. Lời gọi tải lên không có thời hạn nên video lớn không bị ngắt.

## R8. Giới hạn 8 tệp

`maxCount` của antd cắt âm thầm phần dư: địa điểm cũ có 9–10 tệp, bỏ một tệp thì mất thêm tệp khác. Bỏ `maxCount`, kiểm bằng validator. Danh sách tệp giống hệt bản đã lưu thì bỏ qua kiểm tra, để địa điểm cũ vẫn sửa được dịch vụ. Kéo thả tệp sai loại bị `accept` lọc âm thầm; dùng `accept={{ format, filter: "native" }}` để tệp tới được validator.

## R9. Thứ tự và ảnh bìa

`itemRender` của `Upload` thêm nút lên, xuống, đặt làm bìa quanh hàng có sẵn. Không thêm thư viện kéo thả. Thứ tự là thứ tự `fileList`; so sánh `uid` hiện có đã nhận ra đổi thứ tự. Backend bỏ qua video khi chọn bìa, nên nhãn "Ảnh bìa" ở ảnh đầu tiên không phải video.

## R10. Trạng thái mặc định của hàng chờ

`useListParams` bỏ giá trị lạ. Thiếu `status` thì gửi `PENDING` và ô lọc hiện "Đang chờ"; `ALL` thì không gửi `status`. Truyền `maxLimit` 50 và `pageSizeOptions` tới 50 vì API từ chối lớn hơn.

## R11. Dữ liệu mẫu

Sửa `cmsMockAdapter.ts`, không đụng `cmsMockService.ts` (người dùng đang sửa dở). Dữ liệu mẫu cũ trong trình duyệt không có mảng yêu cầu: đọc với `?? []`. Cần thêm: `GET` chi tiết cho cả hai vai trò, lưu lý do và thời điểm khóa, `isActive` của dịch vụ, và `PATCH` với `isActive` phải đổi cả `status` (hiện bật lại vẫn là `hidden`).
