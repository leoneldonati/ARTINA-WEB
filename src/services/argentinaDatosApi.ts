import type { PlazoFijoEntry, LetraEntry, FciEntry, FciCategoria } from '../types'

const BASE = 'https://api.argentinadatos.com/v1/finanzas'
const endpoint = (path: string) => `${BASE}${path}`

async function fetchArray<T>(path: string): Promise<T[]> {
  const res = await fetch(endpoint(path))
  if (!res.ok) throw new Error(`ArgentinaDatos respondió HTTP ${res.status}`)
  const data: unknown = await res.json()
  if (!Array.isArray(data)) throw new Error('Respuesta inválida de ArgentinaDatos')
  return data as T[]
}

export async function fetchPlazoFijo(): Promise<PlazoFijoEntry[]> {
  return fetchArray<PlazoFijoEntry>('/tasas/plazoFijo')
}

export async function fetchUva(): Promise<{ fecha: string; valor: number }[]> {
  return fetchArray<{ fecha: string; valor: number }>('/indices/uva')
}

export function normalizeLetrasResponse(data: unknown): LetraEntry[] {
  const normalizeEntry = (entry: unknown): LetraEntry => {
    if (!entry || typeof entry !== 'object') {
      throw new Error('Respuesta inválida de letras')
    }
    const row = entry as Record<string, unknown>
    return {
      ticker: typeof row.ticker === 'string' ? row.ticker : '',
      fechaEmision: typeof row.fechaEmision === 'string' ? row.fechaEmision : null,
      fechaVencimiento: typeof row.fechaVencimiento === 'string' ? row.fechaVencimiento : null,
      tem: typeof row.temPorcentaje === 'number'
        ? row.temPorcentaje
        : typeof row.tem === 'number'
          ? row.tem
          : null,
      precio: typeof row.precioArs === 'number'
        ? row.precioArs
        : typeof row.precio === 'number'
          ? row.precio
          : typeof row.vpv === 'number'
            ? row.vpv
            : null,
    }
  }

  if (Array.isArray(data)) return data.map(normalizeEntry)

  if (
    data &&
    typeof data === 'object' &&
    'letras' in data &&
    Array.isArray(data.letras)
  ) {
    return data.letras.map(normalizeEntry)
  }

  throw new Error('Respuesta inválida de letras')
}

export async function fetchLetras(): Promise<LetraEntry[]> {
  const res = await fetch(endpoint('/letras'))
  if (!res.ok) throw new Error(`ArgentinaDatos respondió HTTP ${res.status}`)
  return normalizeLetrasResponse(await res.json())
}

const FCI_CATEGORY_MAP: Record<FciCategoria, string> = {
  mercadoDinero: 'mercadoDinero',
  rentaFija: 'rentaFija',
  rentaVariable: 'rentaVariable',
  rentaMixta: 'rentaMixta',
  retornoTotal: 'retornoTotal',
}

export async function fetchFci(categoria: FciCategoria = 'mercadoDinero'): Promise<FciEntry[]> {
  const path = FCI_CATEGORY_MAP[categoria]
  return fetchArray<FciEntry>(`/fci/${path}/ultimo`)
}
