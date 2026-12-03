import { useMemo } from 'react'
import { cn } from '@/lib/utils'

type Point = { date: string; revenueCents: number; orders: number }

/**
 * A small hand-built SVG chart: deterministic, no chart dependency, and readable
 * with screen readers through a summary description.
 */
export function TrendChart({
  data,
  format,
  height = 180,
  className,
  label = 'Revenue',
}: {
  data: Point[]
  format: (cents: number) => string
  height?: number
  className?: string
  label?: string
}) {
  const width = 720
  const padding = { top: 12, right: 8, bottom: 22, left: 8 }
  const chartHeight = height - padding.top - padding.bottom

  const { path, area, max, ticks } = useMemo(() => {
    const values = data.map((point) => point.revenueCents)
    const maxValue = Math.max(1, ...values)
    const step = data.length > 1 ? (width - padding.left - padding.right) / (data.length - 1) : 0
    const y = (value: number) => padding.top + chartHeight - (value / maxValue) * chartHeight
    const x = (index: number) => padding.left + index * step

    const line = data.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.revenueCents).toFixed(1)}`).join(' ')
    const areaPath = `${line} L${x(data.length - 1).toFixed(1)},${padding.top + chartHeight} L${x(0).toFixed(1)},${padding.top + chartHeight} Z`

    const tickIndexes = [0, Math.floor((data.length - 1) / 2), data.length - 1].filter(
      (value, index, list) => value >= 0 && list.indexOf(value) === index,
    )

    return {
      path: line,
      area: areaPath,
      max: maxValue,
      ticks: tickIndexes.map((index) => ({ index, label: data[index]?.date?.slice(5) ?? '' })),
    }
  }, [data, chartHeight])

  if (data.length === 0) {
    return <div className={cn('flex h-40 items-center justify-center text-xs text-ink-faint', className)}>No data for this period yet.</div>
  }

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between">
        <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">{label}</p>
        <p className="text-xs text-ink-muted">Peak {format(max)}</p>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-2 w-full"
        role="img"
        aria-label={`${label} trend over ${data.length} days, peak ${format(max)}`}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF2020" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#FF2020" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padding.left}
            x2={width - padding.right}
            y1={padding.top + chartHeight * fraction}
            y2={padding.top + chartHeight * fraction}
            stroke="#1F1F1F"
            strokeWidth="1"
            strokeDasharray={fraction === 1 ? '0' : '3 4'}
          />
        ))}
        <path d={area} fill="url(#trend-fill)" />
        <path d={path} fill="none" stroke="#FF2020" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        {ticks.map((tick) => (
          <text
            key={tick.index}
            x={padding.left + (data.length > 1 ? ((width - padding.left - padding.right) / (data.length - 1)) * tick.index : 0)}
            y={height - 6}
            className="fill-[#929292] text-xs"
            textAnchor={tick.index === 0 ? 'start' : tick.index === data.length - 1 ? 'end' : 'middle'}
          >
            {tick.label}
          </text>
        ))}
      </svg>
    </div>
  )
}
