export interface AreaChartPoint {
  fecha: string
  valor: number
}

export interface AreaChartOptions {
  color?: string
  title: string
  description?: string
  height?: number
  valueSuffix?: string
}

let nextChartId = 0

function createSvgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Record<string, string>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }
  return element
}

export function renderAreaChart(
  container: HTMLElement,
  points: AreaChartPoint[],
  options: AreaChartOptions,
): boolean {
  const sorted = points
    .filter((point) => Number.isFinite(point.valor))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
  if (sorted.length === 0) {
    container.replaceChildren()
    container.hidden = true
    return false
  }

  const width = 720
  const height = options.height ?? 300
  const color = options.color ?? 'var(--blue)'
  const margin = { top: 12, right: 12, bottom: 34, left: 58 }
  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom
  const values = sorted.map((point) => point.valor)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || Math.max(Math.abs(max) * 0.05, 1)
  const low = min - range * 0.05
  const high = max + range * 0.05
  const x = (index: number) => margin.left + (index / Math.max(sorted.length - 1, 1)) * plotWidth
  const y = (value: number) => margin.top + ((high - value) / (high - low)) * plotHeight
  const chartId = `astro-area-chart-${++nextChartId}`
  const titleId = `${chartId}-title`
  const descriptionId = `${chartId}-description`

  const svg = createSvgElement('svg', {
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-labelledby': `${titleId} ${descriptionId}`,
    preserveAspectRatio: 'xMidYMid meet',
    style: `display:block;width:100%;height:${height}px;overflow:visible`,
  })
  const title = createSvgElement('title', { id: titleId })
  title.textContent = options.title
  const description = createSvgElement('desc', { id: descriptionId })
  description.textContent = options.description ?? `${sorted.length} registros históricos.`
  svg.append(title, description)

  const defs = createSvgElement('defs', {})
  const gradient = createSvgElement('linearGradient', {
    id: `${chartId}-gradient`,
    x1: '0',
    y1: '0',
    x2: '0',
    y2: '1',
  })
  gradient.append(
    createSvgElement('stop', { offset: '5%', 'stop-color': color, 'stop-opacity': '0.3' }),
    createSvgElement('stop', { offset: '95%', 'stop-color': color, 'stop-opacity': '0' }),
  )
  defs.append(gradient)
  svg.append(defs)

  for (let index = 0; index <= 4; index++) {
    const ratio = index / 4
    const yPosition = margin.top + plotHeight * ratio
    const value = high - (high - low) * ratio
    const grid = createSvgElement('line', {
      x1: String(margin.left),
      x2: String(width - margin.right),
      y1: String(yPosition),
      y2: String(yPosition),
      class: 'chart-grid',
      stroke: 'var(--border)',
      'stroke-dasharray': '3 3',
    })
    const label = createSvgElement('text', {
      x: String(margin.left - 8),
      y: String(yPosition + 4),
      'text-anchor': 'end',
      class: 'chart-label',
      fill: 'var(--text)',
      'font-size': '11',
      'font-family': 'system-ui, sans-serif',
    })
    label.textContent = `${value.toLocaleString('es-AR', { maximumFractionDigits: 0 })}${options.valueSuffix ?? ''}`
    svg.append(grid, label)
  }

  const linePath = sorted
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(point.valor)}`)
    .join(' ')
  const areaPath = `${linePath} L ${x(sorted.length - 1)} ${margin.top + plotHeight} L ${x(0)} ${margin.top + plotHeight} Z`
  svg.append(
    createSvgElement('path', {
      d: areaPath,
      class: 'chart-area',
      fill: `url(#${chartId}-gradient)`,
    }),
    createSvgElement('path', {
      d: linePath,
      class: 'chart-line',
      fill: 'none',
      stroke: color,
      'stroke-width': '2',
      'vector-effect': 'non-scaling-stroke',
    }),
  )

  const labelIndexes = [...new Set([0, Math.floor((sorted.length - 1) / 2), sorted.length - 1])]
  for (const index of labelIndexes) {
    const [year, month] = sorted[index].fecha.split('-')
    const label = createSvgElement('text', {
      x: String(x(index)),
      y: String(height - 8),
      'text-anchor': index === 0 ? 'start' : index === sorted.length - 1 ? 'end' : 'middle',
      class: 'chart-label',
      fill: 'var(--text)',
      'font-size': '11',
      'font-family': 'system-ui, sans-serif',
    })
    label.textContent = `${month}/${year.slice(2)}`
    svg.append(label)
  }

  container.replaceChildren(svg)
  container.hidden = false
  return true
}
