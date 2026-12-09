import { useState, type FormEvent } from 'react'
import { ErrorBanner, Sheet, TextField } from './ui.tsx'

/** A sheet with one text field, used to create or rename things. */
export function NameSheet({
  open,
  onClose,
  title,
  label,
  placeholder,
  initialValue = '',
  submitLabel,
  maxLength = 100,
  pending,
  error,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  title: string
  label: string
  placeholder?: string
  initialValue?: string
  submitLabel: string
  maxLength?: number
  pending?: boolean
  error?: string
  onSubmit: (value: string) => void
}) {
  const [value, setValue] = useState(initialValue)

  // Start from initialValue each time the sheet opens.
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setValue(initialValue)
  }

  const trimmed = value.trim()
  const unchanged = trimmed === initialValue.trim()

  function submit(e: FormEvent) {
    e.preventDefault()
    if (trimmed && !unchanged) onSubmit(trimmed)
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      leading={
        <button type="button" className="btn btn--plain" onClick={onClose}>
          Cancel
        </button>
      }
      trailing={
        <button type="submit" form="name-sheet-form" className="btn btn--plain" disabled={!trimmed || unchanged || pending}>
          {pending ? 'Saving…' : submitLabel}
        </button>
      }
    >
      <form id="name-sheet-form" className="stack" onSubmit={submit}>
        <TextField
          label={label}
          placeholder={placeholder}
          maxLength={maxLength}
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {error && <ErrorBanner message={error} />}
      </form>
    </Sheet>
  )
}
