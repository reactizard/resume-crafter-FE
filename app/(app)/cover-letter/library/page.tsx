"use client"

import { pdf } from "@react-pdf/renderer"
import { formatDistanceToNow, parseISO } from "date-fns"
import {
  CalendarPlus,
  Download,
  FileStack,
  Loader2,
  MapPin,
  MoreVertical,
  PencilLine,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { coverLetterService, type CoverLetter } from "@/services/cover-letter.service"
import { CoverLetterDocument } from "../_components/pdf-layout"

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: false })
  } catch {
    return ""
  }
}

const TONE_LABELS: Record<string, string> = {
  PROFESSIONAL: "Professional",
  CONVERSATIONAL: "Conversational",
  ENTHUSIASTIC: "Enthusiastic",
  CONCISE: "Concise",
}

function wordCount(content: string) {
  const words = content.trim().split(/\s+/).filter(Boolean)
  return words.length
}

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

function locationLabel(app: CoverLetter["jobApplication"]) {
  if (!app) return ""
  return [app.location, LOCATION_TYPE_LABELS[app.locationType ?? ""]].filter(Boolean).join(" · ")
}

export default function CoverLetterLibraryPage() {
  const [letters, setLetters] = useState<CoverLetter[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CoverLetter | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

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

  const handleDownload = async (letter: CoverLetter) => {
    setDownloadingId(letter.id)
    try {
      const app = letter.jobApplication
      const applicantName =
        typeof app?.resumeVersion?.resumeData?.name === "string"
          ? app.resumeVersion.resumeData.name
          : ""
      const company = app?.companyName ?? ""
      const blob = await pdf(
        <CoverLetterDocument
          data={{ name: applicantName, company, jobTitle: app?.jobTitle, body: letter.content }}
        />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `Cover_Letter_${(company || "letter").replace(/\s+/g, "_")}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success("PDF downloaded")
    } catch {
      toast.error("Failed to generate PDF")
    } finally {
      setDownloadingId(null)
    }
  }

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
          <Button
            variant="outline"
            size="icon"
            onClick={load}
            disabled={isLoading}
            aria-label="Refresh"
          >
            <RefreshCw className={isLoading ? "animate-spin" : undefined} />
          </Button>
          <Button asChild>
            <Link href="/application-tracker">
              <Plus />
              Generate from a role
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
            <Link href="/application-tracker">
              <Plus />
              Generate from a role
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((letter) => (
            <div key={letter.id} className="group relative">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Cover letter options"
                    className="text-muted-foreground hover:bg-muted absolute top-2.5 right-2.5 z-20 size-8"
                    disabled={downloadingId === letter.id}
                  >
                    {downloadingId === letter.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <MoreVertical className="size-4" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => handleDownload(letter)}>
                    <Download className="size-4" />
                    Download PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onSelect={() => setDeleteTarget(letter)}>
                    <Trash2 className="size-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Link href={`/cover-letter/${letter.id}`}>
                <Card className="hover:border-primary/30 h-full transition-colors hover:shadow-md">
                  <CardHeader className="pr-12">
                    <CardTitle className="truncate text-base">
                      {letter.jobApplication?.companyName ?? "—"}
                    </CardTitle>
                    <p className="text-muted-foreground truncate text-sm">
                      {letter.jobApplication?.jobTitle ?? "Cover letter"}
                    </p>
                    {locationLabel(letter.jobApplication) && (
                      <p className="text-muted-foreground/80 flex items-center gap-1 truncate text-xs">
                        <MapPin className="size-3 shrink-0" />
                        {locationLabel(letter.jobApplication)}
                      </p>
                    )}
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
                          {TONE_LABELS[letter.tone] ?? letter.tone}
                        </span>
                        <span className="text-muted-foreground/80 text-xs">
                          {wordCount(letter.content)} words
                        </span>
                      </div>
                      {letter.createdAt === letter.updatedAt ? (
                        <p
                          className="text-muted-foreground/80 flex items-center gap-1 text-xs"
                          title="Created"
                        >
                          <CalendarPlus className="size-3 shrink-0" />
                          {relativeTime(letter.createdAt)}
                        </p>
                      ) : (
                        <p
                          className="text-muted-foreground/80 flex items-center gap-1 text-xs"
                          title="Updated"
                        >
                          <PencilLine className="size-3 shrink-0" />
                          {relativeTime(letter.updatedAt)}
                        </p>
                      )}
                    </div>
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
