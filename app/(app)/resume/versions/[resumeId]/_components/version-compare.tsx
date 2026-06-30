"use client"

import { ArrowRight, GitCompareArrows, Minus, PencilLine, Plus } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import type { ResumeVersion } from "@/services/resume.service"
import { diffResumeData, groupChanges, type ChangeType } from "./resume-diff"

const TYPE_META: Record<
  ChangeType,
  { icon: typeof Plus; dot: string; text: string; chip: string; verb: string }
> = {
  added: {
    icon: Plus,
    dot: "bg-emerald-500",
    text: "text-emerald-600 dark:text-emerald-400",
    chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    verb: "Added",
  },
  removed: {
    icon: Minus,
    dot: "bg-red-500",
    text: "text-red-600 dark:text-red-400",
    chip: "bg-red-500/10 text-red-600 dark:text-red-400",
    verb: "Removed",
  },
  changed: {
    icon: PencilLine,
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    verb: "Changed",
  },
}

export function VersionCompare({ versions }: { versions: ResumeVersion[] }) {
  const [open, setOpen] = useState(false)
  const [fromId, setFromId] = useState(versions[1]?.id ?? "")
  const [toId, setToId] = useState(versions[0]?.id ?? "")

  const from = versions.find((version) => version.id === fromId) ?? null
  const to = versions.find((version) => version.id === toId) ?? null

  const groups = useMemo(() => {
    if (!from || !to || from.id === to.id) return []
    return groupChanges(diffResumeData(from.resumeData, to.resumeData))
  }, [from, to])

  const totalChanges = groups.reduce((sum, group) => sum + group.changes.length, 0)
  const sameVersion = Boolean(from && to && from.id === to.id)

  if (versions.length < 2) return null

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline">
          <GitCompareArrows />
          Compare
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full gap-0 sm:max-w-xl">
        <SheetHeader className="border-b">
          <SheetTitle>Compare versions</SheetTitle>
          <SheetDescription>See what changed between two versions.</SheetDescription>
        </SheetHeader>

        <div className="bg-muted/30 flex items-center gap-2 border-b p-4">
          <VersionSelect
            label="Base"
            versions={versions}
            value={fromId}
            onChange={setFromId}
          />
          <ArrowRight className="text-muted-foreground mt-5 size-4 shrink-0" />
          <VersionSelect
            label="Compare"
            versions={versions}
            value={toId}
            onChange={setToId}
          />
        </div>

        <div className="flex-1 overflow-auto p-4">
          {sameVersion ? (
            <EmptyMessage>Select two different versions to compare.</EmptyMessage>
          ) : totalChanges === 0 ? (
            <EmptyMessage>These two versions are identical.</EmptyMessage>
          ) : (
            <div className="space-y-5">
              <p className="text-muted-foreground text-xs">
                {totalChanges} change{totalChanges === 1 ? "" : "s"} across {groups.length} section
                {groups.length === 1 ? "" : "s"}
              </p>

              {groups.map((group) => (
                <div key={group.section}>
                  <h3 className="mb-2 text-sm font-semibold">{group.section}</h3>
                  <div className="space-y-1.5">
                    {group.changes.map((change, index) => {
                      const meta = TYPE_META[change.type]
                      const Icon = meta.icon
                      return (
                        <div
                          key={`${change.label}-${index}`}
                          className="bg-card flex items-start gap-2.5 rounded-lg border p-2.5 text-sm"
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md",
                              meta.chip
                            )}
                          >
                            <Icon className="size-3" />
                          </span>
                          <div className="min-w-0 flex-1">
                            {change.label && (
                              <p className="font-medium break-words">{change.label}</p>
                            )}
                            {change.type === "changed" && (change.before || change.after) ? (
                              <div className="mt-1 space-y-0.5 text-xs">
                                {change.before && (
                                  <p className="text-muted-foreground line-through">
                                    {change.before}
                                  </p>
                                )}
                                {change.after && <p className={meta.text}>{change.after}</p>}
                              </div>
                            ) : change.after ? (
                              <p className={cn("mt-0.5 text-xs", meta.text)}>{change.after}</p>
                            ) : change.before ? (
                              <p className="text-muted-foreground mt-0.5 text-xs line-through">
                                {change.before}
                              </p>
                            ) : (
                              !change.label && (
                                <span className={cn("text-xs", meta.text)}>{meta.verb}</span>
                              )
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function VersionSelect({
  label,
  versions,
  value,
  onChange,
}: {
  label: string
  versions: ResumeVersion[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex-1 space-y-1">
      <span className="text-muted-foreground text-xs font-medium">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-input bg-background ring-offset-background focus-visible:ring-ring h-9 w-full rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
      >
        {versions.map((version) => (
          <option key={version.id} value={version.id}>
            Version {version.versionNumber}
          </option>
        ))}
      </select>
    </label>
  )
}

function EmptyMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-40 items-center justify-center text-center">
      <p className="text-muted-foreground text-sm">{children}</p>
    </div>
  )
}
