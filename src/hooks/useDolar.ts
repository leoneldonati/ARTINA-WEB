import { useState, useEffect } from 'react'
import { fetchDolares } from '../services/dolarApi'
import type { DolarCotizacion } from '../types'

interface UseDolarResult {
  dolares: DolarCotizacion[]
  oficial: DolarCotizacion | null
  blue: DolarCotizacion | null
  brecha: number | null
  loading: boolean
  error: string | null
}

export function useDolar(): UseDolarResult {
  const [dolares, setDolares] = useState<DolarCotizacion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchDolares()
        if (!cancelled) {
          setDolares(data)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Error al obtener dólares')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    const interval = setInterval(load, 300000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [])

  const oficial = dolares.find((d) => d.casa === 'oficial') ?? null
  const blue = dolares.find((d) => d.casa === 'blue') ?? null
  const brecha =
    oficial && blue
      ? ((blue.venta - oficial.venta) / oficial.venta) * 100
      : null

  return { dolares, oficial, blue, brecha, loading, error }
}
