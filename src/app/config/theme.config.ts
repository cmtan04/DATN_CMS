import { theme, type ThemeConfig } from 'antd'

export const appTheme: ThemeConfig = {
  algorithm: theme.defaultAlgorithm,
  token: {
    colorPrimary: '#0f766e',
    colorInfo: '#0284c7',
    colorSuccess: '#16a34a',
    colorWarning: '#f59e0b',
    colorError: '#dc2626',
    colorBgBase: '#ffffff',
    colorBgLayout: '#f8fafc',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBorder: '#e2e8f0',
    colorTextBase: '#0f172a',
    colorTextSecondary: '#475569',
    borderRadius: 8,
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
  components: {
    Button: {
      controlHeight: 38,
      fontWeight: 500,
    },
    Card: {
      colorBgContainer: '#ffffff',
      colorBorderSecondary: '#e2e8f0',
      headerBg: 'transparent',
    },
    Layout: {
      bodyBg: '#f8fafc',
      headerBg: '#ffffff',
      siderBg: '#0f172a',
    },
    Menu: {
      darkItemBg: '#0f172a',
      darkSubMenuItemBg: '#0f172a',
      darkItemSelectedBg: '#0f766e',
      darkItemSelectedColor: '#ffffff',
      darkItemColor: '#94a3b8',
      darkItemHoverColor: '#ffffff',
      itemBorderRadius: 8,
    },
    Table: {
      borderColor: '#e2e8f0',
      headerBg: '#f1f5f9',
      headerColor: '#0f172a',
      rowHoverBg: '#f0fdfa',
    },
  },
}
