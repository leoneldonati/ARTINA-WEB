import { useLetras } from '../../hooks/useLetras'
import LetrasTable from '../LetrasTable'

export default function Letras() {
  const { entries, loading, error } = useLetras()

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Letras del Tesoro
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          LECAP / BONCAP — Letras Capitalizables y Bonos del Tesoro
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
                Letras disponibles
              </p>
              <p style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', margin: 0 }}>
                {entries.length}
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
                Mejor TEM
              </p>
              <p style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--green)', margin: 0 }}>
                {(() => {
                  const maxTem = Math.max(...entries.filter((l) => l.tem !== null).map((l) => l.tem as number), 0)
                  return maxTem > 0 ? `${maxTem.toFixed(2)}%` : '—'
                })()}
              </p>
            </div>
          </div>

          <LetrasTable entries={entries} />

          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', marginTop: 12, opacity: 0.6 }}>
            TEM: Tasa Efectiva Mensual. VPV: Valor Presente del VCP (en $). La barra indica proximidad al vencimiento (verde = &lt;90 días, amarillo = &lt;180 días).
          </p>
        </>
      )}
    </div>
  )
}
