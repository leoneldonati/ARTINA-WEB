import type { MetricCardData } from '../types'

const colorMap = {
  green: { bg: 'rgba(34,197,94,0.1)', text: '#22c55e', border: 'rgba(34,197,94,0.2)' },
  red: { bg: 'rgba(239,68,68,0.1)', text: '#ef4444', border: 'rgba(239,68,68,0.2)' },
  amber: { bg: 'rgba(245,158,11,0.1)', text: '#f59e0b', border: 'rgba(245,158,11,0.2)' },
  blue: { bg: 'rgba(59,130,246,0.1)', text: '#3b82f6', border: 'rgba(59,130,246,0.2)' },
  purple: { bg: 'rgba(168,85,247,0.1)', text: '#a855f7', border: 'rgba(168,85,247,0.2)' },
  orange: { bg: 'rgba(249,115,22,0.1)', text: '#f97316', border: 'rgba(249,115,22,0.2)' },
}

interface Props {
  data: MetricCardData
}

export default function MetricCard({ data }: Props) {
  const c = colorMap[data.color ?? 'blue']

  return (
    <div
      style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
      padding: 'var(--card-padding)',
      boxShadow: 'var(--card-shadow)',
      transition: 'all 0.15s ease',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--card-hover)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.boxShadow = 'var(--card-shadow)'; }}
    >
      <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-medium)', color: 'var(--text)', margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {data.label}
      </p>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 'var(--fs-3xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', ...(data.value === '—' ? { animation: 'pulse 1.5s ease-in-out infinite' } : {}) }}>
          {data.value}
        </span>
        {data.unit && (
          <span style={{ fontSize: 'var(--fs-md)', color: 'var(--text)' }}>{data.unit}</span>
        )}
      </div>

      {data.change !== undefined && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            marginTop: 8,
            padding: '2px 8px',
            borderRadius: 6,
            fontSize: 'var(--fs-sm)',
            fontWeight: 'var(--fw-semibold)',
            background: c.bg,
            color: c.text,
            border: `1px solid ${c.border}`,
          }}
        >
          <span>{data.trend === 'up' ? '▲' : data.trend === 'down' ? '▼' : '―'}</span>
          <span>{Math.abs(data.change).toFixed(2)}%</span>
        </div>
      )}
    </div>
  )
}
