"use client"

import { ArrowLeft, FileText, Plus, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/date"
import { resumeService, type Resume, type ResumeVersion } from "@/services/resume.service"
import { VersionCompare } from "./_components/version-compare"
import { VersionTimeline } from "./_components/version-timeline"

export default function ResumeDetailPage() {
  const params = useParams<{ resumeId: string }>()
  const resumeId = params.resumeId

  const [resume, setResume] = useState<Resume | null>(null)
  const [versions, setVersions] = useState<ResumeVersion[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!resumeId) return
    setIsLoading(true)
    setError(null)
    try {
      const [resumes, versionList] = await Promise.all([
        resumeService.listResumes(),
        resumeService.listResumeVersions(resumeId),
      ])
      setResume(resumes.find((item) => item.id === resumeId) ?? null)
      setVersions(versionList)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load resume versions."
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [resumeId])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 h-8" asChild>
            <Link href="/resume/versions">
              <ArrowLeft />
              All resumes
            </Link>
          </Button>
          <div className="flex items-center gap-3">
            <div className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
              <FileText className="size-5" />
            </div>
            <div className="space-y-0.5">
              <h1 className="text-2xl font-semibold tracking-tight">
                {isLoading ? (
                  <Skeleton className="h-7 w-48" />
                ) : (
                  (resume?.title ?? "Resume")
                )}
              </h1>
              <p className="text-muted-foreground text-sm">
                {versions.length > 0
                  ? `${versions.length} version${versions.length === 1 ? "" : "s"}`
                  : "Version history"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={load}
            disabled={isLoading}
            aria-label="Refresh versions"
          >
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          {!isLoading && !error && <VersionCompare versions={versions} />}
          <Button asChild>
            <Link href={`/resume/versions/create?resumeId=${resumeId}`}>
              <Plus />
              New Version
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TimelineSkeleton />
      ) : error ? (
        <ErrorState onRetry={load} />
      ) : versions.length === 0 ? (
        <EmptyState resumeId={resumeId} />
      ) : (
        <VersionTimeline
          versions={versions}
          resumeId={resumeId}
          onDeleted={load}
          onCloned={load}
        />
      )}
    </div>
  )
}

function TimelineSkeleton() {
  return (
    <div className="space-y-6 pl-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="flex gap-4">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2 pt-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ resumeId }: { resumeId: string }) {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
      <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
        <FileText className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">No versions yet</p>
        <p className="text-muted-foreground text-sm">
          Create the first version of this resume to start the timeline.
        </p>
      </div>
      <Button asChild className="mt-2">
        <Link href={`/resume/versions/create?resumeId=${resumeId}`}>
          <Plus />
          New Version
        </Link>
      </Button>
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
      <p className="font-medium">Couldn&apos;t load versions</p>
      <p className="text-muted-foreground text-sm">Something went wrong. Please try again.</p>
      <Button variant="outline" onClick={onRetry} className="mt-2">
        <RefreshCw />
        Retry
      </Button>
    </div>
  )
}
