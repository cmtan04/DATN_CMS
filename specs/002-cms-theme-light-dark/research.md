# Research: Unified Light & Dark Theme for StayHub CMS

## Decision 1: Theme State & Persistence Mechanism
- **Decision**: Create a lightweight React Context `ThemeProvider` (`src/app/providers/ThemeProvider.tsx`) storing `mode: 'system' | 'light' | 'dark'` in `localStorage` under `stayhub-cms-theme`, deriving `resolvedTheme: 'light' | 'dark'` via `window.matchMedia('(prefers-color-scheme: dark)')`, and syncing `document.documentElement.dataset.theme` + `document.documentElement.style.colorScheme`.
- **Rationale**: Zero external dependencies, handles OS live changes when `mode === 'system'`, handles blocked/corrupted `localStorage` safely via `try/catch` and enum validation, and enables synchronous pre-paint initialization.
- **Alternatives considered**:
  - `next-themes`: Unnecessary extra dependency for a Vite SPA.
  - Ant Design CSS-only override: Cannot drive Recharts SVG props (`stroke`, `contentStyle`) or custom SCSS surfaces cleanly.

## Decision 2: Ant Design 6 + Semantic CSS Custom Properties Hybrid
- **Decision**: Combine `getAppTheme(resolvedTheme)` (`theme.defaultAlgorithm` / `theme.darkAlgorithm` with Neutral + Rose tokens) in `ConfigProvider` with semantic `--cms-*` CSS custom properties declared on `:root` and `:root[data-theme="dark"]` in `src/index.css`.
- **Rationale**: Ant Design 6 automatically styles built-in components (Card, Table, Modal, Drawer, Form, Tag, Popover, Calendar), while `--cms-*` variables cleanly style module SCSS files, `SideBar`, `LoginPage`, and Recharts inline SVG/tooltip props without relying on brittle Ant internal class overrides.
- **Alternatives considered**:
  - Hardcoding dark/light media queries in every SCSS file: Duplicates colors across 18+ files and cannot respond to manual user toggles.
  - Using `var(--ant-*)` exclusively: Ant Design 6 CSS vars require opting into `cssVar` mode and do not directly expose custom chart grid/tooltip semantics.

## Decision 3: Brand Palette Mapping (Synced with `fe-datn`)
- **Decision**: Mirror `fe-datn` (`src/index.css`): Neutral Zinc grays + Rose accent.
  - **Light Mode**: `--cms-bg: #fafafa`, `--cms-surface: #ffffff`, `--cms-surface-elevated: #ffffff`, `--cms-surface-subtle: #f4f4f5`, `--cms-border: #e4e4e7`, `--cms-text: #09090b`, `--cms-text-secondary: #52525b`, `--cms-accent: #e11d48`, `--cms-accent-hover: #be123c`, `--cms-accent-soft: #fff1f2`, `--cms-sidebar-bg: #ffffff`, `--cms-sidebar-border: #e4e4e7`.
  - **Dark Mode**: `--cms-bg: #09090b`, `--cms-surface: #18181b`, `--cms-surface-elevated: #27272a`, `--cms-surface-subtle: #1f1f23`, `--cms-border: #27272a`, `--cms-text: #fafafa`, `--cms-text-secondary: #a1a1aa`, `--cms-accent: #f43f5e`, `--cms-accent-hover: #fb7185`, `--cms-accent-soft: rgba(244, 63, 94, 0.16)`, `--cms-sidebar-bg: #111113`, `--cms-sidebar-border: #27272a`.
- **Chart Tokens**:
  - Light: `--cms-chart-grid: #e4e4e7`, `--cms-chart-axis: #71717a`, `--cms-chart-tooltip-bg: #ffffff`, `--cms-chart-tooltip-border: #e4e4e7`.
  - Dark: `--cms-chart-grid: #27272a`, `--cms-chart-axis: #a1a1aa`, `--cms-chart-tooltip-bg: #18181b`, `--cms-chart-tooltip-border: #3f3f46`.
  - Data series palette (harmonious with Rose): Primary `#e11d48` / `#fb7185`, Secondary `#0ea5e9` / `#38bdf8`, Success `#10b981` / `#34d399`, Warning `#f59e0b` / `#fbbf24`, Violet `#8b5cf6` / `#a78bfa`, Slate `#64748b` / `#94a3b8`.
- **Rationale**: Matches `fe-datn` brand identity while maintaining WCAG AA contrast (`>= 4.5:1`) in both Light and Dark Mode.

## Decision 4: Existing Hardcoded Remnants Audit
- **Decision**: Replace hardcoded legacy dark tokens (`#141b2d`, `#101827`, `#22304a`, `#253654`, `#f8fbff`, `#91a1ba`, `#4f8cff`, `#20c997`, `#0d1627`, `#111a2c`, `#0b1220`) across the 18 flagged SCSS files, `SideBar`, `LoginPage`, and 4 Recharts components.
- **Rationale**: Eliminates all white-on-white headings/KPIs, dark cards on light pages, and conflicting blue/teal/mint accents.
