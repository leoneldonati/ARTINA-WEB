import type { LetraEntry } from '../types'
import { diasHastaVencimiento } from '../hooks/useLetras'

interface Props {
  entries: LetraEntry[]
}

export default function LetrasTable({ entries }: Props) {
  const sorted = [...entries].sort((a, b) => {
    const dA = diasHastaVencimiento(a.fechaVencimiento) ?? 9999
    const dB = diasHastaVencimiento(b.fechaVencimiento) ?? 9999
    return dA - dB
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
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'left', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Ticker</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>TEM</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>VPV</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Vencimiento</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Días</th>
            <th style={{ padding: '14px 20px', minWidth: 120 }}></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((l, i) => {
            const dias = diasHastaVencimiento(l.fechaVencimiento)
            const maxDias = Math.max(...sorted.map((s) => diasHastaVencimiento(s.fechaVencimiento) ?? 1), 1)
            const barWidth = dias !== null ? ((maxDias - dias) / maxDias) * 100 : 0

            return (
              <tr
                key={l.ticker}
                style={{
                  borderBottom: i === sorted.length - 1 ? 'none' : '1px solid var(--border)',
                  transition: 'background 0.1s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
              >
                <td style={{ padding: '10px 20px', color: 'var(--text-h)', fontWeight: 'var(--fw-bold)', fontFamily: 'monospace' }}>
                  {l.ticker}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-bold)', color: l.tem !== null ? 'var(--text-h)' : 'var(--text)' }}>
                  {l.tem !== null ? `${l.tem.toFixed(2)}%` : '—'}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)' }}>
                  {l.vpv !== null ? `$${l.vpv.toFixed(2)}` : '—'}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', color: 'var(--text)', fontSize: 'var(--fs-sm)' }}>
                  {l.fechaVencimiento ? new Date(l.fechaVencimiento).toLocaleDateString('es-AR') : '—'}
                </td>
                <td style={{ padding: '10px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text)' }}>
                  {dias !== null ? `${dias}d` : '—'}
                </td>
                <td style={{ padding: '10px 20px' }}>
                  <div style={{
                    width: '100%',
                    height: 6,
                    background: 'var(--surface2)',
                    borderRadius: 3,
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${barWidth}%`,
                      height: '100%',
                      background: dias !== null && dias < 90 ? 'var(--green)' : dias !== null && dias < 180 ? 'var(--amber)' : '#3b82f6',
                      borderRadius: 3,
                      transition: 'width 0.3s',
                    }} />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
