import { fetchLetras } from '../services/argentinaDatosApi'
import type { LetraEntry } from '../types'

function daysUntilMaturity(dateValue: string | null): number | null {
  if (!dateValue) return null
  const maturityDate = new Date(dateValue)
  if (Number.isNaN(maturityDate.getTime())) return null
  const today = new Date()
  const difference = maturityDate.getTime() - today.getTime()
  return Math.max(0, Math.ceil(difference / (1000 * 60 * 60 * 24)))
}

function formatDate(dateValue: string): string {
  const [year, month, day] = dateValue.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('es-AR')
}

function appendCell(row: HTMLTableRowElement, value: string): HTMLTableCellElement {
  const cell = document.createElement('td')
  cell.textContent = value
  row.append(cell)
  return cell
}

function renderEntries(root: HTMLElement, entries: LetraEntry[]): void {
  const summary = root.querySelector<HTMLElement>('[data-letras-summary]')
  const table = root.querySelector<HTMLElement>('[data-letras-table]')
  const body = root.querySelector<HTMLTableSectionElement>('[data-letras-body]')
  const source = root.querySelector<HTMLElement>('[data-letras-source]')
  const count = root.querySelector<HTMLElement>('[data-letras-count]')
  const bestTem = root.querySelector<HTMLElement>('[data-best-tem]')
  if (!summary || !table || !body || !source || !count || !bestTem) return

  const sorted = [...entries].sort((a, b) =>
    (daysUntilMaturity(a.fechaVencimiento) ?? 9999) -
    (daysUntilMaturity(b.fechaVencimiento) ?? 9999),
  )
  const validTem = entries
    .map((entry) => entry.tem)
    .filter((value): value is number => value !== null && Number.isFinite(value))
  const maxTem = Math.max(...validTem, 0)
  const dayValues = sorted.map((entry) => daysUntilMaturity(entry.fechaVencimiento))
  const maxDays = Math.max(...dayValues.map((days) => days ?? 1), 1)

  count.textContent = String(entries.length)
  bestTem.textContent = maxTem > 0 ? `${maxTem.toFixed(2)}%` : '—'
  body.replaceChildren()

  sorted.forEach((entry, index) => {
    const row = document.createElement('tr')
    appendCell(row, entry.ticker)
    appendCell(row, entry.tem !== null ? `${entry.tem.toFixed(2)}%` : '—')
    appendCell(row, entry.precio !== null ? `$${entry.precio.toFixed(2)}` : '—')
    appendCell(row, entry.fechaVencimiento
      ? formatDate(entry.fechaVencimiento)
      : '—')

    const days = dayValues[index]
    appendCell(row, days !== null ? `${days}d` : '—')

    const barCell = document.createElement('td')
    const track = document.createElement('div')
    track.className = 'maturity-track'
    track.setAttribute('role', 'img')
    track.setAttribute('aria-label', days === null ? 'Sin fecha de vencimiento' : `${days} días hasta vencimiento`)
    const bar = document.createElement('div')
    bar.className = 'maturity-bar'
    const width = days !== null ? ((maxDays - days) / maxDays) * 100 : 0
    bar.style.width = `${width}%`
    bar.style.background = days !== null && days < 90
      ? 'var(--green)'
      : days !== null && days < 180
        ? 'var(--amber)'
        : '#3b82f6'
    track.append(bar)
    barCell.append(track)
    row.append(barCell)
    body.append(row)
  })

  summary.hidden = false
  table.hidden = entries.length === 0
  source.hidden = entries.length === 0
}

function setStatus(root: HTMLElement, message: string, isError = false): void {
  const status = root.querySelector<HTMLElement>('[data-letras-status]')
  if (!status) return
  status.textContent = message
  status.dataset.state = isError ? 'error' : 'ready'
}

async function mountLetras(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-letras-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  try {
    const entries = await fetchLetras()
    if (!root.isConnected) return
    if (entries.length === 0) {
      setStatus(root, 'La fuente no devolvió letras para mostrar.', true)
      return
    }
    renderEntries(root, entries)
    setStatus(root, '')
  } catch {
    if (root.isConnected) setStatus(root, 'No se pudieron cargar las letras. Intentá nuevamente más tarde.', true)
  }
}

document.addEventListener('astro:page-load', () => void mountLetras())
void mountLetras()
