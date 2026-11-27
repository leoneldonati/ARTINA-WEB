import { fetchFci } from '../services/argentinaDatosApi'
import type { FciCategoria, FciEntry } from '../types'

const HORIZON_COLORS: Record<string, string> = {
  corto: 'var(--green)',
  medio: 'var(--amber)',
  largo: 'var(--red)',
  pla: 'var(--blue)',
}

function formatPatrimonio(value: number | null): string {
  if (value === null || value === 0) return '—'
  if (value >= 1_000_000_000_000) return `${(value / 1_000_000_000_000).toFixed(1)} billones`
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} mil millones`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)} mil`
  return value.toLocaleString('es-AR', { maximumFractionDigits: 2 })
}

function appendCell(row: HTMLTableRowElement, value: string): HTMLTableCellElement {
  const cell = document.createElement('td')
  cell.textContent = value
  row.append(cell)
  return cell
}

function renderEntries(root: HTMLElement, entries: FciEntry[]): void {
  const summary = root.querySelector<HTMLElement>('[data-fci-summary]')
  const table = root.querySelector<HTMLElement>('[data-fci-table]')
  const body = root.querySelector<HTMLTableSectionElement>('[data-fci-body]')
  const source = root.querySelector<HTMLElement>('[data-fci-source]')
  const reportedFunds = root.querySelector<HTMLElement>('[data-reported-funds]')
  if (!summary || !table || !body || !source || !reportedFunds) return

  const sorted = entries
    .filter((entry) =>
      entry.patrimonio !== null &&
      entry.patrimonio > 0 &&
      entry.vcp !== null,
    )
    .sort((a, b) => (b.patrimonio ?? 0) - (a.patrimonio ?? 0))

  reportedFunds.textContent = String(sorted.length)
  body.replaceChildren()

  for (const entry of sorted) {
    const row = document.createElement('tr')
    appendCell(row, entry.fondo)

    const horizonCell = document.createElement('td')
    const horizon = document.createElement('span')
    horizon.className = 'horizon'
    const color = HORIZON_COLORS[entry.horizonte?.toLowerCase() ?? ''] ?? 'var(--text)'
    horizon.style.color = color
    horizon.style.background = `color-mix(in srgb, ${color} 13%, transparent)`
    horizon.textContent = entry.horizonte?.toUpperCase() ?? 'SIN DATO'
    horizonCell.append(horizon)
    row.append(horizonCell)

    appendCell(row, entry.vcp !== null
      ? entry.vcp.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : '—')
    appendCell(row, formatPatrimonio(entry.patrimonio))
    appendCell(row, entry.fecha ?? '—')
    body.append(row)
  }

  summary.hidden = false
  table.hidden = sorted.length === 0
  source.hidden = sorted.length === 0
}

function setStatus(root: HTMLElement, message: string, isError = false): void {
  const status = root.querySelector<HTMLElement>('[data-fci-status]')
  if (!status) return
  status.textContent = message
  status.dataset.state = isError ? 'error' : 'ready'
}

async function loadCategory(root: HTMLElement, category: FciCategoria, requestId: number): Promise<void> {
  setStatus(root, 'Cargando fondos…')
  const summary = root.querySelector<HTMLElement>('[data-fci-summary]')
  const table = root.querySelector<HTMLElement>('[data-fci-table]')
  const source = root.querySelector<HTMLElement>('[data-fci-source]')
  if (summary) summary.hidden = true
  if (table) table.hidden = true
  if (source) source.hidden = true

  try {
    const entries = await fetchFci(category)
    if (!root.isConnected || requestId !== Number(root.dataset.requestId)) return
    if (entries.length === 0) {
      setStatus(root, 'La fuente no devolvió fondos para esta categoría.', true)
      return
    }
    renderEntries(root, entries)
    setStatus(root, '')
  } catch {
    if (root.isConnected && requestId === Number(root.dataset.requestId)) {
      setStatus(root, 'No se pudieron cargar los fondos. Intentá nuevamente más tarde.', true)
    }
  }
}

function updateTabs(root: HTMLElement, selected: HTMLButtonElement): void {
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"][data-category]')]
  for (const tab of tabs) {
    const isSelected = tab === selected
    tab.setAttribute('aria-selected', String(isSelected))
    tab.tabIndex = isSelected ? 0 : -1
    tab.classList.toggle('active', isSelected)
  }
  root.querySelector('[role="tabpanel"]')?.setAttribute('aria-labelledby', selected.id)
}

function mountFci(): void {
  const root = document.querySelector<HTMLElement>('[data-fci-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'
  root.dataset.requestId = '1'

  const tabs = root.querySelector<HTMLElement>('[role="tablist"]')
  if (!tabs) return

  tabs.addEventListener('click', (event) => {
    const target = event.target
    if (!(target instanceof Element)) return
    const button = target.closest<HTMLButtonElement>('[role="tab"][data-category]')
    if (!button || !tabs.contains(button)) return
    updateTabs(root, button)
    const requestId = Number(root.dataset.requestId) + 1
    root.dataset.requestId = String(requestId)
    void loadCategory(root, button.dataset.category as FciCategoria, requestId)
  })

  tabs.addEventListener('keydown', (event) => {
    if (!(event instanceof KeyboardEvent)) return
    const buttons = [...tabs.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (currentIndex < 0) return

    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % buttons.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + buttons.length) % buttons.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = buttons.length - 1
    if (nextIndex === null) return

    event.preventDefault()
    buttons[nextIndex].focus()
    buttons[nextIndex].click()
  })

  const initialCategory = root.dataset.initialCategory as FciCategoria
  void loadCategory(root, initialCategory, Number(root.dataset.requestId))
}

document.addEventListener('astro:page-load', mountFci)
mountFci()
