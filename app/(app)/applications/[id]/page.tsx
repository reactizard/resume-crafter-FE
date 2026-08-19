"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  ChevronDown,
  Download,
  ExternalLink,
  FileStack,
  FileText,
  Gauge,
  Globe,
  Loader2,
  MapPin,
  MessagesSquare,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  StickyNote,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/date"
import { cn } from "@/lib/utils"
import { coverLetterService, type CoverLetter } from "@/services/cover-letter.service"
import {
  APPLICATION_STATUSES,
  jobApplicationService,
  STATUS_META,
  type ApplicationStatus,
  type JobApplication,
  type LocationType,
  type ResumeMatchResult,
} from "@/services/job-application.service"
import {
  categoryLabel,
  DIFFICULTY_META,
  interviewService,
  type InterviewSet,
} from "@/services/interview.service"
import { GenerateCoverLetterSheet } from "@/components/generate-cover-letter-sheet"
import { GenerateInterviewSetSheet } from "@/components/generate-interview-set-sheet"
import { CreateVersionDialog } from "@/components/create-version-dialog"
import { ResumeMatchSheet } from "@/components/resume-match-sheet"
import { SelectResumeDialog } from "@/components/select-resume-dialog"
import { downloadApplicationMaterials } from "@/lib/download-materials"
import { loadResumeVersionData, type VersionGroup, type VersionMeta } from "@/lib/resume-versions"

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

const BREAKDOWN_LABELS: { key: keyof ResumeMatchResult["breakdown"]; label: string }[] = [
  { key: "skillsMatch", label: "Skills" },
  { key: "experienceMatch", label: "Experience" },
  { key: "keywordMatch", label: "Keywords" },
]

const TONE_LABELS: Record<string, string> = {
  PROFESSIONAL: "Professional",
  CONVERSATIONAL: "Conversational",
  ENTHUSIASTIC: "Enthusiastic",
  CONCISE: "Concise",
}

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

function locationLabel(location: string, locationType: LocationType | null) {
  return [location, LOCATION_TYPE_LABELS[locationType ?? ""]].filter(Boolean).join(" · ")
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
      {children}
    </span>
  )
}

// Each area of the role (resume, match, cover letter, prep) is a self-contained
// card: title + actions in the card header, content below the divider.
function SectionCard({
  icon: Icon,
  title,
  action,
  children,
  contentClassName,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  action?: React.ReactNode
  children: React.ReactNode
  contentClassName?: string
}) {
  return (
    <Card className="overflow-hidden">
      <div className="bg-muted/20 flex items-center justify-between gap-3 border-b px-4 py-2.5">
        <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Icon className="text-muted-foreground size-4" />
          {title}
        </h2>
        {action}
      </div>
      <CardContent className={cn("p-4", contentClassName)}>{children}</CardContent>
    </Card>
  )
}

export default function ApplicationDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const appId = params.id

  const [app, setApp] = useState<JobApplication | null>(null)
  const [coverLetters, setCoverLetters] = useState<CoverLetter[]>([])
  const [interviewSets, setInterviewSets] = useState<InterviewSet[]>([])
  const [versionGroups, setVersionGroups] = useState<VersionGroup[]>([])
  const [versionMap, setVersionMap] = useState<Map<string, VersionMeta>>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [coverSheetOpen, setCoverSheetOpen] = useState(false)
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false)
  const [createVersionOpen, setCreateVersionOpen] = useState(false)
  const [downloadingAll, setDownloadingAll] = useState(false)
  // Match analysis is ephemeral — computed on demand and shown inline.
  const [matchResult, setMatchResult] = useState<ResumeMatchResult | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)
  const [matchSheetOpen, setMatchSheetOpen] = useState(false)
  const [jdExpanded, setJdExpanded] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<InterviewSet | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const load = useCallback(async () => {
    if (!appId) return
    setIsLoading(true)
    setNotFound(false)
    try {
      const application = await jobApplicationService.getJobApplication(appId)
      setApp(application)
      // These are independent and non-critical — don't fail the page if one
      // errors.
      const [letters, sets, resumeData] = await Promise.all([
        coverLetterService.listCoverLettersForApplication(appId).catch(() => []),
        interviewService.listForApplication(appId).catch(() => []),
        loadResumeVersionData().catch(() => ({
          groups: [] as VersionGroup[],
          versionMap: new Map<string, VersionMeta>(),
        })),
      ])
      setCoverLetters(letters)
      setInterviewSets(sets)
      setVersionGroups(resumeData.groups)
      setVersionMap(resumeData.versionMap)

      // Show a previously stored match straight away. This is a read — it never
      // triggers a new analysis, so opening the page costs no AI call.
      if (application.resumeVersionId) {
        jobApplicationService
          .getStoredResumeMatch(appId, application.resumeVersionId)
          .then(setMatchResult)
          .catch(() => {
            /* non-critical — the card just offers to analyze */
          })
      }
    } catch {
      setNotFound(true)
    } finally {
      setIsLoading(false)
    }
  }, [appId])

  useEffect(() => {
    load()
  }, [load])

  const handleDeleteSet = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await interviewService.deleteInterviewSet(deleteTarget.id)
      toast.success("Interview set deleted")
      setInterviewSets((prev) => prev.filter((s) => s.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleAnalyze = async () => {
    if (!app?.resumeVersionId) return
    setIsAnalyzing(true)
    try {
      setMatchResult(await jobApplicationService.analyzeResumeMatch(app.id, app.resumeVersionId))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze the match.")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleStatusChange = async (status: ApplicationStatus) => {
    if (!app || status === app.status) return
    const previous = app.status
    setApp({ ...app, status }) // optimistic — revert if the save fails
    setIsUpdatingStatus(true)
    try {
      await jobApplicationService.updateJobApplication(app.id, { status })
      toast.success(`Moved to ${STATUS_META[status].label}`)
    } catch (err) {
      setApp((current) => (current ? { ...current, status: previous } : current))
      toast.error(err instanceof Error ? err.message : "Failed to update status.")
    } finally {
      setIsUpdatingStatus(false)
    }
  }

  const handleDownloadAll = async () => {
    if (!app) return
    setDownloadingAll(true)
    try {
      const downloaded = await downloadApplicationMaterials(app, coverLetters)
      if (downloaded) toast.success("Download ready")
      else toast.error("No materials to download.")
    } catch (err) {
      console.error(err)
      toast.error("Failed to prepare download.")
    } finally {
      setDownloadingAll(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    )
  }

  if (notFound || !app) {
    return (
      <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
        <p className="font-medium">Application not found</p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/application-tracker">Back to applications</Link>
        </Button>
      </div>
    )
  }

  const location = locationLabel(app.location, app.locationType)
  const attachedMeta = app.resumeVersionId ? versionMap.get(app.resumeVersionId) : undefined
  const attachedResumeId = attachedMeta?.resumeId ?? app.resumeVersion?.resumeId
  const hasResumeMaterial = Boolean(app.resumeVersionId && app.resumeVersion?.resumeData)
  const hasCoverMaterial = coverLetters.some((c) => c.content?.trim())
  const canDownloadAll = hasResumeMaterial || hasCoverMaterial
  const hasJobDescription = Boolean(app.jobDescription?.trim())
  const hasNotes = Boolean(app.notes?.trim())

  const goToTailor = () => {
    if (!attachedResumeId || !app.resumeVersionId) return
    router.push(
      `/resume/versions/create?resumeId=${attachedResumeId}&fromVersion=${app.resumeVersionId}&jobApplicationId=${app.id}`
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="space-y-2">
        <Button variant="ghost" size="sm" className="-ml-2 h-8" asChild>
          <Link href="/application-tracker">
            <ArrowLeft />
            Applications
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{app.jobTitle}</h1>
              {/* Status is editable here so the role can be moved along without
                  going back to the tracker. */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50",
                      STATUS_META[app.status].badge
                    )}
                  >
                    {isUpdatingStatus && <Loader2 className="size-3 animate-spin" />}
                    {STATUS_META[app.status].label}
                    <ChevronDown className="size-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuRadioGroup
                    value={app.status}
                    onValueChange={(value) => handleStatusChange(value as ApplicationStatus)}
                  >
                    {APPLICATION_STATUSES.map((status) => (
                      <DropdownMenuRadioItem key={status.value} value={status.value}>
                        {status.label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="text-muted-foreground">{app.companyName}</p>
          </div>
          {canDownloadAll && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadAll}
              disabled={downloadingAll}
            >
              {downloadingAll ? <Loader2 className="animate-spin" /> : <Download />}
              Download all
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        {/* Main column — the materials for this role */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Resume */}
          <SectionCard
            icon={FileStack}
            title="Resume"
            action={
              app.resumeVersionId ? (
                <div className="flex items-center gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => setResumeDialogOpen(true)}>
                    <Pencil />
                    Change
                  </Button>
                  {attachedResumeId && (
                    <Button size="sm" variant="ghost" asChild>
                      <Link
                        href={`/resume/versions/create?resumeId=${attachedResumeId}&fromVersion=${app.resumeVersionId}`}
                      >
                        Open
                        <ExternalLink />
                      </Link>
                    </Button>
                  )}
                </div>
              ) : undefined
            }
          >
            {app.resumeVersionId ? (
              <div className="flex min-w-0 items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <FileText className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{attachedMeta?.resumeTitle ?? "Resume"}</p>
                  <p className="text-muted-foreground truncate text-xs">
                    {app.resumeVersion
                      ? `v${app.resumeVersion.versionNumber}`
                      : attachedMeta
                        ? `v${attachedMeta.versionNumber}`
                        : ""}
                    {app.resumeVersion?.changeSummary
                      ? ` · ${app.resumeVersion.changeSummary}`
                      : ""}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-muted-foreground text-sm">No resume attached yet.</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setResumeDialogOpen(true)}>
                    <FileStack />
                    Select resume
                  </Button>
                  <Button size="sm" onClick={() => setCreateVersionOpen(true)}>
                    <Plus />
                    Create resume
                  </Button>
                </div>
              </div>
            )}
          </SectionCard>

          {/* Cover Letters */}
          <SectionCard
            icon={FileText}
            title="Cover Letter"
            action={
              coverLetters.length === 0 ? (
                <Button size="sm" variant="outline" onClick={() => setCoverSheetOpen(true)}>
                  <Sparkles />
                  Generate
                </Button>
              ) : undefined
            }
            contentClassName={coverLetters.length > 0 ? "p-2" : undefined}
          >
            {coverLetters.length === 0 ? (
              <p className="text-muted-foreground text-sm">No cover letter for this role yet.</p>
            ) : (
              <div className="space-y-1">
                {coverLetters.map((letter) => (
                  <button
                    key={letter.id}
                    type="button"
                    onClick={() => setCoverSheetOpen(true)}
                    className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 rounded-md p-2 text-left transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip>{TONE_LABELS[letter.tone] ?? letter.tone}</Chip>
                      <span className="text-muted-foreground text-xs">
                        Updated {relativeTime(letter.updatedAt)}
                      </span>
                    </div>
                    <ExternalLink className="text-muted-foreground size-4 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Interview Prep */}
          <SectionCard
            icon={MessagesSquare}
            title="Interview Prep"
            action={
              <Button size="sm" variant="outline" onClick={() => setSheetOpen(true)}>
                <Plus />
                Generate
              </Button>
            }
            contentClassName={interviewSets.length > 0 ? "p-2" : undefined}
          >
            {interviewSets.length === 0 ? (
              <p className="text-muted-foreground text-sm">No interview questions generated yet.</p>
            ) : (
              <div className="space-y-1">
                {interviewSets.map((set) => (
                  <div
                    key={set.id}
                    className="hover:bg-muted/60 flex items-center gap-2 rounded-md p-2 transition-colors"
                  >
                    <Link href={`/interview-sets/${set.id}`} className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Chip>{DIFFICULTY_META[set.difficulty].label}</Chip>
                        {set.focusCategories.slice(0, 3).map((c) => (
                          <Chip key={c}>{categoryLabel(c)}</Chip>
                        ))}
                        {set.focusCategories.length > 3 && (
                          <Chip>+{set.focusCategories.length - 3} more</Chip>
                        )}
                      </div>
                      <p className="text-muted-foreground mt-1 text-xs">
                        {set.questions.length} questions · {relativeTime(set.createdAt)}
                      </p>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete interview set"
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => setDeleteTarget(set)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Job description — long-form, so it lives in the wide column */}
          {hasJobDescription && (
            <SectionCard
              icon={FileText}
              title="Job description"
              action={
                <Button size="sm" variant="ghost" onClick={() => setJdExpanded((v) => !v)}>
                  {jdExpanded ? "Collapse" : "Expand"}
                  <ChevronDown className={cn("transition-transform", jdExpanded && "rotate-180")} />
                </Button>
              }
            >
              <p
                className={cn(
                  "text-muted-foreground text-sm whitespace-pre-wrap",
                  !jdExpanded && "line-clamp-6"
                )}
              >
                {app.jobDescription}
              </p>
            </SectionCard>
          )}
        </div>

        {/* Sidebar — role facts at a glance */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
          <SectionCard
            icon={Building2}
            title="Role details"
            contentClassName="space-y-3 p-4 text-sm"
          >
            {location && (
              <div className="flex items-start gap-2">
                <MapPin className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <span className="min-w-0 break-words">{location}</span>
              </div>
            )}
            {app.source && (
              <div className="flex items-start gap-2">
                <Globe className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                <span className="min-w-0 break-words">{app.source}</span>
              </div>
            )}
            <div className="flex items-start gap-2">
              <CalendarDays className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              <span>Added {formatDate(app.createdAt)}</span>
            </div>
            {app.sourceUrl && (
              <a
                href={app.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary inline-flex items-center gap-1.5 hover:underline"
              >
                <ExternalLink className="size-4 shrink-0" />
                View original posting
              </a>
            )}
          </SectionCard>

          {/* Resume match — compact summary here; full breakdown in the drawer */}
          {app.resumeVersionId && (
            <SectionCard
              icon={Gauge}
              title="Resume match"
              action={
                hasJobDescription && matchResult ? (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7"
                    aria-label="Re-analyze match"
                    title="Re-analyze"
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                  >
                    {isAnalyzing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="size-3.5" />
                    )}
                  </Button>
                ) : undefined
              }
              contentClassName="space-y-3 p-4"
            >
              {!hasJobDescription ? (
                <p className="text-muted-foreground text-sm">
                  Add a job description to analyze the match.
                </p>
              ) : isAnalyzing && !matchResult ? (
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  Analyzing…
                </p>
              ) : matchResult ? (
                <>
                  <div className="flex items-center gap-3">
                    <AnimatedCircularProgressBar
                      value={matchResult.overallScore}
                      gaugePrimaryColor="var(--color-primary)"
                      gaugeSecondaryColor="var(--color-muted)"
                      className="size-16 shrink-0 text-base"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      {BREAKDOWN_LABELS.map(({ key, label }) => (
                        <div key={key} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground">{label}</span>
                            <span className="font-medium tabular-nums">
                              {matchResult.breakdown[key]}
                            </span>
                          </div>
                          <div className="bg-muted h-1 overflow-hidden rounded-full">
                            <div
                              className="bg-primary h-full rounded-full transition-all"
                              style={{ width: `${matchResult.breakdown[key]}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {matchResult.missingKeywords.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-muted-foreground text-xs font-medium">Missing</p>
                      <div className="flex flex-wrap gap-1">
                        {matchResult.missingKeywords.slice(0, 5).map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950 dark:text-red-300"
                          >
                            {kw}
                          </span>
                        ))}
                        {matchResult.missingKeywords.length > 5 && (
                          <span className="text-muted-foreground text-[11px]">
                            +{matchResult.missingKeywords.length - 5}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => setMatchSheetOpen(true)}
                  >
                    View details
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                >
                  <Gauge />
                  Analyze match
                </Button>
              )}
            </SectionCard>
          )}

          {hasNotes && (
            <SectionCard icon={StickyNote} title="Notes">
              <p className="text-sm whitespace-pre-wrap">{app.notes}</p>
            </SectionCard>
          )}
        </aside>
      </div>

      {/* Full breakdown for the compact match card — reuses the result already
          computed here, so opening it doesn't re-run the analysis. */}
      <ResumeMatchSheet
        open={matchSheetOpen}
        onOpenChange={setMatchSheetOpen}
        application={app}
        initialResult={matchResult}
        onTailor={() => {
          setMatchSheetOpen(false)
          goToTailor()
        }}
      />

      <SelectResumeDialog
        open={resumeDialogOpen}
        onOpenChange={setResumeDialogOpen}
        application={app}
        groups={versionGroups}
        onChanged={load}
      />

      <CreateVersionDialog
        open={createVersionOpen}
        onOpenChange={setCreateVersionOpen}
        jobApplicationId={app.id}
        groups={versionGroups}
      />

      <GenerateCoverLetterSheet
        open={coverSheetOpen}
        onOpenChange={setCoverSheetOpen}
        jobApplicationId={app.id}
        onChanged={load}
      />

      <GenerateInterviewSetSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        jobApplicationId={app.id}
        onCreated={(set) => {
          setInterviewSets((prev) => [set, ...prev])
          setSheetOpen(false)
          router.push(`/interview-sets/${set.id}`)
        }}
      />

      <ConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete interview set?"
        description="This permanently deletes this set of questions. This can't be undone."
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        onConfirm={handleDeleteSet}
        isConfirming={isDeleting}
        destructive
      />
    </div>
  )
}
