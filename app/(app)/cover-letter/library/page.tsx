"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import { FileStack, Plus, RefreshCw, Trash2 } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { coverLetterService, type CoverLetter } from "@/services/cover-letter.service"

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

export default function CoverLetterLibraryPage() {
  const [letters, setLetters] = useState<CoverLetter[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CoverLetter | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(false)
    try {
      setLetters(await coverLetterService.listCoverLetters())
    } catch {
      setError(true)
      toast.error("Failed to load cover letters.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await coverLetterService.deleteCoverLetter(deleteTarget.id)
      toast.success("Cover letter deleted")
      setLetters((prev) => prev.filter((l) => l.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete cover letter.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Saved Cover Letters</h1>
          <p className="text-muted-foreground text-sm">Your generated cover letters.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={load} disabled={isLoading} aria-label="Refresh">
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          <Button asChild>
            <Link href="/cover-letter">
              <Plus />
              New Cover Letter
            </Link>
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-card flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">Couldn&apos;t load cover letters</p>
          <Button variant="outline" onClick={load}>
            <RefreshCw />
            Retry
          </Button>
        </div>
      ) : letters.length === 0 ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
            <FileStack className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="font-medium">No cover letters yet</p>
            <p className="text-muted-foreground text-sm">
              Generate your first cover letter to see it here.
            </p>
          </div>
          <Button asChild className="mt-2">
            <Link href="/cover-letter">
              <Plus />
              New Cover Letter
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((letter) => (
            <div key={letter.id} className="group relative">
              <button
                type="button"
                onClick={() => setDeleteTarget(letter)}
                aria-label="Delete cover letter"
                title="Delete"
                className="text-destructive bg-destructive/10 ring-destructive/25 hover:bg-destructive absolute top-2.5 right-2.5 z-20 inline-flex size-8 items-center justify-center rounded-md opacity-0 shadow-sm ring-1 transition-all group-hover:opacity-100 hover:scale-105 hover:text-white focus-visible:opacity-100"
              >
                <Trash2 className="size-4" />
              </button>
              <Link href={`/cover-letter/${letter.id}`}>
                <Card className="hover:border-primary/30 h-full transition-colors hover:shadow-md">
                  <CardHeader>
                    <CardTitle className="truncate text-base">
                      {letter.jobApplication?.jobTitle ?? "Cover letter"}
                    </CardTitle>
                    <p className="text-muted-foreground truncate text-sm">
                      {letter.jobApplication?.companyName ?? "—"}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-muted-foreground line-clamp-3 text-sm whitespace-pre-wrap">
                      {letter.content}
                    </p>
                    <p className="text-muted-foreground/80 text-xs">
                      {relativeTime(letter.updatedAt)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget != null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete cover letter?"
        description={
          deleteTarget
            ? `This permanently deletes the ${
                deleteTarget.jobApplication
                  ? `${deleteTarget.jobApplication.jobTitle} @ ${deleteTarget.jobApplication.companyName} `
                  : ""
              }cover letter. This can't be undone.`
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
