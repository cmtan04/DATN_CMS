# UX Requirements Checklist: Gỡ vai trò chủ phòng trên Web CMS

**Purpose**: Kiểm tra chất lượng yêu cầu về giao diện trước khi viết code
**Created**: 2026-12-24
**Feature**: [spec.md](../spec.md)

**Review Ownership**: Người duyệt đánh dấu `[x]` khi yêu cầu đã đủ rõ. Dấu này không có nghĩa là code đã xong.

## Requirement Completeness

- [x] CHK001 Điều kiện hiện và ẩn nút có được nêu cho mọi trạng thái hồ sơ không? [Completeness, Spec §FR-001, §US1]
- [x] CHK002 Các trạng thái đang đọc, lỗi đọc, bị chặn, gỡ được và đang gửi có đủ yêu cầu không? [Completeness, Spec §US1, §US2, §US3]
- [x] CHK003 Hệ quả phải nêu cho Quản trị viên có được liệt kê đủ không? [Completeness, Spec §FR-005]

## Requirement Clarity & Consistency

- [x] CHK004 Câu chữ hiển thị có được ghi nguyên văn không? [Clarity, contracts/revoke-owner-ui.md]
- [x] CHK005 Cách gọi "chủ phòng" và "Chủ cơ sở" có được giải thích không? [Consistency, Spec §Assumptions]
- [x] CHK006 Vị trí nút có nhất quán với duyệt và từ chối hồ sơ không? [Consistency, Spec §A-01]

## Scenario & Edge Case Coverage

- [x] CHK007 Trường hợp không có địa điểm, không có họ tên và trang cuối trống có được nêu không? [Edge Case, Spec §Edge Cases]
- [x] CHK008 Giới hạn của liên kết tới trang chi trả có được ghi không? [Assumption, Spec §A-03]
- [x] CHK009 Yêu cầu dùng bằng bàn phím và nhãn cho nút biểu tượng có được nêu không? [Coverage, Spec §FR-010]
