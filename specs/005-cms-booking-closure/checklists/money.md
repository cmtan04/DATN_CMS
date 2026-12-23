# Money Checklist: Hủy đơn, khóa địa điểm có xem trước và khách không đến (CMS đợt 3)

**Purpose**: Kiểm tra chất lượng yêu cầu cho thao tác ảnh hưởng tới tiền
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

Dấu `[x]` do người duyệt đánh, nghĩa là yêu cầu được viết đủ rõ.

## Requirement Completeness

- [ ] CHK001 Mỗi trạng thái đơn có danh sách thao tác được phép không? [Completeness, Spec §FR-002, FR-006]
- [ ] CHK002 Hậu quả về tiền của hủy đơn và của từng kết luận có được nêu trước khi xác nhận không? [Completeness, Spec §FR-003, FR-006]
- [ ] CHK003 Có yêu cầu cho đơn chưa trả cọc không? [Completeness, Spec §US1-3]

## Requirement Clarity

- [ ] CHK004 "Đơn sắp tới" có được định nghĩa rõ, tách khỏi đơn đang ở không? [Clarity, Spec §Key Entities]
- [ ] CHK005 Có rõ khi nào kết luận khách không đến tạo khoản chi và khi nào không? [Clarity, Spec §US3-4, Edge Cases]

## Requirement Consistency

- [ ] CHK006 Việc chuyển tay khi khách chưa khai tài khoản có khớp với quy tắc của đợt 1 không? [Consistency, Spec §C-02, FR-017]
- [ ] CHK007 Tập đơn xem trước và tập đơn bị hủy có cùng định nghĩa không? [Consistency, Spec §SC-003]

## Scenario Coverage

- [ ] CHK008 Có yêu cầu khi hủy hàng loạt chỉ xong một phần không? [Recovery, Spec §FR-010, FR-011]
- [ ] CHK009 Có yêu cầu khi hai người cùng thao tác một đơn không? [Coverage, Spec §US1-6, Edge Cases]
- [ ] CHK010 "Chưa rõ kết quả" có được phân biệt với "thất bại" không? [Clarity, Spec §FR-019, FR-020]

## Dependencies & Assumptions

- [ ] CHK011 Điều kiện mở nút báo khách không đến có bằng chứng không? [Assumption, Spec §C-01]
