import { fetchDolares } from '../services/dolarApi'
import { fetchVariableData, findVariableId } from '../services/bcraApi'
import { renderAreaChart } from './charts'
import type { DolarCotizacion } from '../types'

const casaLabels: Record<string, string> = {
  oficial: 'Oficial',
  blue: 'Blue',
  bolsa: 'MEP / Bolsa',
  contadoconliqui: 'CCL',
  mayorista: 'Mayorista',
  tarjeta: 'Tarjeta',
  cripto: 'Cripto',
}

function setStatus(element: HTMLElement | null, message: string, isError = false): void {
  if (!element) return
  element.textContent = message
  element.dataset.state = isError ? 'error' : 'ready'
}

function formatCurrency(value: number): string {
  return `$${value.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function renderDolares(root: HTMLElement, dolares: DolarCotizacion[]): void {
  const table = root.querySelector<HTMLElement>('[data-cotizaciones-table]')
  const body = root.querySelector<HTMLTableSectionElement>('[data-cotizaciones-body]')
  if (!table || !body) return

  body.replaceChildren()
  const oficial = dolares.find((dolar) => dolar.casa === 'oficial')

  for (const dolar of dolares) {
    const row = document.createElement('tr')
    const casa = document.createElement('td')
    const compra = document.createElement('td')
    const venta = document.createElement('td')
    const brecha = document.createElement('td')

    casa.textContent = casaLabels[dolar.casa] ?? dolar.casa
    compra.textContent = formatCurrency(dolar.compra)
    venta.textContent = formatCurrency(dolar.venta)

    if (dolar.casa === 'oficial' || !oficial || oficial.venta === 0) {
      brecha.textContent = '―'
    } else {
      const porcentaje = ((dolar.venta - oficial.venta) / oficial.venta) * 100
      brecha.textContent = `${porcentaje.toFixed(1)}%`
      brecha.style.color = porcentaje > 20
        ? 'var(--red)'
        : porcentaje > 5
          ? 'var(--amber)'
          : 'var(--green)'
      brecha.style.fontWeight = 'var(--fw-semibold)'
    }

    row.append(casa, compra, venta, brecha)
    body.append(row)
  }

  table.hidden = dolares.length === 0
}

async function loadDolares(root: HTMLElement): Promise<void> {
  const status = root.querySelector<HTMLElement>('[data-cotizaciones-status]')
  try {
    const dolares = await fetchDolares()
    if (!root.isConnected) return
    if (dolares.length === 0) {
      setStatus(status, 'La fuente no devolvió cotizaciones.', true)
      return
    }
    renderDolares(root, dolares)
    setStatus(status, `Cotizaciones actualizadas: ${new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}.`)
  } catch {
    if (root.isConnected) setStatus(status, 'No se pudieron cargar las cotizaciones. Intentá nuevamente más tarde.', true)
  }
}

async function loadHistory(root: HTMLElement): Promise<void> {
  const status = root.querySelector<HTMLElement>('[data-chart-status]')
  const chart = root.querySelector<HTMLElement>('[data-cotizaciones-chart]')

  try {
    const variableId = await findVariableId('Tipo de Cambio Minorista')
    if (variableId === null) throw new Error('Variable no encontrada')

    const hasta = new Date().toISOString().slice(0, 10)
    const desde = new Date()
    desde.setFullYear(desde.getFullYear() - 3)
    const points = await fetchVariableData(variableId, desde.toISOString().slice(0, 10), hasta)
    if (!root.isConnected) return

    const validPoints = points.filter((point) => point.valor > 0)
    if (!chart || validPoints.length === 0) {
      setStatus(status, 'Sin datos históricos para mostrar.')
      return
    }
    renderAreaChart(chart, validPoints, {
      title: 'Tipo de cambio oficial',
      description: `Evolución de ${validPoints.length} registros históricos del tipo de cambio oficial.`,
      color: 'var(--blue)',
      height: 240,
    })
    setStatus(status, '')
  } catch {
    if (root.isConnected) setStatus(status, 'No se pudo cargar el histórico del BCRA.', true)
  }
}

let refreshInterval: number | undefined

function stopCotizaciones(): void {
  if (refreshInterval !== undefined) {
    window.clearInterval(refreshInterval)
    refreshInterval = undefined
  }
}

function mountCotizaciones(): void {
  const root = document.querySelector<HTMLElement>('[data-cotizaciones-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  void loadDolares(root)
  void loadHistory(root)
  refreshInterval = window.setInterval(() => void loadDolares(root), 300_000)
}

document.addEventListener('astro:before-swap', stopCotizaciones)
document.addEventListener('astro:page-load', mountCotizaciones)
mountCotizaciones()
