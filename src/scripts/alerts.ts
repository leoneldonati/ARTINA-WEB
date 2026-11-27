import { fetchDolares, fetchMonthlyBrecha } from '../services/dolarApi'
import { fetchRiesgoPais, fetchRiesgoPaisUltimo } from '../services/riesgoPaisApi'
import {
  BCRA_SERIES,
  fetchVariableData,
  findVariableId,
  findLatestByMonth,
  findLatestValue,
  monthlyAverageYearOverYearChange,
} from '../services/bcraApi'
import {
  computeAnnualRealRateByMonth,
  computeIAIFromRaw,
  sameIAIDimensions,
} from '../services/inversionIndex'
import {
  latestMonthlyObservationAt,
  percentChangeOverCalendarDays,
} from '../services/seriesCalculations'
import { fiscalRatioForMonth, loadFiscalRatios } from '../services/fiscalApi'
import { RULES } from '../features/alerts/rules'
import type { AlertDataContext, AlertInstance, AlertSeverity } from '../features/alerts/types'
import type { BcraDataPoint, RawIndicators, RiesgoPaisEntry } from '../types'

interface Captured<T> {
  value: T | null
  failed: boolean
}

interface AlertData {
  context: AlertDataContext
  failedSources: boolean
}

interface Dismissal {
  ruleId: string
  timestamp: number
}

const STORAGE_KEY = 'artina:dismissals'
const DISMISSAL_TTL = 60 * 60 * 1000
const DATA_TTL = 5 * 60 * 1000
const SEVERITY_ORDER: AlertSeverity[] = ['critical', 'warning', 'positive', 'info']
const SEVERITY_COLORS: Record<AlertSeverity, string> = {
  critical: 'var(--red)',
  warning: '#f97316',
  positive: 'var(--green)',
  info: 'var(--blue)',
}
const SEVERITY_TEXT: Record<AlertSeverity, string> = {
  critical: '#fca5a5',
  warning: '#fdba74',
  positive: '#86efac',
  info: '#93c5fd',
}

let dataCache: { value: AlertData; cachedAt: number } | null = null
let dataPromise: Promise<AlertData> | null = null
let latestAlerts: AlertInstance[] = []
let latestFailedSources = false
let dismissalState = loadDismissals()
let refreshInterval: number | undefined
let refreshSequence = 0

async function capture<T>(promise: Promise<T>): Promise<Captured<T>> {
  try {
    return { value: await promise, failed: false }
  } catch {
    return { value: null, failed: true }
  }
}

async function loadBcraSeries(
  keyword: string,
  options: { id?: number; yearsBack?: number } = {},
): Promise<BcraDataPoint[]> {
  const id = options.id ?? await findVariableId(keyword)
  if (id === null) throw new Error(`Variable BCRA no encontrada: ${keyword}`)

  const hasta = new Date().toISOString().slice(0, 10)
  const desde = new Date()
  desde.setFullYear(desde.getFullYear() - (options.yearsBack ?? 3))
  return fetchVariableData(id, desde.toISOString().slice(0, 10), hasta)
}

function latestByDate(entries: RiesgoPaisEntry[]): RiesgoPaisEntry | null {
  return [...entries].sort((a, b) => a.fecha.localeCompare(b.fecha)).at(-1) ?? null
}

function computeAlertData(data: {
  m2: BcraDataPoint[]
  base: BcraDataPoint[]
  inflationMonthly: BcraDataPoint[]
  inflationAnnual: BcraDataPoint[]
  rem: BcraDataPoint[]
  badlar: BcraDataPoint[]
  dollars: Awaited<ReturnType<typeof fetchDolares>>
  brechaByMonth: Record<string, number>
  fiscalPeriods: Awaited<ReturnType<typeof loadFiscalRatios>>
  riskHistory: RiesgoPaisEntry[]
  riskLatest: RiesgoPaisEntry | null
  failedSources: boolean
}): AlertData {
  const dollarOfficial = data.dollars.find((item) => item.casa === 'oficial')?.venta ?? null
  const dollarBlue = data.dollars.find((item) => item.casa === 'blue')?.venta ?? null
  const brecha = dollarOfficial !== null && dollarBlue !== null && dollarOfficial !== 0
    ? ((dollarBlue - dollarOfficial) / dollarOfficial) * 100
    : null

  const riskHistory = [...data.riskHistory].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const currentRisk = data.riskLatest ?? latestByDate(riskHistory)
  const riskSeries = currentRisk
    ? [...riskHistory.filter((entry) => entry.fecha !== currentRisk.fecha), currentRisk]
    : riskHistory
  const riskTrend = percentChangeOverCalendarDays(riskSeries, 30)

  const m2ByMonth = findLatestByMonth(data.m2)
  const baseByMonth = findLatestByMonth(monthlyAverageYearOverYearChange(data.base))
  const inflationMonthlyByMonth = findLatestByMonth(data.inflationMonthly)
  const inflationAnnualByMonth = findLatestByMonth(data.inflationAnnual)
  const remByMonth = findLatestByMonth(data.rem)
  const badlarByMonth = findLatestByMonth(data.badlar)
  const badlarRealByMonth = computeAnnualRealRateByMonth(badlarByMonth, inflationAnnualByMonth)
  const brechaByMonth = data.brechaByMonth
  const fiscalPeriods = data.fiscalPeriods
  const riskByMonth: Record<string, number> = {}
  for (const entry of riskHistory) riskByMonth[entry.fecha.slice(0, 7)] = entry.valor
  if (currentRisk) riskByMonth[currentRisk.fecha.slice(0, 7)] = currentRisk.valor

  const months = [...new Set([
    ...Object.keys(m2ByMonth),
    ...Object.keys(baseByMonth),
    ...Object.keys(inflationMonthlyByMonth),
    ...Object.keys(inflationAnnualByMonth),
    ...Object.keys(remByMonth),
    ...Object.keys(badlarByMonth),
    ...Object.keys(brechaByMonth),
    ...fiscalPeriods.map((period) => period.fecha),
    ...Object.keys(riskByMonth),
  ])].sort()
  const rawByMonth: Record<string, RawIndicators> = {}

  for (const month of months) {
    rawByMonth[month] = {
      m2PrivadoVar: m2ByMonth[month] ?? null,
      baseMonetariaVar: baseByMonth[month] ?? null,
      inflacionMensual: latestMonthlyObservationAt(inflationMonthlyByMonth, month, 1)?.valor ?? null,
      inflacionInteranual: latestMonthlyObservationAt(inflationAnnualByMonth, month, 1)?.valor ?? null,
      remExpectativa: latestMonthlyObservationAt(remByMonth, month, 1)?.valor ?? null,
      brechaCambiaria: brechaByMonth[month] ?? null,
      resultadoPrimarioPbi: fiscalRatioForMonth(fiscalPeriods, month)?.resultadoPrimarioPbi ?? null,
      resultadoFinancieroPbi: fiscalRatioForMonth(fiscalPeriods, month)?.resultadoFinancieroPbi ?? null,
      badlarRealExPost: latestMonthlyObservationAt(badlarRealByMonth, month, 1)?.valor ?? null,
      riesgoPais: riskByMonth[month] ?? null,
    }
  }

  const iaiHistory = computeIAIFromRaw(rawByMonth)
  const latestIai = iaiHistory.at(-1) ?? null
  const recentIai = latestIai
    ? iaiHistory
      .filter((entry) => sameIAIDimensions(entry.breakdown, latestIai.breakdown))
      .slice(-6)
    : []
  const iaiTrend = recentIai.length >= 2
    ? recentIai.at(-1)!.score - recentIai[0].score
    : null

  const inflationAnnual = findLatestValue(data.inflationAnnual)

  return {
    context: {
      dolares: {
        blue: dollarBlue,
        oficial: dollarOfficial,
        brecha,
      },
      inversion: {
        score: latestIai?.score ?? null,
        rating: latestIai?.rating ?? null,
        trend: iaiTrend,
      },
      riesgoPais: {
        current: currentRisk?.valor ?? null,
        trend30: riskTrend,
      },
      inflacion: {
        mensual: findLatestValue(data.inflationMonthly),
        interanual: inflationAnnual,
      },
      badlarRealExPost: latestMonthlyObservationAt(badlarRealByMonth, Object.keys(badlarRealByMonth).sort().at(-1) ?? '', 0)?.valor ?? null,
    },
    failedSources: data.failedSources,
  }
}

async function fetchAlertData(): Promise<AlertData> {
  if (dataCache && Date.now() - dataCache.cachedAt < DATA_TTL) return dataCache.value
  if (dataPromise) return dataPromise

  dataPromise = (async () => {
    const [
      m2,
      base,
      inflationMonthly,
      inflationAnnual,
      rem,
      badlar,
      dollars,
      riskHistory,
      riskLatest,
      brechaHistory,
      fiscalRatios,
    ] = await Promise.all([
      capture(loadBcraSeries('M2 privado')),
      capture(loadBcraSeries('Base monetaria', {
        id: BCRA_SERIES.monetaryBaseBalance,
        yearsBack: 4,
      })),
      capture(loadBcraSeries('Inflación mensual')),
      capture(loadBcraSeries('Inflación interanual')),
      capture(loadBcraSeries('mediana')),
      capture(loadBcraSeries('BADLAR', {
        id: BCRA_SERIES.privateBadlarEffectiveAnnual,
      })),
      capture(fetchDolares()),
      capture(fetchRiesgoPais()),
      capture(fetchRiesgoPaisUltimo()),
      capture(fetchMonthlyBrecha()),
      capture(loadFiscalRatios()),
    ])

    const results = [
      m2,
      base,
      inflationMonthly,
      inflationAnnual,
      rem,
      badlar,
      dollars,
      riskHistory,
      riskLatest,
      brechaHistory,
      fiscalRatios,
    ]
    const value = computeAlertData({
      m2: m2.value ?? [],
      base: base.value ?? [],
      inflationMonthly: inflationMonthly.value ?? [],
      inflationAnnual: inflationAnnual.value ?? [],
      rem: rem.value ?? [],
      badlar: badlar.value ?? [],
      dollars: dollars.value ?? [],
      brechaByMonth: brechaHistory.value ?? {},
      fiscalPeriods: fiscalRatios.value ?? [],
      riskHistory: riskHistory.value ?? [],
      riskLatest: riskLatest.value ?? null,
      failedSources: results.some((result) => result.failed),
    })
    dataCache = { value, cachedAt: Date.now() }
    return value
  })()

  try {
    return await dataPromise
  } finally {
    dataPromise = null
  }
}

function loadDismissals(): Dismissal[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    const cutoff = Date.now() - DISMISSAL_TTL
    return parsed.filter((entry): entry is Dismissal =>
      entry &&
      typeof entry === 'object' &&
      typeof entry.ruleId === 'string' &&
      typeof entry.timestamp === 'number' &&
      entry.timestamp > cutoff,
    )
  } catch {
    return []
  }
}

function saveDismissals(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dismissalState))
  } catch {
    // Storage can be disabled by the browser; alert dismissal still works for this page load.
  }
}

function generateAlerts(context: AlertDataContext): AlertInstance[] {
  const timestamp = Date.now()
  return RULES.flatMap((rule) => {
    const evaluation = rule.evaluate(context)
    return evaluation
      ? [{
          id: `alert-${timestamp}-${rule.id}`,
          ruleId: rule.id,
          title: rule.title,
          message: evaluation.message,
          severity: rule.severity,
          icon: rule.icon,
          timestamp,
          link: rule.link,
        }]
      : []
  })
}

function timeAgo(timestamp: number): string {
  const minutes = Math.floor((Date.now() - timestamp) / 60_000)
  if (minutes < 1) return 'ahora'
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.floor(minutes / 60)
  return hours < 24 ? `hace ${hours}h` : `hace ${Math.floor(hours / 24)}d`
}

function createAlertCard(alert: AlertInstance, dismissed = false): HTMLElement {
  const article = document.createElement('article')
  article.className = `alert-card alert-card--${alert.severity}${dismissed ? ' alert-card--dismissed' : ''}`

  const icon = document.createElement('span')
  icon.className = 'alert-card__icon'
  icon.textContent = alert.icon
  icon.setAttribute('aria-hidden', 'true')

  const content = document.createElement('div')
  content.className = 'alert-card__content'
  const header = document.createElement('div')
  header.className = 'alert-card__header'
  const title = document.createElement('span')
  title.className = 'alert-card__title'
  title.textContent = alert.title
  const time = document.createElement('span')
  time.className = 'alert-card__time'
  time.textContent = timeAgo(alert.timestamp)
  header.append(title, time)

  const message = document.createElement('p')
  message.className = 'alert-card__message'
  message.textContent = alert.message
  content.append(header, message)
  article.append(icon, content)

  if (!dismissed) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'alert-card__dismiss'
    button.dataset.dismissRule = alert.ruleId
    button.title = 'Descartar'
    button.setAttribute('aria-label', `Descartar alerta: ${alert.title}`)
    button.textContent = '×'
    article.append(button)
  }

  return article
}

function renderPage(alerts: AlertInstance[], failedSources: boolean): void {
  const page = document.querySelector<HTMLElement>('[data-alerts-page]')
  if (!page) return

  const dismissedIds = new Set(dismissalState.map((entry) => entry.ruleId))
  const active = alerts.filter((alert) => !dismissedIds.has(alert.ruleId))
  const dismissed = alerts.filter((alert) => dismissedIds.has(alert.ruleId))
  const activeSection = page.querySelector<HTMLElement>('[data-active-section]')
  const dismissedSection = page.querySelector<HTMLElement>('[data-dismissed-section]')
  const activeList = page.querySelector<HTMLElement>('[data-active-list]')
  const dismissedList = page.querySelector<HTMLElement>('[data-dismissed-list]')
  const count = page.querySelector<HTMLElement>('[data-alerts-count]')
  const empty = page.querySelector<HTMLElement>('[data-alerts-empty]')
  const status = page.querySelector<HTMLElement>('[data-alerts-status]')
  const activeHeading = page.querySelector<HTMLElement>('[data-active-heading]')
  const dismissedHeading = page.querySelector<HTMLElement>('[data-dismissed-heading]')

  if (!activeSection || !dismissedSection || !activeList || !dismissedList || !count || !empty || !status || !activeHeading || !dismissedHeading) return

  activeList.replaceChildren(...active.map((alert) => createAlertCard(alert)))
  dismissedList.replaceChildren(...dismissed.map((alert) => createAlertCard(alert, true)))
  activeSection.hidden = active.length === 0
  dismissedSection.hidden = dismissed.length === 0
  activeHeading.textContent = `Activas (${active.length})`
  dismissedHeading.textContent = `Historial (${dismissed.length})`
  empty.hidden = active.length > 0 || dismissed.length > 0 || failedSources
  status.textContent = failedSources
    ? 'Algunas fuentes no respondieron; las alertas reflejan los datos disponibles.'
    : ''
  status.dataset.state = failedSources ? 'error' : 'ready'
  count.hidden = active.length === 0
  count.textContent = `${active.length} activas`

  const severity = SEVERITY_ORDER.find((level) => active.some((alert) => alert.severity === level))
  const badge = document.querySelector<HTMLElement>('[data-alert-count]')
  if (badge) {
    badge.hidden = active.length === 0
    badge.textContent = String(active.length)
    if (severity) badge.style.background = SEVERITY_COLORS[severity]
    badge.setAttribute('aria-label', `${active.length} alertas activas`)
  }
}

async function refreshAlerts(): Promise<void> {
  const requestId = ++refreshSequence
  const page = document.querySelector<HTMLElement>('[data-alerts-page]')
  if (page) {
    const status = page.querySelector<HTMLElement>('[data-alerts-status]')
    if (status) {
      status.textContent = 'Evaluando indicadores…'
      status.dataset.state = 'loading'
    }
  }

  try {
    const data = await fetchAlertData()
    if (requestId !== refreshSequence) return
    latestAlerts = generateAlerts(data.context)
    latestFailedSources = data.failedSources
    renderPage(latestAlerts, latestFailedSources)
  } catch {
    if (requestId !== refreshSequence) return
    latestAlerts = []
    latestFailedSources = true
    renderPage(latestAlerts, latestFailedSources)
  }
}

function mountAlerts(): void {
  dismissalState = loadDismissals()
  void refreshAlerts()
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLButtonElement>('[data-dismiss-rule]')
  if (!button) return
  const ruleId = button.dataset.dismissRule
  if (!ruleId) return

  dismissalState = [
    ...dismissalState.filter((item) => item.ruleId !== ruleId),
    { ruleId, timestamp: Date.now() },
  ]
  saveDismissals()
  renderPage(latestAlerts, latestFailedSources)
})

document.addEventListener('astro:page-load', mountAlerts)
mountAlerts()

if (refreshInterval === undefined) {
  refreshInterval = window.setInterval(() => {
    dismissalState = loadDismissals()
    void refreshAlerts()
  }, DATA_TTL)
}
