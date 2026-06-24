import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useUva } from '../hooks/useUva'

export default function UvaCard() {
  const { current, currentDate, last30, change30d, change12m, loading, error } = useUva()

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
        <div className="skeleton" style={{ width: '30%', height: 14 }} />
        <div className="skeleton" style={{ width: '40%', height: 36 }} />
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
          UVA (Unidad de Valor Adquisitivo)
        </p>
        <p style={{ fontSize: 'var(--fs-base)', color: 'var(--red)', margin: 0 }}>{error || 'Sin datos'}</p>
      </div>
    )
  }

  const chartData = last30.map((d) => ({ fecha: d.fecha, valor: d.valor }))

  return (
    <div style={{
      background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: 'var(--card-padding)',
    }}>
      <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px' }}>
        UVA
      </p>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', lineHeight: 1 }}>
          ${current.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
        <span style={{ fontSize: 'var(--fs-base)', color: 'var(--text)' }}>ARS</span>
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
              <linearGradient id="uvaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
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
            <YAxis hide domain={['dataMin - 50', 'dataMax + 50']} />
            <Tooltip
              contentStyle={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 'var(--fs-xs)' }}
              formatter={(value: unknown) => [`$${Number(value).toFixed(2)}`, 'UVA']}
              labelFormatter={(label: unknown) => new Date(String(label)).toLocaleDateString('es-AR')}
            />
            <Area
              type="monotone"
              dataKey="valor"
              stroke="#06b6d4"
              strokeWidth={2}
              fill="url(#uvaGrad)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'flex', gap: 16, fontSize: 'var(--fs-xs)' }}>
        {change30d !== null && (
          <span style={{ color: change30d > 0 ? 'var(--amber)' : 'var(--green)' }}>
            {change30d > 0 ? '▲' : '▼'} {Math.abs(change30d).toFixed(2)}% (30d)
          </span>
        )}
        {change12m !== null && (
          <span style={{ color: change12m > 0 ? 'var(--amber)' : 'var(--green)' }}>
            {change12m > 0 ? '▲' : '▼'} {Math.abs(change12m).toFixed(2)}% (12m)
          </span>
        )}
      </div>
      <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', margin: '8px 0 0', opacity: 0.6 }}>
        Unidad de Valor Adquisitivo — Ajuste por inflación
      </p>
    </div>
  )
}
