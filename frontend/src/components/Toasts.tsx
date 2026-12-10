import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { motionPresets } from './design.ts'

type Toast = { id: number; icon?: ReactNode; message: string }

const ToastContext = createContext<(message: string, icon?: ReactNode) => void>(() => {})

/** Short, non-blocking notifications in the corner of the screen. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const show = useCallback((message: string, icon?: ReactNode) => {
    const id = nextId.current++
    setToasts((current) => [...current.slice(-2), { id, message, icon }])
    setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 3000)
  }, [])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              className="toast"
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={motionPresets.pop}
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
