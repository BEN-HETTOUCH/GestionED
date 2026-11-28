import { forwardRef } from 'react'

/**
 * Input — text field compatible with react-hook-form via forwardRef.
 * Supports label, helperText, error state, left/right icon slots.
 */

const BASE_INPUT =
  'w-full rounded-xl border bg-[var(--color-surface)] px-3 py-2 text-sm ' +
  'text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] ' +
  'transition-colors duration-150 outline-none ' +
  'focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const BORDER_NORMAL = 'border-[var(--color-border)]'
const BORDER_ERROR  = 'border-danger-500 focus:ring-danger-500 focus:border-danger-500'

const Input = forwardRef(function Input(
  {
    label,
    helperText,
    error,
    iconLeft,
    iconRight,
    id,
    className = '',
    type = 'text',
    ...props
  },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--color-text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        {iconLeft && (
          <span className="pointer-events-none absolute left-3 text-[var(--color-text-muted)]">
            {iconLeft}
          </span>
        )}

        <input
          ref={ref}
          id={inputId}
          type={type}
          aria-invalid={!!error}
          aria-describedby={
            error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined
          }
          className={[
            BASE_INPUT,
            error ? BORDER_ERROR : BORDER_NORMAL,
            iconLeft  ? 'pl-9'  : '',
            iconRight ? 'pr-9'  : '',
            className,
          ].join(' ')}
          {...props}
        />

        {iconRight && (
          <span className="pointer-events-none absolute right-3 text-[var(--color-text-muted)]">
            {iconRight}
          </span>
        )}
      </div>

      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-danger-600">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${inputId}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      )}
    </div>
  )
})

export default Input
