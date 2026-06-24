import { useState } from 'react'
import { useAlerts } from './useAlerts'
import { useAlertHistory } from './useAlertHistory'
import AlertBadge from './AlertBadge'
import AlertPanel from './AlertPanel'

export default function SidebarAlertWidget() {
  const { alerts, activeCount, highestSeverity } = useAlerts()
  const { dismiss, isDismissed } = useAlertHistory()
  const [panelOpen, setPanelOpen] = useState(false)

  const active = alerts.filter(a => !isDismissed(a.ruleId))

  return (
    <>
      <AlertBadge
        count={active.length}
        highestSeverity={highestSeverity}
        onClick={() => setPanelOpen(true)}
      />
      <AlertPanel
        alerts={active}
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        onDismiss={dismiss}
        highestSeverity={highestSeverity}
      />
    </>
  )
}
