# Security Checklist: Chuyển tiền tự động và chi trả Chủ cơ sở (CMS đợt 2)

**Purpose**: Kiểm tra chất lượng yêu cầu về dữ liệu nhạy cảm và quyền
**Created**: 2026-12-23
**Feature**: [spec.md](../spec.md)

## Requirement Completeness

- [ ] CHK001 Có quy định khi nào số tài khoản đầy đủ được hiện không? [Completeness, Spec §FR-002, FR-014]
- [ ] CHK002 Vòng đời của mật khẩu nhập vào có được quy định không? [Completeness, Spec §FR-020]
- [ ] CHK003 Quyền mở từng màn có được nêu theo vai trò không? [Completeness, Spec §FR-028]

## Scenario Coverage

- [ ] CHK004 Có yêu cầu khi sai mật khẩu và khi thử quá nhiều lần không? [Coverage, Spec §US3, Edge Cases]
- [ ] CHK005 Có yêu cầu khi tài khoản đổi trong lúc đang chuyển không? [Coverage, Spec §FR-016, FR-021]
- [ ] CHK006 Có quy định người không giữ khoản thấy được gì không? [Coverage, Spec §US4]

## Ambiguities

- [ ] CHK007 Việc không đòi mật khẩu khi duyệt tiền có được quyết định rõ không? [Ambiguity, Spec §A-02]
