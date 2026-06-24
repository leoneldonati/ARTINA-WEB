import type { BcraVariable, BcraDataPoint, BcraApiResponse } from '../types'

const PROXY = '/api/proxy?url='
const BASE = 'https://api.bcra.gob.ar/estadisticas/v4.0'
const prox = (path: string) => PROXY + encodeURIComponent(`${BASE}${path}`)

function normalize(s: string): string {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

let catalogCache: BcraVariable[] | null = null

export async function fetchBcraCatalog(): Promise<BcraVariable[]> {
  if (catalogCache) return catalogCache
  const res = await fetch(prox('/Monetarias'))
  const json: BcraApiResponse<BcraVariable> = await res.json()
  catalogCache = json.results ?? []
  return catalogCache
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

  const res = await fetch(prox(path))
  const json: BcraApiResponse<{ idVariable: number; detalle: BcraDataPoint[] }> =
    await res.json()
  return json.results?.[0]?.detalle ?? []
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
  for (const d of data) {
    const month = d.fecha.slice(0, 7)
    byMonth[month] = d.valor
  }
  return byMonth
}
