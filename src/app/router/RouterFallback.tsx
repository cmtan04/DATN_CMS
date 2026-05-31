import { Spin } from 'antd'
import './RouterFallback.scss'

export function RouterFallback() {
  return (
    <div className="router-fallback">
      <Spin size="large" />
    </div>
  )
}
