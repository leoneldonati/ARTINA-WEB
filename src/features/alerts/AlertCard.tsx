import type { AlertInstance } from './types'

interface Props {
  alert: AlertInstance
  onDismiss?: (ruleId: string) => void
  expanded?: boolean
}

const severityConfig = {
  critical: { border: 'var(--red)', bg: 'var(--red-dim)', text: '#fca5a5' },
  warning: { border: '#f97316', bg: '#9a3412', text: '#fdba74' },
  positive: { border: 'var(--green)', bg: '#166534', text: '#86efac' },
  info: { border: 'var(--blue)', bg: '#1e3a5f', text: '#93c5fd' },
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'ahora'
  if (mins < 60) return `hace ${mins} min`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `hace ${hrs}h`
  const days = Math.floor(hrs / 24)
  return `hace ${days}d`
}

export default function AlertCard({ alert, onDismiss, expanded }: Props) {
  const cfg = severityConfig[alert.severity]
  const content = (
    <div style={{
      display: 'flex',
      gap: 12,
      padding: '12px 16px',
      borderLeft: `4px solid ${cfg.border}`,
      background: 'var(--surface)',
      borderRadius: 10,
      transition: 'background 0.1s',
    }}>
      <span style={{ fontSize: 'var(--fs-lg)', lineHeight: 1.4 }}>{alert.icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
          <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 'var(--fw-semibold)', color: cfg.text }}>
            {alert.title}
          </span>
          <span style={{
            fontSize: 'var(--fs-xs)',
            color: 'var(--text)',
            opacity: 0.6,
            marginLeft: 'auto',
          }}>
            {timeAgo(alert.timestamp)}
          </span>
        </div>
        <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text)', margin: 0, lineHeight: 1.4 }}>
          {alert.message}
        </p>
      </div>
      {onDismiss && (
        <button
          onClick={(e) => { e.stopPropagation(); onDismiss(alert.ruleId) }}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text)',
            cursor: 'pointer',
            fontSize: 'var(--fs-lg)',
            lineHeight: 1,
            opacity: 0.5,
            padding: 0,
          }}
          title="Descartar"
        >
          ×
        </button>
      )}
    </div>
  )

  if (expanded) {
    return content
  }

  return (
    <a
      href={alert.link ?? '#'}
      style={{ textDecoration: 'none', display: 'block' }}
      onMouseEnter={(e) => { e.currentTarget.querySelector('div')!.style.background = 'var(--surface2)' }}
      onMouseLeave={(e) => { e.currentTarget.querySelector('div')!.style.background = 'var(--surface)' }}
    >
      {content}
    </a>
  )
}
