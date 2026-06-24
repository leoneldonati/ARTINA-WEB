import { useState, useEffect } from 'react'
import { fetchLetras } from '../services/argentinaDatosApi'
import type { LetraEntry } from '../types'

interface UseLetrasResult {
  entries: LetraEntry[]
  loading: boolean
  error: string | null
}

export function useLetras(): UseLetrasResult {
  const [entries, setEntries] = useState<LetraEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchLetras()
        if (!cancelled) setEntries(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error al obtener letras')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  return { entries, loading, error }
}

export function diasHastaVencimiento(fechaVencimiento: string | null): number | null {
  if (!fechaVencimiento) return null
  const hoy = new Date()
  const venc = new Date(fechaVencimiento)
  const diff = venc.getTime() - hoy.getTime()
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)))
}
