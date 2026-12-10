import { ChevronRight, CircleAlert, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Fragment, useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthContext.tsx'
import { colorFor, initials, motionPresets } from './design.ts'

// ---- App header -------------------------------------------------------------

export type Crumb = { label: string; to?: string }

/** The bar across the top of every signed-in page: logo, breadcrumbs, account. */
export function TopBar({ crumbs = [] }: { crumbs?: Crumb[] }) {
  const { player } = useAuth()
  return (
    <header className="topbar">
      <div className="topbar__inner">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width={24} height={24} />
          <span>Game Night</span>
        </Link>
        {crumbs.length > 0 && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              {crumbs.map((crumb, i) => (
                <Fragment key={`${i}-${crumb.label}`}>
                  <li aria-hidden="true" className="crumbs__sep">
                    <ChevronRight size={14} />
                  </li>
                  <li>
                    {crumb.to && i < crumbs.length - 1 ? (
                      <Link to={crumb.to}>{crumb.label}</Link>
                    ) : (
                      <span aria-current={i === crumbs.length - 1 ? 'page' : undefined}>{crumb.label}</span>
                    )}
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>
        )}
        <div className="topbar__spacer" />
        {player && (
          <Link to="/profile" className="account" aria-label="Your profile">
            <span className="account__name">{player.name}</span>
            <Avatar name={player.name} size={30} />
          </Link>
        )}
      </div>
    </header>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div className="page-header__text">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </div>
  )
}

// ---- Dialogs ----------------------------------------------------------------

/** A centred modal dialog with an optional footer for its buttons. */
export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    // Focus the first field, or the dialog itself, so keyboard users land inside.
    requestAnimationFrame(() => {
      const target = dialogRef.current?.querySelector<HTMLElement>('input, [data-autofocus]') ?? dialogRef.current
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
            key="overlay"
            className="overlay"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={motionPresets.fade}
          />
          <div className="dialog-wrap" key="dialog">
            <motion.div
              ref={dialogRef}
              className="dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              tabIndex={-1}
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={motionPresets.pop}
            >
              <div className="dialog__header">
                <h2 className="dialog__title" id={titleId}>
                  {title}
                </h2>
                <button type="button" className="icon-btn icon-btn--sm" onClick={onClose} aria-label="Close">
                  <X size={18} />
                </button>
              </div>
              {description && <p className="dialog__description">{description}</p>}
              {children && <div className="dialog__body">{children}</div>}
              {footer && <div className="dialog__footer">{footer}</div>}
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

/** Asks the user to confirm a destructive action. */
export function ConfirmDialog({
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
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={message}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn--danger" onClick={onConfirm} disabled={pending} data-autofocus>
            {pending ? 'Deleting…' : confirmLabel}
          </button>
        </>
      }
    >
      {error && <ErrorBanner message={error} />}
    </Dialog>
  )
}

// ---- Avatars ----------------------------------------------------------------

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  return (
    <span
      className="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: size * 0.4, background: colorFor(name) }}
    >
      {initials(name)}
    </span>
  )
}

// ---- Fields -----------------------------------------------------------------

export function TextField({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="input"
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        {...input}
      />
      {note && (
        <span className={error ? 'field__note field__note--error' : 'field__note'} id={`${id}-note`}>
          {note}
        </span>
      )}
    </div>
  )
}

/** Underlined tabs for switching between a few views. */
export function Tabs<T extends string>({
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
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

// ---- Feedback ---------------------------------------------------------------

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="alert" role="alert">
      <CircleAlert size={16} style={{ flex: 'none', marginTop: 2 }} aria-hidden="true" />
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
    <div className="empty">
      <div className="empty__icon" aria-hidden="true">
        {icon}
      </div>
      <h2 className="empty__title">{title}</h2>
      <p className="empty__message">{message}</p>
      {action}
    </div>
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
