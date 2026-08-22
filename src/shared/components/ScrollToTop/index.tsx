import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import './styles.scss'

interface ScrollToTopProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  watch?: any
}

export const ScrollToTop = ({ watch }: ScrollToTopProps): React.ReactNode => {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }, [pathname, watch])

  return null
}
