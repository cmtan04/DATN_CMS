---

description: "Task list for Unified Light & Dark Theme in StayHub CMS"
---

# Tasks: Unified Light & Dark Theme for StayHub CMS

**Input**: Design documents from `specs/002-cms-theme-light-dark/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

**Organization**: Tasks are grouped by user story (`US1`, `US2`, `US3`) for independent implementation and verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: User story label (`[US1]`, `[US2]`, `[US3]`)
- Exact file paths relative to `cms-datn/`

## Phase 1: Setup (Design Tokens & Pre-Paint Init)

**Purpose**: Establish semantic CSS custom properties and pre-paint theme detection so there is zero flash of wrong theme.

- [X] T001 Define `:root` (Light) and `:root[data-theme="dark"]` (Dark) Neutral + Rose `--cms-*` CSS custom properties and body defaults in `src/index.css`
- [X] T002 [P] Add inline pre-paint script reading `localStorage['stayhub-cms-theme']` / `prefers-color-scheme` and setting `document.documentElement.dataset.theme` in `index.html`

---

## Phase 2: Foundational (Theme Provider & Ant Design 6 Config)

**Purpose**: Core theme state and dynamic Ant Design token factory blocking all user stories.

- [X] T003 Refactor `src/app/config/theme.config.ts` to export `getAppTheme(resolvedTheme: 'light' | 'dark'): ThemeConfig` using `theme.defaultAlgorithm` / `theme.darkAlgorithm` with Neutral + Rose tokens (and keep `appTheme` re-exported if referenced) in `src/app/config/index.ts`
- [X] T004 Implement `ThemeProvider` and `useTheme` hook managing `ThemePreference.mode` and `ThemePreference.resolvedTheme` (per `data-model.md`) with OS media listener and safe `localStorage` fallback in `src/app/providers/ThemeProvider.tsx` and export from `src/app/providers/index.ts`
- [X] T005 Wire `ThemeProvider` around dynamic `ConfigProvider theme={getAppTheme(resolvedTheme)}` in `src/app/providers/AppProviders.tsx`
- [X] T006 [P] Add unit tests covering system default, manual toggle persistence, corrupted storage fallback, and OS change listener in `src/app/providers/ThemeProvider.test.tsx`

**Checkpoint**: Theme state and Ant Design 6 algorithm switching work globally.

---

## Phase 3: User Story 1 - Unified Light & Dark Layout & Auth Surfaces (Priority: P1)

**Goal**: Core layout shell, sidebar, header, and login screen render cohesively in Neutral + Rose Light and Dark modes.

**Independent Test**: Open `/login` and authenticated layout under both Light and Dark OS defaults; verify zero mixed-theme surfaces and readable contrast.

- [X] T007 [P] [US1] Replace hardcoded light background values with `--cms-bg` in `src/app/layouts/CmsLayout/styles.scss`
- [X] T008 [P] [US1] Replace `#f8fbff` and `#91a1ba` with `--cms-text` and `--cms-text-secondary` in `src/shared/components/PageHeader/styles.scss`
- [X] T009 [P] [US1] Replace dark-only slate/teal/blue hexes with Neutral + Rose `--cms-sidebar-*` and `--cms-accent*` variables in `src/shared/components/SideBar/styles.scss`
- [X] T010 [P] [US1] Refactor mock dashboard background, card, inputs, button, and footer colors to Neutral + Rose Light/Dark CSS variables in `src/modules/auth/pages/LoginPage/styles.scss`
- [X] T011 [P] [US1] Replace legacy dark tokens with CSS variables in `src/modules/auth/components/AccountSettingsModal/styles.scss`

**Checkpoint**: US1 shell & authentication screens look cohesive in both Light and Dark modes.

---

## Phase 4: User Story 2 - Accessible Theme Toggle Placement (Priority: P1)

**Goal**: One-click `ThemeToggle` available in `SideBar` footer (expanded & collapsed) and top-right corner of `LoginPage`.

**Independent Test**: Toggle theme on `/login`, then sign in and toggle theme from `SideBar` footer in both expanded and collapsed states; confirm reload persistence.

- [X] T012 [US2] Create reusable `ThemeToggle` icon button component (Sun/Moon icons, `Tooltip`, `aria-label`, `data-testid="theme-toggle"`) in `src/shared/components/ThemeToggle/index.tsx` and `src/shared/components/ThemeToggle/styles.scss`
- [X] T013 [P] [US2] Add component test verifying icon, accessible label, and click toggle behavior in `src/shared/components/ThemeToggle/ThemeToggle.test.tsx`
- [X] T014 [US2] Mount `ThemeToggle` in `SideBar` footer (both expanded actions and collapsed footer) and replace `#4f8cff` notification badge inline color with `--cms-accent` in `src/shared/components/SideBar/index.tsx`
- [X] T015 [US2] Mount `ThemeToggle` in top-right corner of `src/modules/auth/pages/LoginPage/index.tsx`

**Checkpoint**: US2 toggle is discoverable, accessible, and persists across reloads.

---

## Phase 5: User Story 3 - Visual & Contrast Parity Across Admin & Owner Views (Priority: P2)

**Goal**: Eliminate every remaining dark-remnant surface, unreadable KPI number, and dark chart grid/tooltip across all Admin and Owner modules.

**Independent Test**: Navigate Admin and Owner Dashboard, Bookings, Locations, Owners, Users, Customers, Calendar, and Reports in both Light and Dark modes with 0 mixed-theme islands.

- [X] T016 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/admin/bookings/pages/AdminBookingsPage/styles.scss`
- [X] T017 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/admin/locations/pages/AdminLocationsPage/styles.scss`
- [X] T018 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/admin/owners/pages/AdminOwnersPage/styles.scss`
- [X] T019 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/admin/users/pages/AdminUsersPage/styles.scss`
- [X] T020 [P] [US3] Replace `#f8fbff` / `#91a1ba` / `#22304a` / legacy accents with CSS variables in `src/modules/admin/dashboard/components/DashboardSummary/styles.scss`
- [X] T021 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/owner/bookings/pages/OwnerBookingsPage/styles.scss`
- [X] T022 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/owner/calendar/pages/OwnerCalendarPage/styles.scss`
- [X] T023 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/owner/customers/pages/OwnerCustomersPage/styles.scss`
- [X] T024 [P] [US3] Replace `#141b2d` / dark border remnants with CSS variables in `src/modules/owner/locations/pages/OwnerLocationsPage/styles.scss`
- [X] T025 [P] [US3] Replace legacy dark tokens with CSS variables in `src/modules/owner/locations/components/CreateLocationModal/styles.scss`
- [X] T026 [P] [US3] Replace `#f8fbff` / `#91a1ba` / `#22304a` / legacy accents with CSS variables in `src/modules/owner/dashboard/components/DashboardSummary/styles.scss`
- [X] T027 [P] [US3] Update Admin `DashboardCharts` SCSS and TSX (`stroke`, `contentStyle`, gradients, status colors) to adapt to `useTheme()` in `src/modules/admin/dashboard/components/DashboardCharts/styles.scss` and `src/modules/admin/dashboard/components/DashboardCharts/index.tsx`
- [X] T028 [P] [US3] Update Owner `DashboardCharts` SCSS and TSX to adapt to `useTheme()` in `src/modules/owner/dashboard/components/DashboardCharts/styles.scss` and `src/modules/owner/dashboard/components/DashboardCharts/index.tsx`
- [X] T029 [P] [US3] Update Admin `ReportsDashboard` SCSS and TSX to adapt to `useTheme()` in `src/modules/admin/reports/components/ReportsDashboard/styles.scss` and `src/modules/admin/reports/components/ReportsDashboard/index.tsx`
- [X] T030 [P] [US3] Update Owner `ReportsDashboard` SCSS and TSX to adapt to `useTheme()` in `src/modules/owner/reports/components/ReportsDashboard/styles.scss` and `src/modules/owner/reports/components/ReportsDashboard/index.tsx`

**Checkpoint**: All Admin and Owner pages & charts have full Light/Dark parity.

---

## Phase 6: Polish & Verification

**Purpose**: Confirm zero legacy hex remnants, clean builds, and Playwright E2E coverage.

- [X] T031 Run legacy hex audit grep from `specs/002-cms-theme-light-dark/quickstart.md` and remove any straggler `#141b2d` / `#101827` / `#22304a` / `#4f8cff` / `#20c997` occurrences under `src/`
- [X] T032 Run `npm run lint`, `npm run build`, and `npx vitest run` in `d:\DATN\CODE\cms-datn` and resolve any warnings/errors
- [X] T033 Add Playwright E2E check for Login toggle, OS default, reload persistence, and Sidebar expanded/collapsed toggle in `e2e/theme.spec.ts`
- [X] T034 Update `stitch/DESIGN.md` if any token/component specs changed during implementation

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)**: Blocks all stories.
- **Phase 3 (US1)**, **Phase 4 (US2)**, **Phase 5 (US3)**: Can run in parallel after Phase 2; recommended sequential order `US1 → US2 → US3`.
- **Phase 6 (Polish & Verification)**: Depends on Phases 3–5 completion.

## Parallel Opportunities

- `T001` & `T002` in parallel.
- `T007`–`T011` (all SCSS files) in parallel.
- `T016`–`T030` (15 independent module SCSS/chart files) in parallel.

## Implementation Strategy

- **MVP**: Phases 1–4 deliver a working Light/Dark Neutral + Rose shell with Login & Sidebar toggles and persistence.
- **Full Delivery**: Phase 5 finishes visual parity across every operational page & Recharts visualization, followed by Phase 6 verification.
