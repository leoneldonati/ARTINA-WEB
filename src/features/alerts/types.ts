export type AlertSeverity = 'positive' | 'warning' | 'critical' | 'info'

export interface AlertInstance {
  id: string
  ruleId: string
  title: string
  message: string
  severity: AlertSeverity
  icon: string
  timestamp: number
  link?: string
}

export interface AlertDataContext {
  dolares: {
    blue: number | null
    oficial: number | null
    brecha: number | null
  }
  inversion: {
    score: number | null
    rating: string | null
    trend: number | null
  }
  riesgoPais: {
    current: number | null
    trend30: number | null
  }
  inflacion: {
    mensual: number | null
    interanual: number | null
  }
  badlarRealExPost: number | null
}

export interface AlertEvaluation {
  message: string
  value?: string
}

export interface AlertRule {
  id: string
  title: string
  description: string
  severity: AlertSeverity
  icon: string
  link?: string
  evaluate: (ctx: AlertDataContext) => AlertEvaluation | null
}
