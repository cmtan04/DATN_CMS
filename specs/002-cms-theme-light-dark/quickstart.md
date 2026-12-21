# Quickstart & Validation Guide: Unified Light & Dark Theme

## Prerequisites

- Working directory: `d:\DATN\CODE\cms-datn`
- Node dependencies already installed (`node_modules/`).
- No backend server is required to validate login screen theming; mock mode or live BE can be used for Admin/Owner dashboard verification.

## Automated Checks

```powershell
Set-Location 'd:\DATN\CODE\cms-datn'
npm run lint
npm run build
npx vitest run
```

Expected: `0` ESLint errors, `0` TypeScript/Vite build errors, all unit/component tests pass (including `ThemeProvider` and `ThemeToggle` tests).

## Manual & E2E Validation Scenarios

1. **OS Default (No Saved Preference)**:
   - Clear `localStorage.removeItem('stayhub-cms-theme')`.
   - Set browser/OS color scheme to **Dark** → reload `/login` → page renders Dark Neutral (`#09090b`) + Rose (`#f43f5e`).
   - Set browser/OS color scheme to **Light** → reload `/login` → page renders Light Neutral (`#fafafa`) + Rose (`#e11d48`).
2. **Login Toggle & Persistence**:
   - Click the theme toggle button in the top-right corner of `/login`.
   - Verify immediate switch between Light and Dark Mode (`document.documentElement.dataset.theme`).
   - Reload page → verify selected theme persists.
3. **Sidebar Footer Toggle (Expanded & Collapsed)**:
   - Sign in as Admin or Owner.
   - Click theme toggle in expanded Sidebar footer (beside Notifications & Logout) → verify full layout switches cleanly.
   - Collapse Sidebar → verify toggle icon remains accessible with tooltip and switches theme cleanly.
4. **Cross-View Contrast Parity**:
   - Visit Dashboard, Bookings, Locations, Owners, Users, Calendar, Reports, Account Settings, and Notifications popover in both Light and Dark Mode.
   - Confirm: 0 dark navy `#141b2d` cards on Light pages, 0 invisible white KPI numbers/headers on Light pages, and Recharts grid/axes/tooltips match the active theme.
5. **Legacy Hex Audit**:

```powershell
Set-Location 'd:\DATN\CODE\cms-datn'
Get-ChildItem src -Recurse -File -Include '*.scss','*.css','*.ts','*.tsx' |
  Select-String -Pattern '#(101827|141b2d|22304a|253654|f8fbff|91a1ba|4f8cff|20c997|0d1627|111a2c)'
```

Expected: `0` matches.
