"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileStack,
  FileText,
  MessagesSquare,
  MoreHorizontal,
  NotebookTabs,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { GenerateCoverLetterSheet } from "@/components/generate-cover-letter-sheet"
import { GenerateInterviewSetSheet } from "@/components/generate-interview-set-sheet"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
import { coverLetterService } from "@/services/cover-letter.service"
import { downloadApplicationMaterials } from "@/lib/download-materials"
import { formatDate } from "@/lib/date"
import { loadResumeVersionData, type VersionGroup, type VersionMeta } from "@/lib/resume-versions"
import { cn } from "@/lib/utils"
import {
  APPLICATION_STATUSES,
  JOB_SOURCES,
  jobApplicationService,
  STATUS_META,
  type ApplicationStatus,
  type JobApplication,
  type JobApplicationFilters,
  type LocationType,
} from "@/services/job-application.service"
import { ApplicationFormSheet } from "./_components/application-form-sheet"

const PAGE_SIZE = 10

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

type FilterOption = { value: string; label: string }

const STATUS_OPTIONS: FilterOption[] = [
  { value: "ALL", label: "All statuses" },
  ...APPLICATION_STATUSES.map((s) => ({ value: s.value, label: s.label })),
]

const LOCATION_OPTIONS: FilterOption[] = [
  { value: "ALL", label: "All locations" },
  { value: "ONSITE", label: "On-site" },
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
]

// Reusable labelled filter: a button showing the active choice + a radio menu.
function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: FilterOption[]
  onChange: (value: string) => void
}) {
  const active = options.find((o) => o.value === value)
  const isActive = value !== "ALL"
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(isActive && "border-primary/50 text-foreground")}
        >
          <span className="text-muted-foreground">{label}:</span>
          {active?.label ?? "All"}
          <ChevronDown className="size-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-72 overflow-auto">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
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

  // Primary filters (always visible, apply instantly).
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL")

  // Advanced filters live in the "More filters" popover and are staged: the
  // draft values only take effect when Apply is pressed. Source is multi-select
  // (checkboxes → OR'd); location is single-select (radios).
  const [appliedSources, setAppliedSources] = useState<string[]>([])
  const [appliedLocation, setAppliedLocation] = useState<LocationType | "ALL">("ALL")
  const [draftSources, setDraftSources] = useState<string[]>([])
  const [draftLocation, setDraftLocation] = useState<LocationType | "ALL">("ALL")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sources, setSources] = useState<string[]>([])

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [interviewTarget, setInterviewTarget] = useState<JobApplication | null>(null)
  const [coverLetterTarget, setCoverLetterTarget] = useState<JobApplication | null>(null)
  const [resumeTarget, setResumeTarget] = useState<JobApplication | null>(null)

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const activeFilters = useMemo<JobApplicationFilters>(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      sources: appliedSources.length ? appliedSources : undefined,
      locationType: appliedLocation === "ALL" ? undefined : appliedLocation,
    }),
    [debouncedSearch, statusFilter, appliedSources, appliedLocation]
  )
  const hasActiveFilters = Boolean(
    activeFilters.search ||
      activeFilters.status ||
      activeFilters.sources ||
      activeFilters.locationType
  )
  // Count active advanced (popover) filter groups — shown as a badge.
  const moreFilterCount =
    (appliedSources.length ? 1 : 0) + (appliedLocation !== "ALL" ? 1 : 0)

  // Known boards first, then any custom hosts the user has saved that aren't in
  // the known list (so nothing is lost). No "All" entry — checkboxes.
  const sourceNames = useMemo<string[]>(() => {
    const known = JOB_SOURCES as readonly string[]
    const extras = sources.filter((s) => !known.includes(s))
    return [...JOB_SOURCES, ...extras]
  }, [sources])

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

  const loadSources = useCallback(async () => {
    const list = await jobApplicationService.listJobApplicationSources().catch(() => [])
    setSources(list)
  }, [])

  const loadApplications = useCallback(
    async (targetPage: number, filters: JobApplicationFilters) => {
      setIsLoading(true)
      setError(false)
      try {
        const result = await jobApplicationService.listJobApplicationsPage({
          page: targetPage,
          limit: PAGE_SIZE,
          ...filters,
        })
        // A deletion (or a filter change) can leave us past the last page —
        // clamp back into range and let the effect reload the correct page.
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
    },
    []
  )

  useEffect(() => {
    loadApplications(page, activeFilters)
  }, [loadApplications, page, activeFilters])

  useEffect(() => {
    loadResumes()
    loadSources()
  }, [loadResumes, loadSources])

  // Reload the current page (and filter metadata) after a mutation or refresh.
  const refresh = useCallback(() => {
    loadResumes()
    loadSources()
    loadApplications(page, activeFilters)
  }, [loadResumes, loadSources, loadApplications, page, activeFilters])

  // After saving the form: a brand-new application lands on page 1 (newest
  // first), so jump there; edits just reload the current page in place.
  const handleSaved = useCallback(() => {
    loadResumes()
    loadSources()
    if (!editing && page !== 1) {
      setPage(1)
    } else {
      loadApplications(page, activeFilters)
    }
  }, [editing, page, activeFilters, loadResumes, loadSources, loadApplications])

  // Changing a live filter returns to the first page of the new result set.
  const changeSearch = (value: string) => {
    setSearch(value)
    setPage(1)
  }
  const changeStatus = (value: string) => {
    setStatusFilter(value as ApplicationStatus | "ALL")
    setPage(1)
  }

  // Sync the draft to what's applied whenever the popover opens, so it always
  // reflects the current state before editing.
  const handleFiltersOpenChange = (open: boolean) => {
    if (open) {
      setDraftSources(appliedSources)
      setDraftLocation(appliedLocation)
    }
    setFiltersOpen(open)
  }
  const toggleDraftSource = (name: string) => {
    setDraftSources((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    )
  }
  const applyMoreFilters = () => {
    setAppliedSources(draftSources)
    setAppliedLocation(draftLocation)
    setPage(1)
    setFiltersOpen(false)
  }
  const resetMoreFilters = () => {
    setDraftSources([])
    setDraftLocation("ALL")
    setAppliedSources([])
    setAppliedLocation("ALL")
    setPage(1)
  }

  // Clears everything (search + status + advanced) — used by the empty state.
  const clearAllFilters = () => {
    setSearch("")
    setDebouncedSearch("")
    setStatusFilter("ALL")
    setDraftSources([])
    setDraftLocation("ALL")
    setAppliedSources([])
    setAppliedLocation("ALL")
    setPage(1)
  }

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
      loadApplications(page, activeFilters)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete application.")
    } finally {
      setIsDeleting(false)
    }
  }

  // List rows don't carry the resume data or cover letters, so fetch the full
  // record + its cover letters before bundling the download.
  const handleDownload = async (application: JobApplication) => {
    const toastId = toast.loading("Preparing download…")
    try {
      const [full, letters] = await Promise.all([
        jobApplicationService.getJobApplication(application.id),
        coverLetterService.listCoverLettersForApplication(application.id).catch(() => []),
      ])
      const downloaded = await downloadApplicationMaterials(full, letters)
      if (downloaded) toast.success("Download ready", { id: toastId })
      else toast.error("No resume or cover letter to download.", { id: toastId })
    } catch (err) {
      console.error(err)
      toast.error("Failed to prepare download.", { id: toastId })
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

      {/* Search + filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder="Search company, role, or keyword..."
            className="pl-8"
          />
        </div>
        <FilterDropdown
          label="Status"
          value={statusFilter}
          options={STATUS_OPTIONS}
          onChange={changeStatus}
        />

        <Popover open={filtersOpen} onOpenChange={handleFiltersOpenChange}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className={cn(moreFilterCount > 0 && "border-primary/50 text-foreground")}
            >
              <SlidersHorizontal className="size-4" />
              More filters
              {moreFilterCount > 0 && (
                <span className="bg-primary text-primary-foreground ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-[11px] font-medium tabular-nums">
                  {moreFilterCount}
                </span>
              )}
              <ChevronDown className="size-4 opacity-60" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-72 p-0">
            {/* All filter groups stacked in one scrollable panel. */}
            <div className="max-h-[min(60vh,380px)] space-y-4 overflow-y-auto p-4">
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Source</legend>
                {sourceNames.length === 0 ? (
                  <p className="text-muted-foreground text-xs">No sources yet.</p>
                ) : (
                  sourceNames.map((name) => (
                    <label
                      key={name}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        className="accent-primary size-4"
                        checked={draftSources.includes(name)}
                        onChange={() => toggleDraftSource(name)}
                      />
                      {name}
                    </label>
                  ))
                )}
              </fieldset>

              <fieldset className="space-y-2 border-t pt-3">
                <legend className="text-sm font-medium">Workplace location</legend>
                {LOCATION_OPTIONS.map((o) => (
                  <label
                    key={o.value}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <input
                      type="radio"
                      name="workplace-location"
                      className="accent-primary size-4"
                      checked={draftLocation === o.value}
                      onChange={() => setDraftLocation(o.value as LocationType | "ALL")}
                    />
                    {o.label}
                  </label>
                ))}
              </fieldset>
            </div>

            <div className="flex items-center justify-between gap-2 border-t p-3">
              <Button variant="ghost" size="sm" onClick={resetMoreFilters}>
                Reset
              </Button>
              <Button size="sm" onClick={applyMoreFilters}>
                Apply
              </Button>
            </div>
          </PopoverContent>
        </Popover>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-muted-foreground"
          >
            <RotateCcw className="size-4" />
            Reset
          </Button>
        )}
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
      ) : total === 0 && hasActiveFilters ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-full">
            <Search className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="font-medium">No matching applications</p>
            <p className="text-muted-foreground text-sm">
              No applications match your search and filters.
            </p>
          </div>
          <Button variant="outline" className="mt-2" onClick={clearAllFilters}>
            <X />
            Clear filters
          </Button>
        </div>
      ) : total === 0 ? (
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
                            <DropdownMenuItem onSelect={() => handleDownload(app)}>
                              <Download className="size-4" />
                              Download materials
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
