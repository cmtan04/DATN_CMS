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
          colorBgContainer: '#18181b',
          colorBgElevated: '#27272a',
          colorBorder: '#27272a',
          colorBorderSecondary: '#27272a',
          colorTextBase: '#fafafa',
          colorTextSecondary: '#a1a1aa',
          borderRadius: 8,
          fontFamily,
        }
      : {
          colorPrimary: '#e11d48',
          colorInfo: '#0ea5e9',
          colorSuccess: '#10b981',
          colorWarning: '#f59e0b',
          colorError: '#dc2626',
          colorBgBase: '#ffffff',
          colorBgLayout: '#fafafa',
          colorBgContainer: '#ffffff',
          colorBgElevated: '#ffffff',
          colorBorder: '#e4e4e7',
          colorBorderSecondary: '#e4e4e7',
          colorTextBase: '#09090b',
          colorTextSecondary: '#52525b',
          borderRadius: 8,
          fontFamily,
        },
    components: {
      Button: {
        controlHeight: 38,
        fontWeight: 500,
      },
      Card: {
        colorBgContainer: isDark ? '#18181b' : '#ffffff',
        colorBorderSecondary: isDark ? '#27272a' : '#e4e4e7',
        headerBg: 'transparent',
      },
      Layout: {
        bodyBg: isDark ? '#09090b' : '#fafafa',
        headerBg: isDark ? '#18181b' : '#ffffff',
        siderBg: isDark ? '#111113' : '#ffffff',
      },
      Menu: {
        itemBorderRadius: 8,
        itemBg: 'transparent',
        subMenuItemBg: 'transparent',
        itemColor: isDark ? '#a1a1aa' : '#52525b',
        itemHoverBg: isDark ? '#1f1f23' : '#f4f4f5',
        itemHoverColor: isDark ? '#fafafa' : '#09090b',
        itemSelectedBg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#fff1f2',
        itemSelectedColor: isDark ? '#fb7185' : '#e11d48',
      },
      Table: {
        borderColor: isDark ? '#27272a' : '#e4e4e7',
        headerBg: isDark ? '#1f1f23' : '#f4f4f5',
        headerColor: isDark ? '#fafafa' : '#09090b',
        rowHoverBg: isDark ? 'rgba(244, 63, 94, 0.08)' : '#fff1f2',
      },
      Popover: {
        colorBgElevated: isDark ? '#18181b' : '#ffffff',
      },
    },
  }
}

export const appTheme: ThemeConfig = getAppTheme('light')
