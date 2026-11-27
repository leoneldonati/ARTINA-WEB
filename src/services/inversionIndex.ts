import type { RawIndicators, IAIBreakdown, Rating, IAIEntry } from '../types'

const BOUNDS = {
  m2Privado: { best: 10, worst: 250 },
  baseMonetaria: { best: 10, worst: 250 },
  inflacionMensual: { best: 1, worst: 20 },
  inflacionInteranual: { best: 10, worst: 300 },
  remExpectativa: { best: 10, worst: 250 },
  brechaCambiaria: { best: 0, worst: 250 },
  resultadoPrimarioPbi: { best: 2, worst: -6 },
  resultadoFinancieroPbi: { best: 1, worst: -8 },
  badlarReal: { best: 15, worst: -50 },
  riesgoPais: { best: 300, worst: 2500 },
} as const

const DIMENSION_WEIGHTS: Record<keyof IAIBreakdown, number> = {
  estabilidadMonetaria: 0.20,
  inflacion: 0.25,
  riesgoCambiario: 0.10,
  sostenibilidadFiscal: 0.10,
  retornoReal: 0.10,
  riesgoPais: 0.25,
}

const SCORED_DIMENSIONS: (keyof IAIBreakdown)[] = [
  'estabilidadMonetaria',
  'inflacion',
  'riesgoCambiario',
  'sostenibilidadFiscal',
  'retornoReal',
  'riesgoPais',
]

const MINIMUM_DIMENSIONS = 4

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max)
}

function scoreLower(v: number | null, best: number, worst: number): number | null {
  if (v === null || !Number.isFinite(v)) return null
  return clamp((100 * (worst - v)) / (worst - best), 0, 100)
}

function scoreHigher(v: number | null, best: number, worst: number): number | null {
  if (v === null || !Number.isFinite(v)) return null
  return clamp((100 * (v - worst)) / (best - worst), 0, 100)
}

function roundScore(value: number | null): number | null {
  return value === null ? null : Math.round(value)
}

function computeFiscalSustainabilityScore(raw: RawIndicators): number | null {
  const primary = scoreHigher(
    raw.resultadoPrimarioPbi,
    BOUNDS.resultadoPrimarioPbi.best,
    BOUNDS.resultadoPrimarioPbi.worst,
  )
  const financial = scoreHigher(
    raw.resultadoFinancieroPbi,
    BOUNDS.resultadoFinancieroPbi.best,
    BOUNDS.resultadoFinancieroPbi.worst,
  )
  const parts = [
    { score: primary, weight: 0.6 },
    { score: financial, weight: 0.4 },
  ].filter((part): part is { score: number; weight: number } => part.score !== null)

  return parts.length
    ? Math.round(parts.reduce((sum, part) => sum + part.score * part.weight, 0) /
        parts.reduce((sum, part) => sum + part.weight, 0))
    : null
}

/**
 * Fisher real rate, with both inputs expressed as percentages over the same
 * period. The result is ex post when inflation is observed and ex ante only
 * when the inflation input is a forecast over the matching horizon.
 */
export function computeRealRate(
  nominalPercent: number | null,
  inflationPercent: number | null,
): number | null {
  if (
    nominalPercent === null ||
    inflationPercent === null ||
    !Number.isFinite(nominalPercent) ||
    !Number.isFinite(inflationPercent) ||
    nominalPercent <= -100 ||
    inflationPercent <= -100
  ) {
    return null
  }

  return ((1 + nominalPercent / 100) / (1 + inflationPercent / 100) - 1) * 100
}

/**
 * Fisher real rate for effective annual percentages.
 */
export function computeAnnualRealRate(
  effectiveAnnualPercent: number | null,
  inflationAnnualPercent: number | null,
): number | null {
  return computeRealRate(effectiveAnnualPercent, inflationAnnualPercent)
}

/**
 * Calculate annual ex-post real rates only for months where both series
 * have observations. This prevents pairing a current rate with older CPI.
 */
export function computeAnnualRealRateByMonth(
  nominalByMonth: Record<string, number>,
  inflationByMonth: Record<string, number>,
): Record<string, number> {
  const ratesByMonth: Record<string, number> = {}
  for (const month of Object.keys(nominalByMonth)) {
    if (!(month in inflationByMonth)) continue
    const rate = computeAnnualRealRate(nominalByMonth[month], inflationByMonth[month])
    if (rate !== null) ratesByMonth[month] = rate
  }
  return ratesByMonth
}

function getRating(score: number): Rating {
  if (score >= 80) return 'Muy Alto'
  if (score >= 60) return 'Alto'
  if (score >= 40) return 'Medio'
  if (score >= 20) return 'Bajo'
  return 'Muy Bajo'
}

export function computeIAI(raw: RawIndicators): {
  score: number | null
  coverage: number
  breakdown: IAIBreakdown
  drivers: { positive: string; negative: string }
} {
  const emM2 = scoreLower(raw.m2PrivadoVar, BOUNDS.m2Privado.best, BOUNDS.m2Privado.worst)
  const emBase = scoreLower(raw.baseMonetariaVar, BOUNDS.baseMonetaria.best, BOUNDS.baseMonetaria.worst)
  const monetaryScores = [emM2, emBase].filter((value): value is number => value !== null)

  const infM = scoreLower(raw.inflacionMensual, BOUNDS.inflacionMensual.best, BOUNDS.inflacionMensual.worst)
  const infI = scoreLower(raw.inflacionInteranual, BOUNDS.inflacionInteranual.best, BOUNDS.inflacionInteranual.worst)
  const infR = scoreLower(raw.remExpectativa, BOUNDS.remExpectativa.best, BOUNDS.remExpectativa.worst)
  const inflationParts = [
    { score: infM, weight: 0.2 },
    { score: infI, weight: 0.4 },
    { score: infR, weight: 0.4 },
  ].filter((part): part is { score: number; weight: number } => part.score !== null)

  const breakdown: IAIBreakdown = {
    estabilidadMonetaria: monetaryScores.length
      ? Math.round(monetaryScores.reduce((sum, value) => sum + value, 0) / monetaryScores.length)
      : null,
    inflacion: inflationParts.length
      ? Math.round(
          inflationParts.reduce((sum, part) => sum + part.score * part.weight, 0) /
          inflationParts.reduce((sum, part) => sum + part.weight, 0),
        )
      : null,
    riesgoCambiario: roundScore(
      scoreLower(
        raw.brechaCambiaria,
        BOUNDS.brechaCambiaria.best,
        BOUNDS.brechaCambiaria.worst,
      ),
    ),
    sostenibilidadFiscal: computeFiscalSustainabilityScore(raw),
    retornoReal: roundScore(
      scoreHigher(raw.badlarRealExPost, BOUNDS.badlarReal.best, BOUNDS.badlarReal.worst),
    ),
    riesgoPais: roundScore(scoreLower(raw.riesgoPais, BOUNDS.riesgoPais.best, BOUNDS.riesgoPais.worst)),
  }

  const available = SCORED_DIMENSIONS.filter((key) => breakdown[key] !== null)
  const coverage = available.length
  const weightTotal = available.reduce((sum, key) => sum + DIMENSION_WEIGHTS[key], 0)
  const weightedScore = available.reduce(
    (sum, key) => sum + (breakdown[key] ?? 0) * DIMENSION_WEIGHTS[key],
    0,
  )
  const score = coverage >= MINIMUM_DIMENSIONS && weightTotal > 0
    ? Math.round(weightedScore / weightTotal)
    : null

  const labels: Record<keyof IAIBreakdown, string> = {
    estabilidadMonetaria: 'Estabilidad Monetaria',
    inflacion: 'Inflación',
    riesgoCambiario: 'Riesgo Cambiario',
    sostenibilidadFiscal: 'Sostenibilidad Fiscal',
    retornoReal: 'Retorno Real (ex post)',
    riesgoPais: 'Riesgo País',
  }
  const sorted = available
    .map((key) => ({ key, score: breakdown[key] as number }))
    .sort((a, b) => a.score - b.score)
  const best = sorted[sorted.length - 1]
  const worst = sorted[0]

  return {
    score,
    coverage,
    breakdown,
    drivers: {
      positive: best ? `${labels[best.key]} (${best.score} pts)` : '',
      negative: worst ? `${labels[worst.key]} (${worst.score} pts)` : '',
    },
  }
}

export function computeIAIFromRaw(
  rawByMonth: Record<string, RawIndicators>
): IAIEntry[] {
  return Object.entries(rawByMonth)
    .map(([fecha, raw]) => {
      const { score, coverage, breakdown, drivers } = computeIAI(raw)
      if (score === null) return null
      return {
        fecha,
        score,
        rating: getRating(score),
        coverage,
        breakdown,
        drivers,
      }
    })
    .filter((entry): entry is IAIEntry => entry !== null)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function sameIAIDimensions(a: IAIBreakdown, b: IAIBreakdown): boolean {
  return (Object.keys(a) as (keyof IAIBreakdown)[]).every(
    (key) => (a[key] === null) === (b[key] === null),
  )
}

export { getRating }
