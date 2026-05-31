import { Space, Typography } from 'antd'
import type { ReactNode } from 'react'
import './PageHeader.scss'

interface PageHeaderProps {
  title: string
  description: string
  extra?: ReactNode
}

export function PageHeader({ title, description, extra }: PageHeaderProps) {
  return (
    <div className="page-header">
      <Space direction="vertical" size={2}>
        <Typography.Title level={2}>{title}</Typography.Title>
        <Typography.Text type="secondary">{description}</Typography.Text>
      </Space>
      {extra}
    </div>
  )
}
