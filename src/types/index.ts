export interface BcraVariable {
  idVariable: number
  descripcion: string
  categoria: string
  tipoSerie: string
  periodicidad: string
  unidadExpresion: string
  moneda: string
  primerFechaInformada: string
  ultFechaInformada: string
  ultValorInformado: number
}

export interface BcraDataPoint {
  fecha: string
  valor: number
}

export interface BcraApiResponse<T> {
  status: number
  metadata: {
    resultset: { count: number; offset: number; limit: number }
  }
  results: T[]
}

export interface DolarCotizacion {
  moneda: string
  casa: string
  nombre: string
  compra: number
  venta: number
  fechaActualizacion: string
}

export interface IAIBreakdown {
  estabilidadMonetaria: number | null
  inflacion: number | null
  riesgoCambiario: number | null
  sostenibilidadFiscal: number | null
  retornoReal: number | null
  riesgoPais: number | null
}

export interface IAIEntry {
  fecha: string
  score: number
  rating: Rating
  coverage: number
  breakdown: IAIBreakdown
  drivers: {
    positive: string
    negative: string
  }
}

export type Rating =
  | 'Muy Alto'
  | 'Alto'
  | 'Medio'
  | 'Bajo'
  | 'Muy Bajo'

export interface MetricCardData {
  label: string
  value: string
  change?: number
  unit?: string
  trend?: 'up' | 'down' | 'neutral'
  color?: 'green' | 'red' | 'amber' | 'blue' | 'purple' | 'orange'
}

export interface RawIndicators {
  m2PrivadoVar: number | null
  baseMonetariaVar: number | null
  inflacionMensual: number | null
  inflacionInteranual: number | null
  remExpectativa: number | null
  brechaCambiaria: number | null
  resultadoPrimarioPbi: number | null
  resultadoFinancieroPbi: number | null
  badlarRealExPost: number | null
  riesgoPais: number | null
}

export interface RiesgoPaisEntry {
  valor: number
  fecha: string
}

export interface CreditRating {
  agency: string
  rating: string
  outlook: string
  date: string
  grade: 'investment' | 'speculative'
  color: string
  numericScore: number
}

export interface CreditRatingChange {
  agency: string
  fromRating: string
  toRating: string
  date: string
  direction: 'upgrade' | 'downgrade'
}

export interface PlazoFijoEntry {
  entidad: string
  logo: string
  tnaClientes: number
  tnaNoClientes: number
  enlace: string | null
}

export interface LetraEntry {
  ticker: string
  fechaEmision: string | null
  fechaVencimiento: string | null
  tem: number | null
  precio: number | null
}

export interface FciEntry {
  fondo: string
  horizonte: string | null
  fecha: string | null
  vcp: number | null
  ccp: number | null
  patrimonio: number | null
}

export type FciCategoria = 'mercadoDinero' | 'rentaFija' | 'rentaVariable' | 'rentaMixta' | 'retornoTotal'
