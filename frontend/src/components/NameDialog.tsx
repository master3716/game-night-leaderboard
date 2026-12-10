import { useId, useState, type FormEvent } from 'react'
import { Dialog, ErrorBanner, TextField } from './ui.tsx'

/** A dialog with one text field, used to create or rename things. */
export function NameDialog({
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
  const formId = useId()
  const [value, setValue] = useState(initialValue)

  // Start from initialValue each time the dialog opens.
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
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={formId} className="btn btn--primary" disabled={!trimmed || unchanged || pending}>
            {pending ? 'Saving…' : submitLabel}
          </button>
        </>
      }
    >
      <form id={formId} className="stack" onSubmit={submit}>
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
    </Dialog>
  )
}
