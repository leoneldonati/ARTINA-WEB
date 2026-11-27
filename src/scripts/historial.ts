import { fetchVariableData, findVariableId } from '../services/bcraApi'
import { renderAreaChart } from './charts'

let requestSequence = 0

function setStatus(root: HTMLElement, message: string, isError = false): void {
  const status = root.querySelector<HTMLElement>('[data-historial-status]')
  if (!status) return
  status.textContent = message
  status.dataset.state = isError ? 'error' : 'ready'
}

async function loadSelection(
  root: HTMLElement,
  keyword: string,
  label: string,
  color: string,
  preferredId?: number,
): Promise<void> {
  const requestId = ++requestSequence
  const chart = root.querySelector<HTMLElement>('[data-historial-chart]')
  const selectedLabel = root.querySelector<HTMLElement>('[data-selected-label]')
  if (selectedLabel) selectedLabel.textContent = label
  if (chart) chart.hidden = true
  setStatus(root, 'Cargando datos…')

  try {
    const variableId = preferredId ?? await findVariableId(keyword)
    if (variableId === null) throw new Error('Variable no encontrada')

    const hasta = new Date().toISOString().slice(0, 10)
    const desde = new Date()
    desde.setFullYear(desde.getFullYear() - 3)
    const points = await fetchVariableData(variableId, desde.toISOString().slice(0, 10), hasta)
    if (!root.isConnected || requestId !== requestSequence) return

    const validPoints = points.filter((point) => Number.isFinite(point.valor))
    if (!chart || validPoints.length === 0) {
      setStatus(root, 'Sin datos disponibles para esta variable.')
      return
    }

    renderAreaChart(chart, validPoints, {
      title: label,
      description: `Evolución histórica de ${label.toLowerCase()}.`,
      color,
      height: 320,
    })
    setStatus(root, '')
  } catch {
    if (root.isConnected && requestId === requestSequence) {
      setStatus(root, 'No se pudo cargar esta variable del BCRA.', true)
    }
  }
}

function mountHistorial(): void {
  const root = document.querySelector<HTMLElement>('[data-historial-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-keyword]')
  for (const button of buttons) {
    button.style.setProperty('--selected-color', button.dataset.color ?? 'var(--blue)')
    button.addEventListener('click', () => {
      for (const tab of buttons) tab.setAttribute('aria-pressed', String(tab === button))
      void loadSelection(
        root,
        button.dataset.keyword ?? '',
        button.dataset.label ?? button.textContent?.trim() ?? '',
        button.dataset.color ?? 'var(--blue)',
        button.dataset.variableId ? Number(button.dataset.variableId) : undefined,
      )
    })
  }

  const initialButton = root.querySelector<HTMLButtonElement>('[data-keyword][aria-pressed="true"]')
  if (initialButton) {
    void loadSelection(
      root,
      initialButton.dataset.keyword ?? '',
      initialButton.dataset.label ?? initialButton.textContent?.trim() ?? '',
      initialButton.dataset.color ?? 'var(--blue)',
      initialButton.dataset.variableId ? Number(initialButton.dataset.variableId) : undefined,
    )
  }
}

document.addEventListener('astro:page-load', mountHistorial)
mountHistorial()
