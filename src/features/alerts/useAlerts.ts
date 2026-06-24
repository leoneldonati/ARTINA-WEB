import { useMemo } from 'react'
import { useDolar } from '../../hooks/useDolar'
import { useInversionIndex } from '../../hooks/useInversionIndex'
import { useRiesgoPais } from '../../hooks/useRiesgoPais'
import { useUva } from '../../hooks/useUva'
import { usePlazoFijo } from '../../hooks/usePlazoFijo'
import { useBcraVariable } from '../../hooks/useBcraVariable'
import { RULES } from './rules'
import type { AlertDataContext, AlertInstance, AlertSeverity } from './types'

export interface UseAlertsResult {
  alerts: AlertInstance[]
  activeCount: number
  highestSeverity: AlertSeverity | null
  loading: boolean
}

const SEVERITY_ORDER: AlertSeverity[] = ['critical', 'warning', 'positive', 'info']

function last6Trend(scores: number[]): number | null {
  if (scores.length < 2) return null
  const last = scores[scores.length - 1]
  const first = scores[0]
  return last - first
}

export function useAlerts(): UseAlertsResult {
  const { blue, oficial, brecha } = useDolar()
  const { current: iai, history: iaiHistory, loading: iaiLoading } = useInversionIndex()
  const { current: rp, trend30, loading: rpLoading } = useRiesgoPais()
  const uva = useUva()
  const { topTna, loading: pfLoading } = usePlazoFijo()
  const infMensual = useBcraVariable('Inflación mensual')
  const infInteranual = useBcraVariable('Inflación interanual')
  const badlar = useBcraVariable('BADLAR')

  const ctx: AlertDataContext = useMemo(() => {
    const scores = iaiHistory.map(e => e.score)
    return {
      dolares: {
        blue: blue?.venta ?? null,
        oficial: oficial?.venta ?? null,
        brecha,
      },
      inversion: {
        score: iai?.score ?? null,
        rating: iai?.rating ?? null,
        trend: last6Trend(scores),
      },
      riesgoPais: {
        current: rp,
        trend30,
      },
      inflacion: {
        mensual: infMensual.value,
        interanual: infInteranual.value,
      },
      badlar: badlar.value,
      uva: {
        current: uva.current,
        change30d: uva.change30d,
        change12m: uva.change12m,
      },
      plazoFijo: {
        topTna,
      },
    }
  }, [blue, oficial, brecha, iai, iaiHistory, rp, trend30, uva, topTna, infMensual.value, infInteranual.value, badlar.value])

  const alerts: AlertInstance[] = useMemo(() => {
    const now = Date.now()
    const result: AlertInstance[] = []
    for (const rule of RULES) {
      const evaluation = rule.evaluate(ctx)
      if (evaluation) {
        result.push({
          id: `alert-${now}-${rule.id}`,
          ruleId: rule.id,
          title: rule.title,
          message: evaluation.message,
          severity: rule.severity,
          icon: rule.icon,
          timestamp: now,
          link: rule.link,
        })
      }
    }
    return result
  }, [ctx])

  const activeCount = alerts.length
  const highestSeverity: AlertSeverity | null = useMemo(() => {
    if (alerts.length === 0) return null
    for (const s of SEVERITY_ORDER) {
      if (alerts.some(a => a.severity === s)) return s
    }
    return null
  }, [alerts])

  const loading = iaiLoading || rpLoading || pfLoading || infMensual.loading || infInteranual.loading || badlar.loading || uva.loading

  return { alerts, activeCount, highestSeverity, loading }
}
