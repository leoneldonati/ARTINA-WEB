import { fetchRiesgoPais, fetchRiesgoPaisUltimo } from '../services/riesgoPaisApi'
import {
  observationsWithinCalendarDays,
  percentChangeOverCalendarDays,
} from '../services/seriesCalculations'
import { renderAreaChart } from './charts'

function getRiskColor(value: number): string {
  if (value < 500) return 'var(--green)'
  if (value < 1000) return 'var(--amber)'
  if (value < 2000) return '#9a4d00'
  return 'var(--red)'
}

function getRiskLabel(value: number): string {
  if (value < 500) return 'Bajo'
  if (value < 1000) return 'Moderado'
  if (value < 2000) return 'Alto'
  return 'Crítico'
}

function localDate(date: string, options?: Intl.DateTimeFormatOptions): string {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('es-AR', options)
}

function setStatus(root: HTMLElement, selector: string, message: string, isError = false): void {
  const status = root.querySelector<HTMLElement>(selector)
  if (!status) return
  status.textContent = message
  status.dataset.state = isError ? 'error' : 'ready'
}

async function mountRiesgo(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-riesgo-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  try {
    const [latest, history] = await Promise.all([fetchRiesgoPaisUltimo(), fetchRiesgoPais()])
    if (!root.isConnected) return
    if (!latest || !Number.isFinite(latest.valor)) {
      throw new Error('No hay un valor actual disponible')
    }

    const content = root.querySelector<HTMLElement>('[data-risk-content]')
    const valueNode = root.querySelector<HTMLElement>('[data-risk-value]')
    const badge = root.querySelector<HTMLElement>('[data-risk-badge]')
    const updated = root.querySelector<HTMLElement>('[data-risk-updated]')
    const trendNode = root.querySelector<HTMLElement>('[data-risk-trend]')
    const minNode = root.querySelector<HTMLElement>('[data-risk-min]')
    const maxNode = root.querySelector<HTMLElement>('[data-risk-max]')
    if (!content || !valueNode || !badge || !updated || !trendNode || !minNode || !maxNode) return

    const ordered = [...history].sort((a, b) => a.fecha.localeCompare(b.fecha))
    const last30 = observationsWithinCalendarDays(ordered, 30)
    const trend = percentChangeOverCalendarDays(ordered, 30)

    valueNode.textContent = latest.valor.toLocaleString('es-AR')
    badge.textContent = getRiskLabel(latest.valor)
    const riskColor = getRiskColor(latest.valor)
    badge.style.setProperty('--risk-color', riskColor)
    updated.textContent = `Actualizado: ${localDate(latest.fecha, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })}`

    trendNode.textContent = trend === null ? '—' : `${trend > 0 ? '+' : ''}${trend.toFixed(1)}%`
    trendNode.dataset.direction = trend !== null && trend < 0 ? 'down' : 'up'
    minNode.textContent = last30.length ? String(Math.min(...last30.map((entry) => entry.valor))) : '—'
    maxNode.textContent = last30.length ? String(Math.max(...last30.map((entry) => entry.valor))) : '—'
    content.hidden = false
    setStatus(root, '[data-risk-status]', '')

    const yearAgo = new Date()
    yearAgo.setFullYear(yearAgo.getFullYear() - 1)
    const cutoff = yearAgo.toISOString().slice(0, 10)
    const chartPoints = ordered
      .filter((entry) => entry.fecha >= cutoff)
      .map((entry) => ({ fecha: entry.fecha, valor: entry.valor }))
    const chart = root.querySelector<HTMLElement>('[data-risk-chart]')
    if (chartPoints.length && chart) {
      renderAreaChart(chart, chartPoints, {
        title: 'Evolución del riesgo país',
        description: 'Evolución del riesgo país de Argentina durante los últimos doce meses.',
        color: riskColor,
        height: 300,
      })
      setStatus(root, '[data-risk-chart-status]', '')
    } else {
      setStatus(root, '[data-risk-chart-status]', 'Sin datos históricos para el último año.')
    }
  } catch {
    if (root.isConnected) {
      setStatus(root, '[data-risk-status]', 'No se pudo cargar el riesgo país.', true)
      setStatus(root, '[data-risk-chart-status]', 'No se pudo cargar el histórico.', true)
    }
  }
}

document.addEventListener('astro:page-load', () => void mountRiesgo())
void mountRiesgo()
