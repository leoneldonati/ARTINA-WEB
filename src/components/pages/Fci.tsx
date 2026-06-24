import { useState } from 'react'
import { useFci, FCI_CATEGORIAS } from '../../hooks/useFci'
import FciTable from '../FciTable'

export default function Fci() {
  const [categoria, setCategoria] = useState(FCI_CATEGORIAS[0])
  const { entries, loading, error } = useFci(categoria.key)

  const totalPatrimonio = entries.reduce((sum, f) => sum + (f.patrimonio ?? 0), 0)

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Fondos Comunes de Inversión
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Rendimiento y patrimonio de FCI por categoría
        </p>
      </div>

      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 24,
      }}>
        {FCI_CATEGORIAS.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setCategoria(cat)}
            style={{
              padding: '8px 16px',
              borderRadius: 8,
              fontSize: 'var(--fs-base)',
              fontWeight: 'var(--fw-medium)',
              border: `1px solid ${categoria.key === cat.key ? '#3b82f6' : 'var(--border)'}`,
              background: categoria.key === cat.key ? 'rgba(59,130,246,0.15)' : 'var(--surface)',
              color: categoria.key === cat.key ? '#3b82f6' : 'var(--text)',
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {cat.label}
          </button>
        ))}
      </div>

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
            Fondos activos
          </p>
          <p style={{ fontSize: 'var(--fs-4xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', margin: 0 }}>
            {entries.filter((f) => f.patrimonio !== null && f.patrimonio > 0).length}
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
            Patrimonio total
          </p>
          <p style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', margin: 0 }}>
            {totalPatrimonio >= 1_000_000_000_000
              ? `$${(totalPatrimonio / 1_000_000_000_000).toFixed(1)}B`
              : `$${(totalPatrimonio / 1_000_000_000).toFixed(1)}B`}
          </p>
        </div>
      </div>

      {loading && <p style={{ color: 'var(--text)' }}>Cargando...</p>}
      {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

      {!loading && !error && (
        <>
          <FciTable entries={entries} />
          <p style={{ fontSize: 'var(--fs-xs)', color: 'var(--text)', marginTop: 12, opacity: 0.6 }}>
            VCP: Valor de la Cuota Parte. Patrimonio = VCP × CCP (Cantidad de Cuotas Partes). Datos provistos por CAFCI.
          </p>
        </>
      )}
    </div>
  )
}
