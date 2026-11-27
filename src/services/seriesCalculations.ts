export interface DatedValue {
  fecha: string
  valor: number
}

/**
 * Returns the last available monthly observation at or before `month`,
 * optionally carrying it forward for a limited number of months.
 */
export function latestMonthlyObservationAt(
  valuesByMonth: Record<string, number>,
  month: string,
  maxAgeMonths = 0,
): DatedValue | null {
  if (
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) ||
    !Number.isInteger(maxAgeMonths) ||
    maxAgeMonths < 0
  ) {
    return null
  }

  const [year, monthNumber] = month.split('-').map(Number)
  const targetIndex = year * 12 + monthNumber - 1
  for (let age = 0; age <= maxAgeMonths; age += 1) {
    const index = targetIndex - age
    const candidateYear = Math.floor(index / 12)
    const candidateMonth = (index % 12) + 1
    const fecha = `${candidateYear}-${String(candidateMonth).padStart(2, '0')}`
    const valor = valuesByMonth[fecha]
    if (typeof valor === 'number' && Number.isFinite(valor)) return { fecha, valor }
  }

  return null
}

function dateOnly(value: string): string | null {
  const date = value.slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null
}

function normalizePoints(points: DatedValue[]): [string, number][] {
  const byDate = new Map<string, number>()
  for (const point of points) {
    const date = dateOnly(point.fecha)
    if (date && Number.isFinite(point.valor)) byDate.set(date, point.valor)
  }
  return [...byDate.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export function observationsWithinCalendarDays(
  points: DatedValue[],
  days: number,
): DatedValue[] {
  if (!Number.isFinite(days) || days < 0) return []
  const sorted = normalizePoints(points)
  const latest = sorted.at(-1)
  if (!latest) return []

  const cutoff = new Date(Date.parse(`${latest[0]}T00:00:00Z`) - days * 86_400_000)
    .toISOString()
    .slice(0, 10)
  return sorted
    .filter(([date]) => date >= cutoff)
    .map(([fecha, valor]) => ({ fecha, valor }))
}

/**
 * Percentage change from the latest observation to the latest observation on
 * or before the calendar-day cutoff. This avoids treating N business-day rows
 * as N calendar days.
 */
export function percentChangeOverCalendarDays(
  points: DatedValue[],
  days: number,
): number | null {
  if (!Number.isFinite(days) || days <= 0) return null

  const sorted = normalizePoints(points)
  if (sorted.length < 2) return null

  const [currentDate, currentValue] = sorted.at(-1)!
  const cutoff = new Date(Date.parse(`${currentDate}T00:00:00Z`) - days * 86_400_000)
    .toISOString()
    .slice(0, 10)
  const baseline = sorted.filter(([date]) => date <= cutoff).at(-1)
  if (!baseline || baseline[1] === 0) return null

  return ((currentValue - baseline[1]) / baseline[1]) * 100
}
