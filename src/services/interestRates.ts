/**
 * Annualize a nominal annual rate for a fixed-length simple-interest period.
 * Inputs and output are percentages; the default day-count basis is 365.
 */
export function annualizeNominalRate(
  nominalAnnualPercent: number,
  periodDays: number,
  yearDays = 365,
): number | null {
  if (
    !Number.isFinite(nominalAnnualPercent) ||
    !Number.isFinite(periodDays) ||
    !Number.isFinite(yearDays) ||
    periodDays <= 0 ||
    yearDays <= 0
  ) {
    return null
  }

  const periodRate = (nominalAnnualPercent / 100) * (periodDays / yearDays)
  if (periodRate <= -1) return null

  return (Math.pow(1 + periodRate, yearDays / periodDays) - 1) * 100
}
