import type { DolarCotizacion } from '../types'

const ENDPOINT = 'https://dolarapi.com/v1/dolares'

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
