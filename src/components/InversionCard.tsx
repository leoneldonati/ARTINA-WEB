import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useInversionIndex } from '../hooks/useInversionIndex'
import type { IAIBreakdown } from '../types'

const ratingColors: Record<string, string> = {
  'Muy Atractivo': 'var(--green)',
  'Atractivo': '#86efac',
  'Moderado': 'var(--amber)',
  'Poco Atractivo': '#f97316',
  'Alto Riesgo': 'var(--red)',
}

const breakdownNames: Array<{ key: keyof IAIBreakdown; label: string }> = [
  { key: 'riesgoPais', label: 'Riesgo País' },
  { key: 'estabilidadMonetaria', label: 'Estabilidad Monetaria' },
  { key: 'inflacion', label: 'Inflación' },
  { key: 'riesgoCambiario', label: 'Riesgo Cambiario' },
  { key: 'sostenibilidadFiscal', label: 'Sostenibilidad Fiscal' },
  { key: 'retornoReal', label: 'Retorno Real' },
]

export default function InversionCard() {
  const { current, history, loading } = useInversionIndex()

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
        gap: 12,
        minHeight: 300,
      }}>
        <div className="skeleton" style={{ width: '50%', height: 14 }} />
        <div className="skeleton" style={{ width: '30%', height: 48 }} />
        <div className="skeleton" style={{ width: '100%', height: 120 }} />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton" style={{ width: '100%', height: 8 }} />
        ))}
      </div>
    )
  }

  if (!current) {
    return (
      <div style={{
        background: 'var(--surface)',
        boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 'var(--card-padding)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 300,
      }}>
        <p style={{ color: 'var(--text)' }}>Sin datos disponibles</p>
      </div>
    )
  }

  const ratingColor = ratingColors[current.rating] ?? '#9ca3af'
  const chartData = history.map((h) => ({ fecha: h.fecha, score: h.score }))
  const last6 = history.slice(-6)
  const trend =
    last6.length >= 2
      ? last6[last6.length - 1].score - last6[0].score
      : 0
  const scoreOutOf10 = (current.score / 10).toFixed(1)

  return (
    <div style={{
      background: `linear-gradient(135deg, ${ratingColor}08, var(--surface) 40%)`,
      boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
      border: `1px solid ${ratingColor}44`,
      borderLeft: `5px solid ${ratingColor}`,
      borderRadius: 12,
      borderTopLeftRadius: 12,
      borderBottomLeftRadius: 12,
      padding: 'var(--card-padding)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <p style={{ fontSize: 'var(--fs-md)', fontWeight: 'var(--fw-bold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>
            Índice de Atractivo de Inversión
          </p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <span style={{ fontSize: 'var(--fs-5xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', lineHeight: 1 }}>
              {current.score}
            </span>
            <span style={{
              fontSize: 'var(--fs-md)',
              fontWeight: 'var(--fw-bold)',
              color: ratingColor,
              background: `${ratingColor}22`,
              padding: '2px 10px',
              borderRadius: 6,
            }}>
              {current.rating}
            </span>
            <span style={{
              fontSize: 'var(--fs-xs)',
              fontWeight: 'var(--fw-bold)',
              color: '#fff',
              background: ratingColor,
              padding: '3px 10px',
              borderRadius: 8,
              letterSpacing: '0.03em',
            }}>
              IAI Score: {scoreOutOf10}/10
            </span>
          </div>
          {trend !== 0 && (
            <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-sm)', color: trend > 0 ? 'var(--green)' : 'var(--red)' }}>
              {trend > 0 ? '▲' : '▼'} {Math.abs(trend).toFixed(1)} pts en últimos 6 meses
            </p>
          )}
        </div>
      </div>

      <div style={{ height: 140, marginBottom: 20 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 5 }}>
            <defs>
              <linearGradient id="iaiGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={ratingColor} stopOpacity={0.3} />
                <stop offset="95%" stopColor={ratingColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis
              dataKey="fecha"
              tick={{ fontSize: 'var(--fs-xs)', fill: 'var(--text)' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: string) => {
                const [, m] = v.split('-')
                const months = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
                return months[parseInt(m) - 1] ?? ''
              }}
              interval="preserveStartEnd"
            />
            <YAxis hide domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                fontSize: 'var(--fs-sm)',
              }}
              labelStyle={{ color: 'var(--text-h)', fontWeight: 'var(--fw-semibold)' }}
              formatter={(value) => [`${Number(value)} pts`, 'IAI']}
              labelFormatter={(label) => {
                const str = String(label)
                const [y, m] = str.split('-')
                const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
                return `${months[parseInt(m) - 1]} ${y}`
              }}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke={ratingColor}
              strokeWidth={2}
              fill="url(#iaiGrad)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
        {breakdownNames.map(({ key, label }) => {
          const val = current.breakdown[key]
          const pct = val

          return (
            <div key={key}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-sm)', marginBottom: 3 }}>
                <span style={{ color: 'var(--text)' }}>{label}</span>
                <span style={{ color: 'var(--text-h)', fontWeight: 'var(--fw-semibold)' }}>{val} pts</span>
              </div>
              <div style={{
                width: '100%',
                height: 8,
                background: 'var(--surface2)',
                borderRadius: 4,
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: ratingColor,
                  borderRadius: 3,
                  transition: 'width 0.5s ease',
                  opacity: 0.8,
                }} />
              </div>
            </div>
          )
        })}
      </div>

      <div style={{
        borderTop: '1px solid var(--border)',
        paddingTop: 12,
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 16,
        fontSize: 'var(--fs-sm)',
      }}>
        <div>
          <p style={{ color: 'var(--green)', fontWeight: 'var(--fw-semibold)', margin: '0 0 2px' }}>▲ Principal positivo</p>
          <p style={{ color: 'var(--text)', margin: 0 }}>{current.drivers.positive || 'N/A'}</p>
        </div>
        <div>
          <p style={{ color: 'var(--red)', fontWeight: 'var(--fw-semibold)', margin: '0 0 2px' }}>▼ Principal negativo</p>
          <p style={{ color: 'var(--text)', margin: 0 }}>{current.drivers.negative || 'N/A'}</p>
        </div>
      </div>
    </div>
  )
}
