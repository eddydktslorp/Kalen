import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface Toast { id: string; message: string; type?: 'success' | 'error' | 'info' }

const TOAST_DURATION_MS = 2800

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const dismiss = useCallback((id: string) => {
    setToasts(t => t.filter(x => x.id !== id))
    const timer = timers.current.get(id)
    if (timer) { clearTimeout(timer); timers.current.delete(id) }
  }, [])

  const show = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2))
    setToasts(t => [...t.slice(-3), { id, message, type }])
    const timer = setTimeout(() => dismiss(id), TOAST_DURATION_MS)
    timers.current.set(id, timer)
  }, [dismiss])

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  // Memoizamos el contenedor para que su identidad sea estable entre renders
  // de App; si no, React lo remonta en cada render y se pierden las animaciones
  // de salida de los toasts.
  const ToastContainer = useMemo(() => function ToastContainer() {
    return (
      <div className="fixed bottom-[calc(var(--bottom-nav-space)+0.75rem)] left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 pointer-events-none w-[calc(100%-2rem)] max-w-sm md:bottom-auto md:top-5 md:left-auto md:right-6 md:translate-x-0 md:w-auto md:min-w-[20rem]"
        role="status" aria-live="polite">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id} initial={{ opacity: 0, y: -12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.95 }} transition={{ duration: 0.2 }}
              className="rounded-xl px-4 py-3 font-grotesk text-sm font-bold text-center border-[3px] shadow-[4px_4px_0_var(--text-primary)]"
              style={{
                borderColor: 'var(--text-primary)',
                background: t.type === 'error' ? 'var(--event-red)' : t.type === 'success' ? 'var(--event-green)' : 'var(--accent)',
                color: 'var(--ink)',
              }}>
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    )
  }, [toasts])

  return { show, ToastContainer }
}
