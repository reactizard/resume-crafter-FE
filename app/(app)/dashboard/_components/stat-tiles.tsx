"use client"

import { formatDistanceToNow } from "date-fns"
import { Clock, FileStack, FileText, NotebookTabs, type LucideIcon } from "lucide-react"
import Link from "next/link"

import { Card, CardContent } from "@/components/ui/card"

function StatTile({
  icon: Icon,
  label,
  value,
  hint,
  href,
}: {
  icon: LucideIcon
  label: string
  value: string
  hint?: string
  href?: string
}) {
  const content = (
    <CardContent className="flex items-center gap-3 pt-6">
      <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        <p className="text-muted-foreground truncate text-sm">{label}</p>
        {hint && <p className="text-muted-foreground/80 truncate text-xs">{hint}</p>}
      </div>
    </CardContent>
  )

  if (href) {
    return (
      <Link
        href={href}
        className="focus-visible:ring-ring rounded-xl focus-visible:ring-2 focus-visible:outline-none"
      >
        <Card className="hover:border-primary/40 h-full transition-colors">{content}</Card>
      </Link>
    )
  }

  return <Card>{content}</Card>
}

export function StatTiles({
  resumeCount,
  versionCount,
  coverLetterCount,
  applicationCount,
  lastActive,
}: {
  resumeCount: number
  versionCount: number
  coverLetterCount: number
  applicationCount: number
  lastActive: Date | null
}) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <StatTile
        icon={FileText}
        label="Resumes"
        value={String(resumeCount)}
        hint={`${versionCount} version${versionCount === 1 ? "" : "s"}`}
        href="/resume/versions"
      />
      <StatTile
        icon={NotebookTabs}
        label="Applications"
        value={String(applicationCount)}
        href="/application-tracker"
      />
      <StatTile icon={FileStack} label="Cover letters" value={String(coverLetterCount)} />
      <StatTile
        icon={Clock}
        label="Last active"
        value={lastActive ? formatDistanceToNow(lastActive, { addSuffix: false }) : "—"}
        hint={lastActive ? "ago" : "No activity yet"}
      />
    </div>
  )
}
