import type { AlertSeverity } from './types'

interface Props {
  count: number
  highestSeverity: AlertSeverity | null
  onClick: () => void
}

const dotColors: Record<string, string> = {
  critical: 'var(--red)',
  warning: '#f97316',
  positive: 'var(--green)',
  info: 'var(--blue)',
}

export default function AlertBadge({ count, highestSeverity, onClick }: Props) {
  const color = highestSeverity ? dotColors[highestSeverity] : 'var(--text)'

  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '10px 12px',
        borderRadius: 8,
        fontSize: 'var(--fs-md)',
        fontWeight: 'var(--fw-medium)',
        textDecoration: 'none',
        color: count > 0 ? 'var(--text-h)' : 'var(--text)',
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        transition: 'all 0.15s',
        width: '100%',
        textAlign: 'left',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--surface2)' }}
      onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent' }}
    >
      <span style={{ fontSize: 'var(--fs-lg)', lineHeight: 1 }}>🔔</span>
      <span style={{ flex: 1 }}>Alertas</span>
      {count > 0 && (
        <span style={{
          background: color,
          color: '#fff',
          fontSize: 'var(--fs-xs)',
          fontWeight: 'var(--fw-bold)',
          padding: '1px 7px',
          borderRadius: 10,
          lineHeight: '18px',
          minWidth: 20,
          textAlign: 'center',
          animation: count > 0 ? 'pulse 2s ease-in-out infinite' : 'none',
        }}>
          {count}
        </span>
      )}
    </button>
  )
}
