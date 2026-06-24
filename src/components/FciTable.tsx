import type { FciEntry } from '../types'

interface Props {
  entries: FciEntry[]
}

function formatPatrimonio(p: number | null): string {
  if (p === null || p === 0) return '—'
  if (p >= 1_000_000_000_000) return `$${(p / 1_000_000_000_000).toFixed(1)}B`
  if (p >= 1_000_000_000) return `$${(p / 1_000_000_000).toFixed(1)}B`
  if (p >= 1_000_000) return `$${(p / 1_000_000).toFixed(1)}M`
  if (p >= 1_000) return `$${(p / 1_000).toFixed(1)}K`
  return `$${p.toFixed(0)}`
}

function horizonteColor(h: string): string {
  switch (h.toLowerCase()) {
    case 'corto': return 'var(--green)'
    case 'medio': return 'var(--amber)'
    case 'largo': return 'var(--red)'
    case 'pla': return 'var(--blue)'
    default: return 'var(--text)'
  }
}

export default function FciTable({ entries }: Props) {
  const filtered = entries.filter((f) => f.vcp !== null && f.patrimonio !== null && f.patrimonio > 0)
  const sorted = [...filtered].sort((a, b) => (b.patrimonio ?? 0) - (a.patrimonio ?? 0))

  return (
    <div className="table-wrap" style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-base)' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'left', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Fondo</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'center', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Horizonte</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VCP</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Patrimonio</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((f, i) => (
              <tr
                key={f.fondo}
                style={{
                  borderBottom: i === sorted.length - 1 ? 'none' : '1px solid var(--border)',
                  transition: 'background 0.1s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
              >
              <td style={{ padding: '10px 20px', color: 'var(--text-h)', fontWeight: 'var(--fw-medium)' }}>
                {f.fondo}
              </td>
              <td style={{ padding: '10px 20px', textAlign: 'center' }}>
                <span style={{
                  display: 'inline-block',
                  padding: '2px 8px',
                  borderRadius: 4,
                  fontSize: 'var(--fs-xs)',
                  fontWeight: 'var(--fw-semibold)',
                  color: horizonteColor(f.horizonte),
                  background: `${horizonteColor(f.horizonte)}22`,
                }}>
                  {f.horizonte.toUpperCase()}
                </span>
              </td>
              <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)' }}>
                {f.vcp !== null ? `$${f.vcp.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
              </td>
              <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text)' }}>
                {formatPatrimonio(f.patrimonio)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
