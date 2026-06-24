import { useAlerts } from './useAlerts'
import { useAlertHistory } from './useAlertHistory'
import type { AlertSeverity } from './types'

const dotColors: Record<string, string> = {
  critical: 'var(--red)',
  warning: '#f97316',
  positive: 'var(--green)',
  info: 'var(--blue)',
}

export default function AlertCount() {
  const { alerts, highestSeverity } = useAlerts()
  const { isDismissed } = useAlertHistory()

  const active = alerts.filter(a => !isDismissed(a.ruleId))

  if (active.length === 0) return null

  const color = highestSeverity ? dotColors[highestSeverity] : 'var(--text)'

  return (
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
      marginLeft: 'auto',
    }}>
      {active.length}
    </span>
  )
}
