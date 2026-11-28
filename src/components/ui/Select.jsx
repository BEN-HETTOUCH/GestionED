import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Select — native <select> styled to the design system.
 * Compatible with react-hook-form via forwardRef.
 * Supports label, helperText, error, placeholder option.
 */

const BASE =
  'w-full appearance-none rounded-xl border bg-[var(--color-surface)] pl-3 pr-9 py-2 ' +
  'text-sm text-[var(--color-text-primary)] ' +
  'transition-colors duration-150 outline-none cursor-pointer ' +
  'focus:ring-2 focus:ring-primary-500 focus:border-primary-500 ' +
  'disabled:cursor-not-allowed disabled:opacity-50'

const Select = forwardRef(function Select(
  {
    label,
    helperText,
    error,
    id,
    placeholder,
    children,
    className = '',
    ...props
  },
  ref
) {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined)

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="text-sm font-medium text-[var(--color-text-primary)]"
        >
          {label}
        </label>
      )}

      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={!!error}
          aria-describedby={
            error
              ? `${selectId}-error`
              : helperText
              ? `${selectId}-helper`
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
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {children}
        </select>

        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-3 text-[var(--color-text-muted)]"
          aria-hidden="true"
        />
      </div>

      {error && (
        <p id={`${selectId}-error`} role="alert" className="text-xs text-danger-600">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${selectId}-helper`} className="text-xs text-[var(--color-text-muted)]">
          {helperText}
        </p>
      )}
    </div>
  )
})

export default Select
