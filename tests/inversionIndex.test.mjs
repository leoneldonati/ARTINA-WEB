import assert from 'node:assert/strict'
import test from 'node:test'
import { findLatestByMonth, monthlyAverageYearOverYearChange } from '../src/services/bcraApi.ts'
import { annualizeNominalRate } from '../src/services/interestRates.ts'
import {
  computeAnnualRealRate,
  computeRealRate,
  computeIAI,
  getRating,
  sameIAIDimensions,
} from '../src/services/inversionIndex.ts'
import {
  observationsWithinCalendarDays,
  percentChangeOverCalendarDays,
} from '../src/services/seriesCalculations.ts'
import { normalizeLetrasResponse } from '../src/services/argentinaDatosApi.ts'
import { RULES } from '../src/features/alerts/rules.ts'

const completeIndicators = {
  m2PrivadoVar: 30,
  baseMonetariaVar: 40,
  inflacionMensual: 3,
  inflacionInteranual: 40,
  remExpectativa: 35,
  brechaCambiaria: 20,
  deudaPBI: null,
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

test('IAI excludes unavailable fiscal data and reports observable coverage', () => {
  const result = computeIAI(completeIndicators)
  assert.equal(result.coverage, 5)
  assert.equal(result.breakdown.sostenibilidadFiscal, null)
  assert.ok(result.score >= 0 && result.score <= 100)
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
  assert.equal(enoughData.coverage, 4)
  assert.notEqual(enoughData.score, null)

  const insufficientData = computeIAI({
    ...completeIndicators,
    riesgoPais: null,
    brechaCambiaria: null,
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
