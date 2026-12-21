# Data Model: Theme Preference

No backend database entities are required. All state is client-side only.

## Entities

### ThemePreference

| Field | Type | Constraints / Allowed Values | Default | Description |
|---|---|---|---|---|
| `mode` | `'system' \| 'light' \| 'dark'` | Must be one of the 3 enum literals; invalid stored values fall back to `'system'` | `'system'` | User's persisted preference stored in `localStorage['stayhub-cms-theme']` |
| `resolvedTheme` | `'light' \| 'dark'` | Derived from `mode` (when `'system'`, derived from `prefers-color-scheme: dark` media query) | OS preference | Effective theme applied to Ant Design `ConfigProvider` and `document.documentElement.dataset.theme` |

## State Transitions

1. **Initial load**: Read `localStorage['stayhub-cms-theme']` → validate enum → if missing/invalid, set `mode = 'system'`. Compute `resolvedTheme`. Set `data-theme` on `<html>`.
2. **User clicks `ThemeToggle`**:
   - If `resolvedTheme === 'light'` → set `mode = 'dark'`, persist `'dark'`, update `resolvedTheme = 'dark'`.
   - If `resolvedTheme === 'dark'` → set `mode = 'light'`, persist `'light'`, update `resolvedTheme = 'light'`.
3. **OS color scheme changes**: If `mode === 'system'`, update `resolvedTheme` to match OS and update `data-theme`. If user has manually selected `'light'` or `'dark'`, ignore OS change.
