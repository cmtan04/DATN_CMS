import { theme, type ThemeConfig } from 'antd'

export type ResolvedTheme = 'light' | 'dark'

const fontFamily =
  'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'

export function getAppTheme(resolvedTheme: ResolvedTheme): ThemeConfig {
  const isDark = resolvedTheme === 'dark'

  return {
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: isDark
      ? {
          colorPrimary: '#f43f5e',
          colorInfo: '#38bdf8',
          colorSuccess: '#34d399',
          colorWarning: '#fbbf24',
          colorError: '#f87171',
          colorBgBase: '#09090b',
          colorBgLayout: '#09090b',
          colorBgContainer: '#141417',
          colorBgElevated: '#1e1e24',
          colorBorder: '#27272a',
          colorBorderSecondary: '#27272a',
          colorTextBase: '#fafafa',
          colorTextSecondary: '#a1a1aa',
          borderRadius: 8,
          borderRadiusLG: 12,
          controlHeight: 38,
          fontFamily,
        }
      : {
          colorPrimary: '#e11d48',
          colorInfo: '#0284c7',
          colorSuccess: '#059669',
          colorWarning: '#d97706',
          colorError: '#dc2626',
          colorBgBase: '#ffffff',
          colorBgLayout: '#f4f4f6',
          colorBgContainer: '#ffffff',
          colorBgElevated: '#ffffff',
          colorBorder: '#e4e4e7',
          colorBorderSecondary: '#e4e4e7',
          colorTextBase: '#09090b',
          colorTextSecondary: '#52525b',
          borderRadius: 8,
          borderRadiusLG: 12,
          controlHeight: 38,
          fontFamily,
        },
    components: {
      Button: {
        borderRadius: 8,
        controlHeight: 38,
        fontWeight: 500,
        primaryShadow: isDark
          ? '0 1px 2px rgba(0, 0, 0, 0.35)'
          : '0 1px 2px rgba(225, 29, 72, 0.25)',
      },
      Card: {
        borderRadiusLG: 12,
        colorBgContainer: isDark ? '#141417' : '#ffffff',
        colorBorderSecondary: isDark ? '#27272a' : '#e4e4e7',
        headerBg: 'transparent',
        headerFontSize: 15,
        headerHeight: 52,
      },
      Input: {
        borderRadius: 8,
        controlHeight: 38,
      },
      Select: {
        borderRadius: 8,
        controlHeight: 38,
      },
      Radio: {
        // The shared border is too faint for an empty circle (WCAG 1.4.11).
        colorBorder: '#71717a',
      },
      Tag: {
        borderRadiusSM: 6,
      },
      Layout: {
        bodyBg: isDark ? '#09090b' : '#f4f4f6',
        headerBg: isDark ? '#111113' : '#ffffff',
        siderBg: isDark ? '#111113' : '#ffffff',
      },
      Menu: {
        itemBorderRadius: 8,
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: isDark ? '#a1a1aa' : '#52525b',
        itemHoverBg: isDark ? '#1c1c21' : '#f4f4f5',
        itemHoverColor: isDark ? '#fafafa' : '#09090b',
        itemSelectedBg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#fff1f2',
        itemSelectedColor: isDark ? '#fb7185' : '#e11d48',
      },
      Table: {
        borderColor: isDark ? '#27272a' : '#e4e4e7',
        headerBg: isDark ? '#1a1a1f' : '#f8f8fa',
        headerColor: isDark ? '#a1a1aa' : '#52525b',
        rowHoverBg: isDark ? '#24171c' : '#fff1f2',
        cellPaddingBlock: 13,
        cellPaddingInline: 16,
      },
      Popover: {
        colorBgElevated: isDark ? '#1e1e24' : '#ffffff',
      },
    },
  }
}

export const appTheme: ThemeConfig = getAppTheme('light')
