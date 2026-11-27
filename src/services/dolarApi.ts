import type { DolarCotizacion } from '../types'

const ENDPOINT = 'https://dolarapi.com/v1/dolares'
const HISTORICAL_ENDPOINT = 'https://api.argentinadatos.com/v1/cotizaciones/dolares'
const HISTORICAL_CACHE_TTL = 30 * 60 * 1000

interface DolarHistoricalEntry {
  casa: 'blue' | 'oficial'
  fecha: string
  venta: number
}

let monthlyBrechaCache: { value: Record<string, number>; cachedAt: number } | null = null
let monthlyBrechaPromise: Promise<Record<string, number>> | null = null

export async function fetchDolares(): Promise<DolarCotizacion[]> {
  const res = await fetch(ENDPOINT)
  if (!res.ok) throw new Error(`DolarAPI respondió HTTP ${res.status}`)
  const data: unknown = await res.json()
  if (!Array.isArray(data)) throw new Error('Respuesta inválida de DolarAPI')
  return data as DolarCotizacion[]
}

export function computeBrecha(
  blueVenta: number,
  oficialVenta: number
): number {
  if (oficialVenta === 0) return 0
  return ((blueVenta - oficialVenta) / oficialVenta) * 100
}

function isDolarHistoricalEntry(value: unknown, casa: 'blue' | 'oficial'): value is DolarHistoricalEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return entry.casa === casa &&
    typeof entry.fecha === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.fecha) &&
    typeof entry.venta === 'number' &&
    Number.isFinite(entry.venta) &&
    entry.venta > 0
}

async function fetchDolarHistory(casa: 'blue' | 'oficial'): Promise<DolarHistoricalEntry[]> {
  const res = await fetch(`${HISTORICAL_ENDPOINT}/${casa}`)
  if (!res.ok) throw new Error(`ArgentinaDatos respondió HTTP ${res.status}`)
  const data: unknown = await res.json()
  if (!Array.isArray(data)) throw new Error('Respuesta histórica de cotizaciones inválida')
  return data.filter((entry): entry is DolarHistoricalEntry => isDolarHistoricalEntry(entry, casa))
}

/**
 * Builds a monthly blue/official spread using the last date in each month
 * for which both sell quotes are available. Quotes from different dates
 * are never paired.
 */
export function groupMonthlyBrecha(
  blueHistory: DolarHistoricalEntry[],
  officialHistory: DolarHistoricalEntry[],
): Record<string, number> {
  const blueByDate = new Map<string, number>()
  const officialByDate = new Map<string, number>()

  for (const entry of blueHistory) {
    if (isDolarHistoricalEntry(entry, 'blue')) blueByDate.set(entry.fecha, entry.venta)
  }
  for (const entry of officialHistory) {
    if (isDolarHistoricalEntry(entry, 'oficial')) officialByDate.set(entry.fecha, entry.venta)
  }

  const brechaByMonth: Record<string, number> = {}
  const pairedDates = [...blueByDate.keys()]
    .filter((fecha) => officialByDate.has(fecha))
    .sort()

  for (const fecha of pairedDates) {
    const blueVenta = blueByDate.get(fecha)!
    const oficialVenta = officialByDate.get(fecha)!
    if (oficialVenta <= 0) continue
    brechaByMonth[fecha.slice(0, 7)] = computeBrecha(blueVenta, oficialVenta)
  }

  return brechaByMonth
}

export async function fetchMonthlyBrecha(): Promise<Record<string, number>> {
  if (monthlyBrechaCache && Date.now() - monthlyBrechaCache.cachedAt < HISTORICAL_CACHE_TTL) {
    return monthlyBrechaCache.value
  }
  if (monthlyBrechaPromise) return monthlyBrechaPromise

  monthlyBrechaPromise = Promise.all([
    fetchDolarHistory('blue'),
    fetchDolarHistory('oficial'),
  ])
    .then(([blueHistory, officialHistory]) => {
      const value = groupMonthlyBrecha(blueHistory, officialHistory)
      monthlyBrechaCache = { value, cachedAt: Date.now() }
      return value
    })
    .finally(() => {
      monthlyBrechaPromise = null
    })

  return monthlyBrechaPromise
}
