"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import { Briefcase, Clock, FolderGit2, GraduationCap, PencilLine, Wrench } from "lucide-react"
import type { ComponentType } from "react"

import { BorderBeam } from "@/components/ui/border-beam"
import { formatDate } from "@/lib/date"
import { cn } from "@/lib/utils"
import type { ResumeVersion } from "@/services/resume.service"
import {
  deriveChangeSummary,
  deriveChips,
  readStats,
  type ContentChip,
} from "./resume-data"

const CHIP_ICON: Record<ContentChip["key"], ComponentType<{ className?: string }>> = {
  roles: Briefcase,
  skills: Wrench,
  projects: FolderGit2,
  education: GraduationCap,
}

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return formatDate(value)
  }
}

export function VersionTimeline({ versions }: { versions: ResumeVersion[] }) {
  return (
    <div className="relative">
      {/* Vertical rail */}
      <span
        className="from-primary/60 via-border to-border/40 absolute top-3 bottom-3 left-[19px] w-px bg-linear-to-b"
        aria-hidden
      />

      <div className="space-y-4">
        {versions.map((version, index) => {
          const isLatest = index === 0
          const previous = versions[index + 1]?.resumeData ?? null
          const stats = readStats(version.resumeData)
          const chips = deriveChips(stats)
          const summary = version.changeSummary
            ? version.changeSummary
            : deriveChangeSummary(version.resumeData, previous)
          const isDerivedSummary = !version.changeSummary

          return (
            <div key={version.id} className="relative flex gap-4">
              {/* Node */}
              <div className="relative z-10 pt-1.5">
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full border text-xs font-bold transition-transform duration-200",
                    isLatest
                      ? "border-primary/40 bg-primary text-primary-foreground shadow-primary/30 shadow-lg ring-4 ring-primary/15"
                      : "bg-background text-muted-foreground"
                  )}
                >
                  v{version.versionNumber}
                </div>
              </div>

              {/* Card */}
              <div
                className={cn(
                  "group relative flex-1 overflow-hidden rounded-2xl border p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md",
                  isLatest ? "border-primary/30 bg-primary/4" : "bg-card hover:border-primary/30"
                )}
              >
                {isLatest && (
                  <BorderBeam
                    size={110}
                    duration={6}
                    borderWidth={1.5}
                    colorFrom="var(--color-primary)"
                    colorTo="var(--color-primary)"
                  />
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">Version {version.versionNumber}</h3>
                    {isLatest && (
                      <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                        <span className="bg-primary size-1.5 animate-pulse rounded-full" />
                        Current
                      </span>
                    )}
                  </div>
                  <span
                    className="text-muted-foreground flex items-center gap-1.5 text-xs"
                    title={formatDate(version.createdAt)}
                  >
                    <Clock className="size-3.5" />
                    {relativeTime(version.createdAt)}
                  </span>
                </div>

                {stats.name && (
                  <p className="text-muted-foreground mt-1 text-xs">{stats.name}</p>
                )}

                <div
                  className={cn(
                    "mt-2.5 flex items-start gap-2 text-sm leading-relaxed",
                    isDerivedSummary ? "text-muted-foreground" : "text-foreground/80"
                  )}
                >
                  <PencilLine className="mt-0.5 size-3.5 shrink-0 opacity-60" />
                  <span className={cn(isDerivedSummary && "italic")}>{summary}</span>
                </div>

                {chips.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {chips.map((chip) => {
                      const Icon = CHIP_ICON[chip.key]
                      return (
                        <span
                          key={chip.key}
                          className="bg-muted/60 text-muted-foreground inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium"
                        >
                          <Icon className="size-3" />
                          {chip.label}
                        </span>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
