import { useState } from 'react'
import { useBcraVariable } from '../../hooks/useBcraVariable'
import DataChart from '../DataChart'

const variables = [
  { keyword: 'M2 privado', label: 'M2 Privado (Var. Interanual)', color: '#a855f7' },
  { keyword: 'Base monetaria', label: 'Base Monetaria', color: '#3b82f6' },
  { keyword: 'Inflación mensual', label: 'Inflación Mensual', color: '#ef4444' },
  { keyword: 'Inflación interanual', label: 'Inflación Interanual', color: '#f97316' },
  { keyword: 'mediana', label: 'REM Inflación Esperada', color: '#f59e0b' },
  { keyword: 'BADLAR', label: 'BADLAR', color: '#22c55e' },
  { keyword: 'Tipo de Cambio Minorista', label: 'Tipo de Cambio Minorista', color: '#06b6d4' },
  { keyword: 'Reservas Internacionales', label: 'Reservas Internacionales BCRA', color: '#8b5cf6' },
]

export default function Historial() {
  const [selected, setSelected] = useState(variables[0])

  const { data, loading, error } = useBcraVariable(selected.keyword)

  const chartData = data
    .filter((d) => d.valor !== null && d.valor !== undefined)
    .map((d) => ({ fecha: d.fecha, valor: d.valor }))

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Historial
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Evolución histórica de variables seleccionadas
        </p>
      </div>

      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 24,
      }}>
        {variables.map((v) => (
          <button
            key={v.keyword}
            onClick={() => setSelected(v)}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              fontSize: 'var(--fs-base)',
              fontWeight: 'var(--fw-medium)',
              border: `1px solid ${selected.keyword === v.keyword ? v.color : 'var(--border)'}`,
              background: selected.keyword === v.keyword ? `${v.color}22` : 'var(--surface)',
              color: selected.keyword === v.keyword ? v.color : 'var(--text)',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div style={{
        background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 'var(--card-padding)',
      }}>
        <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)', margin: '0 0 16px' }}>
          {selected.label}
        </h3>

        {loading && <p style={{ color: 'var(--text)' }}>Cargando...</p>}
        {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

        {!loading && !error && chartData.length > 0 && (
          <DataChart data={chartData} color={selected.color} height={320} />
        )}

        {!loading && !error && chartData.length === 0 && (
          <p style={{ color: 'var(--text)', fontSize: 'var(--fs-md)' }}>Sin datos disponibles para esta variable</p>
        )}
      </div>
    </div>
  )
}
