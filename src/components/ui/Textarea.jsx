import { forwardRef } from 'react'

/**
 * Textarea — multi-line input compatible with react-hook-form via forwardRef.
 * Supports label, helperText, error state.
 */

const BASE =
  'w-full rounded-xl border bg-[var(--color-surface)] px-3 py-2 text-sm ' +
  'text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] ' +
  'transition-colors duration-150 outline-none resize-y min-h-[96px] ' +
  'focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const Textarea = forwardRef(function Textarea(
  { label, helperText, error, id, className = '', rows = 4, ...props },
  ref
) {
  const textareaId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="text-sm font-medium text-[var(--color-text-primary)]"
        >
          {label}
        </label>
      )}

      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={
          error
            ? `${textareaId}-error`
            : helperText
            ? `${textareaId}-helper`
            : undefined
        }
        className={[
          BASE,
          error
            ? 'border-danger-500 focus:ring-danger-500 focus:border-danger-500'
            : 'border-[var(--color-border)]',
          className,
        ].join(' ')}
        {...props}
      />

      {error && (
        <p id={`${textareaId}-error`} role="alert" className="text-xs text-danger-600">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${textareaId}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      )}
    </div>
  )
})

export default Textarea
