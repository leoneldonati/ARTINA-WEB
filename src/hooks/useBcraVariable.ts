import { useState, useEffect } from 'react'
import {
  findVariableId,
  fetchVariableData,
  findLatestValue,
  findLatestByMonth,
} from '../services/bcraApi'
import type { BcraDataPoint } from '../types'

interface UseBcraVariableResult {
  value: number | null
  data: BcraDataPoint[]
  byMonth: Record<string, number>
  loading: boolean
  error: string | null
}

export function useBcraVariable(keyword: string): UseBcraVariableResult {
  const [value, setValue] = useState<number | null>(null)
  const [data, setData] = useState<BcraDataPoint[]>([])
  const [byMonth, setByMonth] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        setError(null)
        const id = await findVariableId(keyword)
        if (id === null) {
          if (!cancelled) {
            setError(`Variable "${keyword}" no encontrada en BCRA`)
            setLoading(false)
          }
          return
        }

        const hasta = new Date().toISOString().slice(0, 10)
        const desde = new Date()
        desde.setFullYear(desde.getFullYear() - 3)
        const desdeStr = desde.toISOString().slice(0, 10)

        const points = await fetchVariableData(id, desdeStr, hasta)
        if (!cancelled) {
          setData(points)
          setByMonth(findLatestByMonth(points))
          setValue(findLatestValue(points))
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Error desconocido')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => { cancelled = true }
  }, [keyword])

  return { value, data, byMonth, loading, error }
}
