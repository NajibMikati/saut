'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import { createChart, ColorType, LineStyle } from 'lightweight-charts'
import type { IChartApi, ISeriesApi, Time, LineData } from 'lightweight-charts'

interface TrendPoint {
  option_name: string
  percentage: number
  snapshot_at: string
}

interface TrendChartProps {
  trends: TrendPoint[]
  optionNames: string[]
  height?: number
}

const SERIES_COLORS = ['#000000', '#6366F1', '#94A3B8']
const TIME_RANGES = ['1D', '7D', '1M', 'ALL'] as const

function filterByRange(trends: TrendPoint[], range: typeof TIME_RANGES[number]): TrendPoint[] {
  if (range === 'ALL') return trends
  const hours = range === '1D' ? 24 : range === '7D' ? 168 : 720
  const cutoff = Date.now() - hours * 3600_000
  return trends.filter((t) => new Date(t.snapshot_at).getTime() >= cutoff)
}

export function TrendChart({ trends, optionNames, height = 340 }: TrendChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRefs = useRef<ISeriesApi<'Line'>[]>([])
  const [range, setRange] = useState<typeof TIME_RANGES[number]>('ALL')

  const filtered = useMemo(() => filterByRange(trends, range), [trends, range])

  const seriesData = useMemo(() => {
    const byOption: Record<string, Map<number, number>> = {}
    for (const name of optionNames) byOption[name] = new Map()

    for (const t of filtered) {
      if (!byOption[t.option_name]) continue
      const ts = Math.floor(new Date(t.snapshot_at).getTime() / 1000) as Time
      byOption[t.option_name]!.set(ts as number, t.percentage)
    }

    return optionNames.map((name) => {
      const map = byOption[name]!
      const entries = Array.from(map.entries()).sort((a, b) => a[0] - b[0])
      return entries.map(([time, value]) => ({ time: time as Time, value })) as LineData<Time>[]
    })
  }, [filtered, optionNames])

  useEffect(() => {
    if (!containerRef.current) return

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#FFFFFF' },
        textColor: '#9CA3AF',
        fontFamily: "'Inter', -apple-system, system-ui, sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: '#F3F4F6', style: LineStyle.Solid },
      },
      rightPriceScale: {
        borderVisible: false,
        scaleMargins: { top: 0.1, bottom: 0.05 },
      },
      timeScale: {
        borderVisible: false,
        timeVisible: true,
        secondsVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      crosshair: {
        vertLine: { color: '#D1D5DB', width: 1, style: LineStyle.Dashed, labelVisible: false },
        horzLine: { color: '#D1D5DB', width: 1, style: LineStyle.Dashed, labelVisible: true },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { mouseWheel: true, pinch: true },
    })

    chartRef.current = chart
    seriesRefs.current = []

    for (let i = 0; i < optionNames.length; i++) {
      const series = chart.addLineSeries({
        color: SERIES_COLORS[i % SERIES_COLORS.length],
        lineWidth: i === 0 ? 2 : 1,
        priceFormat: { type: 'custom', formatter: (v: number) => `${v.toFixed(1)}%` },
        crosshairMarkerRadius: 4,
        crosshairMarkerBorderWidth: 2,
        crosshairMarkerBorderColor: '#FFFFFF',
        lastValueVisible: true,
        priceLineVisible: false,
        title: optionNames[i],
      })

      if (seriesData[i] && seriesData[i]!.length > 0) {
        series.setData(seriesData[i]!)
      }
      seriesRefs.current.push(series)
    }

    chart.timeScale().fitContent()

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
      chartRef.current = null
      seriesRefs.current = []
    }
  }, [height, optionNames.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    for (let i = 0; i < seriesRefs.current.length; i++) {
      if (seriesData[i] && seriesData[i]!.length > 0) {
        seriesRefs.current[i]!.setData(seriesData[i]!)
      }
    }
    chartRef.current?.timeScale().fitContent()
  }, [seriesData])

  return (
    <div>
      {/* Time range selector */}
      <div className="flex items-center justify-end mb-3">
        <div className="flex items-center rounded-lg p-0.5" style={{ backgroundColor: '#F3F4F6' }}>
          {TIME_RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className="rounded-md px-3 py-1.5 text-[11px] font-semibold transition-all"
              style={{
                backgroundColor: range === r ? '#FFFFFF' : 'transparent',
                color: range === r ? '#0a0a0a' : '#9CA3AF',
                boxShadow: range === r ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div ref={containerRef} style={{ width: '100%', height }} />

      {/* Legend */}
      <div className="flex items-center gap-5 mt-4 pt-3" style={{ borderTop: '1px solid #F3F4F6' }}>
        {optionNames.map((name, i) => {
          const lastPoint = seriesData[i]?.[seriesData[i]!.length - 1]
          return (
            <div key={name} className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full" style={{ backgroundColor: SERIES_COLORS[i % SERIES_COLORS.length] }} />
              <span className="text-[12px]" style={{ color: '#6B7280' }}>{name}</span>
              {lastPoint && (
                <span className="text-[12px] font-semibold tabular-nums" style={{ color: '#0a0a0a' }}>
                  {lastPoint.value.toFixed(1)}%
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
