import { usePlazoFijo } from '../../hooks/usePlazoFijo'
import PlazoFijoTable from '../PlazoFijoTable'

export default function PlazoFijo() {
  const { entries, topTna, loading, error } = usePlazoFijo()

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Plazo Fijo
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Tasas nominales anuales (TNA) para depósitos a plazo fijo online de $100.000 a 30 días
        </p>
      </div>

      {loading && <p style={{ color: 'var(--text)' }}>Cargando...</p>}
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      {!loading && !error && (
        <>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
            gap: 16,
            marginBottom: 24,
          }}>
            <div style={{
              background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 'var(--card-padding)',
            }}>
              <p style={{ fontSize: 'var(--fs-xs)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>
                Mejor TNA
              </p>
              <p style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--green)', margin: 0 }}>
                {(topTna * 100).toFixed(2)}%
              </p>
            </div>
            <div style={{
              background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: 'var(--card-padding)',
            }}>
              <p style={{ fontSize: 'var(--fs-xs)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 4px' }}>
                Bancos reportados
              </p>
              <p style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', margin: 0 }}>
                {entries.length}
              </p>
            </div>
          </div>

          <PlazoFijoTable entries={entries} topTna={topTna} />

          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', marginTop: 12, opacity: 0.6 }}>
            Fuente: BCRA — Tasas reportadas por los bancos en cumplimiento del Régimen Informativo de Transparencia. TEA calculada como (1 + TNA/12)^12 − 1.
          </p>
        </>
      )}
    </div>
  )
}
