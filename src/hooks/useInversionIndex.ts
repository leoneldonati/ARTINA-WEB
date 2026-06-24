import { useMemo } from 'react'
import { useBcraVariable } from './useBcraVariable'
import { useDolar } from './useDolar'
import { useRiesgoPais } from './useRiesgoPais'
import { computeIAI, getRating } from '../services/inversionIndex'
import type { IAIEntry, RawIndicators, IAIBreakdown, Rating } from '../types'

interface UseInversionIndexResult {
  current: {
    score: number
    rating: Rating
    breakdown: IAIBreakdown
    drivers: { positive: string; negative: string }
  } | null
  history: IAIEntry[]
  loading: boolean
  error: string | null
}

const DEUDA_PBI_DEFAULT = 50

function createEmptyRaw(): RawIndicators {
  return {
    m2PrivadoVar: 0,
    baseMonetariaVar: 0,
    inflacionMensual: 0,
    inflacionInteranual: 0,
    remExpectativa: 0,
    brechaCambiaria: 0,
    deudaPBI: DEUDA_PBI_DEFAULT,
    badlarReal: 0,
    riesgoPais: 1000,
  }
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7)
}

export function useInversionIndex(): UseInversionIndexResult {
  const m2 = useBcraVariable('M2 privado')
  const base = useBcraVariable('Base monetaria')
  const infMensual = useBcraVariable('Inflación mensual')
  const infInteranual = useBcraVariable('Inflación interanual')
  const rem = useBcraVariable('mediana')
  const badlar = useBcraVariable('BADLAR')
  const { brecha } = useDolar()
  const { history: rpHistory, current: rpCurrent } = useRiesgoPais()

  const rpByMonth = useMemo(() => {
    const byMonth: Record<string, number> = {}
    if (rpCurrent !== null) {
      const now = new Date()
      byMonth[getMonthKey(now.toISOString())] = rpCurrent
    }
    for (const entry of rpHistory) {
      byMonth[getMonthKey(entry.fecha)] = entry.valor
    }
    return byMonth
  }, [rpHistory, rpCurrent])

  const allMonths = useMemo(() => {
    const monthSet = new Set<string>()

    const sources = [
      m2.byMonth, base.byMonth, infMensual.byMonth,
      infInteranual.byMonth, rem.byMonth, badlar.byMonth,
      rpByMonth,
    ]
    for (const src of sources) {
      for (const month of Object.keys(src)) {
        monthSet.add(month)
      }
    }

    return [...monthSet].sort()
  }, [m2.byMonth, base.byMonth, infMensual.byMonth, infInteranual.byMonth, rem.byMonth, badlar.byMonth, rpByMonth])

  const error = useMemo(() => {
    if (m2.loading || base.loading || infMensual.loading || infInteranual.loading || rem.loading || badlar.loading) {
      return null
    }
    const errors = [m2.error, base.error, infMensual.error, infInteranual.error, rem.error, badlar.error].filter(Boolean)
    return errors.length > 0 ? errors.join('; ') : null
  }, [m2, base, infMensual, infInteranual, rem, badlar])

  const { current, history } = useMemo(() => {
    const isLoading =
      m2.loading || base.loading || infMensual.loading || infInteranual.loading || rem.loading || badlar.loading

    if (isLoading) return { current: null, history: [] }
    if (error) return { current: null, history: [] }

    const entries: IAIEntry[] = []

    const latestMonth = allMonths.length > 0 ? allMonths[allMonths.length - 1] : null

    for (const month of allMonths) {
      const raw = createEmptyRaw()

      raw.m2PrivadoVar = m2.byMonth[month] ?? raw.m2PrivadoVar
      raw.baseMonetariaVar = base.byMonth[month] ?? raw.baseMonetariaVar
      raw.inflacionMensual = infMensual.byMonth[month] ?? raw.inflacionMensual
      raw.inflacionInteranual = infInteranual.byMonth[month] ?? raw.inflacionInteranual
      raw.remExpectativa = rem.byMonth[month] ?? raw.remExpectativa
      raw.badlarReal = badlar.byMonth[month] ?? raw.badlarReal
      if (month === latestMonth) {
        raw.brechaCambiaria = brecha ?? raw.brechaCambiaria
      }
      raw.riesgoPais = rpByMonth[month] ?? raw.riesgoPais

      const { score, breakdown, drivers } = computeIAI(raw)
      entries.push({
        fecha: month,
        score,
        rating: getRating(score),
        breakdown: { ...breakdown },
        drivers,
      })
    }

    const currentEntry = entries.length > 0 ? entries[entries.length - 1] : null
    const current = currentEntry
      ? {
          score: currentEntry.score,
          rating: currentEntry.rating,
          breakdown: currentEntry.breakdown,
          drivers: currentEntry.drivers,
        }
      : null

    return { current, history: entries }
  }, [allMonths, error, m2, base, infMensual, infInteranual, rem, badlar, brecha, rpByMonth])

  const loading =
    m2.loading || base.loading || infMensual.loading || infInteranual.loading || rem.loading || badlar.loading

  return { current, history, loading, error }
}
