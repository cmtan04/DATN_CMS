# Checklist chất lượng yêu cầu: Thông báo cá nhân CMS

**Purpose**: Rà yêu cầu giao diện, phạm vi API, phiên và khôi phục kết nối trước Gate 2.

**Created**: 2026-12-18

**Feature**: [spec.md](../spec.md)

**Note**: Checklist tạo bởi `/speckit-checklist`.

**Review Ownership**: Người duyệt đánh dấu `[x]` khi tiêu chí chất lượng yêu cầu đã đạt.

**Marker Semantics**: `[x]` ghi nhận chất lượng đặc tả. Tiến độ triển khai nằm trong danh sách tác vụ.

## Độ đầy đủ và rõ ràng

- [ ] CHK001 Đặc tả có xác định chủ sở hữu danh sách, thứ tự, định danh, các trường hiển thị và nguồn số chưa đọc? [Completeness, Spec §FR-001–FR-002]
- [ ] CHK002 Yêu cầu có mô tả rõ trạng thái tải, trống, lỗi, thử lại và thao tác bàn phím cho các điểm mở chuông? [Coverage, Spec §FR-002, Contract §Giao diện]
- [ ] CHK003 Các điều kiện về đọc lặp, mục không tồn tại, thiếu quyền và lỗi mạng có kết quả riêng đủ rõ để kiểm chứng? [Clarity, Spec §FR-003–FR-004]
- [ ] CHK004 Điều kiện lối tắt hồ sơ có chỉ rõ loại sự kiện, vai trò, đích đến và cách xử lý loại chưa nhận diện? [Clarity, Spec §FR-008, Contract]

## Tính nhất quán và khả năng khôi phục

- [ ] CHK005 Yêu cầu có mô tả cùng một nguồn cho snapshot và số chưa đọc, cùng cách nhận diện bản sao khi tải lại và nhận sự kiện đồng thời? [Consistency, Spec §FR-005–FR-006, Data Model]
- [ ] CHK006 Kịch bản mất kết nối, sự kiện bị lỡ và đồng bộ sau nối lại có điều kiện bắt đầu và kết quả đo được? [Recovery, Spec §SC-003]
- [ ] CHK007 Yêu cầu phân phiên có nêu rõ audience CMS, xử lý sai người nhận, đổi token, thu hồi, đổi tài khoản và đăng xuất? [Security, Spec §FR-007, Contract]
- [ ] CHK008 Phạm vi có giới hạn UC-02.1–02.3 và nêu rõ phụ thuộc hợp đồng backend? [Dependencies, Spec §Assumptions]
- [ ] CHK009 Tiêu chí độ trễ nhận trực tiếp và bằng chứng live có xác định bối cảnh đo, tài khoản test, yêu cầu cách ly và dọn MySQL? [Measurability, Plan §Technical Context, Quickstart §Live full-stack]

## Notes

- Giữ trạng thái mở nếu mục cần làm rõ hoặc chờ người duyệt.
- `/speckit-implement` đọc trạng thái checklist ở cổng duyệt.
- [Checklist đặc tả](requirements.md) có vòng đời riêng.
