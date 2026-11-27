import type { BcraVariable, BcraDataPoint, BcraApiResponse } from '../types'

const BASE = 'https://api.bcra.gob.ar/estadisticas/v4.0'
const endpoint = (path: string) => `${BASE}${path}`

// BCRA catalog identifiers: variable 15 is the daily monetary-base balance
// (millions of ARS); variable 35 is private-bank BADLAR expressed as an
// effective annual rate. These are intentionally explicit because text-only
// matching can select a balance instead of a rate, or BADLAR TNA instead of EA.
export const BCRA_SERIES = {
  monetaryBaseBalance: 15,
  privateBadlarEffectiveAnnual: 35,
} as const

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

let catalogCache: BcraVariable[] | null = null
let catalogPromise: Promise<BcraVariable[]> | null = null

export async function fetchBcraCatalog(): Promise<BcraVariable[]> {
  if (catalogCache) return catalogCache
  if (catalogPromise) return catalogPromise

  catalogPromise = (async () => {
    const res = await fetch(endpoint('/Monetarias'))
    if (!res.ok) throw new Error(`BCRA respondió HTTP ${res.status}`)
    const json: BcraApiResponse<BcraVariable> = await res.json()
    if (!Array.isArray(json.results)) throw new Error('Respuesta inválida del catálogo BCRA')
    catalogCache = json.results
    return catalogCache
  })()

  try {
    return await catalogPromise
  } catch (error) {
    catalogPromise = null
    throw error
  }
}

export async function findVariableId(
  keyword: string,
  fallbackKeyword?: string
): Promise<number | null> {
  const catalog = await fetchBcraCatalog()
  const kw = normalize(keyword)

  let matches = catalog.filter((v) =>
    normalize(v.descripcion).includes(kw)
  )

  if (matches.length === 0 && fallbackKeyword) {
    const fk = normalize(fallbackKeyword)
    matches = catalog.filter((v) =>
      normalize(v.descripcion).includes(fk)
    )
  }

  if (matches.length === 0) return null
  if (matches.length === 1) return matches[0].idVariable

  matches.sort((a, b) => {
    if (a.periodicidad !== b.periodicidad) {
      return a.periodicidad === 'D' ? -1 : 1
    }
    return a.descripcion.length - b.descripcion.length
  })

  return matches[0].idVariable
}

export async function fetchVariableData(
  idVariable: number,
  desde?: string,
  hasta?: string
): Promise<BcraDataPoint[]> {
  let path = `/Monetarias/${idVariable}`
  const params = new URLSearchParams()
  if (desde) params.set('desde', desde)
  if (hasta) params.set('hasta', hasta)
  params.set('limit', '2000')
  const qs = params.toString()
  if (qs) path += `?${qs}`

  const res = await fetch(endpoint(path))
  if (!res.ok) throw new Error(`BCRA respondió HTTP ${res.status}`)
  const json: BcraApiResponse<{ idVariable: number; detalle: BcraDataPoint[] }> =
    await res.json()
  const detalle = json.results?.[0]?.detalle
  if (!Array.isArray(detalle)) throw new Error('Respuesta inválida de datos BCRA')
  return detalle
}

export function findLatestValue(data: BcraDataPoint[]): number | null {
  if (data.length === 0) return null
  return data.reduce((latest, curr) =>
    new Date(curr.fecha) > new Date(latest.fecha) ? curr : latest
  ).valor
}

export function findLatestByMonth(
  data: BcraDataPoint[]
): Record<string, number> {
  const byMonth: Record<string, number> = {}
  const latestDateByMonth: Record<string, string> = {}
  for (const d of data) {
    if (!Number.isFinite(d.valor)) continue
    const month = d.fecha.slice(0, 7)
    if (!latestDateByMonth[month] || d.fecha > latestDateByMonth[month]) {
      byMonth[month] = d.valor
      latestDateByMonth[month] = d.fecha
    }
  }
  return byMonth
}

/**
 * Convert a daily balance series to year-over-year changes in calendar-month
 * average balances. BCRA's daily balance series omit non-business days, so
 * carry the last reported balance forward when calculating each calendar
 * month's average. Partial months are excluded.
 */
export function monthlyAverageYearOverYearChange(
  data: BcraDataPoint[],
): BcraDataPoint[] {
  const byDate = new Map<string, number>()
  for (const point of data) {
    const date = point.fecha.slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(point.valor)) {
      byDate.set(date, point.valor)
    }
  }

  const sorted = [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))
  if (sorted.length === 0) return []

  const firstDate = sorted[0][0]
  const lastDate = sorted.at(-1)![0]
  const firstTime = Date.parse(`${firstDate}T00:00:00Z`)
  const lastTime = Date.parse(`${lastDate}T00:00:00Z`)
  let pointIndex = 0
  let currentValue: number | null = null
  const monthlyTotals = new Map<string, { sum: number; days: number }>()

  for (let time = firstTime; time <= lastTime; time += 86_400_000) {
    const date = new Date(time).toISOString().slice(0, 10)
    while (pointIndex < sorted.length && sorted[pointIndex][0] <= date) {
      currentValue = sorted[pointIndex][1]
      pointIndex += 1
    }
    if (currentValue === null) continue

    const month = date.slice(0, 7)
    const total = monthlyTotals.get(month) ?? { sum: 0, days: 0 }
    total.sum += currentValue
    total.days += 1
    monthlyTotals.set(month, total)
  }

  const averages = new Map<string, number>()
  for (const [month, total] of monthlyTotals) {
    const [year, monthNumber] = month.split('-').map(Number)
    const monthStart = `${month}-01`
    const monthEnd = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10)
    if (monthStart < firstDate || monthEnd > lastDate || total.days === 0) continue
    averages.set(month, total.sum / total.days)
  }

  const result: BcraDataPoint[] = []
  for (const [month, average] of averages) {
    const [year, monthNumber] = month.split('-')
    const priorYearMonth = `${Number(year) - 1}-${monthNumber}`
    const priorYearAverage = averages.get(priorYearMonth)
    if (priorYearAverage === undefined || priorYearAverage === 0) continue

    const [numericYear, numericMonth] = month.split('-').map(Number)
    const monthEnd = new Date(Date.UTC(numericYear, numericMonth, 0))
      .toISOString()
      .slice(0, 10)
    result.push({
      fecha: monthEnd,
      valor: ((average / priorYearAverage) - 1) * 100,
    })
  }

  return result.sort((a, b) => a.fecha.localeCompare(b.fecha))
}
