import { useState, useEffect, useMemo } from 'react'
import { fetchUva } from '../services/argentinaDatosApi'

interface UseUvaResult {
  current: number | null
  currentDate: string | null
  history: { fecha: string; valor: number }[]
  last30: { fecha: string; valor: number }[]
  change30d: number | null
  change12m: number | null
  loading: boolean
  error: string | null
}

export function useUva(): UseUvaResult {
  const [allData, setAllData] = useState<{ fecha: string; valor: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const data = await fetchUva()
        if (!cancelled) setAllData(data)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Error al obtener UVA')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  const current = useMemo(() => {
    if (allData.length === 0) return null
    return allData[allData.length - 1].valor
  }, [allData])

  const currentDate = useMemo(() => {
    if (allData.length === 0) return null
    return allData[allData.length - 1].fecha
  }, [allData])

  const last30 = useMemo(() => {
    if (allData.length === 0) return []
    return allData.slice(-30)
  }, [allData])

  const change30d = useMemo(() => {
    if (last30.length < 2) return null
    const first = last30[0].valor
    const last = last30[last30.length - 1].valor
    return ((last - first) / first) * 100
  }, [last30])

  const change12m = useMemo(() => {
    if (allData.length < 365) return null
    const yearAgo = allData[allData.length - 365]
    const latest = allData[allData.length - 1]
    return ((latest.valor - yearAgo.valor) / yearAgo.valor) * 100
  }, [allData])

  return { current, currentDate, history: allData, last30, change30d, change12m, loading, error }
}
