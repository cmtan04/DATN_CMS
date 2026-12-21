# StayHub CMS Design System (Neutral + Rose — Light & Dark)

Aligned with StayHub customer web (`fe-datn`): clean Neutral Zinc surfaces with Rose brand accent, supporting cohesive **Light Mode** and **Dark Mode**.

## 1. Color Tokens

### Semantic Surfaces & Text

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--cms-bg` | `#fafafa` | `#09090b` | Page canvas behind cards |
| `--cms-surface` | `#ffffff` | `#18181b` | Cards, panels, tables, calendar container |
| `--cms-surface-elevated` | `#ffffff` | `#27272a` | Popovers, modals, drawers, dropdowns |
| `--cms-surface-subtle` | `#f4f4f5` | `#1f1f23` | Table header, subtle hover rows, pills |
| `--cms-border` | `#e4e4e7` | `#27272a` | Card borders, dividers, input borders |
| `--cms-text` | `#09090b` | `#fafafa` | Primary headings, KPI numbers, body text |
| `--cms-text-secondary` | `#52525b` | `#a1a1aa` | Subtitles, labels, metadata, inactive menu text |
| `--cms-accent` | `#e11d48` | `#f43f5e` | Primary CTA, active nav indicator, brand accent |
| `--cms-accent-hover` | `#be123c` | `#fb7185` | Hover/focus state for primary accent |
| `--cms-accent-soft` | `#fff1f2` | `rgba(244, 63, 94, 0.16)` | Selected menu item background, active tint |
| `--cms-sidebar-bg` | `#ffffff` | `#111113` | Left navigation sidebar surface |
| `--cms-sidebar-border` | `#e4e4e7` | `#27272a` | Right border of sidebar & footer divider |

### Semantic Status Colors

| State | Light | Dark |
|---|---|---|
| Success | `#10b981` | `#34d399` |
| Warning | `#f59e0b` | `#fbbf24` |
| Error / Danger | `#dc2626` | `#f87171` |
| Info | `#0ea5e9` | `#38bdf8` |

### Charts (Recharts)

| Token | Light Mode | Dark Mode |
|---|---|---|
| `--cms-chart-grid` | `#e4e4e7` | `#27272a` |
| `--cms-chart-axis` | `#71717a` | `#a1a1aa` |
| `--cms-chart-tooltip-bg` | `#ffffff` | `#18181b` |
| `--cms-chart-tooltip-border` | `#e4e4e7` | `#3f3f46` |
| Series palette | `#e11d48`, `#0ea5e9`, `#10b981`, `#f59e0b`, `#8b5cf6`, `#64748b` | `#fb7185`, `#38bdf8`, `#34d399`, `#fbbf24`, `#a78bfa`, `#94a3b8` |

## 2. Typography & Geometry

- **Font Family**: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
- **Tabular Numbers**: `.tabular-nums` (`font-variant-numeric: tabular-nums`) on KPI metrics, revenue values, and dates
- **Border Radius**: `8px` default controls/cards (`12px` for prominent auth card & popovers)
- **Control Height**: `38px` default buttons/inputs (`44px` on Login form)

## 3. Core Component Specs

### `SideBar`
- Width `268px` expanded / `72px` collapsed, sticky full height.
- Light mode: `#ffffff` background, `#e4e4e7` right border, dark text `#09090b`, active item `#fff1f2` fill with `#e11d48` left bar & text.
- Dark mode: `#111113` background, `#27272a` right border, light text `#fafafa`, active item `rgba(244, 63, 94, 0.16)` fill with `#fb7185` left bar & text.
- Brand mark: Rose gradient badge (`#e11d48` -> `#be123c`).
- Footer (expanded & collapsed): User avatar + info, **ThemeToggle** (Sun/Moon icon button), **Notifications** bell button with Rose badge, **Logout** button.

### `ThemeToggle`
- Reusable circular icon button (`32px x 32px` in Sidebar footer, `38px x 38px` on Login corner).
- Shows Moon icon in Light Mode (action: switch to Dark Mode) and Sun icon in Dark Mode (action: switch to Light Mode).
- Tooltip & `aria-label` in Vietnamese: `"Chuyển sang chế độ tối"` / `"Chuyển sang chế độ sáng"`.

### `PageHeader`
- Left: `h2` (`28px`, bold, `--cms-text`) + subtitle (`--cms-text-secondary`).
- Right: primary action button (`#e11d48` / `#f43f5e`) or date range filter.

### `DashboardSummary` (KPI Cards)
- 4-column responsive grid on desktop.
- `--cms-surface` card with `1px solid --cms-border`, crisp label in `--cms-text-secondary`, large tabular number in `--cms-text`, subtle top-right accent dot/tint matching metric status.

### `DashboardCharts` & `ReportsDashboard`
- Area chart for revenue (Rose) & bookings (Sky blue) + Donut chart for status breakdown.
- Dashed horizontal gridlines using `--cms-chart-grid`, axis ticks using `--cms-chart-axis`, elevated tooltip matching active theme.

### `LoginPage`
- Centered card (`440px` max width) over subtly blurred Neutral dashboard backdrop.
- Top-right corner holds `ThemeToggle`.
- Primary submit button in Rose (`#e11d48` Light / `#f43f5e` Dark).
