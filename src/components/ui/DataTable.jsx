import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsUpDown } from 'lucide-react'
import { motion } from 'framer-motion'
import Skeleton from './Skeleton'
import EmptyState from './EmptyState'

/**
 * DataTable — full-featured table with sorting, pagination, row selection, and loading skeletons.
 *
 * columns: Array<{
 *   key: string,
 *   header: string,
 *   sortable?: boolean,
 *   render?: (value, row) => ReactNode,
 *   width?: string,         // Tailwind width class
 *   skeletonWidth?: string, // skeleton width, defaults to 'w-full'
 * }>
 *
 * data:              row array
 * isLoading:         show skeleton rows
 * pageSize:          rows per page (default 10)
 * emptyState:        props forwarded to <EmptyState>
 * selectable:        enable row checkboxes
 * selectedIds:       controlled selection array (uses keyExtractor result)
 * onSelectionChange: (ids) => void
 * onRowClick:        (row) => void
 * keyExtractor:      (row) => string | number — defaults to row.id
 */

const MotionTr = motion.create('tr')

export default function DataTable({
  columns = [],
  data = [],
  isLoading = false,
  pageSize = 10,
  emptyState = { title: 'Aucune donnée', description: "Rien à afficher pour l'instant." },
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onRowClick,
  keyExtractor = (row) => row.id,
}) {
  const [sort, setSort] = useState({ key: null, dir: 'asc' })
  const [page, setPage] = useState(1)

  /* ── Sorted data ───────────────────────────────────── */
  const sorted = useMemo(() => {
    if (!sort.key) return data
    return [...data].sort((a, b) => {
      const av = a[sort.key]; const bv = b[sort.key]
      const cmp = av < bv ? -1 : av > bv ? 1 : 0
      return sort.dir === 'asc' ? cmp : -cmp
    })
  }, [data, sort])

  /* ── Pagination ────────────────────────────────────── */
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const safePage   = Math.min(page, totalPages)
  const pageData   = sorted.slice((safePage - 1) * pageSize, safePage * pageSize)

  function handleSort(key) {
    setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }))
    setPage(1)
  }

  /* ── Selection helpers ─────────────────────────────── */
  const pageIds    = pageData.map(keyExtractor)
  const allPicked  = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))

  function toggleAll() {
    if (!onSelectionChange) return
    if (allPicked) onSelectionChange(selectedIds.filter((id) => !pageIds.includes(id)))
    else           onSelectionChange([...new Set([...selectedIds, ...pageIds])])
  }

  function toggleRow(id) {
    if (!onSelectionChange) return
    if (selectedIds.includes(id)) onSelectionChange(selectedIds.filter((i) => i !== id))
    else                          onSelectionChange([...selectedIds, id])
  }

  const SKELETON_N = Math.min(pageSize, 5)

  /* ── Pagination page numbers ───────────────────────── */
  const pageNums = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1
  )

  return (
    <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      {/* ── Mobile Stacked Cards (Visible on mobile screens < 640px) ── */}
      <div className="block sm:hidden divide-y divide-[var(--color-border-subtle)]">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 space-y-2.5">
              <Skeleton height="h-4" width="w-2/3" />
              <Skeleton height="h-3" width="w-1/2" />
              <Skeleton height="h-3" width="w-1/3" />
            </div>
          ))
        ) : pageData.length === 0 ? (
          <div className="p-6">
            <EmptyState {...emptyState} />
          </div>
        ) : (
          pageData.map((row, i) => {
            const id = keyExtractor(row)
            const isSelected = selectedIds.includes(id)
            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03, duration: 0.18 }}
                onClick={() => onRowClick?.(row)}
                className={`p-4 space-y-2 transition-colors ${
                  onRowClick ? 'cursor-pointer active:bg-[var(--color-surface-secondary)]' : ''
                } ${isSelected ? 'bg-primary-50 dark:bg-primary-950/30' : ''}`}
              >
                {selectable && (
                  <div
                    className="flex items-center gap-2 pb-1"
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleRow(id)
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleRow(id)}
                      className="h-4 w-4 rounded border-[var(--color-border)] accent-primary-600 cursor-pointer"
                    />
                    <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">Sélectionner</span>
                  </div>
                )}
                {columns.map((col) => (
                  <div key={col.key} className="flex items-start justify-between gap-3 text-xs">
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wide shrink-0">
                      {col.header}
                    </span>
                    <div className="text-right text-[var(--color-text-primary)] min-w-0">
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </div>
                  </div>
                ))}
              </motion.div>
            )
          })
        )}
      </div>

      {/* ── Desktop & Tablet Table (Hidden on small mobile < 640px) ── */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-sm" role="grid">
          {/* ── Head ── */}
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]">
              {selectable && (
                <th className="w-10 pl-4 py-3">
                  <input
                    type="checkbox"
                    checked={allPicked}
                    onChange={toggleAll}
                    aria-label="Sélectionner tout"
                    className="h-4 w-4 rounded border-[var(--color-border)] accent-primary-600 cursor-pointer"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  aria-sort={sort.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={[
                    'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide',
                    'text-[var(--color-text-secondary)]',
                    col.sortable
                      ? 'cursor-pointer select-none hover:text-[var(--color-text-primary)] transition-colors'
                      : '',
                    col.width ?? '',
                  ].join(' ')}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.header}
                    {col.sortable && (
                      <span className="text-[var(--color-text-muted)]">
                        {sort.key === col.key
                          ? sort.dir === 'asc' ? <ChevronUp size={13} /> : <ChevronDown size={13} />
                          : <ChevronsUpDown size={13} />}
                      </span>
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          {/* ── Body ── */}
          <tbody>
            {isLoading ? (
              Array.from({ length: SKELETON_N }).map((_, i) => (
                <tr key={i} className="border-b border-[var(--color-border-subtle)]">
                  {selectable && <td className="pl-4 py-3 w-10"><Skeleton height="h-4" width="w-4" rounded="rounded" /></td>}
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      <Skeleton height="h-4" width={col.skeletonWidth ?? 'w-full'} />
                    </td>
                  ))}
                </tr>
              ))
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)}>
                  <EmptyState {...emptyState} />
                </td>
              </tr>
            ) : (
              pageData.map((row, i) => {
                const id         = keyExtractor(row)
                const isSelected = selectedIds.includes(id)
                return (
                  <MotionTr
                    key={id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, duration: 0.18 }}
                    onClick={() => onRowClick?.(row)}
                    className={[
                      'border-b border-[var(--color-border-subtle)] transition-colors',
                      onRowClick ? 'cursor-pointer' : '',
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/30'
                        : 'hover:bg-[var(--color-surface-secondary)]',
                    ].join(' ')}
                  >
                    {selectable && (
                      <td
                        className="pl-4 py-3 w-10"
                        onClick={(e) => { e.stopPropagation(); toggleRow(id) }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(id)}
                          aria-label={`Sélectionner la ligne ${i + 1}`}
                          className="h-4 w-4 rounded border-[var(--color-border)] accent-primary-600 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-[var(--color-text-primary)]">
                        {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                      </td>
                    ))}
                  </MotionTr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ── */}
      {!isLoading && sorted.length > pageSize && (
        <div className="flex items-center justify-between border-t border-[var(--color-border)] px-4 py-3">
          <p className="text-xs text-[var(--color-text-muted)]">
            {sorted.length} résultat{sorted.length > 1 ? 's' : ''} — page {safePage}/{totalPages}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              aria-label="Page précédente"
              className="rounded-lg p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={16} />
            </button>

            {pageNums.map((p, idx, arr) => (
              <Fragment key={p}>
                {idx > 0 && arr[idx - 1] !== p - 1 && (
                  <span className="px-1 text-xs text-[var(--color-text-muted)]">…</span>
                )}
                <button
                  onClick={() => setPage(p)}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={[
                    'h-8 w-8 rounded-lg text-xs font-medium transition-colors',
                    p === safePage
                      ? 'gradient-primary text-white shadow-sm'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)]',
                  ].join(' ')}
                >
                  {p}
                </button>
              </Fragment>
            ))}

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              aria-label="Page suivante"
              className="rounded-lg p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
