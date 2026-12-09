import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { springs } from './design.ts'

type Toast = { id: number; icon?: ReactNode; message: string }

const ToastContext = createContext<(message: string, icon?: ReactNode) => void>(() => {})

/** Short, non-blocking announcements, like iOS's HUD banners. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const show = useCallback((message: string, icon?: ReactNode) => {
    const id = nextId.current++
    setToasts((current) => [...current.slice(-2), { id, message, icon }])
    setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 2600)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className="toast glass"
              layout
              initial={{ opacity: 0, y: 24, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={springs.bouncy}
            >
              {toast.icon}
              {toast.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext>
  )
}

// eslint-disable-next-line react/only-export-components
export function useToast() {
  return useContext(ToastContext)
}
