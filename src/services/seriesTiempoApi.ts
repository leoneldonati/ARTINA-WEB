const PROXY = '/api/proxy?url='
const BASE = 'https://apis.datos.gob.ar/series/api'

export interface SerieTiempoResponse {
  meta: Array<{
    id: string
    title: string
    description: string
    units: string
  }>
  data: Array<Array<number | string | null>>
}

export async function fetchSeries(
  ids: string[],
  startDate?: string,
  endDate?: string
): Promise<SerieTiempoResponse | null> {
  const params = new URLSearchParams({
    ids: ids.join(','),
    format: 'json',
  })
  if (startDate) params.set('start_date', startDate)
  if (endDate) params.set('end_date', endDate)
  params.set('limit', '1000')

  try {
    const res = await fetch(PROXY + encodeURIComponent(`${BASE}/series?${params}`))
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export function extractValue(
  response: SerieTiempoResponse,
  seriesIndex: number,
  rowIndex: number
): number | null {
  const val = response.data?.[rowIndex]?.[seriesIndex + 1]
  if (val === null || val === undefined || typeof val === 'string') return null
  return val as number
}

export function getLatestValue(
  response: SerieTiempoResponse,
  seriesIndex: number
): number | null {
  if (!response?.data?.length) return null
  for (let i = response.data.length - 1; i >= 0; i--) {
    const val = extractValue(response, seriesIndex, i)
    if (val !== null) return val
  }
  return null
}

export function getValuesByMonth(
  response: SerieTiempoResponse,
  seriesIndex: number
): Record<string, number> {
  const byMonth: Record<string, number> = {}
  if (!response?.data) return byMonth
  for (const row of response.data) {
    const dateStr = String(row[0] ?? '')
    const month = dateStr.slice(0, 7)
    const val = row[seriesIndex + 1]
    if (val !== null && val !== undefined && typeof val === 'number') {
      byMonth[month] = val
    }
  }
  return byMonth
}
