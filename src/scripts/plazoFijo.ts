import { fetchPlazoFijo } from '../services/argentinaDatosApi'
import { annualizeNominalRate } from '../services/interestRates'
import type { PlazoFijoEntry } from '../types'

const LOGO_OVERRIDES: Record<string, string> = {
  'BANCO DE LA NACION ARGENTINA': 'banco-de-la-nacion-argentina',
  'BANCO DE GALICIA Y BUENOS AIRES S A': 'banco-galicia',
  'BANCO SANTANDER ARGENTINA S A': 'banco-santander-rio',
  'BANCO DE LA PROVINCIA DE BUENOS AIRES': 'banco-provincia',
  'BANCO DE LA CIUDAD DE BUENOS AIRES': 'banco-ciudad',
  'BANCO COMAFI SOCIEDAD ANONIMA': 'banco-comafi',
  'BANCO DE FORMOSA S A': 'banco-de-formosa',
  'BANCO HIPOTECARIO S A': 'banco-hipotecario',
  'BANCO PROVINCIA DE NEUQUEN': 'bpn-banco-provincia-de-neuquen',
}

function normalizeLogoName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim()
}

function safeLogoUrl(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    // The rates API currently returns BCRA images over HTTP. Upgrade those
    // specifically so they remain visible when the site is served over HTTPS.
    if (
      url.protocol === 'http:' &&
      (url.hostname === 'bcra.gob.ar' || url.hostname.endsWith('.bcra.gob.ar'))
    ) {
      url.protocol = 'https:'
    }
    return url.href
  } catch {
    return null
  }
}

function getLogoUrl(entry: PlazoFijoEntry): string | null {
  const slug = LOGO_OVERRIDES[normalizeLogoName(entry.entidad)]
  if (slug) return `https://loguitos.app/logos/${slug}/isotipo.svg`
  return safeLogoUrl(entry.logo)
}

function getEntityInitials(name: string): string {
  const words = cleanEntityName(name).trim().split(/\s+/).filter(Boolean)
  return (words.length > 1
    ? `${words[0][0]}${words[1][0]}`
    : words[0]?.slice(0, 2) ?? '?'
  ).toUpperCase()
}

function formatPercent(value: number): string {
  return `${(value * 100).toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`
}

function cleanEntityName(name: string): string {
  return name
    .replace(/^BANCO /, '')
    .replace(/ S\.?A\.?/, '')
    .replace(/ SOCIEDAD ANONIMA/, '')
    .replace(/ LIMITADO/, '')
    .replace(/ COOPERATIVO/, '')
    .replace(/ S\.?A\.?U\.?/, '')
}

function appendCell(row: HTMLTableRowElement, text: string): HTMLTableCellElement {
  const cell = document.createElement('td')
  cell.textContent = text
  row.append(cell)
  return cell
}

function renderEntries(root: HTMLElement, entries: PlazoFijoEntry[]): void {
  const summary = root.querySelector<HTMLElement>('[data-plazo-fijo-summary]')
  const table = root.querySelector<HTMLElement>('[data-plazo-fijo-table]')
  const body = root.querySelector<HTMLTableSectionElement>('[data-plazo-fijo-body]')
  const source = root.querySelector<HTMLElement>('[data-plazo-fijo-source]')
  const bestTnaValue = root.querySelector<HTMLElement>('[data-best-tna]')
  const bankCount = root.querySelector<HTMLElement>('[data-bank-count]')
  if (!summary || !table || !body || !source || !bestTnaValue || !bankCount) return

  const sorted = [...entries].sort((a, b) =>
    Math.max(b.tnaClientes, b.tnaNoClientes) - Math.max(a.tnaClientes, a.tnaNoClientes),
  )
  const topTna = sorted.length
    ? Math.max(...sorted.map((entry) => Math.max(entry.tnaClientes, entry.tnaNoClientes)))
    : 0

  bestTnaValue.textContent = formatPercent(topTna)
  bankCount.textContent = String(entries.length)
  body.replaceChildren()

  sorted.forEach((entry, index) => {
    const row = document.createElement('tr')
    const bestBankRate = Math.max(entry.tnaClientes, entry.tnaNoClientes)
    const isTop = bestBankRate === topTna
    row.dataset.top = String(isTop)
    appendCell(row, String(index + 1))

    const entityCell = document.createElement('td')
    const entity = document.createElement('div')
    entity.className = 'entity'
    const logoUrl = getLogoUrl(entry)
    const logoFrame = document.createElement('span')
    logoFrame.className = 'entity-logo-frame'
    logoFrame.setAttribute('aria-hidden', 'true')

    const fallback = document.createElement('span')
    fallback.className = 'entity-logo-fallback'
    fallback.textContent = getEntityInitials(entry.entidad)
    logoFrame.append(fallback)

    if (logoUrl) {
      const image = document.createElement('img')
      image.className = 'entity-logo'
      image.src = logoUrl
      image.alt = ''
      image.loading = 'lazy'
      image.addEventListener('load', () => {
        fallback.hidden = true
      }, { once: true })
      image.addEventListener('error', () => {
        const sourceLogo = safeLogoUrl(entry.logo)
        if (sourceLogo && image.src !== sourceLogo) {
          image.src = sourceLogo
          return
        }
        image.remove()
        fallback.hidden = false
      })
      logoFrame.append(image)
    }
    entity.append(logoFrame)

    const name = document.createElement('span')
    name.textContent = cleanEntityName(entry.entidad)
    entity.append(name)
    if (isTop && topTna > 0) {
      const badge = document.createElement('span')
      badge.className = 'top-badge'
      badge.textContent = 'MEJOR'
      entity.append(badge)
    }
    entityCell.append(entity)
    row.append(entityCell)

    appendCell(row, entry.tnaClientes > 0 ? formatPercent(entry.tnaClientes) : '—')
    const tea = entry.tnaClientes > 0
      ? annualizeNominalRate(entry.tnaClientes * 100, 30)
      : null
    appendCell(row, tea !== null
      ? `${tea.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
      : '—')
    appendCell(row, entry.tnaNoClientes > 0 ? formatPercent(entry.tnaNoClientes) : '—')
    body.append(row)
  })

  summary.hidden = false
  table.hidden = entries.length === 0
  source.hidden = entries.length === 0
}

function setStatus(root: HTMLElement, message: string, isError = false): void {
  const status = root.querySelector<HTMLElement>('[data-plazo-fijo-status]')
  if (!status) return
  status.textContent = message
  status.dataset.state = isError ? 'error' : 'ready'
}

async function mountPlazoFijo(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-plazo-fijo-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  try {
    const entries = await fetchPlazoFijo()
    if (!root.isConnected) return
    if (entries.length === 0) {
      setStatus(root, 'La fuente no devolvió tasas para mostrar.', true)
      return
    }
    renderEntries(root, entries)
    setStatus(root, '')
  } catch {
    if (root.isConnected) {
      setStatus(root, 'No se pudieron cargar las tasas. Intentá nuevamente más tarde.', true)
    }
  }
}

document.addEventListener('astro:page-load', () => void mountPlazoFijo())
void mountPlazoFijo()
