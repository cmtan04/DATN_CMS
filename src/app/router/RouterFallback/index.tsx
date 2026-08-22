import { Spin } from 'antd'
import './styles.scss'

export function RouterFallback() {
  return (
    <div className="router-fallback">
      <Spin size="large" />
    </div>
  )
}
