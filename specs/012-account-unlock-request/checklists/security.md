# Security Requirements Checklist: Yêu cầu mở khóa tài khoản trên Web CMS

**Purpose**: Kiểm tra chất lượng yêu cầu về thông tin đăng nhập và quyền trước khi viết code
**Created**: 2026-12-24
**Feature**: [spec.md](../spec.md)

**Review Ownership**: Người duyệt đánh dấu `[x]` khi yêu cầu đã đủ rõ. Dấu này không có nghĩa là code đã xong.

- [x] CHK001 Nơi được phép và không được phép giữ mật khẩu có được nêu cụ thể không? [Clarity, Spec §FR-005]
- [x] CHK002 Thời điểm bỏ mật khẩu có đo được không? [Measurability, Spec §FR-005, §SC-003]
- [x] CHK003 Có nêu rõ khi nào không được hiện thông tin khóa không? [Completeness, Spec §US2-6, §FR-003]
- [x] CHK004 Có yêu cầu việc gửi yêu cầu không tạo phiên không? [Completeness, Spec §US2-2]
- [x] CHK005 Có nêu phiên cũ trong trình duyệt không bị ảnh hưởng không? [Coverage, Spec §Edge Cases]
- [x] CHK006 Tình huống bị giới hạn số lần có được nêu không? [Coverage, Spec §FR-006]
- [x] CHK007 Có nêu lý do khóa sẽ được người bị khóa đọc không? [Clarity, Spec §FR-001]
- [x] CHK008 Yêu cầu chống xử lý trên dữ liệu cũ có rõ không? [Clarity, Spec §FR-010]
- [x] CHK009 Thứ tự phát hành với backend có được ghi không? [Dependency, Spec §Assumptions]
