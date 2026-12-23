# Security Checklist: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

**Purpose**: Kiểm tra chất lượng yêu cầu về quyền và dữ liệu cá nhân
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

Dấu `[x]` do người duyệt đánh, nghĩa là yêu cầu được viết đủ rõ.

## Requirement Completeness

- [ ] CHK001 Vai trò nào được hủy, kết luận, báo có được nêu cho từng thao tác không? [Completeness, Spec §FR-002, FR-006, FR-014, FR-016]
- [ ] CHK002 Có nêu ai đọc được lý do hủy, ghi chú kết luận và lời khách không? [Completeness, Spec §FR-003, FR-006, FR-015]

## Requirement Clarity

- [ ] CHK003 Có rõ lời khách không được hiện cho Chủ cơ sở không? [Clarity, Spec §FR-015]
- [ ] CHK004 Có yêu cầu lưu dấu tài khoản đã chuyển tới khi khách chưa khai, và nêu khách đọc được gì không? [Traceability, Spec §FR-017, A-04]

## Scenario Coverage

- [ ] CHK005 Có yêu cầu giúp phát hiện Chủ cơ sở lạm dụng báo khách không đến không? [Coverage, Spec §FR-007]
- [ ] CHK006 Có yêu cầu cho giá trị lạ trên địa chỉ trang không? [Edge Case, Spec §Edge Cases]
