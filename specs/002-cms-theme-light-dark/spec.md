# Feature Specification: Unified Light & Dark Theme for StayHub CMS

**Feature Branch**: `feat/ui-design-system-mock-mode`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Duyệt UI của CMS: Màu xấu thế? Cho phép Dark Mode và Light Mode. Đồng bộ bảng màu Neutral + Accent Rose của trang người dùng, mặc định theo hệ thống + lưu lựa chọn, đặt nút chuyển ở footer thanh bên và góc trang đăng nhập."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Unified Light & Dark Appearance with System Default & Persistence (Priority: P1)

As an Admin or Property Owner using StayHub CMS, I want the entire portal to render in a cohesive, readable Light Mode or Dark Mode aligned with the StayHub Neutral and Rose brand palette, automatically matching my device preference on first visit and remembering any manual switch across sessions.

**Why this priority**: Currently the portal mixes leftover dark-mode panels, white-on-white headings, and four conflicting accent colors, making core screens look broken and difficult to read.

**Independent Test**: Open the portal with no saved preference under both light and dark OS appearances, verify the matching unified palette renders everywhere, manually switch themes, reload the page, and confirm the chosen mode persists.

**Acceptance Scenarios**:

1. **Given** a first-time visitor has no saved theme preference and their device is set to Light Mode, **When** they open the CMS, **Then** the entire interface renders in the Light Neutral and Rose palette with dark readable text on light surfaces.
2. **Given** a first-time visitor has no saved theme preference and their device is set to Dark Mode, **When** they open the CMS, **Then** the entire interface renders in the Dark Neutral and Rose palette with light readable text on dark surfaces.
3. **Given** a visitor manually switches from Light Mode to Dark Mode (or vice versa), **When** they reload the browser or navigate between Admin/Owner pages, **Then** their selected theme remains active.
4. **Given** a visitor has no saved manual override, **When** their device color scheme changes while the app is open, **Then** the portal updates automatically to match the new device preference.

---

### User Story 2 - Accessible Theme Toggle Placement (Priority: P1)

As an Admin or Property Owner, I want a clearly visible, accessible theme toggle available both before login (top-right corner of the login screen) and inside the portal (sidebar footer in both expanded and collapsed states) so I can switch modes at any time in one click.

**Why this priority**: Theme support is only usable when the toggle is discoverable in both unauthenticated and authenticated states without cluttering content headers.

**Independent Test**: Visit the login screen and switch themes using the top-right toggle; sign in, expand and collapse the sidebar, and switch themes from the sidebar footer in both states.

**Acceptance Scenarios**:

1. **Given** a user is on the Login page, **When** they click the theme toggle button in the top-right corner, **Then** the login screen immediately switches between Light and Dark Mode and updates its accessible label and icon.
2. **Given** an authenticated user has the sidebar expanded, **When** they click the theme toggle in the sidebar footer beside Notifications and Logout, **Then** the entire workspace switches theme immediately without losing navigation state.
3. **Given** an authenticated user has the sidebar collapsed, **When** they click the theme toggle icon in the collapsed sidebar footer, **Then** the workspace switches theme immediately and the button remains keyboard-focusable with a tooltip indicating the action.

---

### User Story 3 - Visual & Contrast Parity Across All CMS Views (Priority: P2)

As an Admin or Property Owner, I want every operational view—headers, KPI summary cards, data tables, booking calendars, analytics/report charts, drawers, modals, and notification popovers—to follow the active Light or Dark Mode with zero mixed-theme islands or unreadable text.

**Why this priority**: Fixing only the outer shell leaves dark cards on white pages, invisible white KPI numbers on white cards, and harsh dark chart grids/tooltips.

**Independent Test**: Navigate through Admin and Owner dashboards, bookings, locations, owners/users, customers, calendar, reports, and notification popover in both Light and Dark Mode; inspect text readability, card surfaces, borders, chart axes/tooltips, and active navigation states.

**Acceptance Scenarios**:

1. **Given** Light Mode is active, **When** a user opens Dashboard, Bookings, Locations, Owners, Users, Customers, Calendar, Reports, and Account Settings, **Then** no container displays leftover dark backgrounds, dark-navy borders, or light-on-light invisible text.
2. **Given** Dark Mode is active, **When** a user opens the same screens, **Then** all surfaces, borders, text, tables, popovers, drawers, modals, and chart tooltips render with cohesive dark neutral surfaces and legible light text.
3. **Given** either Light or Dark Mode is active, **When** a user views analytics and report charts, **Then** chart gridlines, axis labels, legends, and hover tooltips adapt cleanly to the active theme with clear visual contrast.

---

### Edge Cases

- What happens if stored preference data in the browser is corrupted or contains an unknown value? The system ignores the invalid value and safely falls back to the device color scheme.
- What happens if browser storage is blocked or unavailable? The theme still defaults to the device preference and switches cleanly in memory during the current session without crashing.
- What happens on mobile viewports (narrow screens where the sidebar is compact)? The theme toggle remains reachable and does not overlap brand icons, notification badges, or logout controls.
- What happens to brand/semantic states (success, warning, danger, info badges)? They remain distinct and readable in both Light and Dark Mode without clashing with the Rose accent.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST provide two complete, visually cohesive themes—Light Mode and Dark Mode—sharing the StayHub Neutral and Rose brand palette (Light: `#fafafa` canvas, `#ffffff` surface, `#e4e4e7` border, `#09090b` text, `#e11d48` accent; Dark: `#09090b` canvas, `#18181b` surface, `#27272a` border, `#fafafa` text, `#f43f5e` / `#fb7185` accent).
- **FR-002**: System MUST default to the user's operating system color-scheme preference when no manual choice has been saved.
- **FR-003**: System MUST persist a user's manual theme choice across browser reloads and route transitions, falling back gracefully if storage is unavailable or corrupted.
- **FR-004**: System MUST provide a one-click Light/Dark theme toggle button in the top-right corner of the Login screen.
- **FR-005**: System MUST provide a one-click Light/Dark theme toggle button in the Sidebar footer (beside Notifications and Logout) in both expanded and collapsed layouts.
- **FR-006**: Every theme toggle button MUST display a clear icon matching the target or active mode, a descriptive tooltip, and an accessible label for keyboard and screen-reader users.
- **FR-007**: System MUST apply the active theme consistently to page headers, KPI summary cards, navigation sidebar, data tables, calendars, drawers, modals, popovers, forms, empty states, and analytics/report charts across both Admin and Owner portals.
- **FR-008**: System MUST eliminate all conflicting legacy palette colors and leftover dark-only surface overrides that produce unreadable text or mismatched panels.

### Key Entities *(include if feature involves data)*

- **Theme Preference**: Represents the user's appearance choice (`system`, `light`, or `dark`) and the effective resolved theme (`light` or `dark`) applied to the portal.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of audited CMS views (Login, Admin Dashboard/Bookings/Locations/Owners/Users/Reports, Owner Dashboard/Bookings/Locations/Customers/Calendar/Reports, Account Settings, Notifications popover) show 0 mixed-theme panels and 0 unreadable text elements in both Light and Dark Mode.
- **SC-002**: Body text, headings, KPI numbers, and primary button labels achieve at least WCAG AA contrast ratio (`>= 4.5:1` for normal text, `>= 3:1` for large text) in both Light and Dark Mode.
- **SC-003**: Switching themes via either the Login toggle or Sidebar footer toggle visibly updates the full screen within 100 milliseconds with zero page reload required.
- **SC-004**: 100% of manual theme selections persist across full browser reloads, and first-time visits without saved preferences match the active OS color scheme.
- **SC-005**: 0 conflicting legacy accent or dark-navy hardcoded surface values remain across shared and module style sheets after refactoring.

## Assumptions

- Target users are Admin and Property Owner roles on desktop and tablet/mobile web browsers.
- Brand alignment targets the Neutral and Rose palette already established on the StayHub customer web portal.
- Backend APIs, authentication logic, and role-based permissions are completely unaffected by this visual theming change.
- Users approve the visual design previews created on Stitch (Light & Dark dashboard) prior to implementing code changes.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFIRMED | Brand accent palette for CMS Light & Dark mode | Sync with `fe-datn`: Neutral (`#fafafa`/`#ffffff` Light, `#09090b`/`#18181b` Dark) + Accent Rose (`#e11d48` Light, `#f43f5e`/`#fb7185` Dark) | CONFIRMED | User choice A1 | FR-001, SC-002 |
| C-02 | CONFIRMED | Default theme mode on first visit | Follow OS `prefers-color-scheme`, persist user override in browser storage | CONFIRMED | User choice A2 | FR-002, FR-003, SC-004 |
| C-03 | CONFIRMED | Theme toggle placement | Sidebar footer (beside Notifications/Logout, expanded & collapsed) + top-right corner of Login page | CONFIRMED | User choice A3 | FR-004, FR-005, FR-006 |
| A-01 | ASSUMED | Initial visual scope for Stitch Gate | Generate Admin Dashboard Light & Dark screens first as canonical reference for all CMS views | ASSUMED | `stitch_ui_workflow.md` | Gate 1 review |
