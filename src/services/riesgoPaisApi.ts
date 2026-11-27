import type { RiesgoPaisEntry } from '../types'

const BASE = 'https://api.argentinadatos.com/v1/finanzas/indices'
const endpoint = (path: string) => `${BASE}${path}`

export async function fetchRiesgoPais(): Promise<RiesgoPaisEntry[]> {
  const res = await fetch(endpoint('/riesgo-pais'))
  if (!res.ok) throw new Error(`ArgentinaDatos respondió HTTP ${res.status}`)
  const data: unknown = await res.json()
  if (!Array.isArray(data)) throw new Error('Respuesta inválida de riesgo país')
  return data as RiesgoPaisEntry[]
}

export async function fetchRiesgoPaisUltimo(): Promise<RiesgoPaisEntry | null> {
  const res = await fetch(endpoint('/riesgo-pais/ultimo'))
  if (!res.ok) throw new Error(`ArgentinaDatos respondió HTTP ${res.status}`)
  return res.json()
}
