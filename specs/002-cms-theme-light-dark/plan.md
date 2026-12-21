# Implementation Plan: Unified Light & Dark Theme for StayHub CMS

**Branch**: `feat/ui-design-system-mock-mode` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-cms-theme-light-dark/spec.md`

## Summary

Introduce a unified Light & Dark theming system for StayHub CMS aligned with the `fe-datn` Neutral + Rose brand palette (`#fafafa`/`#ffffff` + `#e11d48` Light; `#09090b`/`#18181b` + `#f43f5e`/`#fb7185` Dark). Defaults to OS `prefers-color-scheme` and persists user overrides in `localStorage` (`stayhub-cms-theme`). Adds a reusable `ThemeToggle` icon button mounted in the `SideBar` footer (expanded & collapsed) and top-right corner of `LoginPage`. Eliminates all 18 dark-remnant SCSS files and hardcoded Recharts dark colors by migrating to semantic CSS custom properties synced with Ant Design 6 `defaultAlgorithm` / `darkAlgorithm`.

## Technical Context

**Language/Version**: TypeScript 6, React 19, Vite 8

**Primary Dependencies**: Ant Design 6 (`antd`, `@ant-design/icons`), Sass (SCSS), Recharts 3, React Router 7, TanStack Query 5

**Storage**: Browser `localStorage` (`stayhub-cms-theme` key holding `'system' | 'light' | 'dark'`)

**Testing**: Vitest (unit/component), Playwright (`npm run test:e2e`), ESLint 10 (`npm run lint`), TypeScript + Vite build (`npm run build`)

**Target Platform**: Modern desktop and mobile web browsers

**Project Type**: Single-page web application (`cms-datn`)

**Performance Goals**: Theme switch updates DOM and Ant Design tokens in `< 100ms` with no reload and zero FOUC on initial paint (apply initial `data-theme` attribute synchronously)

**Constraints**: Zero new npm dependencies; strict adherence to Ant Design 6 tokens and existing `src/app`, `src/modules`, `src/shared` boundaries; zero backend/auth/API modifications; do not edit protected config files (`package.json`, `vite.config.ts`, `tsconfig*.json`, `.env*`, `.gitignore`)

**Scale/Scope**: 1 new `ThemeProvider`, 1 updated `theme.config.ts`, 1 updated `index.css`, 1 new `ThemeToggle` component, 2 mount points (`SideBar`, `LoginPage`), 18 dark-remnant SCSS files + `LoginPage/styles.scss` + `CmsLayout/styles.scss`, 4 Recharts TSX files (`DashboardCharts` and `ReportsDashboard` for Admin & Owner)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. Module-Isolated Architecture & Role Separation**: PASS. `ThemeProvider` lives in `src/app/providers`, `theme.config.ts` in `src/app/config`, and `ThemeToggle` in `src/shared/components`. No cross-role coupling introduced.
- **II. Strict CMS Session Isolation & Auth Hygiene**: PASS. No auth, token, or RBAC code touched.
- **III. Operational Reliability**: PASS. Theme toggle does not unmount router or interrupt SSE/QR workflows.
- **IV. Design System Consistency & Type Safety**: PASS. Uses Ant Design 6 `defaultAlgorithm` / `darkAlgorithm` + semantic CSS variables + Recharts theme adaptation. `tsc -b && vite build` must pass with 0 errors.
- **V. Pragmatic Verification & Simplicity**: PASS. Zero new libraries, minimal reusable `ThemeToggle` in `src/shared`, verified via lint, build, unit tests, and Playwright E2E.

*Post-design re-check*: All 5 constitution principles pass with zero violations.

## Project Structure

### Documentation (this feature)

```text
specs/002-cms-theme-light-dark/
├── spec.md              # Feature specification
├── plan.md              # This file
├── research.md          # Phase 0 design decisions
├── data-model.md        # ThemePreference state model
├── quickstart.md        # Validation & test scenarios
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 task list (/speckit-tasks)
```

### Source Code (affected files under `cms-datn/`)

```text
index.html                                           # Inline pre-paint script setting data-theme (prevents FOUC)
src/
├── index.css                                        # Semantic :root & :root[data-theme="dark"] CSS custom properties
├── app/
│   ├── config/
│   │   ├── index.ts                                 # Re-export getAppTheme / appTheme
│   │   └── theme.config.ts                          # getAppTheme(resolvedTheme: 'light' | 'dark'): ThemeConfig
│   ├── layouts/CmsLayout/styles.scss                # Use --cms-bg
│   └── providers/
│       ├── index.ts                                 # Export ThemeProvider, useTheme
│       ├── ThemeProvider.tsx                        # New: mode, resolvedTheme, setMode, toggleTheme + OS listener
│       └── AppProviders.tsx                         # Wrap ConfigProvider with ThemeProvider
├── shared/
│   └── components/
│       ├── ThemeToggle/
│       │   ├── index.tsx                            # New: reusable Sun/Moon icon button with Tooltip & aria-label
│       │   └── styles.scss                          # Subtle hover/border styling via CSS variables
│       ├── PageHeader/styles.scss                   # Replace #f8fbff / #91a1ba with CSS vars
│       └── SideBar/
│           ├── index.tsx                            # Mount ThemeToggle in expanded & collapsed footer
│           └── styles.scss                          # Unify Neutral + Rose tokens for both Light & Dark
└── modules/
    ├── auth/
    │   ├── components/AccountSettingsModal/styles.scss
    │   └── pages/LoginPage/
    │       ├── index.tsx                            # Mount ThemeToggle in top-right corner
    │       └── styles.scss                          # Align with Neutral + Rose Light/Dark CSS vars
    ├── admin/
    │   ├── bookings/pages/AdminBookingsPage/styles.scss
    │   ├── dashboard/components/DashboardCharts/{index.tsx,styles.scss}
    │   ├── dashboard/components/DashboardSummary/styles.scss
    │   ├── locations/pages/AdminLocationsPage/styles.scss
    │   ├── owners/pages/AdminOwnersPage/styles.scss
    │   ├── reports/components/ReportsDashboard/{index.tsx,styles.scss}
    │   └── users/pages/AdminUsersPage/styles.scss
    └── owner/
        ├── bookings/pages/OwnerBookingsPage/styles.scss
        ├── calendar/pages/OwnerCalendarPage/styles.scss
        ├── customers/pages/OwnerCustomersPage/styles.scss
        ├── dashboard/components/DashboardCharts/{index.tsx,styles.scss}
        ├── dashboard/components/DashboardSummary/styles.scss
        ├── locations/components/CreateLocationModal/styles.scss
        ├── locations/pages/OwnerLocationsPage/styles.scss
        └── reports/components/ReportsDashboard/{index.tsx,styles.scss}
```

**Structure Decision**: Reuse the existing `src/app`, `src/shared`, `src/modules` layout verbatim. Only add `ThemeProvider.tsx` and `ThemeToggle/`.

## Complexity Tracking

*No Constitution violations.*
