import { useEffect } from 'react'
import type { AlertInstance } from './types'
import AlertCard from './AlertCard'
import type { AlertSeverity } from './types'

interface Props {
  alerts: AlertInstance[]
  open: boolean
  onClose: () => void
  onDismiss: (ruleId: string) => void
  highestSeverity: AlertSeverity | null
}

const severityColors: Record<string, string> = {
  critical: 'var(--red)',
  warning: '#f97316',
  positive: 'var(--green)',
  info: 'var(--blue)',
}

export default function AlertPanel({ alerts, open, onClose, onDismiss, highestSeverity }: Props) {
  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <>
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          zIndex: 299,
        }}
      />
      <aside style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: 380,
        maxWidth: '100vw',
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border)',
        boxShadow: '-4px 0 24px rgba(0,0,0,0.3)',
        zIndex: 300,
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '1px solid var(--border)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 'var(--fs-lg)' }}>🔔</span>
            <h2 style={{
              fontSize: 'var(--fs-md)',
              fontWeight: 'var(--fw-bold)',
              color: 'var(--text-h)',
              margin: 0,
            }}>
              Alertas
            </h2>
            {alerts.length > 0 && (
              <span style={{
                background: highestSeverity ? severityColors[highestSeverity] : 'var(--text)',
                color: '#fff',
                fontSize: 'var(--fs-xs)',
                fontWeight: 'var(--fw-bold)',
                padding: '1px 7px',
                borderRadius: 10,
                lineHeight: '18px',
              }}>
                {alerts.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text)',
              fontSize: 20,
              cursor: 'pointer',
              padding: 0,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {alerts.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              color: 'var(--text)',
              fontSize: 'var(--fs-sm)',
              textAlign: 'center',
              opacity: 0.7,
            }}>
              <span style={{ fontSize: 40, marginBottom: 12 }}>✅</span>
              <p style={{ margin: 0 }}>Sin alertas activas</p>
              <p style={{ margin: '4px 0 0', fontSize: 'var(--fs-xs)' }}>Los indicadores están en zona neutral</p>
            </div>
          ) : (
            alerts.map(a => (
              <AlertCard key={a.id} alert={a} onDismiss={onDismiss} />
            ))
          )}
        </div>

        <a
          href="/alertas"
          style={{
            display: 'block',
            textAlign: 'center',
            padding: '12px 20px',
            borderTop: '1px solid var(--border)',
            color: 'var(--blue)',
            fontSize: 'var(--fs-sm)',
            fontWeight: 'var(--fw-semibold)',
            textDecoration: 'none',
          }}
        >
          Ver todas las alertas →
        </a>
      </aside>
    </>
  )
}
