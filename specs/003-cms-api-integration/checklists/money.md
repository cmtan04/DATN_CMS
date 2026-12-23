# Money Checklist: Nối CMS với API mới (đợt 1)

**Purpose**: Kiểm tra chất lượng yêu cầu cho thao tác liên quan tới tiền
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

## Requirement Completeness

- [ ] CHK001 Mỗi trạng thái hoàn tiền có danh sách thao tác được phép không? [Completeness, Spec §FR-003, Key Entities]
- [ ] CHK002 Có quy định khi nào Quản trị viên được thấy tài khoản để chuyển tiền không? [Completeness, Spec §FR-004]
- [ ] CHK003 Có yêu cầu cho trường hợp khách chưa khai tài khoản không? [Coverage, Spec §Edge Cases]

## Requirement Clarity

- [ ] CHK004 Quy tắc của mã giao dịch có cụ thể, gồm độ dài và lúc bắt buộc không? [Clarity, Spec §FR-004]
- [ ] CHK005 "Xác nhận rõ là chưa chuyển tiền" có đủ rõ để tránh chuyển hai lần không? [Clarity, Spec §FR-005]
- [ ] CHK006 Cách xử lý khi người khác đang giữ có được quyết định rõ không? [Ambiguity, Spec §FR-008, A-02]

## Scenario Coverage

- [ ] CHK007 Có yêu cầu phục hồi khi mất mạng giữa lúc nhận và lúc ghi nhận không? [Recovery, Spec §Edge Cases]
- [ ] CHK008 Có yêu cầu cho hai người thao tác cùng lúc không? [Coverage, Spec §Edge Cases]
- [ ] CHK009 Có yêu cầu chống gửi hai lần không? [Coverage, Spec §FR-019]

## Dependencies & Assumptions

- [ ] CHK010 Ranh giới với chuyển tiền tự động (đợt 2) có được nêu không? [Assumption, Spec §Assumptions]
