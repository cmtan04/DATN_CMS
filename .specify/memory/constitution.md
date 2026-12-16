# StayHub Web CMS (cms-datn) Constitution

## Core Principles

### I. Module-Isolated Architecture & Role Separation

All application code MUST be organized under `src/app`, `src/modules/{admin,auth,notifications,owner,reviews}`, and `src/shared` with unidirectional dependencies (`pages/routes -> module hooks/services -> shared`). Navigation, route guards, and screens for `Owner` (`/owner/*`) and `Admin` (`/admin/*`) MUST remain strictly separated so neither role exposes unauthorized controls or mixed layouts.

### II. Strict CMS Session Isolation & Auth Hygiene

Web CMS MUST authenticate strictly within the `aud = "cms"` token scope and MUST block `Customer` accounts from accessing the portal. All HTTP requests MUST flow through the centralized Axios client with automatic token refresh and clean session teardown on logout or revocation. Client-side guards MUST treat backend RBAC responses (`401`/`403`) as the authoritative source of truth.

### III. Operational Reliability for Real-Time & QR Workflows

Operational views MUST maintain live SSE subscriptions for real-time notifications and schedule updates. Owner check-in workflows MUST support browser Camera/Webcam QR scanning with a manual booking-code fallback, paired with explicit Check-out confirmation. High-impact Admin and Owner actions (owner application approval/rejection, account/location locking, review moderation, refund disbursement confirmation) MUST present clear confirmation prompts and complete backend validation feedback.

### IV. Design System Consistency & Type Safety

UI components MUST adhere to Ant Design 6 patterns, module-scoped SCSS, Recharts for analytics visualizations, and Leaflet for location coordinate picking. Server state MUST be managed via TanStack Query v5 (`@tanstack/react-query`) rather than duplicating server caches in ad-hoc local state. TypeScript compilation (`tsc -b && vite build`) MUST pass with zero errors.

### V. Pragmatic Verification & Simplicity

Implementations MUST follow YAGNI, reuse components and utilities in `src/shared`, and avoid adding redundant libraries. Critical CMS workflows (auth, QR check-in/out, location/pricing management, admin moderation/refunds) MUST pass `npm run lint`, `npm run build`, and relevant Playwright E2E checks (`npm run test:e2e`) before completion.

## Technical Constraints & Architecture

- **Core Stack**: React 19, Vite 8, TypeScript 6, Ant Design 6, `@ant-design/icons`, `react-router-dom` 7, `@tanstack/react-query` 5, Axios, Sass, Day.js.
- **Visualization & Maps**: Recharts 3, Leaflet 1.9.
- **Quality & Testing**: ESLint 10, Playwright (`@playwright/test`).

## Development Workflow & Quality Gates

- Feature work MUST follow `.agents/rules/speckit_flow_routing.md`, placing Spec Kit artifacts in `specs/<###-feature-name>/` and documentation/gap reports in `docs/` (never `.docs/`, `.agents/docs/`, or `src/`).
- Direct commits to `main`, `master`, `dev`, or `develop` and unapproved `git push` actions are prohibited; feature work MUST happen on dedicated branches.
- Protected configuration files (`package.json`, `vite.config.ts`, `tsconfig*.json`, `.env*`, `.gitignore`) MUST NOT be modified without explicit approval.

## Governance

This constitution supersedes ad-hoc conventions in `cms-datn`. Amendments require updating `.specify/memory/constitution.md` with semantic versioning (`MAJOR` for breaking governance changes, `MINOR` for added rules/sections, `PATCH` for wording refinements) and verifying active Spec Kit plans against the updated rules.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16
