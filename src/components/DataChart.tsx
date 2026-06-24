import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'

interface DataPoint {
  fecha: string
  valor: number
}

interface Props {
  data: DataPoint[]
  color?: string
  height?: number
}

export default function DataChart({ data, color = 'var(--blue)', height = 300 }: Props) {
  if (data.length === 0) return null

  const sorted = [...data].sort((a, b) => a.fecha.localeCompare(b.fecha))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={sorted} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
        <defs>
          <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis
          dataKey="fecha"
          tick={{ fontSize: 'var(--fs-xs)', fill: 'var(--text)' }}
          tickLine={false}
          axisLine={{ stroke: 'var(--border)' }}
          tickFormatter={(v: string) => {
            const [y, m] = v.split('-')
            return `${m}/${y.slice(2)}`
          }}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 'var(--fs-xs)', fill: 'var(--text)' }}
          tickLine={false}
          axisLine={false}
          width={50}
        />
        <Tooltip
          contentStyle={{
            background: 'var(--surface2)',
            border: '1px solid var(--border)',
            borderRadius: 8,
            fontSize: 'var(--fs-sm)',
          }}
          labelStyle={{ color: 'var(--text-h)', fontWeight: 'var(--fw-semibold)' }}
          formatter={(value) => [Number(value).toFixed(2), 'Valor']}
          labelFormatter={(label) => {
            const str = String(label)
            const [y, m] = str.split('-')
            const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
            return `${months[parseInt(m) - 1]} ${y}`
          }}
        />
        <Area
          type="monotone"
          dataKey="valor"
          stroke={color}
          strokeWidth={2}
          fill={`url(#grad-${color.replace('#', '')})`}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
