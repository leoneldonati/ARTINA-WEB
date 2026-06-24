import type { RiesgoPaisEntry } from '../types'

const PROXY = '/api/proxy?url='
const BASE = 'https://api.argentinadatos.com/v1/finanzas/indices'
const prox = (path: string) => PROXY + encodeURIComponent(`${BASE}${path}`)

export async function fetchRiesgoPais(): Promise<RiesgoPaisEntry[]> {
  const res = await fetch(prox('/riesgo-pais'))
  if (!res.ok) return []
  return res.json()
}

export async function fetchRiesgoPaisUltimo(): Promise<RiesgoPaisEntry | null> {
  try {
    const res = await fetch(prox('/riesgo-pais/ultimo'))
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}
