"use client"

import { ArrowRight, GitCompareArrows } from "lucide-react"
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
import type { ResumeVersion } from "@/services/resume.service"
import { DiffList } from "./diff-list"
import { diffResumeData, groupChanges } from "./resume-diff"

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
            <DiffList groups={groups} />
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
