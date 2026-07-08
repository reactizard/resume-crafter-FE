"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import { FileText, NotebookTabs, Pencil, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { resumeService } from "@/services/resume.service"
import { jobApplicationService, type JobApplication } from "@/services/job-application.service"
import { ApplicationFormSheet, type VersionGroup } from "./_components/application-form-sheet"

type VersionMeta = { resumeId: string; resumeTitle: string; versionNumber: number }

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

function locationLabel(app: JobApplication) {
  return [app.location, LOCATION_TYPE_LABELS[app.locationType ?? ""]].filter(Boolean).join(" · ")
}

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

export default function ApplicationTrackerPage() {
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [groups, setGroups] = useState<VersionGroup[]>([])
  const [versionMap, setVersionMap] = useState<Map<string, VersionMeta>>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(false)
    try {
      const [apps, resumes] = await Promise.all([
        jobApplicationService.listJobApplications(),
        resumeService.listResumes(),
      ])
      const versionArrays = await Promise.all(
        resumes.map((r) => resumeService.listResumeVersions(r.id).catch(() => []))
      )
      const nextGroups: VersionGroup[] = resumes
        .map((r, i) => ({
          resumeId: r.id,
          resumeTitle: r.title,
          versions: [...versionArrays[i]].sort((a, b) => b.versionNumber - a.versionNumber),
        }))
        .filter((g) => g.versions.length > 0)
      const map = new Map<string, VersionMeta>()
      resumes.forEach((r, i) =>
        versionArrays[i].forEach((v) =>
          map.set(v.id, { resumeId: r.id, resumeTitle: r.title, versionNumber: v.versionNumber })
        )
      )
      setApplications(apps)
      setGroups(nextGroups)
      setVersionMap(map)
    } catch {
      setError(true)
      toast.error("Failed to load applications.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setSheetOpen(true)
  }

  const openEdit = (application: JobApplication) => {
    setEditing(application)
    setSheetOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await jobApplicationService.deleteJobApplication(deleteTarget.id)
      toast.success("Application deleted")
      setApplications((prev) => prev.filter((a) => a.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete application.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Application Tracker</h1>
          <p className="text-muted-foreground text-sm">
            {applications.length > 0
              ? `${applications.length} application${applications.length === 1 ? "" : "s"}`
              : "Track the roles you've applied to."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={load}
            disabled={isLoading}
            aria-label="Refresh"
          >
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          <Button onClick={openCreate}>
            <Plus />
            Add application
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-card flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">Couldn&apos;t load applications</p>
          <Button variant="outline" onClick={load}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
            <NotebookTabs className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="font-medium">No applications yet</p>
            <p className="text-muted-foreground text-sm">
              Add the first role you applied to and the resume you used.
            </p>
          </div>
          <Button className="mt-2" onClick={openCreate}>
            <Plus />
            Add application
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Company</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Resume</TableHead>
                <TableHead>Applied</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="w-[1%]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((app) => {
                const meta = app.resumeVersionId ? versionMap.get(app.resumeVersionId) : undefined
                return (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">{app.companyName}</TableCell>
                    <TableCell>{app.jobTitle}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {locationLabel(app) || "—"}
                    </TableCell>
                    <TableCell>
                      {meta ? (
                        <Link
                          href={`/resume/versions/${meta.resumeId}`}
                          className="text-primary inline-flex items-center gap-1 hover:underline"
                        >
                          <FileText className="size-3.5" />v{meta.versionNumber} ·{" "}
                          {meta.resumeTitle}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {relativeTime(app.createdAt)}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-[220px]">
                      <span className="line-clamp-1">{app.notes || "—"}</span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Generate cover letter"
                          title="Generate cover letter"
                          className="text-muted-foreground hover:text-primary"
                          asChild
                        >
                          <Link href={`/cover-letter?applicationId=${app.id}`}>
                            <Sparkles className="size-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Edit application"
                          onClick={() => openEdit(app)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete application"
                          className="text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(app)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <ApplicationFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initial={editing}
        versionGroups={groups}
        onSaved={load}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete application?"
        description={
          deleteTarget
            ? `This removes the ${deleteTarget.jobTitle} @ ${deleteTarget.companyName} application. This can't be undone.`
            : undefined
        }
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        onConfirm={handleDelete}
        isConfirming={isDeleting}
        destructive
      />
    </div>
  )
}
