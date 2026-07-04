"use client"

import { Check, Minus } from "lucide-react"
import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type Data = Record<string, unknown>

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

function hasAny(data: Data, keys: string[]): boolean {
  return keys.some((key) => {
    const v = data[key]
    if (typeof v === "string") return v.trim().length > 0
    if (Array.isArray(v)) return v.length > 0
    if (v && typeof v === "object") return Object.keys(v).length > 0
    return false
  })
}

function arrayFilled(data: Data, key: string): boolean {
  return Array.isArray(data[key]) && (data[key] as unknown[]).length > 0
}

function computeSections(data: Data) {
  const contact = Boolean(
    str(data.name) && (str(data.email) || str(data.phone) || str(data.location))
  )
  return [
    { label: "Contact", done: contact },
    { label: "Summary", done: hasAny(data, ["summary", "overview", "objective", "profile", "about"]) },
    { label: "Skills", done: hasAny(data, ["skills"]) },
    { label: "Experience", done: arrayFilled(data, "experience") },
    { label: "Education", done: arrayFilled(data, "education") },
    { label: "Projects", done: arrayFilled(data, "projects") },
  ]
}

const R = 42
const CIRC = 2 * Math.PI * R

export function CompletenessMeter({
  resumeTitle,
  resumeData,
  href,
}: {
  resumeTitle: string
  resumeData: Data
  href: string
}) {
  const sections = computeSections(resumeData)
  const doneCount = sections.filter((s) => s.done).length
  const pct = Math.round((doneCount / sections.length) * 100)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Resume completeness</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative size-[110px] shrink-0">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke="currentColor"
                strokeWidth={8}
                className="text-muted"
              />
              <circle
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - pct / 100)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tabular-nums">{pct}%</span>
            </div>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{resumeTitle}</p>
            <p className="text-muted-foreground text-xs">
              {doneCount} of {sections.length} sections filled
            </p>
            <Link
              href={href}
              className="text-primary mt-2 inline-block text-xs font-medium hover:underline"
            >
              {pct === 100 ? "Review resume →" : "Complete it →"}
            </Link>
          </div>
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          {sections.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-sm">
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full",
                  s.done ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                )}
              >
                {s.done ? <Check className="size-3" /> : <Minus className="size-3" />}
              </span>
              <span className={cn(s.done ? "text-foreground" : "text-muted-foreground")}>
                {s.label}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
