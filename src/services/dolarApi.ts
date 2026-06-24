import type { DolarCotizacion } from '../types'

const PROXY = '/api/proxy?url='

export async function fetchDolares(): Promise<DolarCotizacion[]> {
  const res = await fetch(PROXY + encodeURIComponent('https://dolarapi.com/v1/dolares'))
  return res.json()
}

export function computeBrecha(
  blueVenta: number,
  oficialVenta: number
): number {
  if (oficialVenta === 0) return 0
  return ((blueVenta - oficialVenta) / oficialVenta) * 100
}
