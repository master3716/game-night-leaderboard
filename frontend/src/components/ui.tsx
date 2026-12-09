import { ChevronLeft, CircleAlert } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { gradientFor, initials, springs } from './design.ts'

export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span />
      <span />
      <span />
    </div>
  )
}

// ---- Navigation bar ---------------------------------------------------------

function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(() => window.scrollY > threshold)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [threshold])
  return scrolled
}

/**
 * A translucent bar that becomes glass once content scrolls under it. Like
 * iOS, the small centred title only appears after the large title scrolls away.
 */
export function NavBar({
  title,
  back,
  trailing,
}: {
  title?: string
  back?: { label: string; to: string }
  trailing?: ReactNode
}) {
  const scrolled = useScrolled()
  const navigate = useNavigate()
  const titleVisible = useScrolled(56)
  return (
    <header className="navbar" data-scrolled={scrolled}>
      <div className="navbar__side">
        {back && (
          <button type="button" className="back-btn" onClick={() => navigate(back.to)}>
            <ChevronLeft size={26} strokeWidth={2.4} aria-hidden="true" />
            <span>{back.label}</span>
          </button>
        )}
      </div>
      <motion.div
        className="navbar__title"
        aria-hidden="true"
        initial={false}
        animate={{ opacity: titleVisible ? 1 : 0, y: titleVisible ? 0 : 6 }}
        transition={springs.smooth}
      >
        {title}
      </motion.div>
      <div className="navbar__side navbar__side--end">{trailing}</div>
    </header>
  )
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: ReactNode }) {
  return (
    <div className="page-header">
      <h1 className="large-title">{title}</h1>
      {subtitle && <p className="subhead">{subtitle}</p>}
    </div>
  )
}

// ---- Sheets -----------------------------------------------------------------

/** A modal sheet that slides up from the bottom (or appears centred on wide screens). */
export function Sheet({
  open,
  onClose,
  title,
  leading,
  trailing,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  leading?: ReactNode
  trailing?: ReactNode
  children: ReactNode
}) {
  const titleId = useId()
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    // Focus the first field, or the sheet itself, so keyboard users land inside.
    requestAnimationFrame(() => {
      const target = sheetRef.current?.querySelector<HTMLElement>('input, [data-autofocus]') ?? sheetRef.current
      target?.focus()
    })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previouslyFocused?.focus?.()
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className="sheet-backdrop"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
          <div className="sheet-wrap" key="sheet">
            <motion.div
              ref={sheetRef}
              className="sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.6 }}
              transition={springs.smooth}
            >
              <div className="sheet__grabber" aria-hidden="true" />
              <div className="sheet__header">
                <div>{leading}</div>
                <h2 className="sheet__title" id={titleId}>
                  {title}
                </h2>
                <div style={{ justifySelf: 'end' }}>{trailing}</div>
              </div>
              {children}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

/** An action sheet asking the user to confirm a destructive action. */
export function ConfirmSheet({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  onConfirm,
  pending,
  error,
}: {
  open: boolean
  onClose: () => void
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  pending?: boolean
  error?: string
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="sheet__message">{message}</p>
      <div className="stack">
        {error && <ErrorBanner message={error} />}
        <button type="button" className="btn btn--danger btn--block" onClick={onConfirm} disabled={pending} data-autofocus>
          {pending ? 'Deleting…' : confirmLabel}
        </button>
        <button type="button" className="btn btn--plain btn--block" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}

// ---- Avatars ----------------------------------------------------------------

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.38, background: gradientFor(name) }}
    >
      {initials(name)}
    </span>
  )
}

// ---- Fields -----------------------------------------------------------------

export function TextField({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="field__input" aria-describedby={hint ? `${id}-hint` : undefined} {...input} />
      {hint && (
        <span className="field__hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  )
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  label: string
}) {
  const groupId = useId()
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.value === value && (
            <motion.span layoutId={`thumb-${groupId}`} className="segmented__thumb" transition={springs.snappy} />
          )}
          {option.label}
        </button>
      ))}
    </div>
  )
}

// ---- Feedback ---------------------------------------------------------------

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="error-banner" role="alert">
      <CircleAlert size={18} style={{ flex: 'none', marginTop: 1 }} aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode
  title: string
  message: string
  action?: ReactNode
}) {
  return (
    <motion.div
      className="empty glass"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={springs.smooth}
    >
      <div className="empty__icon" aria-hidden="true">
        {icon}
      </div>
      <h2 className="empty__title">{title}</h2>
      <p className="empty__message">{message}</p>
      {action}
    </motion.div>
  )
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="center" role="status">
      <div className="spinner" aria-hidden="true" />
      <span className="visually-hidden">{label}</span>
    </div>
  )
}
