import React from 'react'
import ReactDOM from 'react-dom/client'
import { ThemeProvider } from '@/store/ThemeContext'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { StudioProvider } from '@/lib/StudioProvider'
import App from './App'
import './index.css'

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <StudioProvider>
          <App />
        </StudioProvider>
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>,
)
