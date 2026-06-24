import type { RawIndicators, IAIBreakdown, Rating, IAIEntry } from '../types'

const BOUNDS = {
  m2Privado: { best: 10, worst: 250 },
  baseMonetaria: { best: 10, worst: 250 },
  inflacionMensual: { best: 1, worst: 20 },
  inflacionInteranual: { best: 10, worst: 300 },
  remExpectativa: { best: 10, worst: 250 },
  brechaCambiaria: { best: 0, worst: 250 },
  deudaPBI: { best: 20, worst: 180 },
  badlarReal: { best: 15, worst: -50 },
  riesgoPais: { best: 300, worst: 2500 },
} as const

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max)
}

function scoreLower(v: number, best: number, worst: number): number {
  return clamp((100 * (worst - v)) / (worst - best), 0, 100)
}

function scoreHigher(v: number, best: number, worst: number): number {
  return clamp((100 * (v - worst)) / (best - worst), 0, 100)
}

function getRating(score: number): Rating {
  if (score >= 80) return 'Muy Atractivo'
  if (score >= 60) return 'Atractivo'
  if (score >= 40) return 'Moderado'
  if (score >= 20) return 'Poco Atractivo'
  return 'Alto Riesgo'
}

export function computeIAI(raw: RawIndicators): {
  score: number
  breakdown: IAIBreakdown
  drivers: { positive: string; negative: string }
} {
  const emM2 = scoreLower(raw.m2PrivadoVar, BOUNDS.m2Privado.best, BOUNDS.m2Privado.worst)
  const emBase = scoreLower(raw.baseMonetariaVar, BOUNDS.baseMonetaria.best, BOUNDS.baseMonetaria.worst)
  const estabilidadMonetaria = Math.round((emM2 + emBase) / 2)

  const infM = scoreLower(raw.inflacionMensual, BOUNDS.inflacionMensual.best, BOUNDS.inflacionMensual.worst)
  const infI = scoreLower(raw.inflacionInteranual, BOUNDS.inflacionInteranual.best, BOUNDS.inflacionInteranual.worst)
  const infR = scoreLower(raw.remExpectativa, BOUNDS.remExpectativa.best, BOUNDS.remExpectativa.worst)
  const inflacion = Math.round(infM * 0.2 + infI * 0.4 + infR * 0.4)

  const riesgoCambiario = Math.round(
    scoreLower(raw.brechaCambiaria, BOUNDS.brechaCambiaria.best, BOUNDS.brechaCambiaria.worst)
  )

  const sostenibilidadFiscal = Math.round(
    scoreLower(raw.deudaPBI, BOUNDS.deudaPBI.best, BOUNDS.deudaPBI.worst)
  )

  const retornoReal = Math.round(
    scoreHigher(raw.badlarReal, BOUNDS.badlarReal.best, BOUNDS.badlarReal.worst)
  )

  const riesgoPais = Math.round(
    scoreLower(raw.riesgoPais, BOUNDS.riesgoPais.best, BOUNDS.riesgoPais.worst)
  )

  const score = Math.round(
    estabilidadMonetaria * 0.20 +
    inflacion * 0.25 +
    riesgoCambiario * 0.10 +
    sostenibilidadFiscal * 0.10 +
    retornoReal * 0.10 +
    riesgoPais * 0.25
  )

  const breakdownNames: Array<[keyof IAIBreakdown, string]> = [
    ['estabilidadMonetaria', 'Estabilidad Monetaria'],
    ['inflacion', 'Inflación'],
    ['riesgoCambiario', 'Riesgo Cambiario'],
    ['sostenibilidadFiscal', 'Sostenibilidad Fiscal'],
    ['retornoReal', 'Retorno Real'],
    ['riesgoPais', 'Riesgo País'],
  ]

  const values: IAIBreakdown = {
    estabilidadMonetaria,
    inflacion,
    riesgoCambiario,
    sostenibilidadFiscal,
    retornoReal,
    riesgoPais,
  }

  const sorted = [...breakdownNames].sort(
    (a, b) => values[a[0]] - values[b[0]]
  )

  const bestKey = sorted[sorted.length - 1]?.[0]
  const bestLabel = breakdownNames.find(([k]) => k === bestKey)?.[1] ?? ''
  const worstKey = sorted[0]?.[0]
  const worstLabel = sorted[0]?.[1] ?? ''

  const drivers = {
    positive: `${bestLabel} (${values[bestKey]} pts)`,
    negative: `${worstLabel} (${values[worstKey]} pts)`,
  }

  return { score, breakdown: values, drivers }
}

export function computeIAIFromRaw(
  rawByMonth: Record<string, RawIndicators>
): IAIEntry[] {
  return Object.entries(rawByMonth)
    .map(([fecha, raw]) => {
      const { score, breakdown, drivers } = computeIAI(raw)
      return {
        fecha,
        score,
        rating: getRating(score),
        breakdown,
        drivers,
      }
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export { getRating }
