import type { PlazoFijoEntry } from '../types'

interface Props {
  entries: PlazoFijoEntry[]
  topTna: number
}

function computeTea(tna: number): number {
  return Math.pow(1 + tna / 12, 12) - 1
}

export default function PlazoFijoTable({ entries, topTna }: Props) {
  const sorted = [...entries].sort((a, b) => {
    const bestA = Math.max(a.tnaClientes, a.tnaNoClientes)
    const bestB = Math.max(b.tnaClientes, b.tnaNoClientes)
    return bestB - bestA
  })

  return (
    <div className="table-wrap" style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-base)' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'left', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'left', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Entidad</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>TNA Clientes</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>TEA Clientes</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>TNA No Clientes</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e, i) => {
            const bestTna = Math.max(e.tnaClientes, e.tnaNoClientes)
            const isTop = bestTna === topTna
            return (
              <tr
                key={e.entidad}
                style={{
                  borderBottom: i === sorted.length - 1 ? 'none' : '1px solid var(--border)',
                  background: isTop ? 'rgba(34,197,94,0.05)' : 'transparent',
                  transition: 'background 0.1s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = isTop ? 'rgba(34,197,94,0.1)' : 'var(--surface2)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = isTop ? 'rgba(34,197,94,0.05)' : 'transparent' }}
              >
                <td style={{ padding: '10px 20px', color: 'var(--text)', fontWeight: 'var(--fw-bold)', fontSize: 'var(--fs-sm)' }}>{i + 1}</td>
                <td style={{ padding: '10px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {e.logo && (
                      <img
                        src={e.logo}
                        alt=""
                        style={{ width: 24, height: 24, borderRadius: 4, objectFit: 'contain' }}
                        onError={(ev) => { (ev.target as HTMLImageElement).style.display = 'none' }}
                      />
                    )}
                    <span style={{ color: 'var(--text-h)', fontWeight: 'var(--fw-medium)' }}>
                      {e.entidad.replace(/^BANCO /, '').replace(/ S\.?A\.?/, '').replace(/ SOCIEDAD ANONIMA/, '').replace(/ LIMITADO/, '').replace(/ COOPERATIVO/, '').replace(/ S\.?A\.?U\.?/, '')}
                    </span>
                    {isTop && <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--green)', fontWeight: 'var(--fw-bold)', background: 'rgba(34,197,94,0.15)', padding: '1px 6px', borderRadius: 4 }}>MEJOR</span>}
                  </div>
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-bold)', color: e.tnaClientes > 0 ? 'var(--text-h)' : 'var(--text)' }}>
                  {e.tnaClientes > 0 ? `${(e.tnaClientes * 100).toFixed(2)}%` : '—'}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: e.tnaClientes > 0 ? 'var(--text)' : 'var(--text)' }}>
                  {e.tnaClientes > 0 ? `${(computeTea(e.tnaClientes) * 100).toFixed(2)}%` : '—'}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-bold)', color: e.tnaNoClientes > 0 ? 'var(--text-h)' : 'var(--text)' }}>
                  {e.tnaNoClientes > 0 ? `${(e.tnaNoClientes * 100).toFixed(2)}%` : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
