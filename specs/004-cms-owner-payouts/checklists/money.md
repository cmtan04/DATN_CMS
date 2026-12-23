# Money Checklist: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

**Purpose**: Kiểm tra chất lượng yêu cầu cho thao tác chuyển tiền
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

## Requirement Completeness

- [ ] CHK001 Mỗi trạng thái của khoản hoàn và khoản chi có danh sách thao tác được phép không? [Completeness, Spec §FR-013, Key Entities]
- [ ] CHK002 Nội dung bắt buộc của hộp xác nhận có được liệt kê không? [Completeness, Spec §FR-002]
- [ ] CHK003 Mọi lý do bỏ qua trong duyệt tất cả có được nêu không? [Completeness, Spec §FR-009, C-01]

## Requirement Clarity

- [ ] CHK004 "Chưa rõ kết quả" có được phân biệt rõ với "thất bại" không? [Clarity, Spec §FR-008]
- [ ] CHK005 Có rõ khi nào màn hình được và không được mời chuyển tiền không? [Clarity, Spec §FR-027]

## Requirement Consistency

- [ ] CHK006 Duyệt tự động và chuyển tay có loại trừ nhau trong mọi trạng thái không? [Consistency, Spec §Key Entities, A-01]

## Scenario Coverage

- [ ] CHK007 Có yêu cầu cho hai người duyệt cùng lúc, và cho bấm lặp không? [Coverage, Spec §Edge Cases, SC-003]
- [ ] CHK008 Có yêu cầu cho số liệu đổi giữa lúc xem và lúc duyệt không? [Coverage, Spec §FR-004, FR-010]
- [ ] CHK009 Có đường xử lý khi lệnh kẹt không rõ kết quả không? [Recovery, Spec §US5]
- [ ] CHK010 Có yêu cầu khi thiếu số dư hoặc không đọc được số dư không? [Coverage, Spec §FR-011]

## Dependencies & Assumptions

- [ ] CHK011 Có nêu rằng kiểm thử không được chạm kênh chi thật không? [Assumption, Spec §Assumptions]
