import { useState, useEffect } from 'react'
import { fetchFci } from '../services/argentinaDatosApi'
import type { FciEntry, FciCategoria } from '../types'

interface UseFciResult {
  entries: FciEntry[]
  loading: boolean
  error: string | null
}

export function useFci(categoria: FciCategoria = 'mercadoDinero'): UseFciResult {
  const [entries, setEntries] = useState<FciEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchFci(categoria)
        if (!cancelled) setEntries(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error al obtener FCI')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [categoria])

  return { entries, loading, error }
}

export const FCI_CATEGORIAS: { key: FciCategoria; label: string }[] = [
  { key: 'mercadoDinero', label: 'Mercado de Dinero' },
  { key: 'rentaFija', label: 'Renta Fija' },
  { key: 'rentaVariable', label: 'Renta Variable' },
  { key: 'rentaMixta', label: 'Renta Mixta' },
  { key: 'retornoTotal', label: 'Retorno Total' },
]
