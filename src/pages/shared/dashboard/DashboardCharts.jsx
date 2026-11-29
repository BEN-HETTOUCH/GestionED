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
  const strokeColor = '#4f46e5'
  const gridColor = dark ? '#16203a' : '#f8fafd'
  const textColor = dark ? '#64748b' : '#94a3b8'

  return (
    <Card className="p-6 flex flex-col justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_12px_-4px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
      <div className="mb-4">
        <h3 className="font-heading font-extrabold text-[15px] text-slate-900 dark:text-white tracking-tight">
          Activité sur les 30 derniers jours
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Téléversements et révisions enregistrées
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 12, left: -25, bottom: 0 }}>
            <defs>
              <linearGradient id="activityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.4} />
                <stop offset="60%" stopColor="#818cf8" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="date" stroke={textColor} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={textColor} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} ticks={[0, 6, 12, 18, 24]} domain={[0, 24]} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="natural"
              dataKey="activites"
              name="Actions"
              stroke={strokeColor}
              strokeWidth={3}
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
    'Validé': '#00966d',     // bold emerald
    'En attente': '#d97706', // rich amber / orange
    'Brouillon': '#64748b',  // slate grey
    'Refusé': '#e11d48',     // bright crimson
    'Archivé': '#334155',    // dark slate
  }

  const total = data.reduce((acc, cur) => acc + cur.value, 0)

  return (
    <Card className="p-6 flex flex-col justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_12px_-4px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
      <div className="mb-2">
        <h3 className="font-heading font-extrabold text-[15px] text-slate-900 dark:text-white tracking-tight">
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
              cy="45%"
              innerRadius={58}
              outerRadius={84}
              paddingAngle={3}
              dataKey="value"
              stroke="transparent"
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
              iconSize={8}
              formatter={(value) => (
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 ml-1 mr-2">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
        {/* Center label */}
        <div className="absolute top-[42%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
          <span className="text-2xl font-black text-slate-900 dark:text-white block leading-none">
            {total}
          </span>
          <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 mt-1 block">Total</span>
        </div>
      </div>
    </Card>
  )
}

export function DepartmentBarChart({ data = [] }) {
  const { dark } = useTheme()
  const gridColor = dark ? '#16203a' : '#f8fafd'
  const textColor = dark ? '#64748b' : '#94a3b8'

  return (
    <Card className="p-6 flex flex-col justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_12px_-4px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
      <div className="mb-4">
        <h3 className="font-heading font-extrabold text-[15px] text-slate-900 dark:text-white tracking-tight">
          Documents par département
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Distribution des fichiers dans l'entreprise (Super Admin)
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 12, right: 12, left: -25, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis dataKey="name" stroke={textColor} fontSize={11} tickLine={false} axisLine={false} />
            <YAxis stroke={textColor} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} ticks={[0, 4, 8, 12, 16]} domain={[0, 16]} />
            <Tooltip content={<CustomTooltip />} />
            <Bar
              dataKey="documents"
              name="Documents"
              fill="#4343e8"
              radius={[10, 10, 0, 0]}
              maxBarSize={46}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  )
}
