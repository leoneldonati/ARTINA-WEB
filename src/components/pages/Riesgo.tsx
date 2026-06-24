import { useRiesgoPais } from '../../hooks/useRiesgoPais'
import { CREDIT_RATINGS, RATING_HISTORY } from '../../data/creditRatings'
import DataChart from '../DataChart'

export default function Riesgo() {
  const { current, currentDate, history, trend30, min30, max30, loading, error } = useRiesgoPais()

  const yearAgo = new Date()
  yearAgo.setFullYear(yearAgo.getFullYear() - 1)
  const yearAgoStr = yearAgo.toISOString().slice(0, 10)

  const chartData = history
    .filter((d) => d.fecha >= yearAgoStr)
    .map((d) => ({ fecha: d.fecha, valor: d.valor }))

  function riesgoColor(bps: number): string {
    if (bps < 500) return '#22c55e'
    if (bps < 1000) return '#f59e0b'
    if (bps < 2000) return '#f97316'
    return '#ef4444'
  }

  const color = current ? riesgoColor(current) : '#9ca3af'

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Riesgo Soberano
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '4px 0 0' }}>
          Riesgo país y calificación de deuda de Argentina
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'var(--grid-2, 1fr 1fr)', gap: 16, marginBottom: 24 }}>
        <div style={{
          background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 'var(--card-padding)',
        }}>
          <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 8px' }}>
            Riesgo País (EMBI+)
          </p>

          {loading && <p style={{ color: 'var(--text)' }}>Cargando...</p>}
          {error && <p style={{ color: 'var(--red)' }}>{error}</p>}

          {!loading && !error && current !== null && (
            <>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span style={{ fontSize: 'var(--fs-5xl)', fontWeight: 'var(--fw-extrabold)', color: 'var(--text-h)', lineHeight: 1 }}>
                  {current}
                </span>
                <span style={{ fontSize: 'var(--fs-lg)', color: 'var(--text)' }}>puntos bps</span>
                <span style={{
                  fontSize: 'var(--fs-base)',
                  fontWeight: 'var(--fw-bold)',
                  color,
                  background: `${color}22`,
                  padding: '2px 10px',
                  borderRadius: 6,
                }}>
                  {current < 500 ? 'Bajo' : current < 1000 ? 'Moderado' : current < 2000 ? 'Alto' : 'Crítico'}
                </span>
              </div>

              {currentDate && (
                <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text)', margin: '4px 0 12px' }}>
                  Actualizado: {new Date(currentDate).toLocaleDateString('es-AR', { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              )}

              <div style={{ display: 'flex', gap: 24, fontSize: 'var(--fs-sm)', marginBottom: 16 }}>
                <div>
                  <p style={{ color: 'var(--text)', margin: '0 0 2px' }}>Variación 30d</p>
                  <p style={{ color: trend30 !== null && trend30 < 0 ? 'var(--green)' : 'var(--red)', fontWeight: 'var(--fw-bold)', margin: 0, fontSize: 'var(--fs-lg)' }}>
                    {trend30 !== null ? `${trend30 > 0 ? '+' : ''}${trend30.toFixed(1)}%` : '—'}
                  </p>
                </div>
                <div>
                  <p style={{ color: 'var(--text)', margin: '0 0 2px' }}>Mín. 30d</p>
                  <p style={{ color: 'var(--text-h)', fontWeight: 'var(--fw-bold)', margin: 0, fontSize: 'var(--fs-lg)' }}>{min30 ?? '—'}</p>
                </div>
                <div>
                  <p style={{ color: 'var(--text)', margin: '0 0 2px' }}>Máx. 30d</p>
                  <p style={{ color: 'var(--text-h)', fontWeight: 'var(--fw-bold)', margin: 0, fontSize: 'var(--fs-lg)' }}>{max30 ?? '—'}</p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12, fontSize: 'var(--fs-xs)', color: 'var(--text)', padding: '8px 12px', background: 'var(--surface2)', borderRadius: 8 }}>
                <span style={{ color: 'var(--green)', fontWeight: 'var(--fw-semibold)' }}>● Bajo {'<'}500</span>
                <span style={{ color: 'var(--amber)', fontWeight: 'var(--fw-semibold)' }}>● Moderado 500-1000</span>
                <span style={{ color: '#f97316', fontWeight: 'var(--fw-semibold)' }}>● Alto 1000-2000</span>
                <span style={{ color: 'var(--red)', fontWeight: 'var(--fw-semibold)' }}>● Crítico {'>'}2000</span>
              </div>
            </>
          )}
        </div>

        <div style={{
          background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 'var(--card-padding)',
        }}>
          <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 12px' }}>
            Calificaciones Crediticias
          </p>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--fs-base)' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '8px 8px 8px 0', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase' }}>Agencia</th>
                <th style={{ textAlign: 'center', padding: '8px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase' }}>Rating</th>
                <th style={{ textAlign: 'center', padding: '8px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase' }}>Outlook</th>
                <th style={{ textAlign: 'right', padding: '8px 0 8px 8px', color: 'var(--text)', fontWeight: 'var(--fw-semibold)', fontSize: 'var(--fs-xs)', textTransform: 'uppercase' }}>Desde</th>
              </tr>
            </thead>
            <tbody>
              {CREDIT_RATINGS.map((cr) => (
                <tr key={cr.agency} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 8px 10px 0', color: 'var(--text-h)', fontWeight: 'var(--fw-semibold)' }}>{cr.agency}</td>
                  <td style={{ textAlign: 'center', padding: '10px' }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 10px',
                      borderRadius: 6,
                      fontWeight: 'var(--fw-bold)',
                      color: cr.color,
                      background: `${cr.color}22`,
                      border: `1px solid ${cr.color}44`,
                    }}>
                      {cr.rating}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center', padding: '10px', color: 'var(--text)', fontSize: 'var(--fs-sm)' }}>{cr.outlook}</td>
                  <td style={{ textAlign: 'right', padding: '10px 0 10px 8px', color: 'var(--text)', fontSize: 'var(--fs-sm)' }}>
                    {new Date(cr.date).toLocaleDateString('es-AR')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={{
        background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 24,
        marginBottom: 24,
      }}>
        <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 16px' }}>
          Evolución Últimos 12 Meses
        </p>
        {chartData.length > 0 ? (
          <DataChart data={chartData} color={color} height={300} />
        ) : (
          <p style={{ color: 'var(--text)' }}>Cargando datos históricos...</p>
        )}
      </div>

      <div style={{
        background: 'var(--surface)',
      boxShadow: 'var(--card-shadow)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 24,
      }}>
        <p style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 16px' }}>
          Historial de Cambios de Calificación
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {RATING_HISTORY.map((ch, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 16px',
                background: 'var(--surface2)',
                borderRadius: 8,
                fontSize: 'var(--fs-base)',
              }}
            >
              <span style={{ color: 'var(--text-h)', fontWeight: 'var(--fw-bold)', minWidth: 50 }}>{ch.agency}</span>
              <span style={{
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 'var(--fs-sm)',
                background: ch.direction === 'upgrade' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                color: ch.direction === 'upgrade' ? 'var(--green)' : 'var(--red)',
                fontWeight: 'var(--fw-bold)',
              }}>
                {ch.direction === 'upgrade' ? '▲ Subió' : '▼ Bajó'}
              </span>
              <span style={{ color: 'var(--text)', textDecoration: 'line-through', opacity: 0.6 }}>{ch.fromRating}</span>
              <span style={{ color: 'var(--text)' }}>→</span>
              <span style={{
                color: ch.direction === 'upgrade' ? 'var(--green)' : 'var(--red)',
                fontWeight: 'var(--fw-bold)',
              }}>
                {ch.toRating}
              </span>
              <span style={{ color: 'var(--text)', marginLeft: 'auto', opacity: 0.6 }}>
                {new Date(ch.date).toLocaleDateString('es-AR', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
