import type { PlazoFijoEntry, LetraEntry, FciEntry, FciCategoria } from '../types'

const PROXY = '/api/proxy?url='
const BASE = 'https://api.argentinadatos.com/v1/finanzas'
const prox = (path: string) => PROXY + encodeURIComponent(`${BASE}${path}`)

export async function fetchPlazoFijo(): Promise<PlazoFijoEntry[]> {
  try {
    const res = await fetch(prox('/tasas/plazoFijo'))
    if (!res.ok) return []
    return res.json()
  } catch { return [] }
}

export async function fetchUva(): Promise<{ fecha: string; valor: number }[]> {
  try {
    const res = await fetch(prox('/indices/uva'))
    if (!res.ok) return []
    return res.json()
  } catch { return [] }
}

export async function fetchLetras(): Promise<LetraEntry[]> {
  try {
    const res = await fetch(prox('/letras'))
    if (!res.ok) return []
    return res.json()
  } catch { return [] }
}

const FCI_CATEGORY_MAP: Record<FciCategoria, string> = {
  mercadoDinero: 'mercadoDinero',
  rentaFija: 'rentaFija',
  rentaVariable: 'rentaVariable',
  rentaMixta: 'rentaMixta',
  retornoTotal: 'retornoTotal',
}

export async function fetchFci(categoria: FciCategoria = 'mercadoDinero'): Promise<FciEntry[]> {
  try {
    const path = FCI_CATEGORY_MAP[categoria]
    const res = await fetch(prox(`/fci/${path}/ultimo`))
    if (!res.ok) return []
    return res.json()
  } catch { return [] }
}
