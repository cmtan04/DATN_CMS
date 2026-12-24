# UX Requirements Checklist: Yêu cầu mở khóa tài khoản trên Web CMS

**Purpose**: Kiểm tra chất lượng yêu cầu về giao diện trước khi viết code
**Created**: 2026-12-24
**Feature**: [spec.md](../spec.md)

**Review Ownership**: Người duyệt đánh dấu `[x]` khi yêu cầu đã đủ rõ. Dấu này không có nghĩa là code đã xong.

- [x] CHK001 Mọi trạng thái của yêu cầu (chưa gửi, đang chờ, bị từ chối) có yêu cầu hiển thị không? [Completeness, Spec §US2]
- [x] CHK002 Trường hợp thiếu lý do, thời điểm, họ tên, số điện thoại có được nêu không? [Coverage, Spec §Edge Cases]
- [x] CHK003 Kết quả của từng loại lỗi khi "Kiểm tra lại" có tách bạch không? [Clarity, Spec §FR-006]
- [x] CHK004 Trường hợp không rõ kết quả có tách khỏi bị từ chối không? [Clarity, Spec §FR-011]
- [x] CHK005 Tiêu điểm bàn phím khi hai phần thay chỗ nhau có được nêu không? [Accessibility, Spec §FR-014]
- [x] CHK006 Số đang chờ có nói rõ là không phụ thuộc bộ lọc không? [Clarity, Spec §FR-007]
- [x] CHK007 Hành vi khi tải lại trang có được nêu cho cả hai màn không? [Coverage, Spec §Edge Cases]
- [x] CHK008 Phạm vi hành vi cũ phải giữ nguyên có được nêu không? [Consistency, Spec §FR-013]
