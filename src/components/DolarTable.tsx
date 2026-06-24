import type { DolarCotizacion } from '../types'

interface Props {
  dolares: DolarCotizacion[]
}

const casaLabels: Record<string, string> = {
  oficial: 'Oficial',
  blue: 'Blue',
  bolsa: 'MEP / Bolsa',
  contadoconliqui: 'CCL',
  mayorista: 'Mayorista',
  tarjeta: 'Tarjeta',
  cripto: 'Cripto',
}

export default function DolarTable({ dolares }: Props) {
  const oficial = dolares.find((d) => d.casa === 'oficial')

  return (
    <div className="table-wrap" style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      borderRadius: 12,
    }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-md)' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)' }}>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'left', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-sm)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Tipo</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-sm)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Compra</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-sm)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Venta</th>
            <th style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--surface)', textAlign: 'right', padding: '12px 20px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-sm)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Brecha</th>
          </tr>
        </thead>
        <tbody>
          {dolares.map((d, i) => {
            const brechaVal = oficial
              ? ((d.venta - oficial.venta) / oficial.venta) * 100
              : 0
            const isLast = i === dolares.length - 1

            return (
              <tr
                key={d.casa}
                style={{
                  borderBottom: isLast ? 'none' : '1px solid var(--border)',
                  transition: 'background 0.1s',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)' }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
              >
                <td style={{ padding: '12px 20px', color: 'var(--text-h)', fontWeight: 'var(--fw-medium)' }}>
                  {casaLabels[d.casa] ?? d.casa}
                </td>
                <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)' }}>
                  ${d.compra.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </td>
                <td style={{ padding: '12px 20px', textAlign: 'right', fontWeight: 'var(--fw-semibold)', color: 'var(--text-h)' }}>
                  ${d.venta.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </td>
                <td
                  style={{
                    padding: '12px 20px',
                    textAlign: 'right',
                    fontWeight: 'var(--fw-semibold)',
                    color: brechaVal > 20 ? 'var(--red)' : brechaVal > 5 ? 'var(--amber)' : 'var(--green)',
                  }}
                >
                  {d.casa === 'oficial' ? '―' : `${brechaVal.toFixed(1)}%`}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
