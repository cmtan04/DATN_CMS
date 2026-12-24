# Safety Requirements Checklist: Gỡ vai trò chủ phòng trên Web CMS

**Purpose**: Kiểm tra yêu cầu an toàn của thao tác đổi vai trò và liên quan tới tiền
**Created**: 2026-12-24
**Feature**: [spec.md](../spec.md)

**Review Ownership**: Người duyệt đánh dấu `[x]` khi yêu cầu đã đủ rõ. Dấu này không có nghĩa là code đã xong.

## Requirement Completeness

- [x] CHK001 Mọi loại việc chặn của backend có yêu cầu hiển thị tương ứng không? [Completeness, Spec §FR-002, §FR-003]
- [x] CHK002 Khoản còn nợ không chặn có được yêu cầu nêu trước khi xác nhận không? [Completeness, Spec §FR-004]
- [x] CHK003 Nơi giữ quyền quyết định cuối cùng có được nêu rõ không? [Clarity, Spec §Assumptions]

## Exception & Recovery Coverage

- [x] CHK004 Yêu cầu cho trường hợp không rõ kết quả có tách khỏi trường hợp bị từ chối không? [Clarity, Spec §FR-008]
- [x] CHK005 Tình huống số liệu đổi giữa lúc xem và lúc xác nhận có được nêu không? [Coverage, Spec §US2]
- [x] CHK006 Tình huống vai trò đã bị gỡ từ trước có được nêu không? [Coverage, Spec §US3]
- [x] CHK007 Yêu cầu chống gửi trùng có đo được không? [Measurability, Spec §FR-009]
- [x] CHK008 Đường khôi phục khi gỡ nhầm có được ghi không? [Recovery, Spec §Assumptions, §FR-005]
- [x] CHK009 Có nêu người bị gỡ sẽ đọc được lý do không? [Completeness, Spec §FR-006]
