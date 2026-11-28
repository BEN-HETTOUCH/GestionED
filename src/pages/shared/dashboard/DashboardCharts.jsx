import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts'
import Card from '@/components/ui/Card'
import { useTheme } from '@/context/ThemeContext'

// Custom tooltip styled for modern SaaS design system
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-2.5 shadow-xl text-xs">
        {label && <p className="font-semibold text-slate-900 dark:text-white mb-1">{label}</p>}
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2 py-0.5">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
            <span className="text-slate-500 dark:text-slate-400">{entry.name}:</span>
            <span className="font-bold text-slate-900 dark:text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

export function ActivityAreaChart({ data = [] }) {
  const { dark } = useTheme()
  const strokeColor = dark ? '#818cf8' : '#4f46e5'
  const gridColor = dark ? '#1e293b' : '#f1f5f9'
  const textColor = dark ? '#94a3b8' : '#64748b'

  return (
    <Card className="p-5 flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
          Activité sur les 30 derniers jours
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Téléversements et révisions enregistrées
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.4} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="date" stroke={textColor} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={textColor} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="activites"
              name="Actions"
              stroke={strokeColor}
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#activityGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

export function StatusDonutChart({ data = [] }) {
  const STATUS_COLORS_MAP = {
    'Validé': '#10b981',     // emerald
    'En attente': '#f59e0b', // amber
    'Brouillon': '#94a3b8',  // slate
    'Refusé': '#f43f5e',     // rose
    'Archivé': '#64748b',    // slate darker
  }

  const total = data.reduce((acc, cur) => acc + cur.value, 0)

  return (
    <Card className="p-5 flex flex-col justify-between">
      <div className="mb-2">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
          Répartition par statut
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Proportion globale des documents
        </p>
      </div>

      <div className="relative h-64 w-full flex items-center justify-center">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={STATUS_COLORS_MAP[entry.name] || '#6366f1'}
                  stroke="transparent"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              verticalAlign="bottom"
              height={36}
              iconType="circle"
              formatter={(value) => (
                <span className="text-xs text-slate-600 dark:text-slate-400">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center label */}
        <div className="absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
          <span className="text-xl font-extrabold text-slate-900 dark:text-white block leading-none">
            {total}
          </span>
          <span className="text-[10px] uppercase font-semibold text-slate-400">Total</span>
        </div>
      </div>
    </Card>
  )
}

export function DepartmentBarChart({ data = [] }) {
  const { dark } = useTheme()
  const gridColor = dark ? '#1e293b' : '#f1f5f9'
  const textColor = dark ? '#94a3b8' : '#64748b'

  return (
    <Card className="p-5 flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
          Documents par département
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Distribution des fichiers dans l'entreprise (Super Admin)
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="name" stroke={textColor} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={textColor} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="documents"
              name="Documents"
              fill={dark ? '#6366f1' : '#4f46e5'}
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
