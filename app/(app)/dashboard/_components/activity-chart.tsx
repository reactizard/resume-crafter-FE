"use client"

import { format } from "date-fns"
import { useRef, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export interface ActivityWeek {
  start: Date
  versions: number
  coverLetters: number
  applications: number
}

type SeriesKey = "versions" | "coverLetters" | "applications"

const SERIES: { key: SeriesKey; label: string; color: string }[] = [
  { key: "versions", label: "Versions", color: "var(--color-chart-1)" },
  { key: "coverLetters", label: "Cover letters", color: "var(--color-chart-2)" },
  { key: "applications", label: "Applications", color: "var(--color-chart-3)" },
]

const W = 720
const H = 240
const M = { top: 16, right: 16, bottom: 26, left: 30 }
const PLOT_W = W - M.left - M.right
const PLOT_H = H - M.top - M.bottom

function niceMax(value: number) {
  return Math.max(4, Math.ceil(value / 4) * 4)
}

export function ActivityChart({ weeks }: { weeks: ActivityWeek[] }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<number | null>(null)

  const n = weeks.length
  const total = weeks.reduce(
    (sum, w) => sum + SERIES.reduce((s, series) => s + w[series.key], 0),
    0
  )
  const maxY = niceMax(Math.max(...weeks.flatMap((w) => SERIES.map((s) => w[s.key])), 0))
  const baseY = M.top + PLOT_H

  const xFor = (i: number) => (n <= 1 ? M.left + PLOT_W / 2 : M.left + (i / (n - 1)) * PLOT_W)
  const yFor = (v: number) => M.top + PLOT_H - (v / maxY) * PLOT_H

  const ticks = [0, 1, 2, 3, 4].map((t) => (maxY / 4) * t)

  const buildPaths = (key: SeriesKey) => {
    const pts = weeks.map((w, i) => [xFor(i), yFor(w[key])] as const)
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]},${p[1]}`).join(" ")
    const area = `${line} L ${xFor(n - 1)},${baseY} L ${xFor(0)},${baseY} Z`
    return { line, area }
  }

  const handleMove = (event: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const vbX = ((event.clientX - rect.left) / rect.width) * W
    const i = Math.round(((vbX - M.left) / PLOT_W) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }

  const active = hover != null ? weeks[hover] : null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Activity</CardTitle>
        <div className="flex items-center gap-4">
          {SERIES.map((s) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 rounded-full" style={{ backgroundColor: s.color }} />
              <span className="text-muted-foreground text-xs">{s.label}</span>
            </div>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="text-muted-foreground flex h-[200px] items-center justify-center text-sm">
            No activity in the last {n} weeks yet.
          </div>
        ) : (
          <div className="relative">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="w-full"
              role="img"
              aria-label="Versions, cover letters, and applications created per week"
              onMouseMove={handleMove}
              onMouseLeave={() => setHover(null)}
            >
              {/* gridlines + y labels */}
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={M.left}
                    x2={W - M.right}
                    y1={yFor(t)}
                    y2={yFor(t)}
                    className="text-border"
                    stroke="currentColor"
                    strokeWidth={1}
                    opacity={0.5}
                  />
                  <text
                    x={M.left - 6}
                    y={yFor(t)}
                    dy="0.32em"
                    textAnchor="end"
                    className="text-muted-foreground"
                    fill="currentColor"
                    fontSize={10}
                  >
                    {Math.round(t)}
                  </text>
                </g>
              ))}

              {/* x labels (every 3rd week) */}
              {weeks.map((w, i) =>
                i % 3 === 0 ? (
                  <text
                    key={i}
                    x={xFor(i)}
                    y={H - 8}
                    textAnchor="middle"
                    className="text-muted-foreground"
                    fill="currentColor"
                    fontSize={10}
                  >
                    {format(w.start, "MMM d")}
                  </text>
                ) : null
              )}

              {/* series areas + lines */}
              {SERIES.map((s) => {
                const { line, area } = buildPaths(s.key)
                return (
                  <g key={s.key}>
                    <path d={area} fill={s.color} opacity={0.12} />
                    <path
                      d={line}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </g>
                )
              })}

              {/* hover crosshair + markers */}
              {hover != null && (
                <g>
                  <line
                    x1={xFor(hover)}
                    x2={xFor(hover)}
                    y1={M.top}
                    y2={baseY}
                    className="text-border"
                    stroke="currentColor"
                    strokeWidth={1}
                  />
                  {SERIES.map((s) => (
                    <circle
                      key={s.key}
                      cx={xFor(hover)}
                      cy={yFor(weeks[hover][s.key])}
                      r={3.5}
                      fill="var(--color-background)"
                      stroke={s.color}
                      strokeWidth={2}
                    />
                  ))}
                </g>
              )}
            </svg>

            {active && (
              <div
                className="bg-popover text-popover-foreground pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border px-2.5 py-1.5 text-xs shadow-md"
                style={{ left: `${(xFor(hover!) / W) * 100}%` }}
              >
                <p className="mb-1 font-medium">
                  Week of {format(active.start, "MMM d")}
                </p>
                {SERIES.map((s) => (
                  <p key={s.key} className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-muted-foreground">{s.label}:</span>
                    <span className="font-medium tabular-nums">{active[s.key]}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
