import type { AlertRule } from './types'

export const RULES: AlertRule[] = [
  // 1. Brecha cambiaria baja — oportunidad de dolarizarse
  {
    id: 'brecha-baja',
    title: 'Brecha cambiaria baja',
    description: 'Indica oportunidad para comprar dólares',
    severity: 'positive',
    icon: '💵',
    link: '/cotizaciones',
    evaluate: (d) => {
      if (d.dolares.brecha === null) return null
      if (d.dolares.brecha < 15) {
        return {
          message: `Brecha al ${d.dolares.brecha.toFixed(1)}% — momento favorable para comprar dólares`,
          value: `${d.dolares.brecha.toFixed(1)}%`,
        }
      }
      return null
    },
  },

  // 2. IAI Muy Atractivo — invertir en Argentina
  {
    id: 'iai-alto',
    title: 'IAI Muy Atractivo',
    description: 'Índice de Atractivo de Inversión en zona óptima',
    severity: 'positive',
    icon: '📈',
    link: '/',
    evaluate: (d) => {
      if (d.inversion.score === null) return null
      if (d.inversion.score >= 70) {
        return {
          message: `IAI en ${d.inversion.score} pts — excelente momento para invertir en Argentina`,
          value: `${d.inversion.score} pts`,
        }
      }
      return null
    },
  },

  // 3. Tendencia IAI positiva — mejora sostenida
  {
    id: 'iai-trend-up',
    title: 'IAI en tendencia alcista',
    description: 'Mejora sostenida del atractivo de inversión',
    severity: 'info',
    icon: '📊',
    link: '/',
    evaluate: (d) => {
      if (d.inversion.score === null || d.inversion.trend === null) return null
      if (d.inversion.trend > 10) {
        return {
          message: `IAI subió ${d.inversion.trend.toFixed(1)} pts en 6 meses — tendencia positiva`,
          value: `+${d.inversion.trend.toFixed(1)} pts`,
        }
      }
      return null
    },
  },

  // 4. Inflación mensual elevada — priorizar cobertura
  {
    id: 'inflacion-alta',
    title: 'Inflación mensual elevada',
    description: 'Pérdida de poder adquisitivo acelerada',
    severity: 'critical',
    icon: '🔥',
    link: '/historial',
    evaluate: (d) => {
      if (d.inflacion.mensual === null) return null
      if (d.inflacion.mensual > 5) {
        return {
          message: `Inflación mensual al ${d.inflacion.mensual.toFixed(1)}% — priorizar cobertura patrimonial`,
          value: `${d.inflacion.mensual.toFixed(1)}%`,
        }
      }
      return null
    },
  },

  // 5. Brecha cambiaria alta — distorsión significativa
  {
    id: 'brecha-alta',
    title: 'Brecha cambiaria alta',
    description: 'Distorsión cambiaria significativa',
    severity: 'warning',
    icon: '⚠️',
    link: '/cotizaciones',
    evaluate: (d) => {
      if (d.dolares.brecha === null) return null
      if (d.dolares.brecha > 40) {
        return {
          message: `Brecha del ${d.dolares.brecha.toFixed(0)}% — distorsión cambiaria significativa`,
          value: `${d.dolares.brecha.toFixed(0)}%`,
        }
      }
      return null
    },
  },

  // 6. Riesgo país crítico
  {
    id: 'riesgo-pais-alto',
    title: 'Riesgo País crítico',
    description: 'Indica alto riesgo soberano',
    severity: 'critical',
    icon: '🛡️',
    link: '/riesgo',
    evaluate: (d) => {
      if (d.riesgoPais.current === null) return null
      if (d.riesgoPais.current > 1500) {
        return {
          message: `Riesgo país en ${d.riesgoPais.current.toLocaleString('es-AR')} pts — nivel crítico`,
          value: `${d.riesgoPais.current.toLocaleString('es-AR')} pts`,
        }
      }
      return null
    },
  },

  // 7. UVA supera al Plazo Fijo
  {
    id: 'uva-supera-pf',
    title: 'UVA rinde más que el PF',
    description: 'Mejor rendimiento que el plazo fijo',
    severity: 'positive',
    icon: '🏠',
    link: '/',
    evaluate: (d) => {
      if (d.uva.change30d === null || d.plazoFijo.topTna === 0) return null
      const pfMensual = d.plazoFijo.topTna / 12
      if (d.uva.change30d > pfMensual && d.uva.change30d > 0) {
        return {
          message: `UVA: ${d.uva.change30d.toFixed(1)}% vs PF ${pfMensual.toFixed(1)}%/mes — UVA gana`,
          value: `${d.uva.change30d.toFixed(1)}%`,
        }
      }
      return null
    },
  },

  // 8. BADLAR real positivo — PF rinde sobre inflación
  {
    id: 'badlar-real-positivo',
    title: 'BADLAR real positivo',
    description: 'Plazo fijo rinde por encima de la inflación',
    severity: 'positive',
    icon: '💰',
    link: '/plazofijo',
    evaluate: (d) => {
      if (d.badlar === null || d.inflacion.mensual === null) return null
      const badlarReal = d.badlar / 12 - d.inflacion.mensual
      if (badlarReal > 0) {
        return {
          message: `BADLAR real: +${badlarReal.toFixed(1)}% mensual — PF rinde sobre inflación`,
          value: `+${badlarReal.toFixed(1)}%`,
        }
      }
      return null
    },
  },

  // 9. Riesgo país en baja — mejora percepción
  {
    id: 'riesgo-pais-baja',
    title: 'Riesgo País en baja',
    description: 'Mejora la percepción de riesgo soberano',
    severity: 'positive',
    icon: '📉',
    link: '/riesgo',
    evaluate: (d) => {
      if (d.riesgoPais.trend30 === null) return null
      if (d.riesgoPais.trend30 < -10) {
        return {
          message: `Riesgo país bajó ${Math.abs(d.riesgoPais.trend30).toFixed(0)}% en 30 días — mejora significativa`,
          value: `${d.riesgoPais.trend30.toFixed(0)}%`,
        }
      }
      return null
    },
  },
]
