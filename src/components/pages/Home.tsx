import { useBcraVariable } from '../../hooks/useBcraVariable'
import { useDolar } from '../../hooks/useDolar'
import MetricCard from '../MetricCard'
import type { MetricCardData } from '../../types'

function formatPct(v: number | null, decimals = 2): string {
  if (v === null) return '—'
  return `${v.toFixed(decimals)}%`
}

function formatValue(v: number | null, decimals = 0): string {
  if (v === null) return '—'
  return v.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export default function Home() {
  const m2 = useBcraVariable('M2 privado')
  const infMensual = useBcraVariable('Inflación mensual')
  const infInteranual = useBcraVariable('Inflación interanual')
  const badlar = useBcraVariable('BADLAR')
  const rem = useBcraVariable('mediana')
  const reservas = useBcraVariable('Reservas Internacionales')
  const { oficial, blue, brecha } = useDolar()

  const metrics: MetricCardData[] = [
    {
      label: 'M2 Privado (Var. Interanual)',
      value: formatPct(m2.value),
      change: m2.value ?? undefined,
      unit: 'i.a.',
      trend: m2.value !== null && m2.value < 100 ? 'down' : 'up',
      color: m2.value !== null ? (m2.value < 80 ? 'green' : 'red') : undefined,
    },
    {
      label: 'Inflación Mensual',
      value: formatPct(infMensual.value),
      unit: 'mensual',
      trend: 'neutral',
      color: infMensual.value !== null ? (infMensual.value < 3 ? 'green' : infMensual.value < 6 ? 'amber' : 'red') : undefined,
    },
    {
      label: 'Inflación Interanual',
      value: formatPct(infInteranual.value),
      unit: 'i.a.',
      trend: 'neutral',
      color: infInteranual.value !== null ? (infInteranual.value < 50 ? 'amber' : 'red') : undefined,
    },
    {
      label: 'Dólar Blue',
      value: blue ? `$${blue.venta.toLocaleString('es-AR')}` : '—',
      change: brecha ?? undefined,
      unit: 'brecha',
      trend: brecha !== null ? (brecha < 20 ? 'down' : 'up') : 'neutral',
      color: brecha !== null ? (brecha < 20 ? 'green' : 'red') : undefined,
    },
    {
      label: 'Dólar Oficial',
      value: oficial ? `$${oficial.venta.toLocaleString('es-AR')}` : '—',
      unit: 'minorista',
      color: 'blue',
    },
    {
      label: 'BADLAR',
      value: formatPct(badlar.value),
      unit: 'n.a.',
      color: 'purple',
    },
    {
      label: 'REM Inflación Esperada',
      value: formatPct(rem.value, 1),
      unit: '12 meses',
      color: 'amber',
    },
    {
      label: 'Reservas Internacionales',
      value: `${formatValue(reservas.value)}M`,
      unit: 'USD',
      color: 'blue',
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>Dashboard</h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Principales indicadores macroeconómicos de Argentina
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {metrics.map((m, i) => (
          <MetricCard key={i} data={m} />
        ))}
      </div>
    </div>
  )
}
