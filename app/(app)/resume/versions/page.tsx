"use client"

import { ArrowRight, Clock, FileText, GitCompareArrows, Layers, Plus, RefreshCw } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/date"
import { resumeService, type Resume } from "@/services/resume.service"

export default function Page() {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadResumes = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await resumeService.listResumes()
      setResumes(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load resumes."
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadResumes()
  }, [loadResumes])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Your Resumes</h1>
          <p className="text-muted-foreground text-sm">
            Each resume keeps its own version history. Open one to see its timeline.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={loadResumes}
            disabled={isLoading}
            aria-label="Refresh resumes"
          >
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          <Button asChild>
            <Link href="/resume/versions/create">
              <Plus />
              New Resume
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <ResumeGridSkeleton />
      ) : error ? (
        <ErrorState onRetry={loadResumes} />
      ) : resumes.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {resumes.map((resume) => (
            <ResumeCard key={resume.id} resume={resume} />
          ))}
        </div>
      )}
    </div>
  )
}

function ResumeCard({ resume }: { resume: Resume }) {
  return (
    <Link
      href={`/resume/versions/${resume.id}`}
      className="group bg-card hover:border-primary/40 focus-visible:ring-ring relative flex flex-col overflow-hidden rounded-xl border shadow-sm transition-all hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
    >
      <div className="from-primary/5 pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />

      <div className="relative flex items-start gap-3 p-5">
        <div className="bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-lg">
          <FileText className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold" title={resume.title}>
            {resume.title}
          </h3>
          <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-xs">
            <Clock className="size-3.5" />
            Updated {formatDate(resume.updatedAt)}
          </p>
        </div>
        {resume._count && (
          <span className="bg-muted text-muted-foreground inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
            <Layers className="size-3" />
            {resume._count.versions} {resume._count.versions === 1 ? "version" : "versions"}
          </span>
        )}
      </div>

      <Separator />

      <div className="text-muted-foreground flex items-center justify-between gap-2 px-5 py-3 text-xs">
        <span className="flex items-center gap-1.5">
          <GitCompareArrows className="size-3.5" />
          Created {formatDate(resume.createdAt)}
        </span>
        <span className="text-primary inline-flex items-center gap-1 font-medium opacity-0 transition-opacity group-hover:opacity-100">
          View timeline
          <ArrowRight className="size-3.5" />
        </span>
      </div>
    </Link>
  )
}

function ResumeGridSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="bg-card flex flex-col overflow-hidden rounded-xl border shadow-sm"
        >
          <div className="flex items-start gap-3 p-5">
            <Skeleton className="size-11 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Separator />
          <div className="px-5 py-3">
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
      <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
        <FileText className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">No resumes yet</p>
        <p className="text-muted-foreground text-sm">
          Create your first resume to start tracking versions.
        </p>
      </div>
      <Button asChild className="mt-2">
        <Link href="/resume/versions/create">
          <Plus />
          New Resume
        </Link>
      </Button>
    </div>
  )
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
      <p className="font-medium">Couldn&apos;t load your resumes</p>
      <p className="text-muted-foreground text-sm">Something went wrong. Please try again.</p>
      <Button variant="outline" onClick={onRetry} className="mt-2">
        <RefreshCw />
        Retry
      </Button>
    </div>
  )
}
