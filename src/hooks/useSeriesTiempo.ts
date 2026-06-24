import { useEffect, useReducer } from 'react'
import { fetchSeries, getValuesByMonth, getLatestValue } from '../services/seriesTiempoApi'

interface State {
  latestValue: number | null
  byMonth: Record<string, number>
  loading: boolean
  error: string | null
}

type Action =
  | { type: 'loading' }
  | { type: 'success'; byMonth: Record<string, number>; latestValue: number | null }
  | { type: 'error'; error: string }

function reducer(_state: State, action: Action): State {
  switch (action.type) {
    case 'loading':
      return { latestValue: null, byMonth: {}, loading: true, error: null }
    case 'success':
      return { latestValue: action.latestValue, byMonth: action.byMonth, loading: false, error: null }
    case 'error':
      return { latestValue: null, byMonth: {}, loading: false, error: action.error }
  }
}

interface UseSeriesTiempoResult {
  latestValue: number | null
  byMonth: Record<string, number>
  loading: boolean
  error: string | null
}

export function useSeriesTiempo(
  ids: string[]
): UseSeriesTiempoResult {
  const idsKey = ids.join(',')
  const [state, dispatch] = useReducer(reducer, {
    latestValue: null,
    byMonth: {},
    loading: true,
    error: null,
  })

  useEffect(() => {
    if (ids.length === 0) {
      dispatch({ type: 'error', error: 'No se especificaron IDs de series' })
      return
    }

    let cancelled = false
    dispatch({ type: 'loading' })

    async function load() {
      try {
        const hasta = new Date().toISOString().slice(0, 10)
        const desde = new Date()
        desde.setFullYear(desde.getFullYear() - 3)
        const desdeStr = desde.toISOString().slice(0, 10)

        const resp = await fetchSeries(ids, desdeStr, hasta)
        if (!cancelled) {
          if (!resp) {
            dispatch({ type: 'error', error: 'No se pudo obtener datos de Series de Tiempo' })
            return
          }
          dispatch({
            type: 'success',
            byMonth: getValuesByMonth(resp, 0),
            latestValue: getLatestValue(resp, 0),
          })
        }
      } catch (e) {
        if (!cancelled) {
          dispatch({ type: 'error', error: e instanceof Error ? e.message : 'Error desconocido' })
        }
      }
    }

    load()
    return () => { cancelled = true }
  }, [ids, idsKey])

  return state
}
