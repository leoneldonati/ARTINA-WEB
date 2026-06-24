import { useDolar } from '../../hooks/useDolar'
import DolarTable from '../DolarTable'
import DataChart from '../DataChart'
import { useBcraVariable } from '../../hooks/useBcraVariable'

export default function Cotizaciones() {
  const { dolares, loading, error } = useDolar()
  const tc = useBcraVariable('Tipo de Cambio Minorista')

  const chartData = tc.data
    .filter((d) => d.valor > 0)
    .map((d) => ({ fecha: d.fecha, valor: d.valor }))

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Cotizaciones
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Todos los tipos de dólar en Argentina
        </p>
      </div>

      {loading && <p style={{ color: 'var(--text)' }}>Cargando...</p>}
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      {!loading && !error && (
        <>
          <div style={{ marginBottom: 24 }}>
            <DolarTable dolares={dolares} />
          </div>

          <div style={{
            background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: 'var(--card-padding)',
          }}>
            <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)', margin: '0 0 16px' }}>
              Tipo de Cambio Oficial (histórico BCRA)
            </h3>
            {chartData.length > 0 ? (
              <DataChart data={chartData} color="#3b82f6" height={240} />
            ) : (
              <p style={{ color: 'var(--text)', fontSize: 'var(--fs-md)' }}>Sin datos históricos</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
