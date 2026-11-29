import { useState } from 'react'
import { motion } from 'framer-motion'

/**
 * Tabs — animated gliding underline between tabs.
 *
 * tabs: Array<{
 *   id: string,
 *   label: string,
 *   icon?: ReactNode,
 *   badge?: number | string,
 *   content?: ReactNode,
 *   disabled?: boolean,
 * }>
 *
 * defaultTab: id of tab selected on mount (defaults to first tab)
 * onChange(id): called when tab changes
 * className: extra wrapper classes
 */
export default function Tabs({
  tabs = [],
  defaultTab,
  onChange,
  className = '',
}) {
  const [active, setActive] = useState(defaultTab ?? tabs[0]?.id)

  function select(id) {
    setActive(id)
    onChange?.(id)
  }

  const activeTab = tabs.find((t) => t.id === active)

  return (
    <div className={className}>
      {/* Tab bar */}
      <div
        role="tablist"
        className="relative flex gap-1 border-b border-[var(--color-border)] overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === active
          return (
            <button
              key={tab.id}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`tabpanel-${tab.id}`}
              onClick={() => !tab.disabled && select(tab.id)}
              disabled={tab.disabled}
              className={[
                'relative flex items-center gap-2 px-4 py-3 text-sm font-medium',
                'transition-colors duration-150 outline-none rounded-t-lg',
                'focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-inset',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                isActive
                  ? 'text-primary-600'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
              ].join(' ')}
            >
              {tab.icon && (
                <span aria-hidden="true" className="[&>svg]:h-4 [&>svg]:w-4">
                  {tab.icon}
                </span>
              )}

              {tab.label}

              {tab.badge != null && (
                <span
                  className={[
                    'inline-flex h-5 min-w-5 items-center justify-center rounded-full',
                    'px-1.5 text-[11px] font-semibold',
                    isActive
                      ? 'bg-primary-100 text-primary-700'
                      : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]',
                  ].join(' ')}
                >
                  {tab.badge}
                </span>
              )}

              {/* Animated underline — layoutId makes it glide */}
              {isActive && (
                <motion.span
                  layoutId="tab-underline"
                  className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary-600"
                  transition={{ type: 'spring', stiffness: 500, damping: 42 }}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* Panel */}
      {activeTab?.content != null && (
        <div
          role="tabpanel"
          id={`tabpanel-${active}`}
          aria-labelledby={`tab-${active}`}
          className="pt-4"
        >
          {activeTab.content}
        </div>
      )}
    </div>
  )
}
