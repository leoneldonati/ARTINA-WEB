import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useRiesgoPais } from '../hooks/useRiesgoPais'

function riesgoColor(bps: number): string {
  if (bps < 500) return 'var(--green)'
  if (bps < 1000) return 'var(--amber)'
  if (bps < 2000) return '#f97316'
  return 'var(--red)'
}

function riesgoLabel(bps: number): string {
  if (bps < 500) return 'Bajo'
  if (bps < 1000) return 'Moderado'
  if (bps < 2000) return 'Alto'
  return 'Crítico'
}

export default function RiesgoPaisCard() {
  const { current, currentDate, last30, trend30, min30, max30, loading, error } = useRiesgoPais()

  if (loading) {
    return (
      <div style={{
        background: 'var(--surface)',
        boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 'var(--card-padding)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        minHeight: 180,
      }}>
        <div className="skeleton" style={{ width: '40%', height: 14 }} />
        <div className="skeleton" style={{ width: '25%', height: 36 }} />
        <div className="skeleton" style={{ width: '100%', height: 80 }} />
      </div>
    )
  }

  if (error || current === null) {
    return (
      <div style={{
        background: 'var(--surface)',
        boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 'var(--card-padding)',
      }}>
        <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>
          Riesgo País (EMBI+)
        </p>
        <p style={{ fontSize: 'var(--fs-base)', color: 'var(--red)', margin: 0 }}>
          {error || 'Sin datos'}
        </p>
      </div>
    )
  }

  const color = riesgoColor(current)
  const label = riesgoLabel(current)
  const chartData = last30.map((d) => ({ fecha: d.fecha, valor: d.valor }))

  return (
    <div style={{
      background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
      border: `1px solid ${color}44`,
      borderRadius: 12,
      padding: 'var(--card-padding)',
    }}>
      <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px' }}>
        Riesgo País (EMBI+)
      </p>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', lineHeight: 1 }}>
          {current}
        </span>
        <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text)' }}>puntos bps</span>
        <span style={{
          fontSize: 'var(--fs-sm)',
          fontWeight: 'var(--fw-bold)',
          color,
          background: `${color}22`,
          padding: '2px 8px',
          borderRadius: 6,
        }}>
          {label}
        </span>
      </div>

      {currentDate && (
        <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', margin: '0 0 12px' }}>
          Actualizado: {new Date(currentDate).toLocaleDateString('es-AR')}
        </p>
      )}

      <div style={{ height: 80, marginBottom: 12 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 2, bottom: 0, left: 2 }}>
            <defs>
              <linearGradient id="rpGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.25} />
                <stop offset="95%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="fecha"
              tick={{ fontSize: 'var(--fs-xs)', fill: 'var(--text)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: string) => {
                const [, m, d] = v.split('-')
                return `${d}/${m}`
              }}
              interval="preserveStartEnd"
            />
            <YAxis hide domain={['dataMin - 20', 'dataMax + 20']} />
            <Tooltip
              contentStyle={{
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                fontSize: 'var(--fs-xs)',
              }}
              formatter={(value: unknown) => [`${Number(value)} bps`, 'EMBI+']}
              labelFormatter={(label: unknown) => {
                const str = String(label)
                return new Date(str).toLocaleDateString('es-AR')
              }}
            />
            <Area
              type="monotone"
              dataKey="valor"
              stroke={color}
              strokeWidth={2}
              fill="url(#rpGrad)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'flex', gap: 16, fontSize: 'var(--fs-xs)' }}>
        {trend30 !== null && (
          <span style={{ color: trend30 < 0 ? 'var(--green)' : 'var(--red)' }}>
            {trend30 < 0 ? '▼' : '▲'} {Math.abs(trend30).toFixed(1)}% (30d)
          </span>
        )}
        {min30 !== null && max30 !== null && (
          <span style={{ color: 'var(--text)' }}>
            Rango: {min30} – {max30}
          </span>
        )}
      </div>
    </div>
  )
}
