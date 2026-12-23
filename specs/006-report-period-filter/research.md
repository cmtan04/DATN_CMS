# Research: Chọn kỳ và địa điểm cho báo cáo (CMS)

Đọc trực tiếp mã CMS (`65e9974`) và backend `origin/develop`. Code graph chưa index repo này.

## R1. Hợp đồng backend

- `GET /admin/reports/overview`, `/admin/reports/export`, `/owner/reports/revenue`, `/owner/reports/export` nhận `fromDate`, `toDate` (`YYYY-MM-DD`) và `locationId`.
- `400` khi thiếu một ngày, ngày sai, ngược thứ tự, hoặc quá 366 ngày tính cả hai đầu. Kỳ quá 62 ngày thì gộp theo tháng (`YYYY-MM`); `toTrendSeries` đã hiểu cả hai dạng.
- Chủ cơ sở gửi địa điểm của người khác: backend lọc theo `ownerId` nên trả về 0.

## R2. Nơi giữ bộ lọc

- **Decision**: Trên địa chỉ trang (`fromDate`, `toDate`, `locationId`), ghi bằng `replace`. Không có thì dùng tháng này. Luôn gửi ngày tường minh cho API.
- **Rationale**: Giống `useListParams`; tải lại không mất; màn hình và CSV không thể lệch kỳ.
- **Alternatives considered**: `useState` (mất khi tải lại); dùng `useListParams` (gắn với phân trang, sắp xếp và danh sách giá trị cố định).

## R3. Ô chọn kỳ

- **Decision**: `DatePicker.RangePicker` với `presets`, `maxDate` là hôm nay và `disabledDate(current, { from })` chặn quá 365 ngày kể từ ngày đầu; `allowClear={false}`.
- Ứng dụng chưa đặt ngôn ngữ cho Ant Design. Chỉ truyền `locale` tiếng Việt cho riêng ô này và nạp `dayjs/locale/vi`, không đổi ngôn ngữ toàn ứng dụng. Ngôn ngữ này cũng cho tuần bắt đầu từ thứ Hai.
- **Alternatives considered**: Ô chọn loại kỳ riêng cạnh ô ngày: thêm một trạng thái phải giữ khớp.

## R4. Tránh hiện nhầm kỳ

- **Decision**: Bộ lọc nằm trong khóa truy vấn, không dùng `placeholderData`. Đổi kỳ thì hiện khung chờ; kết quả về muộn của kỳ cũ không ghi đè.

## R5. Danh sách địa điểm

- **Decision**: Dùng lại `useLocationList({ page: 1, limit: 100 })` của `owner/locations`, tìm ngay trong ô chọn. API này trả cả địa điểm đang ẩn và bị khóa.
- Giới hạn: chủ có hơn 100 địa điểm chỉ chọn được 100 nơi đầu; ghi chú `ponytail:` trong mã, nâng cấp bằng tìm trên máy chủ.

## R6. Test cũ bị ảnh hưởng

- `e2e/uc08-reports.spec.ts` chặn `**/admin/reports/overview` không có tham số; phải đổi mẫu để khớp khi có tham số.
