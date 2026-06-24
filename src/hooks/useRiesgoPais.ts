import { useState, useEffect, useMemo } from 'react'
import { fetchRiesgoPais, fetchRiesgoPaisUltimo } from '../services/riesgoPaisApi'
import type { RiesgoPaisEntry } from '../types'

interface UseRiesgoPaisResult {
  current: number | null
  currentDate: string | null
  history: RiesgoPaisEntry[]
  last30: RiesgoPaisEntry[]
  trend30: number | null
  min30: number | null
  max30: number | null
  loading: boolean
  error: string | null
}

export function useRiesgoPais(): UseRiesgoPaisResult {
  const [current, setCurrent] = useState<number | null>(null)
  const [currentDate, setCurrentDate] = useState<string | null>(null)
  const [allData, setAllData] = useState<RiesgoPaisEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setError(null)
        const [ultimo, historico] = await Promise.all([
          fetchRiesgoPaisUltimo(),
          fetchRiesgoPais(),
        ])

        if (!cancelled) {
          if (ultimo) {
            setCurrent(ultimo.valor)
            setCurrentDate(ultimo.fecha)
          }
          setAllData(historico)
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Error al obtener riesgo país')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [])

  const last30 = useMemo(() => {
    if (allData.length === 0) return []
    const sorted = [...allData].sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    )
    return sorted.slice(0, 30).reverse()
  }, [allData])

  const trend30 = useMemo(() => {
    if (last30.length < 2) return null
    const first = last30[0].valor
    const last = last30[last30.length - 1].valor
    return ((last - first) / first) * 100
  }, [last30])

  const min30 = useMemo(() => {
    if (last30.length === 0) return null
    return Math.min(...last30.map((d) => d.valor))
  }, [last30])

  const max30 = useMemo(() => {
    if (last30.length === 0) return null
    return Math.max(...last30.map((d) => d.valor))
  }, [last30])

  return {
    current,
    currentDate,
    history: allData,
    last30,
    trend30,
    min30,
    max30,
    loading,
    error,
  }
}
