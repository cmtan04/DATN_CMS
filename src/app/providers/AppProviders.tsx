import { QueryClientProvider } from '@tanstack/react-query'
import { App as AntdApp, ConfigProvider } from 'antd'
import type { ReactNode } from 'react'
import { AuthProvider } from '../../modules/auth/providers/AuthProvider'
import { queryClient } from './queryClient'
import { appTheme } from './theme'

interface AppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ConfigProvider theme={appTheme}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AntdApp>{children}</AntdApp>
        </AuthProvider>
      </QueryClientProvider>
    </ConfigProvider>
  )
}
