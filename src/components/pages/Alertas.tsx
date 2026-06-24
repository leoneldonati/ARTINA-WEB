import { useAlerts } from '../../features/alerts/useAlerts'
import { useAlertHistory } from '../../features/alerts/useAlertHistory'
import AlertCard from '../../features/alerts/AlertCard'
import type { AlertSeverity } from '../../features/alerts/types'

const severityColors: Record<AlertSeverity, string> = {
  critical: 'var(--red)',
  warning: '#f97316',
  positive: 'var(--green)',
  info: 'var(--blue)',
}

export default function AlertasPage() {
  const { alerts, loading } = useAlerts()
  const { dismiss, isDismissed } = useAlertHistory()

  const active = alerts.filter(a => !isDismissed(a.ruleId))
  const dismissed = alerts.filter(a => isDismissed(a.ruleId))

  if (loading) {
    return (
      <div>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: '0 0 4px' }}>
          Alertas
        </h2>
        <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '0 0 24px' }}>
          Evaluando indicadores...
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ width: '100%', height: 64 }} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
        <h2 style={{ fontSize: 'var(--fs-2xl)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: 0 }}>
          Alertas
        </h2>
        {active.length > 0 && (
          <span style={{
            background: severityColors[alerts.find(a => !isDismissed(a.ruleId))?.severity ?? 'info'],
            color: '#fff',
            fontSize: 'var(--fs-xs)',
            fontWeight: 'var(--fw-bold)',
            padding: '2px 10px',
            borderRadius: 10,
          }}>
            {active.length} activas
          </span>
        )}
      </div>
      <p style={{ fontSize: 'var(--fs-md)', color: 'var(--text)', margin: '0 0 24px' }}>
        Alertas estratégicas basadas en indicadores macroeconómicos
      </p>

      {active.length === 0 && dismissed.length === 0 ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: 300,
          textAlign: 'center',
        }}>
          <span style={{ fontSize: 56, marginBottom: 16 }}>✅</span>
          <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 'var(--fw-bold)', color: 'var(--text-h)', margin: '0 0 4px' }}>
            Sin alertas activas
          </h3>
          <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text)', margin: 0, maxWidth: 400 }}>
            Todos los indicadores se encuentran en zona neutral. Las alertas aparecerán automáticamente cuando se superen los umbrales definidos.
          </p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <section style={{ marginBottom: 32 }}>
              <h3 style={{
                fontSize: 'var(--fs-md)',
                fontWeight: 'var(--fw-semibold)',
                color: 'var(--text)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                margin: '0 0 12px',
              }}>
                Activas ({active.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {active.map(a => (
                  <AlertCard key={a.id} alert={a} onDismiss={dismiss} expanded />
                ))}
              </div>
            </section>
          )}

          {dismissed.length > 0 && (
            <section>
              <h3 style={{
                fontSize: 'var(--fs-md)',
                fontWeight: 'var(--fw-semibold)',
                color: 'var(--text)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                margin: '0 0 12px',
                opacity: 0.6,
              }}>
                Historial ({dismissed.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: 0.5 }}>
                {dismissed.map(a => (
                  <AlertCard key={a.id} alert={a} expanded />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
