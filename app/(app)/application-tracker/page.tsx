"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  ChevronLeft,
  ChevronRight,
  FileStack,
  FileText,
  MessagesSquare,
  MoreHorizontal,
  NotebookTabs,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { GenerateCoverLetterSheet } from "@/components/generate-cover-letter-sheet"
import { GenerateInterviewSetSheet } from "@/components/generate-interview-set-sheet"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { SelectResumeDialog } from "@/components/select-resume-dialog"
import { formatDate } from "@/lib/date"
import { loadResumeVersionData, type VersionGroup, type VersionMeta } from "@/lib/resume-versions"
import { cn } from "@/lib/utils"
import {
  jobApplicationService,
  STATUS_META,
  type JobApplication,
} from "@/services/job-application.service"
import { ApplicationFormSheet } from "./_components/application-form-sheet"

const PAGE_SIZE = 10

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

function locationLabel(app: JobApplication) {
  return [app.location, LOCATION_TYPE_LABELS[app.locationType ?? ""]].filter(Boolean).join(" · ")
}

function sourceLabel(app: JobApplication) {
  // Derived and stored by the backend from the posting URL.
  return app.source
}

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

export default function ApplicationTrackerPage() {
  const router = useRouter()
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [groups, setGroups] = useState<VersionGroup[]>([])
  const [versionMap, setVersionMap] = useState<Map<string, VersionMeta>>(new Map())
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [interviewTarget, setInterviewTarget] = useState<JobApplication | null>(null)
  const [coverLetterTarget, setCoverLetterTarget] = useState<JobApplication | null>(null)
  const [resumeTarget, setResumeTarget] = useState<JobApplication | null>(null)

  // Resume version data (for labelling attached versions + the picker) is
  // independent of which page of applications is shown — load it separately so
  // paging doesn't refetch every resume.
  const loadResumes = useCallback(async () => {
    const resumeData = await loadResumeVersionData().catch(() => ({
      groups: [] as VersionGroup[],
      versionMap: new Map<string, VersionMeta>(),
    }))
    setGroups(resumeData.groups)
    setVersionMap(resumeData.versionMap)
  }, [])

  const loadApplications = useCallback(async (targetPage: number) => {
    setIsLoading(true)
    setError(false)
    try {
      const result = await jobApplicationService.listJobApplicationsPage({
        page: targetPage,
        limit: PAGE_SIZE,
      })
      // A deletion can leave us past the last page — clamp back into range and
      // let the effect reload the correct page.
      if (result.total > 0 && targetPage > result.totalPages) {
        setPage(result.totalPages)
        return
      }
      setApplications(result.data)
      setTotal(result.total)
      setTotalPages(result.totalPages)
    } catch {
      setError(true)
      toast.error("Failed to load applications.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadApplications(page)
  }, [loadApplications, page])

  useEffect(() => {
    loadResumes()
  }, [loadResumes])

  // Reload the current page (and resume data) after a mutation or manual refresh.
  const refresh = useCallback(() => {
    loadResumes()
    loadApplications(page)
  }, [loadResumes, loadApplications, page])

  // After saving the form: a brand-new application lands on page 1 (newest
  // first), so jump there; edits just reload the current page in place.
  const handleSaved = useCallback(() => {
    loadResumes()
    if (!editing && page !== 1) {
      setPage(1)
    } else {
      loadApplications(page)
    }
  }, [editing, page, loadResumes, loadApplications])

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
      setDeleteTarget(null)
      // Refetch the page so counts stay correct and an emptied last page clamps.
      loadApplications(page)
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
            {total > 0
              ? `${total} application${total === 1 ? "" : "s"}`
              : "Track the roles you've applied to."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={refresh}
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
          <Button variant="outline" onClick={refresh}>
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
        <div className="rounded-xl border">
          <Table className="table-fixed">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[18%]">Company</TableHead>
                <TableHead className="w-[19%]">Role</TableHead>
                <TableHead className="w-[116px]">Status</TableHead>
                <TableHead className="w-[13%]">Location</TableHead>
                <TableHead className="w-[100px]">Source</TableHead>
                <TableHead className="w-[17%]">Resume</TableHead>
                <TableHead className="w-[112px]">Applied</TableHead>
                <TableHead className="w-[48px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map((app) => {
                const meta = app.resumeVersionId ? versionMap.get(app.resumeVersionId) : undefined
                return (
                  <TableRow key={app.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/applications/${app.id}`}
                        title={app.companyName}
                        className="hover:text-primary block truncate hover:underline"
                      >
                        {app.companyName}
                      </Link>
                    </TableCell>
                    <TableCell className="truncate" title={app.jobTitle}>
                      {app.jobTitle}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                          STATUS_META[app.status].badge
                        )}
                      >
                        {STATUS_META[app.status].label}
                      </span>
                    </TableCell>
                    <TableCell
                      className="text-muted-foreground truncate"
                      title={locationLabel(app) || undefined}
                    >
                      {locationLabel(app) || "—"}
                    </TableCell>
                    <TableCell className="truncate">
                      {sourceLabel(app) ? (
                        app.sourceUrl ? (
                          <a
                            href={app.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            title={`Open posting on ${sourceLabel(app)}`}
                            className="text-muted-foreground hover:text-primary hover:underline"
                          >
                            {sourceLabel(app)}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">{sourceLabel(app)}</span>
                        )
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {meta ? (
                        <Link
                          href={`/resume/versions/create?resumeId=${meta.resumeId}&fromVersion=${app.resumeVersionId}`}
                          title={`v${meta.versionNumber} · ${meta.resumeTitle}`}
                          className="text-primary flex min-w-0 items-center gap-1 hover:underline"
                        >
                          <FileText className="size-3.5 shrink-0" />
                          <span className="truncate">
                            v{meta.versionNumber} · {meta.resumeTitle}
                          </span>
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell
                      className="text-muted-foreground truncate"
                      title={formatDate(app.createdAt)}
                    >
                      {relativeTime(app.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Application actions"
                              className="text-muted-foreground"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setCoverLetterTarget(app)}>
                              <Sparkles className="size-4" />
                              Generate cover letter
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setInterviewTarget(app)}>
                              <MessagesSquare className="size-4" />
                              Generate interview questions
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => setResumeTarget(app)}>
                              <FileStack className="size-4" />
                              {app.resumeVersionId ? "Change resume" : "Select resume"}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openEdit(app)}>
                              <Pencil className="size-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setDeleteTarget(app)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {!error && total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || isLoading}
            >
              <ChevronLeft />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= totalPages || isLoading}
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}

      <ApplicationFormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initial={editing}
        versionGroups={groups}
        onSaved={handleSaved}
      />

      <GenerateInterviewSetSheet
        open={interviewTarget != null}
        onOpenChange={(open) => !open && setInterviewTarget(null)}
        jobApplicationId={interviewTarget?.id ?? ""}
        onCreated={(set) => {
          setInterviewTarget(null)
          router.push(`/interview-sets/${set.id}`)
        }}
      />

      <GenerateCoverLetterSheet
        open={coverLetterTarget != null}
        onOpenChange={(open) => !open && setCoverLetterTarget(null)}
        jobApplicationId={coverLetterTarget?.id ?? ""}
        onChanged={refresh}
      />

      <SelectResumeDialog
        open={resumeTarget != null}
        onOpenChange={(open) => !open && setResumeTarget(null)}
        application={resumeTarget}
        groups={groups}
        onChanged={refresh}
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
