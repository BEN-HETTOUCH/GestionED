import { forwardRef } from 'react'

/**
 * Checkbox — styled checkbox compatible with react-hook-form via forwardRef.
 * Supports label, helperText, error state.
 */

const Checkbox = forwardRef(function Checkbox(
  { label, helperText, error, id, className = '', ...props },
  ref
) {
  const checkId = id || (label ? `chk-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined)

  return (
    <div className="flex flex-col gap-1">
      <label
        htmlFor={checkId}
        className="inline-flex items-start gap-3 cursor-pointer group"
      >
        <input
          ref={ref}
          id={checkId}
          type="checkbox"
          aria-invalid={!!error}
          aria-describedby={
            error
              ? `${checkId}-error`
              : helperText
              ? `${checkId}-helper`
              : undefined
          }
          className={[
            // Hide default, style custom
            'mt-0.5 h-4 w-4 shrink-0 appearance-none rounded border ',
            'bg-[var(--color-surface)] transition-colors duration-150 cursor-pointer ',
            'checked:bg-primary-600 checked:border-primary-600 ',
            'focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 ',
            'focus-visible:ring-offset-[var(--color-surface)] outline-none ',
            'disabled:cursor-not-allowed disabled:opacity-50 ',
            // Checkmark via background SVG
            "checked:bg-[url(\"data:image/svg+xml,%3Csvg viewBox='0 0 16 16' fill='white' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M12.207 4.793a1 1 0 0 1 0 1.414l-5 5a1 1 0 0 1-1.414 0l-2-2a1 1 0 0 1 1.414-1.414L6.5 9.086l4.293-4.293a1 1 0 0 1 1.414 0z'/%3E%3C/svg%3E\")] ",
            'checked:bg-no-repeat checked:bg-center checked:bg-contain ',
            error ? 'border-danger-500' : 'border-[var(--color-border)]',
            className,
          ].join(' ')}
          {...props}
        />
        {label && (
          <span className="text-sm text-[var(--color-text-primary)] leading-5 group-hover:text-[var(--color-text-primary)]">
            {label}
          </span>
        )}
      </label>

      {error && (
        <p id={`${checkId}-error`} role="alert" className="text-xs text-danger-600 pl-7">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={`${checkId}-helper`} className="text-xs text-[var(--color-text-muted)] pl-7">
          {helperText}
        </p>
      )}
    </div>
  )
})

export default Checkbox
