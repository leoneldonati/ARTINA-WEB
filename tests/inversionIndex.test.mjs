import assert from 'node:assert/strict'
import test from 'node:test'
import { findLatestByMonth, monthlyAverageYearOverYearChange } from '../src/services/bcraApi.ts'
import { annualizeNominalRate } from '../src/services/interestRates.ts'
import {
  computeAnnualRealRate,
  computeAnnualRealRateByMonth,
  computeRealRate,
  computeIAI,
  getRating,
  sameIAIDimensions,
} from '../src/services/inversionIndex.ts'
import {
  latestMonthlyObservationAt,
  observationsWithinCalendarDays,
  percentChangeOverCalendarDays,
} from '../src/services/seriesCalculations.ts'
import { normalizeLetrasResponse } from '../src/services/argentinaDatosApi.ts'
import { calculateFiscalRatios, fiscalRatioForMonth } from '../src/services/fiscalApi.ts'
import { groupMonthlyBrecha } from '../src/services/dolarApi.ts'
import { RULES } from '../src/features/alerts/rules.ts'

const completeIndicators = {
  m2PrivadoVar: 30,
  baseMonetariaVar: 40,
  inflacionMensual: 3,
  inflacionInteranual: 40,
  remExpectativa: 35,
  brechaCambiaria: 20,
  resultadoPrimarioPbi: 1,
  resultadoFinancieroPbi: 0,
  badlarRealExPost: 5,
  riesgoPais: 900,
}

test('annual real rate uses Fisher with effective annual rates', () => {
  assert.ok(Math.abs(computeAnnualRealRate(20, 10) - 9.0909) < 0.001)
  assert.equal(computeAnnualRealRate(null, 10), null)
  assert.equal(computeAnnualRealRate(-100, 10), null)
  assert.equal(computeAnnualRealRate(20, -100), null)
})

test('real return uses Fisher when rates share the same 30-day horizon', () => {
  assert.ok(Math.abs(computeRealRate(4, 3) - 0.9709) < 0.001)
  assert.equal(computeRealRate(null, 3), null)
  assert.equal(computeRealRate(4, -100), null)
})

test('monthly ex-post real rates only combine matched BADLAR and inflation months', () => {
  assert.deepEqual(
    computeAnnualRealRateByMonth(
      { '2026-10': 25, '2026-11': 24 },
      { '2026-10': 33 },
    ),
    { '2026-10': computeAnnualRealRate(25, 33) },
  )
})

test('IAI uses the latest published monthly observation for one following month', () => {
  const values = { '2026-10': 2.2 }
  assert.deepEqual(latestMonthlyObservationAt(values, '2026-11', 1), {
    fecha: '2026-10',
    valor: 2.2,
  })
  assert.equal(latestMonthlyObservationAt(values, '2026-12', 1), null)
})

test('30-day deposit TEA annualizes the contract period on a 365-day basis', () => {
  assert.ok(Math.abs(annualizeNominalRate(48, 30) - 60.1) < 0.1)
  assert.equal(annualizeNominalRate(48, 0), null)
  assert.equal(annualizeNominalRate(-1300, 30), null)
})

test('alerts do not compare UVA index growth directly with a 30-day term deposit', () => {
  assert.equal(RULES.some((rule) => rule.id === 'uva-supera-pf'), false)
})

test('calendar-day changes use a date cutoff rather than a fixed row count', () => {
  const observations = [
    { fecha: '2025-12-01', valor: 100 },
    { fecha: '2025-12-31', valor: 110 },
    { fecha: '2026-01-30', valor: 121 },
  ]

  assert.equal(percentChangeOverCalendarDays(observations, 30), 10)
  assert.deepEqual(observationsWithinCalendarDays(observations, 30), [
    { fecha: '2025-12-31', valor: 110 },
    { fecha: '2026-01-30', valor: 121 },
  ])
})

test('monthly grouping chooses the latest observation even when BCRA data is descending', () => {
  assert.deepEqual(
    findLatestByMonth([
      { fecha: '2026-11-24', valor: 24 },
      { fecha: '2026-11-02', valor: 19 },
      { fecha: '2026-10-30', valor: 18 },
    ]),
    { '2026-11': 24, '2026-10': 18 },
  )
})

test('monthly currency gap uses the latest common dated blue and official sell quotes', () => {
  const result = groupMonthlyBrecha(
    [
      { casa: 'blue', fecha: '2026-01-30', venta: 1200 },
      { casa: 'blue', fecha: '2026-01-31', venta: 1300 },
      { casa: 'blue', fecha: '2026-02-02', venta: 1500 },
      { casa: 'blue', fecha: '2026-02-03', venta: Number.NaN },
    ],
    [
      { casa: 'oficial', fecha: '2026-01-30', venta: 1000 },
      { casa: 'oficial', fecha: '2026-01-31', venta: 1000 },
      { casa: 'oficial', fecha: '2026-02-03', venta: 1000 },
    ],
  )

  assert.deepEqual(result, { '2026-01': 30 })
})

test('fiscal ratios use matching four-quarter primary and financial balances over nominal GDP', () => {
  const result = calculateFiscalRatios([
    ['2025-01-01', 10, 5, 100],
    ['2025-04-01', 20, 10, 100],
    ['2025-07-01', 30, 15, 100],
    ['2025-10-01', 40, 20, 100],
    ['2026-01-01', 500, 250, null],
  ])

  assert.deepEqual(result, [{
    fecha: '2025-12',
    resultadoPrimarioPbi: 25,
    resultadoFinancieroPbi: 12.5,
  }])
})

test('fiscal ratio does not bridge missing quarters and expires after five months', () => {
  const periods = calculateFiscalRatios([
    ['2025-01-01', 10, 5, 100],
    ['2025-04-01', 20, 10, 100],
    ['2025-10-01', 40, 20, 100],
    ['2026-01-01', 50, 25, 100],
    ['2026-04-01', 60, 30, 100],
  ])

  assert.deepEqual(periods, [])
  assert.equal(fiscalRatioForMonth([
    { fecha: '2026-06', resultadoPrimarioPbi: 1, resultadoFinancieroPbi: 0.5 },
  ], '2026-11')?.fecha, '2026-06')
  assert.equal(fiscalRatioForMonth([
    { fecha: '2026-06', resultadoPrimarioPbi: 1, resultadoFinancieroPbi: 0.5 },
  ], '2026-12'), null)
})

test('base monetary growth uses complete calendar-month average balances', () => {
  const result = monthlyAverageYearOverYearChange([
    { fecha: '2024-02-10', valor: 999 },
    { fecha: '2024-02-01', valor: 999 },
    { fecha: '2024-01-01', valor: 110 },
    { fecha: '2024-01-31', valor: 110 },
    { fecha: '2023-01-31', valor: 100 },
    { fecha: '2023-01-01', valor: 100 },
  ])

  assert.equal(result.length, 1)
  assert.equal(result[0].fecha, '2024-01-31')
  assert.ok(Math.abs(result[0].valor - 10) < 1e-10)
})

test('IAI includes fiscal sustainability when primary and financial ratios are available', () => {
  const result = computeIAI(completeIndicators)
  assert.equal(result.coverage, 6)
  assert.ok(result.breakdown.sostenibilidadFiscal >= 0 && result.breakdown.sostenibilidadFiscal <= 100)
  assert.ok(result.score >= 0 && result.score <= 100)
})

test('fiscal sustainability remains unavailable when both fiscal ratios are missing', () => {
  const result = computeIAI({
    ...completeIndicators,
    resultadoPrimarioPbi: null,
    resultadoFinancieroPbi: null,
  })
  assert.equal(result.coverage, 5)
  assert.equal(result.breakdown.sostenibilidadFiscal, null)
})

test('IAI score bands use neutral labels rather than investment recommendations', () => {
  assert.equal(getRating(80), 'Muy Alto')
  assert.equal(getRating(60), 'Alto')
  assert.equal(getRating(40), 'Medio')
  assert.equal(getRating(20), 'Bajo')
  assert.equal(getRating(19), 'Muy Bajo')
})

test('IAI requires at least four observable dimensions', () => {
  const enoughData = computeIAI({ ...completeIndicators, riesgoPais: null })
  assert.equal(enoughData.coverage, 5)
  assert.notEqual(enoughData.score, null)

  const insufficientData = computeIAI({
    ...completeIndicators,
    riesgoPais: null,
    brechaCambiaria: null,
    resultadoPrimarioPbi: null,
    resultadoFinancieroPbi: null,
  })
  assert.equal(insufficientData.coverage, 3)
  assert.equal(insufficientData.score, null)
})

test('IAI period comparisons require the same set of scored dimensions', () => {
  const withGap = computeIAI(completeIndicators).breakdown
  const withoutGap = computeIAI({ ...completeIndicators, brechaCambiaria: null }).breakdown
  assert.equal(sameIAIDimensions(withGap, withoutGap), false)
  assert.equal(sameIAIDimensions(withoutGap, withoutGap), true)
})

test('letras API response is normalized into the fields used by the UI', () => {
  const [entry] = normalizeLetrasResponse({
    fechaActualizacion: '2026-11-27T04:23:03.112Z',
    letras: [{
      ticker: 'S30N6',
      temPorcentaje: 1.69,
      precioArs: 129.68,
      fechaVencimiento: '2026-11-30',
    }],
  })
  assert.deepEqual(entry, {
    ticker: 'S30N6',
    fechaEmision: null,
    fechaVencimiento: '2026-11-30',
    tem: 1.69,
    precio: 129.68,
  })
})
