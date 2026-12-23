# Data Model: Chọn kỳ và địa điểm cho báo cáo (CMS)

## ReportFilter

Không lưu ở máy chủ; đọc từ địa chỉ trang.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `fromDate` | `YYYY-MM-DD` | Ngày có thật, không sau `toDate` |
| `toDate` | `YYYY-MM-DD` | Ngày có thật, không sau hôm nay; kỳ tối đa 366 ngày tính cả hai đầu |
| `locationId` | số nguyên dương, không bắt buộc | Chỉ trang Chủ cơ sở; sai thì bỏ |

`fromDate` hoặc `toDate` sai: cả hai về mặc định (ngày 1 tháng này đến hôm nay), giữ `locationId`.

## Kỳ chọn nhanh

| Nhãn | Từ | Đến |
|---|---|---|
| Tuần này | Thứ Hai tuần này | hôm nay |
| Tháng này | ngày 1 tháng này | hôm nay |
| Tháng trước | ngày 1 tháng trước | ngày cuối tháng trước |
| Quý này | ngày đầu quý | hôm nay |
| Năm nay | 01/01 | hôm nay |
