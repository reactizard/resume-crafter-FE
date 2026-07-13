"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  ArrowRight,
  Briefcase,
  Clock,
  FolderGit2,
  GraduationCap,
  PencilLine,
  Wrench,
} from "lucide-react"
import Link from "next/link"
import type { ComponentType } from "react"

import { BorderBeam } from "@/components/ui/border-beam"
import { formatDate } from "@/lib/date"
import { cn } from "@/lib/utils"
import type { ResumeVersion } from "@/services/resume.service"
import { CloneVersionButton } from "./clone-version-button"
import { DeleteVersionButton } from "./delete-version-button"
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

export function VersionTimeline({
  versions,
  resumeId,
  onDeleted,
  onCloned,
}: {
  versions: ResumeVersion[]
  resumeId: string
  onDeleted: () => void
  onCloned: () => void
}) {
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
              <div className="group relative flex-1">
                <div className="absolute right-2.5 bottom-2.5 z-20 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <CloneVersionButton
                    resumeId={resumeId}
                    versionId={version.id}
                    versionNumber={version.versionNumber}
                    onCloned={onCloned}
                  />
                  <DeleteVersionButton
                    resumeId={resumeId}
                    versionId={version.id}
                    versionNumber={version.versionNumber}
                    onDeleted={onDeleted}
                  />
                </div>
                <Link
                  href={`/resume/versions/create?resumeId=${resumeId}&fromVersion=${version.id}`}
                  className={cn(
                    "group focus-visible:ring-ring relative block overflow-hidden rounded-2xl border p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none",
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

                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <PencilLine
                      className={cn(
                        "mt-0.5 size-4 shrink-0",
                        isDerivedSummary ? "opacity-50" : "text-primary opacity-80"
                      )}
                    />
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "leading-snug",
                          isDerivedSummary
                            ? "text-muted-foreground italic"
                            : "text-foreground font-medium"
                        )}
                      >
                        {summary}
                      </p>
                      {stats.name && (
                        <p className="text-muted-foreground mt-0.5 text-xs">{stats.name}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {isLatest && (
                      <span className="bg-primary/10 text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                        <span className="bg-primary size-1.5 animate-pulse rounded-full" />
                        Current
                      </span>
                    )}
                    <span
                      className="text-muted-foreground flex items-center gap-1.5 text-xs whitespace-nowrap"
                      title={formatDate(version.createdAt)}
                    >
                      <Clock className="size-3.5" />
                      {relativeTime(version.createdAt)}
                    </span>
                  </div>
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

                <span className="text-primary mt-3 inline-flex items-center gap-1 text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100">
                  Edit as new version
                  <ArrowRight className="size-3.5" />
                </span>
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
