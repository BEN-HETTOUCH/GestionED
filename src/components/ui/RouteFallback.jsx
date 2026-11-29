import Skeleton from '@/components/ui/Skeleton'

export default function RouteFallback() {
  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-200">
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton height="h-7" width="w-48 sm:w-64" rounded="rounded-xl" />
          <Skeleton height="h-4" width="w-72 sm:w-96" rounded="rounded-lg" />
        </div>
        <Skeleton height="h-9" width="w-32" rounded="rounded-xl" />
      </div>

      {/* Content skeleton blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} height="h-28" rounded="rounded-2xl" />
        ))}
      </div>

      {/* Main panel skeleton */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 p-6 space-y-4 bg-white dark:bg-slate-900">
        <Skeleton height="h-10" width="w-full" rounded="rounded-xl" />
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height="h-14" rounded="rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
