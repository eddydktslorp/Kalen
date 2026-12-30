import { useEffect, type ReactNode } from 'react'
import '@/styles/studio.css'

export const STUDIO_THEME = {
  name: 'Kalen Studio',
  tokensFile: 'studio.css',
  radius: { sm: '14px', md: '20px', lg: '28px' },
  spacing: { 1: '4px', 2: '8px', 3: '14px', 4: '22px' },
} as const

export function StudioProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.setAttribute('data-studio', 'kalen')
    return () => document.documentElement.removeAttribute('data-studio')
  }, [])
  return <>{children}</>
}
