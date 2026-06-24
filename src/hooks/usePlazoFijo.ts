import { useState, useEffect, useMemo } from 'react'
import { fetchPlazoFijo } from '../services/argentinaDatosApi'
import type { PlazoFijoEntry } from '../types'

interface UsePlazoFijoResult {
  entries: PlazoFijoEntry[]
  topTna: number
  loading: boolean
  error: string | null
}

export function usePlazoFijo(): UsePlazoFijoResult {
  const [entries, setEntries] = useState<PlazoFijoEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchPlazoFijo()
        if (!cancelled) setEntries(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error al obtener plazos fijos')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  const topTna = useMemo(() => {
    if (entries.length === 0) return 0
    return Math.max(...entries.map((e) => Math.max(e.tnaClientes, e.tnaNoClientes)))
  }, [entries])

  return { entries, topTna, loading, error }
}
