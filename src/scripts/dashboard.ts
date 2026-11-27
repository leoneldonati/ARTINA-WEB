import { fetchDolares, fetchMonthlyBrecha } from '../services/dolarApi'
import { fetchRiesgoPais, fetchRiesgoPaisUltimo } from '../services/riesgoPaisApi'
import { fetchPlazoFijo, fetchUva } from '../services/argentinaDatosApi'
import { fiscalRatioForMonth, loadFiscalRatios } from '../services/fiscalApi'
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
  computeRealRate,
  sameIAIDimensions,
} from '../services/inversionIndex'
import {
  latestMonthlyObservationAt,
  observationsWithinCalendarDays,
  percentChangeOverCalendarDays,
} from '../services/seriesCalculations'
import { renderAreaChart } from './charts'
import type { BcraDataPoint, PlazoFijoEntry, RawIndicators, RiesgoPaisEntry } from '../types'

interface Result<T> {
  value: T | null
  failed: boolean
}

async function capture<T>(promise: Promise<T>): Promise<Result<T>> {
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
  if (id === null) throw new Error(`No se encontró ${keyword}`)

  const hasta = new Date().toISOString().slice(0, 10)
  const desde = new Date()
  desde.setFullYear(desde.getFullYear() - (options.yearsBack ?? 3))
  return fetchVariableData(id, desde.toISOString().slice(0, 10), hasta)
}

function dateOnly(value: string): Date {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatPercent(value: number | null, digits = 2): string {
  return value === null ? '—' : `${value.toFixed(digits)}%`
}

function formatRate(value: number | null): string {
  return value === null
    ? '—'
    : `$${value.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`
}

function formatNumber(value: number | null, digits = 0): string {
  return value === null
    ? '—'
    : value.toLocaleString('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

function median(values: number[]): number | null {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
  if (!sorted.length) return null
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2
}

function latestPoint(points: BcraDataPoint[]): BcraDataPoint | null {
  return points.reduce<BcraDataPoint | null>(
    (latest, point) => !latest || point.fecha > latest.fecha ? point : latest,
    null,
  )
}

function renderRealReturn(
  root: HTMLElement,
  entries: PlazoFijoEntry[],
  inflationPoints: BcraDataPoint[],
): void {
  const tnaMedian = median(entries
    .map((entry) => entry.tnaClientes * 100)
    .filter((value) => value > 0))
  const inflationPoint = latestPoint(inflationPoints)
  const card = root.querySelector<HTMLElement>('[data-metric="realReturn30d"]')
  const details = root.querySelector<HTMLElement>('[data-real-return-details]')
  if (!card || !details) return

  if (tnaMedian === null || !inflationPoint || inflationPoint.valor <= -100) {
    setMetric(root, 'realReturn30d', '—', { unit: '30 días' })
    details.textContent = 'No hay datos suficientes de tasas e inflación para estimarlo.'
    return
  }

  const nominal30d = tnaMedian * 30 / 365
  const inflationDate = dateOnly(inflationPoint.fecha)
  const inflationMonthDays = new Date(
    inflationDate.getFullYear(),
    inflationDate.getMonth() + 1,
    0,
  ).getDate()
  const inflation30d = (
    Math.pow(1 + inflationPoint.valor / 100, 30 / inflationMonthDays) - 1
  ) * 100
  const realReturn = computeRealRate(nominal30d, inflation30d)
  setMetric(root, 'realReturn30d', formatPercent(realReturn), {
    unit: '30 días',
    tone: realReturn === null ? 'blue' : realReturn >= 0 ? 'green' : 'red',
  })
  details.textContent = `TNA mediana clientes: ${formatPercent(tnaMedian)} · Inflación mensual: ${formatPercent(inflationPoint.valor)} (${inflationDate.toLocaleDateString('es-AR')}). Ambas tasas se llevan a 30 días para aplicar Fisher. Antes de impuestos.`
}

function setStatus(root: HTMLElement, selector: string, message: string, isError = false): void {
  const node = root.querySelector<HTMLElement>(selector)
  if (!node) return
  node.textContent = message
  node.dataset.state = isError ? 'error' : 'ready'
}

function setMetric(
  root: HTMLElement,
  key: string,
  value: string,
  options: { unit?: string; change?: number | null; trend?: 'up' | 'down' | 'neutral'; tone?: string } = {},
): void {
  const card = root.querySelector<HTMLElement>(`[data-metric="${key}"]`)
  if (!card) return
  const valueNode = card.querySelector<HTMLElement>('[data-value]')
  const unitNode = card.querySelector<HTMLElement>('[data-unit]')
  const changeWrap = card.querySelector<HTMLElement>('[data-change-wrap]')
  const changeNode = card.querySelector<HTMLElement>('[data-change]')
  const directionNode = card.querySelector<HTMLElement>('[data-direction]')
  if (valueNode) valueNode.textContent = value
  if (options.unit && unitNode) unitNode.textContent = options.unit
  card.dataset.tone = options.tone ?? 'blue'

  if (options.change !== undefined && options.change !== null && changeWrap && changeNode && directionNode) {
    changeWrap.hidden = false
    changeNode.textContent = `${Math.abs(options.change).toFixed(2)}%`
    directionNode.textContent = options.trend === 'up' ? '▲' : options.trend === 'down' ? '▼' : '―'
  } else if (changeWrap) {
    changeWrap.hidden = true
  }
}

function ratingColor(score: number): string {
  if (score >= 80) return 'var(--green)'
  if (score >= 60) return 'var(--green)'
  if (score >= 40) return 'var(--amber)'
  if (score >= 20) return '#9a4d00'
  return 'var(--red)'
}

function riskColor(value: number): string {
  if (value < 500) return 'var(--green)'
  if (value < 1000) return 'var(--amber)'
  if (value < 2000) return '#9a4d00'
  return 'var(--red)'
}

function riskLabel(value: number): string {
  if (value < 500) return 'Bajo'
  if (value < 1000) return 'Moderado'
  if (value < 2000) return 'Alto'
  return 'Crítico'
}

function renderMetrics(root: HTMLElement, data: {
  m2: number | null
  inflationMonthly: number | null
  inflationAnnual: number | null
  badlar: number | null
  rem: number | null
  reserves: number | null
  blue: number | null
  official: number | null
  gap: number | null
}): void {
  setMetric(root, 'm2', formatPercent(data.m2), {
    change: data.m2,
    trend: data.m2 !== null && data.m2 < 100 ? 'down' : 'up',
    tone: data.m2 === null ? 'blue' : data.m2 < 80 ? 'green' : 'red',
  })
  setMetric(root, 'inflacionMensual', formatPercent(data.inflationMonthly), {
    tone: data.inflationMonthly === null ? 'blue' : data.inflationMonthly < 3 ? 'green' : data.inflationMonthly < 6 ? 'amber' : 'red',
  })
  setMetric(root, 'inflacionInteranual', formatPercent(data.inflationAnnual), {
    tone: data.inflationAnnual === null ? 'blue' : data.inflationAnnual < 50 ? 'amber' : 'red',
  })
  setMetric(root, 'blue', data.blue === null ? '—' : formatRate(data.blue), {
    unit: 'brecha',
    change: data.gap,
    trend: data.gap === null ? 'neutral' : data.gap < 20 ? 'down' : 'up',
    tone: data.gap === null ? 'blue' : data.gap < 20 ? 'green' : 'red',
  })
  setMetric(root, 'oficial', data.official === null ? '—' : formatRate(data.official))
  setMetric(root, 'badlar', formatPercent(data.badlar), { tone: 'purple' })
  setMetric(root, 'rem', formatPercent(data.rem, 1), { tone: 'amber' })
  setMetric(root, 'reservas', data.reserves === null ? '—' : `${formatNumber(data.reserves)}M`)
}

function renderIai(
  root: HTMLElement,
  history: ReturnType<typeof computeIAIFromRaw>,
  fiscalPeriods: Awaited<ReturnType<typeof loadFiscalRatios>>,
  latestInflationMonth: string | null,
  latestRealRateMonth: string | null,
): void {
  const status = root.querySelector<HTMLElement>('[data-iai-status]')
  const content = root.querySelector<HTMLElement>('[data-iai-content]')
  const current = history.at(-1)
  if (!content || !current) {
    setStatus(root, '[data-iai-status]', 'Datos insuficientes para calcular el IAI.', true)
    return
  }

  const score = root.querySelector<HTMLElement>('[data-iai-score]')
  const rating = root.querySelector<HTMLElement>('[data-iai-rating]')
  const scale = root.querySelector<HTMLElement>('[data-iai-scale]')
  if (score) score.textContent = String(current.score)
  if (scale) scale.textContent = (current.score / 10).toFixed(1)
  if (rating) {
    rating.textContent = current.rating
    rating.style.setProperty('--rating-color', ratingColor(current.score))
  }

  const currentFiscalRatio = fiscalRatioForMonth(fiscalPeriods, current.fecha)
  const coverage = root.querySelector<HTMLElement>('[data-iai-coverage]')
  if (coverage) {
    const scoredDimensions = [
      ['estabilidadMonetaria', 'estabilidad monetaria'],
      ['inflacion', 'inflación'],
      ['riesgoCambiario', 'riesgo cambiario'],
      ['sostenibilidadFiscal', 'sostenibilidad fiscal'],
      ['retornoReal', 'retorno real'],
      ['riesgoPais', 'riesgo país'],
    ] as const
    const missing = scoredDimensions
      .filter(([key]) => current.breakdown[key] === null)
      .map(([, label]) => label)
    const missingNote = missing.length ? ` Sin datos: ${missing.join(', ')}.` : ''
    const [fiscalYear, fiscalMonth] = currentFiscalRatio?.fecha.split('-') ?? []
    const formatMonth = (month: string | null): string | null => {
      if (!month) return null
      const [year, monthNumber] = month.split('-').map(Number)
      return new Date(year, monthNumber - 1, 1)
        .toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
    }
    const fiscalDate = currentFiscalRatio
      ? formatMonth(currentFiscalRatio.fecha)
      : null
    const sourceCutoffs = [
      latestInflationMonth ? `inflación ${formatMonth(latestInflationMonth)}` : null,
      latestRealRateMonth ? `retorno real ${formatMonth(latestRealRateMonth)}` : null,
      fiscalDate ? `fiscal ${fiscalDate}` : null,
    ].filter((cutoff): cutoff is string => cutoff !== null)
    const cutoffNote = sourceCutoffs.length
      ? ` Últimos datos fuente: ${sourceCutoffs.join(' · ')}.`
      : ''
    coverage.textContent = `Cobertura: ${current.coverage}/6 dimensiones puntuables.${missingNote}${cutoffNote}`
  }

  const trendNode = root.querySelector<HTMLElement>('[data-iai-trend]')
  const comparableHistory = history.filter((entry) =>
    sameIAIDimensions(entry.breakdown, current.breakdown),
  )
  const recent = comparableHistory.slice(-6)
  if (trendNode && recent.length >= 2) {
    const delta = recent.at(-1)!.score - recent[0].score
    trendNode.hidden = delta === 0
    trendNode.textContent = `${delta > 0 ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)} pts en últimos ${recent.length} períodos comparables`
    trendNode.style.color = delta > 0 ? 'var(--green)' : 'var(--red)'
  }

  const chart = root.querySelector<HTMLElement>('[data-iai-chart]')
  if (chart) {
    renderAreaChart(chart, comparableHistory.map((entry) => ({ fecha: entry.fecha, valor: entry.score })), {
      title: 'Historial del Índice de Atractivo de Inversión',
      description: 'Puntaje mensual del índice de atractivo de inversión.',
      color: ratingColor(current.score),
      height: 140,
    })
  }

  for (const dimension of root.querySelectorAll<HTMLElement>('[data-iai-dimension]')) {
    const key = dimension.dataset.iaiDimension as keyof typeof current.breakdown
    const value = current.breakdown[key]
    const valueNode = dimension.querySelector<HTMLElement>('[data-iai-value]')
    const bar = dimension.querySelector<HTMLElement>('[data-iai-bar]')
    const detail = dimension.querySelector<HTMLElement>('[data-iai-fiscal-detail]')
    if (valueNode) valueNode.textContent = value === null ? 'Sin datos' : `${value} pts`
    if (detail) {
      const formatFiscalPercent = (ratio: number): string => {
        const rounded = Math.abs(ratio) < 0.005 ? 0 : ratio
        const formatted = rounded.toLocaleString('es-AR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
        return `${rounded > 0 ? '+' : ''}${formatted}%`
      }
      detail.textContent = currentFiscalRatio
        ? `Primario ${formatFiscalPercent(currentFiscalRatio.resultadoPrimarioPbi)} PIB · financiero ${formatFiscalPercent(currentFiscalRatio.resultadoFinancieroPbi)} PIB`
        : 'Sin ratios fiscales recientes'
    }
    if (bar) {
      bar.style.width = `${value ?? 0}%`
      bar.style.background = ratingColor(current.score)
    }
  }

  const positive = root.querySelector<HTMLElement>('[data-iai-positive]')
  const negative = root.querySelector<HTMLElement>('[data-iai-negative]')
  if (positive) positive.textContent = current.drivers.positive || 'N/A'
  if (negative) negative.textContent = current.drivers.negative || 'N/A'

  content.hidden = false
  if (status) {
    status.textContent = ''
    status.dataset.state = 'ready'
  }
}

function renderRisk(root: HTMLElement, history: RiesgoPaisEntry[], latest: RiesgoPaisEntry | null): void {
  const sorted = [...history].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const current = latest ?? sorted.at(-1) ?? null
  const content = root.querySelector<HTMLElement>('[data-dashboard-risk-content]')
  if (!current || !content) {
    setStatus(root, '[data-dashboard-risk-status]', 'No hay datos disponibles de riesgo país.', true)
    return
  }

  const value = root.querySelector<HTMLElement>('[data-dashboard-risk-value]')
  const label = root.querySelector<HTMLElement>('[data-dashboard-risk-label]')
  const date = root.querySelector<HTMLElement>('[data-dashboard-risk-date]')
  if (value) value.textContent = current.valor.toLocaleString('es-AR')
  if (label) {
    label.textContent = riskLabel(current.valor)
    label.style.setProperty('--risk-color', riskColor(current.valor))
  }
  if (date) date.textContent = `Actualizado: ${dateOnly(current.fecha).toLocaleDateString('es-AR')}`

  const riskSeries = current
    ? [...sorted.filter((entry) => entry.fecha !== current.fecha), current]
    : sorted
  const last30 = observationsWithinCalendarDays(sorted, 30)
  const change = percentChangeOverCalendarDays(riskSeries, 30)
  const trend = root.querySelector<HTMLElement>('[data-dashboard-risk-trend]')
  if (trend) {
    trend.textContent = change === null ? '' : `${change < 0 ? '▼' : '▲'} ${Math.abs(change).toFixed(1)}% (30d)`
    trend.style.color = change !== null && change < 0 ? 'var(--green)' : 'var(--red)'
  }

  const range = root.querySelector<HTMLElement>('[data-dashboard-risk-range]')
  if (range && last30.length) {
    range.textContent = `Rango: ${Math.min(...last30.map((entry) => entry.valor))} – ${Math.max(...last30.map((entry) => entry.valor))}`
  }

  const chart = root.querySelector<HTMLElement>('[data-dashboard-risk-chart]')
  if (chart && last30.length) {
    renderAreaChart(chart, last30.map((entry) => ({ fecha: entry.fecha, valor: entry.valor })), {
      title: 'Riesgo país últimos 30 días',
      description: 'Evolución del riesgo país de Argentina durante los últimos 30 días calendario.',
      color: riskColor(current.valor),
      height: 104,
    })
  }

  content.hidden = false
  setStatus(root, '[data-dashboard-risk-status]', '')
}

function renderUva(root: HTMLElement, data: { fecha: string; valor: number }[]): void {
  const sorted = [...data].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const current = sorted.at(-1)
  const content = root.querySelector<HTMLElement>('[data-dashboard-uva-content]')
  if (!content || !current) {
    setStatus(root, '[data-dashboard-uva-status]', 'No hay datos disponibles de UVA.', true)
    return
  }

  const value = root.querySelector<HTMLElement>('[data-dashboard-uva-value]')
  const date = root.querySelector<HTMLElement>('[data-dashboard-uva-date]')
  if (value) value.textContent = `$${current.valor.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (date) date.textContent = `Actualizado: ${dateOnly(current.fecha).toLocaleDateString('es-AR')}`

  const last30 = observationsWithinCalendarDays(sorted, 30)
  const change30 = percentChangeOverCalendarDays(sorted, 30)
  const change12 = percentChangeOverCalendarDays(sorted, 365)

  const change30Node = root.querySelector<HTMLElement>('[data-dashboard-uva-30d]')
  const change12Node = root.querySelector<HTMLElement>('[data-dashboard-uva-12m]')
  if (change30Node) {
    change30Node.textContent = change30 === null ? '' : `${change30 > 0 ? '▲' : '▼'} ${Math.abs(change30).toFixed(2)}% (30d)`
    change30Node.style.color = change30 !== null && change30 > 0 ? 'var(--amber)' : 'var(--green)'
  }
  if (change12Node) {
    change12Node.textContent = change12 === null ? '' : `${change12 > 0 ? '▲' : '▼'} ${Math.abs(change12).toFixed(2)}% (365d)`
    change12Node.style.color = change12 !== null && change12 > 0 ? 'var(--amber)' : 'var(--green)'
  }

  const chart = root.querySelector<HTMLElement>('[data-dashboard-uva-chart]')
  if (chart) {
    renderAreaChart(chart, last30.map((entry) => ({ fecha: entry.fecha, valor: entry.valor })), {
      title: 'Variación de UVA en los últimos 30 registros',
      description: 'Evolución reciente del valor de la Unidad de Valor Adquisitivo.',
      color: '#06b6d4',
      height: 104,
    })
  }

  content.hidden = false
  setStatus(root, '[data-dashboard-uva-status]', '')
}

async function refreshDollars(root: HTMLElement): Promise<void> {
  try {
    const dollars = await fetchDolares()
    if (!root.isConnected) return
    const official = dollars.find((entry) => entry.casa === 'oficial')?.venta ?? null
    const blue = dollars.find((entry) => entry.casa === 'blue')?.venta ?? null
    const gap = official !== null && blue !== null && official !== 0
      ? ((blue - official) / official) * 100
      : null
    setMetric(root, 'blue', formatRate(blue), {
      unit: 'brecha',
      change: gap,
      trend: gap === null ? 'neutral' : gap < 20 ? 'down' : 'up',
      tone: gap === null ? 'blue' : gap < 20 ? 'green' : 'red',
    })
    setMetric(root, 'oficial', formatRate(official))
    root.dataset.dollarLoaded = 'true'
  } catch {
    if (root.isConnected) {
      const warning = root.querySelector<HTMLElement>('[data-dashboard-warning]')
      if (warning) warning.hidden = false
    }
  }
}

let dollarRefreshInterval: number | undefined

function stopDashboard(): void {
  if (dollarRefreshInterval !== undefined) {
    window.clearInterval(dollarRefreshInterval)
    dollarRefreshInterval = undefined
  }
}

async function mountDashboard(): Promise<void> {
  const root = document.querySelector<HTMLElement>('[data-dashboard-page]')
  if (!root || root.dataset.initialized === 'true') return
  root.dataset.initialized = 'true'

  const [
    m2Result,
    baseResult,
    inflationMonthlyResult,
    inflationAnnualResult,
    remResult,
    badlarResult,
    reservesResult,
    dollarResult,
    uvaResult,
    riskHistoryResult,
    riskLatestResult,
    termDepositResult,
    brechaHistoryResult,
    fiscalRatiosResult,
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
    capture(loadBcraSeries('Reservas Internacionales')),
    capture(fetchDolares()),
    capture(fetchUva()),
    capture(fetchRiesgoPais()),
    capture(fetchRiesgoPaisUltimo()),
    capture(fetchPlazoFijo()),
    capture(fetchMonthlyBrecha()),
    capture(loadFiscalRatios()),
  ])
  if (!root.isConnected) return

  const m2Data = m2Result.value ?? []
  const baseData = baseResult.value ?? []
  const inflationMonthlyData = inflationMonthlyResult.value ?? []
  const inflationAnnualData = inflationAnnualResult.value ?? []
  const remData = remResult.value ?? []
  const badlarData = badlarResult.value ?? []
  const reservesData = reservesResult.value ?? []
  const dollars = dollarResult.value ?? []

  const m2Value = findLatestValue(m2Data)
  const inflationMonthly = findLatestValue(inflationMonthlyData)
  const inflationAnnual = findLatestValue(inflationAnnualData)
  const badlarValue = findLatestValue(badlarData)
  const remValue = findLatestValue(remData)
  const reservesValue = findLatestValue(reservesData)
  const official = dollars.find((entry) => entry.casa === 'oficial')?.venta ?? null
  const blue = dollars.find((entry) => entry.casa === 'blue')?.venta ?? null
  const gap = official !== null && blue !== null && official !== 0
    ? ((blue - official) / official) * 100
    : null

  renderMetrics(root, {
    m2: m2Value,
    inflationMonthly,
    inflationAnnual,
    badlar: badlarValue,
    rem: remValue,
    reserves: reservesValue,
    blue,
    official,
    gap,
  })
  renderRealReturn(root, termDepositResult.value ?? [], inflationMonthlyData)

  const failures = [
    m2Result.failed,
    baseResult.failed,
    inflationMonthlyResult.failed,
    inflationAnnualResult.failed,
    remResult.failed,
    badlarResult.failed,
    reservesResult.failed,
    dollarResult.failed,
    uvaResult.failed,
    riskHistoryResult.failed,
    riskLatestResult.failed,
    termDepositResult.failed,
    brechaHistoryResult.failed,
    fiscalRatiosResult.failed,
  ]
  const warning = root.querySelector<HTMLElement>('[data-dashboard-warning]')
  if (warning) warning.hidden = !failures.some(Boolean)

  const riskHistory = riskHistoryResult.value ?? []
  const riskLatest = riskLatestResult.value ?? null
  renderRisk(root, riskHistory, riskLatest)
  if (riskHistoryResult.failed && riskLatestResult.failed) {
    setStatus(root, '[data-dashboard-risk-status]', 'No se pudo cargar el riesgo país.', true)
  }

  const uvaData = uvaResult.value ?? []
  renderUva(root, uvaData)
  if (uvaResult.failed) setStatus(root, '[data-dashboard-uva-status]', 'No se pudo cargar UVA.', true)

  const baseByMonth = findLatestByMonth(monthlyAverageYearOverYearChange(baseData))
  const m2ByMonth = findLatestByMonth(m2Data)
  const inflationMonthlyByMonth = findLatestByMonth(inflationMonthlyData)
  const inflationAnnualByMonth = findLatestByMonth(inflationAnnualData)
  const remByMonth = findLatestByMonth(remData)
  const badlarByMonth = findLatestByMonth(badlarData)
  const realRateByMonth = computeAnnualRealRateByMonth(badlarByMonth, inflationAnnualByMonth)
  const brechaByMonth = brechaHistoryResult.value ?? {}
  const fiscalPeriods = fiscalRatiosResult.value ?? []
  const riskByMonth: Record<string, number> = {}
  for (const entry of riskHistory) riskByMonth[entry.fecha.slice(0, 7)] = entry.valor
  if (riskLatest) riskByMonth[riskLatest.fecha.slice(0, 7)] = riskLatest.valor

  const months = new Set([
    ...Object.keys(m2ByMonth),
    ...Object.keys(baseByMonth),
    ...Object.keys(inflationMonthlyByMonth),
    ...Object.keys(inflationAnnualByMonth),
    ...Object.keys(remByMonth),
    ...Object.keys(badlarByMonth),
    ...Object.keys(brechaByMonth),
    ...fiscalPeriods.map((period) => period.fecha),
    ...Object.keys(riskByMonth),
  ])
  const orderedMonths = [...months].sort()
  const rawByMonth: Record<string, RawIndicators> = {}
  for (const month of orderedMonths) {
    rawByMonth[month] = {
      m2PrivadoVar: m2ByMonth[month] ?? null,
      baseMonetariaVar: baseByMonth[month] ?? null,
      inflacionMensual: latestMonthlyObservationAt(inflationMonthlyByMonth, month, 1)?.valor ?? null,
      inflacionInteranual: latestMonthlyObservationAt(inflationAnnualByMonth, month, 1)?.valor ?? null,
      remExpectativa: latestMonthlyObservationAt(remByMonth, month, 1)?.valor ?? null,
      brechaCambiaria: brechaByMonth[month] ?? null,
      resultadoPrimarioPbi: fiscalRatioForMonth(fiscalPeriods, month)?.resultadoPrimarioPbi ?? null,
      resultadoFinancieroPbi: fiscalRatioForMonth(fiscalPeriods, month)?.resultadoFinancieroPbi ?? null,
      badlarRealExPost: latestMonthlyObservationAt(realRateByMonth, month, 1)?.valor ?? null,
      riesgoPais: riskByMonth[month] ?? null,
    }
  }
  const iaiHistory = computeIAIFromRaw(rawByMonth)
  const latestInflationMonth = Object.keys(inflationMonthlyByMonth)
    .filter((month) => month in inflationAnnualByMonth)
    .sort()
    .at(-1) ?? null
  const latestRealRateMonth = Object.keys(realRateByMonth).sort().at(-1) ?? null
  renderIai(root, iaiHistory, fiscalPeriods, latestInflationMonth, latestRealRateMonth)

  dollarRefreshInterval = window.setInterval(() => void refreshDollars(root), 300_000)
}

document.addEventListener('astro:before-swap', stopDashboard)
document.addEventListener('astro:page-load', () => void mountDashboard())
void mountDashboard()
