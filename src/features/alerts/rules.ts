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

  // 2. IAI alto: lectura de un indicador propio, no una recomendación
  {
    id: 'iai-alto',
    title: 'IAI propio en rango alto',
    description: 'Indicador orientativo; no es recomendación de inversión',
    severity: 'info',
    icon: '📈',
    link: '/',
    evaluate: (d) => {
      if (d.inversion.score === null) return null
      if (d.inversion.score >= 70) {
        return {
          message: `IAI propio en ${d.inversion.score} pts. Lectura orientativa, no una recomendación de inversión.`,
          value: `${d.inversion.score} pts`,
        }
      }
      return null
    },
  },

  // 3. Tendencia del indicador propio
  {
    id: 'iai-trend-up',
    title: 'IAI propio en alza',
    description: 'Variación reciente del indicador orientativo',
    severity: 'info',
    icon: '📊',
    link: '/',
    evaluate: (d) => {
      if (d.inversion.score === null || d.inversion.trend === null) return null
      if (d.inversion.trend > 10) {
        return {
          message: `IAI subió ${d.inversion.trend.toFixed(1)} pts en seis meses; variación orientativa.`,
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

  // 7. BADLAR efectiva anual supera al IPC interanual observado (ex post)
  {
    id: 'badlar-real-positivo',
    title: 'BADLAR real ex post positiva',
    description: 'BADLAR efectiva anual supera al IPC interanual observado',
    severity: 'positive',
    icon: '💰',
    link: '/plazofijo',
    evaluate: (d) => {
      if (d.badlarRealExPost === null) return null
      if (d.badlarRealExPost > 0) {
        return {
          message: `BADLAR real ex post: +${d.badlarRealExPost.toFixed(1)}% — tasa efectiva anual superior al IPC interanual observado`,
          value: `+${d.badlarRealExPost.toFixed(1)}%`,
        }
      }
      return null
    },
  },

  // 8. Riesgo país en baja — mejora percepción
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
