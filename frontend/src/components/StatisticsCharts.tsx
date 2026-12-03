import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { BarChart3 } from 'lucide-react'
import type { StatsResponse } from '../types/waste'
import { getCategoryMeta, getStatusColor } from '../utils/wasteMeta'
import { EmptyState } from './EmptyState'

interface StatisticsChartsProps {
  stats: StatsResponse
}

const tooltipStyle = {
  backgroundColor: '#0e1613',
  border: '1px solid rgba(57, 143, 107, 0.45)',
  borderRadius: '12px',
  color: '#edf2ee',
  fontSize: '12px',
}

export function StatisticsCharts({ stats }: StatisticsChartsProps) {
  if (stats.total_predictions === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No analytics data yet"
        description="Classify waste items from the Dashboard to see category breakdowns, recycling status distribution, and daily activity."
      />
    )
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Waste category distribution */}
      <section className="glass-panel p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#edf2ee]">
            Predicted Waste Categories
          </h3>
          <p className="text-xs text-emerald-200/60">
            Distribution across the 9 trained MobileNetV3-Large classes
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stats.category_distribution}
              margin={{ top: 8, right: 12, left: -16, bottom: 28 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(57, 143, 107, 0.16)" />
              <XAxis
                dataKey="category"
                tick={{ fill: '#b8ccc0', fontSize: 11 }}
                angle={-25}
                textAnchor="end"
                interval={0}
                height={56}
              />
              <YAxis allowDecimals={false} tick={{ fill: '#b8ccc0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(163,230,53,0.06)' }} />
              <Bar dataKey="count" name="Predictions" radius={[6, 6, 0, 0]}>
                {stats.category_distribution.map((entry) => (
                  <Cell
                    key={entry.category}
                    fill={getCategoryMeta(entry.category).accentColor}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Recycling status distribution */}
      <section className="glass-panel p-5 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#edf2ee]">
            Recycling Status Breakdown
          </h3>
          <p className="text-xs text-emerald-200/60">
            Mapped via configurable post-inference disposal rules
          </p>
        </div>

        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.status_distribution}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={54}
                  outerRadius={86}
                  paddingAngle={3}
                >
                  {stats.status_distribution.map((entry) => (
                    <Cell key={entry.status} fill={getStatusColor(entry.status)} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="space-y-2.5">
            {stats.status_distribution.map((entry) => {
              const pct =
                stats.total_predictions > 0
                  ? ((entry.count / stats.total_predictions) * 100).toFixed(1)
                  : '0.0'
              return (
                <li
                  key={entry.status}
                  className="flex items-center justify-between rounded-xl border border-emerald-900/40 bg-charcoal-950/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: getStatusColor(entry.status) }}
                    />
                    <span className="text-emerald-100/90">{entry.status}</span>
                  </div>
                  <span className="font-mono font-semibold text-lime-300">
                    {entry.count} ({pct}%)
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* Recent classification activity */}
      <section className="glass-panel p-5 sm:p-6 lg:col-span-2">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-[#edf2ee]">
            Recent Classification Activity
          </h3>
          <p className="text-xs text-emerald-200/60">
            Daily volume of waste segregation predictions stored in SQLite
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={stats.recent_activity}
              margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a3e635" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#a3e635" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(57, 143, 107, 0.16)" />
              <XAxis dataKey="date" tick={{ fill: '#b8ccc0', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: '#b8ccc0', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area
                type="monotone"
                dataKey="count"
                name="Classifications"
                stroke="#a3e635"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#activityFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  )
}
