"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileStack,
  FileText,
  Gauge,
  Loader2,
  MapPin,
  MessagesSquare,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { coverLetterService, type CoverLetter } from "@/services/cover-letter.service"
import {
  jobApplicationService,
  STATUS_META,
  type JobApplication,
  type LocationType,
} from "@/services/job-application.service"
import {
  categoryLabel,
  DIFFICULTY_META,
  interviewService,
  type InterviewSet,
} from "@/services/interview.service"
import { GenerateCoverLetterSheet } from "@/components/generate-cover-letter-sheet"
import { GenerateInterviewSetSheet } from "@/components/generate-interview-set-sheet"
import { ResumeMatchSheet } from "@/components/resume-match-sheet"
import { CreateVersionDialog } from "@/components/create-version-dialog"
import { SelectResumeDialog } from "@/components/select-resume-dialog"
import { downloadApplicationMaterials } from "@/lib/download-materials"
import { loadResumeVersionData, type VersionGroup, type VersionMeta } from "@/lib/resume-versions"

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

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

function SectionHeader({
  icon: Icon,
  title,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
        <Icon className="text-muted-foreground size-5" />
        {title}
      </h2>
      {action}
    </div>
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
  const [matchSheetOpen, setMatchSheetOpen] = useState(false)
  const [downloadingAll, setDownloadingAll] = useState(false)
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
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{app.jobTitle}</h1>
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
                  STATUS_META[app.status].badge
                )}
              >
                {STATUS_META[app.status].label}
              </span>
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
        {location && (
          <p className="text-muted-foreground flex items-center gap-1 text-sm">
            <MapPin className="size-4 shrink-0" />
            {location}
          </p>
        )}
        {app.sourceUrl && (
          <a
            href={app.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary inline-flex items-center gap-1 text-sm hover:underline"
          >
            <ExternalLink className="size-4 shrink-0" />
            View original posting
          </a>
        )}
      </div>

      {/* Resume */}
      <section className="space-y-3">
        <SectionHeader
          icon={FileStack}
          title="Resume"
          action={
            app.resumeVersionId ? (
              <Button size="sm" variant="outline" onClick={() => setResumeDialogOpen(true)}>
                <Pencil />
                Change
              </Button>
            ) : undefined
          }
        />
        {app.resumeVersionId ? (
          <Link
            href={
              attachedResumeId
                ? `/resume/versions/create?resumeId=${attachedResumeId}&fromVersion=${app.resumeVersionId}`
                : "#"
            }
            className="hover:border-primary/40 flex items-center justify-between gap-3 rounded-lg border p-3 transition-colors"
          >
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="text-muted-foreground size-4 shrink-0" />
              <div className="min-w-0">
                <p className="truncate font-medium">{attachedMeta?.resumeTitle ?? "Resume"}</p>
                <p className="text-muted-foreground truncate text-xs">
                  {app.resumeVersion
                    ? `v${app.resumeVersion.versionNumber}`
                    : attachedMeta
                      ? `v${attachedMeta.versionNumber}`
                      : ""}
                  {app.resumeVersion?.changeSummary ? ` · ${app.resumeVersion.changeSummary}` : ""}
                </p>
              </div>
            </div>
            <ExternalLink className="text-muted-foreground size-4 shrink-0" />
          </Link>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-muted-foreground text-sm">No resume attached to this role yet.</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setResumeDialogOpen(true)}>
                  <FileStack />
                  Select resume
                </Button>
                <Button size="sm" onClick={() => setCreateVersionOpen(true)}>
                  <Plus />
                  Create resume
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Resume match — needs an attached version to analyze against the JD */}
      {app.resumeVersionId && (
        <section className="space-y-3">
          <SectionHeader
            icon={Gauge}
            title="Resume match"
            action={
              app.jobDescription?.trim() ? (
                <Button size="sm" variant="outline" onClick={() => setMatchSheetOpen(true)}>
                  <Gauge />
                  Analyze match
                </Button>
              ) : undefined
            }
          />
          {app.jobDescription?.trim() ? (
            <Card>
              <CardContent className="text-muted-foreground py-8 text-center text-sm">
                Score your resume against this job description, then tailor it for the role.
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-muted-foreground py-8 text-center text-sm">
                Add a job description to this role to analyze how well your resume matches.
              </CardContent>
            </Card>
          )}
        </section>
      )}

      {/* Cover Letters */}
      <section className="space-y-3">
        <SectionHeader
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
        />
        {coverLetters.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-8 text-center text-sm">
              No cover letter for this role yet.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {coverLetters.map((letter) => (
              <button
                key={letter.id}
                type="button"
                onClick={() => setCoverSheetOpen(true)}
                className="hover:border-primary/40 flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Chip>{TONE_LABELS[letter.tone] ?? letter.tone}</Chip>
                  <span className="text-muted-foreground text-xs">
                    Updated {relativeTime(letter.updatedAt)}
                  </span>
                </div>
                <FileText className="text-muted-foreground size-4 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Interview Prep */}
      <section className="space-y-3">
        <SectionHeader
          icon={MessagesSquare}
          title="Interview Prep"
          action={
            <Button size="sm" onClick={() => setSheetOpen(true)}>
              <Plus />
              Generate interview set
            </Button>
          }
        />
        {interviewSets.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
              <p className="text-muted-foreground text-sm">No interview questions generated yet.</p>
              <Button size="sm" variant="outline" onClick={() => setSheetOpen(true)}>
                <Sparkles />
                Generate interview set
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {interviewSets.map((set) => (
              <div
                key={set.id}
                className="hover:border-primary/40 flex items-center gap-2 rounded-lg border p-3 transition-colors"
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
      </section>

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

      <ResumeMatchSheet
        open={matchSheetOpen}
        onOpenChange={setMatchSheetOpen}
        application={app}
        onTailor={() => {
          if (!attachedResumeId || !app.resumeVersionId) return
          setMatchSheetOpen(false)
          router.push(
            `/resume/versions/create?resumeId=${attachedResumeId}&fromVersion=${app.resumeVersionId}&jobApplicationId=${app.id}`
          )
        }}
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
