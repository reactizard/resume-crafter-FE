"use client"

import {
  ArrowRight,
  Clock,
  FileText,
  GitCompareArrows,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate } from "@/lib/date"
import { resumeService, type Resume } from "@/services/resume.service"
import { ResumeFormDialog } from "./_components/resume-form-dialog"

export default function Page() {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Resume | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<Resume | null>(null)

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

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await resumeService.deleteResume(deleteTarget.id)
      toast.success(`“${deleteTarget.title}” deleted`)
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete resume.")
    } finally {
      setIsDeleting(false)
    }
  }

  const deleteVersionCount = deleteTarget?._count?.versions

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
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            New Resume
          </Button>
        </div>
      </div>

      {isLoading ? (
        <ResumeGridSkeleton />
      ) : error ? (
        <ErrorState onRetry={loadResumes} />
      ) : resumes.length === 0 ? (
        <EmptyState onCreate={() => setCreateOpen(true)} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {resumes.map((resume) => (
            <ResumeCard
              key={resume.id}
              resume={resume}
              onRequestRename={setRenameTarget}
              onRequestDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <ResumeFormDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ResumeFormDialog
        open={renameTarget != null}
        onOpenChange={(open) => !open && setRenameTarget(null)}
        resume={renameTarget}
        onRenamed={(updated) =>
          setResumes((prev) => prev.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)))
        }
      />

      <ConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete “${deleteTarget.title}”?` : "Delete resume?"}
        description={
          deleteTarget ? (
            <>
              <p>Deleting this resume will:</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  Permanently delete this resume and{" "}
                  {deleteVersionCount != null
                    ? `its ${deleteVersionCount} version${deleteVersionCount === 1 ? "" : "s"}`
                    : "all of its versions"}
                </li>
                <li>Keep all related job applications</li>
                <li>Remove the link between those job applications and this resume</li>
              </ul>
              <p className="mt-3">This action cannot be undone.</p>
            </>
          ) : undefined
        }
        confirmLabel={isDeleting ? "Deleting..." : "Delete resume"}
        onConfirm={handleDelete}
        isConfirming={isDeleting}
        destructive
      />
    </div>
  )
}

function ResumeCard({
  resume,
  onRequestRename,
  onRequestDelete,
}: {
  resume: Resume
  onRequestRename: (resume: Resume) => void
  onRequestDelete: (resume: Resume) => void
}) {
  return (
    <div className="group bg-card hover:border-primary/40 focus-within:ring-ring relative flex flex-col overflow-hidden rounded-xl border shadow-sm transition-all hover:shadow-md focus-within:ring-2">
      {/* Full-card navigation target. It sits beneath the content, which is
          pointer-events-none so clicks fall through to this link — except the
          kebab, which opts back into pointer events. This avoids nesting
          interactive controls inside an anchor (invalid + breaks the menu). */}
      <Link
        href={`/resume/versions/${resume.id}`}
        aria-label={`Open ${resume.title}`}
        className="absolute inset-0 z-0 rounded-xl focus:outline-none"
      />
      <div className="from-primary/5 pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />

      <div className="pointer-events-none relative z-10 flex items-start gap-3 p-5">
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

      <Separator className="relative z-10" />

      <div className="text-muted-foreground pointer-events-none relative z-10 flex items-center justify-between gap-2 px-5 py-3 text-xs">
        <span className="flex items-center gap-1.5">
          <GitCompareArrows className="size-3.5" />
          Created {formatDate(resume.createdAt)}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-primary inline-flex items-center gap-1 font-medium opacity-0 transition-opacity group-hover:opacity-100">
            View timeline
            <ArrowRight className="size-3.5" />
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Actions for ${resume.title}`}
                title="Resume actions"
                className="pointer-events-auto hover:text-foreground text-muted-foreground/70 -m-1 rounded-md p-1 transition-colors"
              >
                <MoreHorizontal className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onRequestRename(resume)}>
                <Pencil className="size-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => onRequestDelete(resume)}>
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </span>
      </div>
    </div>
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

function EmptyState({ onCreate }: { onCreate: () => void }) {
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
      <Button className="mt-2" onClick={onCreate}>
        <Plus />
        New Resume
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
