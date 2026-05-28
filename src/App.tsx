import { App as AntdApp, ConfigProvider, theme } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom'
import { CmsLayout } from './components/CmsLayout'
import { AuthProvider } from './hooks/AuthProvider'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { ManagementPage } from './pages/ManagementPage'
import { UnauthorizedPage } from './pages/UnauthorizedPage'

const queryClient = new QueryClient()

function App() {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#4f8cff',
          colorInfo: '#4f8cff',
          colorSuccess: '#20c997',
          colorWarning: '#f59f00',
          colorError: '#ff6b6b',
          colorBgBase: '#070b14',
          colorBgContainer: '#101827',
          colorBgElevated: '#151f32',
          colorBorder: '#23314b',
          colorTextBase: '#edf3ff',
          colorTextSecondary: '#91a1ba',
          borderRadius: 8,
          fontFamily:
            'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
        components: {
          Button: {
            controlHeight: 38,
            primaryShadow: '0 10px 28px rgba(79, 140, 255, 0.28)',
          },
          Card: {
            colorBgContainer: '#101827',
            colorBorderSecondary: '#22304a',
            headerBg: 'transparent',
          },
          Input: {
            colorBgContainer: '#0c1423',
            colorBorder: '#253654',
          },
          Layout: {
            bodyBg: '#070b14',
            headerBg: '#0b1220',
            siderBg: '#080d18',
          },
          Menu: {
            darkItemBg: '#080d18',
            darkSubMenuItemBg: '#080d18',
            darkItemSelectedBg: '#16284a',
            darkItemSelectedColor: '#f8fbff',
            itemBorderRadius: 8,
          },
          Select: {
            colorBgContainer: '#0c1423',
            colorBorder: '#253654',
          },
          Table: {
            borderColor: '#22304a',
            headerBg: '#0d1627',
            rowHoverBg: '#111d31',
          },
        },
      }}
    >
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AntdApp>
            <Router>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="/admin" element={<CmsLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path=":section" element={<ManagementPage />} />
                </Route>
                <Route path="/host" element={<CmsLayout />}>
                  <Route index element={<Navigate to="dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path=":section" element={<ManagementPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
              </Routes>
            </Router>
          </AntdApp>
        </AuthProvider>
      </QueryClientProvider>
    </ConfigProvider>
  )
}

export default App
