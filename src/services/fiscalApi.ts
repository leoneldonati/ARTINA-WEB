export interface FiscalRatioPeriod {
  fecha: string
  resultadoPrimarioPbi: number
  resultadoFinancieroPbi: number
}

interface FiscalQuarter {
  fecha: string
  resultadoPrimario: number | null
  resultadoFinanciero: number | null
  pib: number | null
}

const ENDPOINT = 'https://apis.datos.gob.ar/series/api/series'
// IMIG monthly balances (SPNF, cash basis) and INDEC quarterly nominal GDP.
const FISCAL_SERIES = [
  '452.3_RESULTADO_RIO_0_M_18_54',
  '452.3_RESULTADO_ERO_0_M_20_25',
  '4.4_OGP_2004_T_17',
].join(',')
const CACHE_TTL = 60 * 60 * 1000
const MAX_CARRY_FORWARD_MONTHS = 5

let cache: { value: FiscalRatioPeriod[]; cachedAt: number } | null = null
let pending: Promise<FiscalRatioPeriod[]> | null = null

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function normalizeQuarter(row: unknown): FiscalQuarter | null {
  if (!Array.isArray(row) || typeof row[0] !== 'string') return null
  if (!/^\d{4}-(01|04|07|10)-01$/.test(row[0])) return null

  return {
    fecha: row[0],
    resultadoPrimario: finiteNumber(row[1]),
    resultadoFinanciero: finiteNumber(row[2]),
    pib: finiteNumber(row[3]),
  }
}

function quarterEndMonth(fecha: string): string {
  const [year, month] = fecha.split('-')
  return `${year}-${String(Number(month) + 2).padStart(2, '0')}`
}

function quarterIndex(fecha: string): number {
  const [year, month] = fecha.split('-').map(Number)
  return year * 4 + Math.floor((month - 1) / 3)
}

/**
 * Ratios are calculated over matching four-quarter windows:
 * SPNF cash balances divided by the same four quarters of nominal GDP.
 */
export function calculateFiscalRatios(rows: unknown[]): FiscalRatioPeriod[] {
  const quarters = rows
    .map(normalizeQuarter)
    .filter((entry): entry is FiscalQuarter => entry !== null)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))

  const periods: FiscalRatioPeriod[] = []
  for (let index = 3; index < quarters.length; index += 1) {
    const window = quarters.slice(index - 3, index + 1)
    if (window.some((quarter, offset) =>
      offset > 0 && quarterIndex(quarter.fecha) !== quarterIndex(window[offset - 1].fecha) + 1,
    )) {
      continue
    }
    if (window.some((quarter) =>
      quarter.resultadoPrimario === null ||
      quarter.resultadoFinanciero === null ||
      quarter.pib === null ||
      quarter.pib <= 0,
    )) {
      continue
    }

    const nominalGdp = window.reduce((sum, quarter) => sum + quarter.pib!, 0)
    if (nominalGdp <= 0) continue

    periods.push({
      fecha: quarterEndMonth(window[3].fecha),
      resultadoPrimarioPbi:
        (100 * window.reduce((sum, quarter) => sum + quarter.resultadoPrimario!, 0)) / nominalGdp,
      resultadoFinancieroPbi:
        (100 * window.reduce((sum, quarter) => sum + quarter.resultadoFinanciero!, 0)) / nominalGdp,
    })
  }

  return periods
}

function monthIndex(fecha: string): number {
  const [year, month] = fecha.split('-').map(Number)
  return year * 12 + month - 1
}

/**
 * Use the most recent available quarterly ratio for a short period after
 * quarter end, but treat it as unavailable once it is over five months old.
 */
export function fiscalRatioForMonth(
  periods: FiscalRatioPeriod[],
  month: string,
): FiscalRatioPeriod | null {
  const latest = [...periods]
    .filter((period) => period.fecha <= month)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .at(-1)

  if (!latest || monthIndex(month) - monthIndex(latest.fecha) > MAX_CARRY_FORWARD_MONTHS) {
    return null
  }
  return latest
}

async function fetchFiscalRatios(): Promise<FiscalRatioPeriod[]> {
  const url = new URL(ENDPOINT)
  url.searchParams.set('ids', FISCAL_SERIES)
  url.searchParams.set('collapse', 'quarter')
  url.searchParams.set('collapse_aggregation', 'sum')
  url.searchParams.set('start_date', '2015-01-01')
  url.searchParams.set('metadata', 'none')

  const response = await fetch(url)
  if (!response.ok) throw new Error(`Series de Tiempo respondió HTTP ${response.status}`)
  const payload: unknown = await response.json()
  if (!payload || typeof payload !== 'object' || !('data' in payload) || !Array.isArray(payload.data)) {
    throw new Error('Respuesta inválida de las series fiscales')
  }

  return calculateFiscalRatios(payload.data)
}

export async function loadFiscalRatios(): Promise<FiscalRatioPeriod[]> {
  if (cache && Date.now() - cache.cachedAt < CACHE_TTL) return cache.value
  if (pending) return pending

  pending = fetchFiscalRatios()
    .then((value) => {
      cache = { value, cachedAt: Date.now() }
      return value
    })
    .finally(() => {
      pending = null
    })

  return pending
}
