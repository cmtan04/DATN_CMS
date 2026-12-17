# Session Handoff Task Checklist — `cms-datn`

- **Updated**: `2026-12-17`
- **Branch**: `001-uc01-account-management`
- **HEAD Note**: WIP checkpoint committed at `b5049a8` on `chore/speckit-constitution-gap-analysis`; UC-01 implemented & verified on `001-uc01-account-management` (local only — NOT pushed to remote).
- **Audit Doc**: [usecase-audit.md](file:///d:/DATN/CODE/cms-datn/docs/usecase-audit.md) (`8 PASS / 11 PARTIAL / 6 MISMATCH / 7 MISSING / 14 N/A`; 32 CMS-applicable)
- **Gap Doc**: [gap-analysis.md](file:///d:/DATN/CODE/cms-datn/docs/gap-analysis.md)
- **Constitution**: [constitution.md](file:///d:/DATN/CODE/cms-datn/.specify/memory/constitution.md) (`v1.0.0`)

## Project Rules & Backend Alignment

1. **Backend UC-01 Contract Ready**: Align CMS auth/account calls with [uc01-auth-user-otp.md](file:///d:/DATN/CODE/be-datn/specs/001-uc01-account-management/contracts/uc01-auth-user-otp.md) (send `audience: 'cms'` on CMS sign-in, enforce CMS role/scope checks, no bio field in `UC-01.4`, required `businessName` + `businessAddress` and optional `identityDocUrl` + `description` with `OWN` OTP on `UC-01.7`).
2. **PASS Definition**: Run `speckit-flow-full` per UC group; a UC is `[PASS]` ONLY when both internal unit tests AND Playwright E2E tests pass.
3. **Test Retention Override (`d:\DATN`)**: Retain and commit all new test files (`*.test.*`, `e2e/**`). Never auto-`git push`.

## Roadmap & Task Checklist (`cms-datn`)

- [x] Bootstrap Spec Kit, `constitution.md` (`v1.0.0`), `docs/gap-analysis.md`, `docs/usecase-audit.md`
- [x] **UC-01 (`UC-01.1`–`UC-01.5`, `UC-01.7`; `UC-01.6` N/A) — Quản lý tài khoản cá nhân** -> `[PASS]` (`001-uc01-account-management`; `npm run lint` `0`, `npm run build` `0`, `npm test` `6/6` suites / `22/22` tests, `npm run test:e2e` `6/6` specs + `1/1` live full-stack Playwright E2E `e2e/uc01-live-fullstack.spec.ts` against `be-datn:8089` + MySQL, Independent Spec Reviewer `0` blockers)
- [ ] **NEXT -> UC-02 (`UC-02.1`–`UC-02.3`; `2.4` N/A)** (`2.1` code works -> needs unit + E2E; `PARTIAL`: `2.2`, `2.3`)
- [ ] **UC-05 (`UC-05.2`, `UC-05.3`; `5.1` N/A)** (`MISSING`: `5.2` QR scanner check-in, `5.3` check-out)
- [ ] **UC-06 (`UC-06.2`–`UC-06.4`; `6.1` N/A)** (`PARTIAL`: `6.2`; `MISSING`: `6.3`; `6.4` code works -> needs unit + E2E)
- [ ] **UC-07 (`UC-07.1`–`UC-07.7`)** (`PARTIAL`: `7.1`–`7.4`, `7.6`; `MISMATCH`: `7.5`, `7.7`)
- [ ] **UC-08 (`UC-08.1`–`UC-08.3`)** (`MISMATCH`: `8.1`, `8.2`; `MISSING`: `8.3`)
- [ ] **UC-09 (`UC-09.1`–`UC-09.4`)** (`MISMATCH`: `9.1`; `MISSING`: `9.2`; `PARTIAL`: `9.3`, `9.4`)
- [ ] **UC-10 (`UC-10.1`–`UC-10.4`)** (`MISMATCH`: `10.1`; `PARTIAL`: `10.3`; `MISSING`: `10.2`, `10.4`)
