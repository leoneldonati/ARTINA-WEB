import { useState, useCallback } from 'react'

const STORAGE_KEY = 'artina:dismissals'
const EXPIRY_MS = 60 * 60 * 1000

interface Dismissal {
  ruleId: string
  timestamp: number
}

function loadDismissals(): Dismissal[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveDismissals(dismissals: Dismissal[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dismissals))
  } catch {
    /* localStorage not available */
  }
}

function pruneExpired(dismissals: Dismissal[]): Dismissal[] {
  const cutoff = Date.now() - EXPIRY_MS
  return dismissals.filter(d => d.timestamp > cutoff)
}

export function useAlertHistory() {
  const [dismissals, setDismissals] = useState<Dismissal[]>(() => pruneExpired(loadDismissals()))

  const dismiss = useCallback((ruleId: string) => {
    setDismissals(prev => {
      const updated = pruneExpired([...prev, { ruleId, timestamp: Date.now() }])
      saveDismissals(updated)
      return updated
    })
  }, [])

  const isDismissed = useCallback(
    (ruleId: string) => dismissals.some(d => d.ruleId === ruleId),
    [dismissals],
  )

  const activeRuleIds = useCallback(
    () => dismissals.map(d => d.ruleId),
    [dismissals],
  )

  return { dismiss, isDismissed, activeRuleIds: activeRuleIds() }
}
