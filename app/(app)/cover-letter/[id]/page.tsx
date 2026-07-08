"use client"

import { pdf } from "@react-pdf/renderer"
import { ArrowLeft, Copy, Download, Gauge, Loader2, Pencil, Save, Trash2, X } from "lucide-react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import {
  coverLetterService,
  type CoverLetter,
  type CoverLetterScore,
} from "@/services/cover-letter.service"
import { CoverLetterDocument } from "../_components/pdf-layout"

export default function CoverLetterDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()

  const [letter, setLetter] = useState<CoverLetter | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState("")
  const [isSaving, setIsSaving] = useState(false)
  const [score, setScore] = useState<CoverLetterScore | null>(null)
  const [scoreLoading, setScoreLoading] = useState(false)
  const [pdfDownloading, setPdfDownloading] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const load = useCallback(async () => {
    if (!id) return
    setIsLoading(true)
    try {
      setLetter(await coverLetterService.getCoverLetter(id))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load cover letter.")
      router.push("/cover-letter/library")
    } finally {
      setIsLoading(false)
    }
  }, [id, router])

  useEffect(() => {
    load()
  }, [load])

  const startEdit = () => {
    if (!letter) return
    setDraft(letter.content)
    setIsEditing(true)
  }

  const handleSave = async () => {
    if (!letter) return
    setIsSaving(true)
    try {
      const updated = await coverLetterService.updateCoverLetter(letter.id, { content: draft })
      setLetter(updated)
      setIsEditing(false)
      setScore(null)
      toast.success("Cover letter updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleScore = async () => {
    if (!letter) return
    setScoreLoading(true)
    try {
      setScore(await coverLetterService.scoreCoverLetterById(letter.id))
    } catch {
      toast.error("Could not score this cover letter.")
    } finally {
      setScoreLoading(false)
    }
  }

  const handleCopy = () => {
    if (!letter) return
    navigator.clipboard.writeText(letter.content)
    toast.success("Copied to clipboard!")
  }

  const handleDownload = async () => {
    if (!letter) return
    setPdfDownloading(true)
    try {
      const app = letter.jobApplication
      const applicantName =
        typeof app?.resumeVersion?.resumeData?.name === "string"
          ? app.resumeVersion.resumeData.name
          : ""
      const company = app?.companyName ?? ""
      const blob = await pdf(
        <CoverLetterDocument
          data={{
            name: applicantName,
            company,
            jobTitle: app?.jobTitle,
            body: letter.content,
          }}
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
      setPdfDownloading(false)
    }
  }

  const handleDelete = async () => {
    if (!letter) return
    setIsDeleting(true)
    try {
      await coverLetterService.deleteCoverLetter(letter.id)
      toast.success("Cover letter deleted")
      router.push("/cover-letter/library")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  if (!letter) return null

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <Button variant="ghost" size="sm" className="-ml-2 h-8" asChild>
          <Link href="/cover-letter/library">
            <ArrowLeft />
            Saved cover letters
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {letter.jobApplication?.jobTitle ?? "Cover letter"}
            </h1>
            <p className="text-muted-foreground text-sm">
              {letter.jobApplication?.companyName ?? "—"}
            </p>
          </div>
          {score != null && (
            <div className="flex items-center gap-2">
              <AnimatedCircularProgressBar
                value={score.overallScore}
                gaugePrimaryColor="var(--color-primary)"
                gaugeSecondaryColor="var(--color-muted)"
                className="size-12 [&>span]:text-[13px]"
              />
              <span className="text-muted-foreground text-xs">Score</span>
            </div>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-base">{isEditing ? "Edit letter" : "Cover letter"}</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {isEditing ? (
              <>
                <Button variant="outline" size="sm" onClick={() => setIsEditing(false)} disabled={isSaving}>
                  <X />
                  Cancel
                </Button>
                <Button size="sm" onClick={handleSave} disabled={isSaving || draft === letter.content}>
                  {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                  Save
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={handleScore} disabled={scoreLoading}>
                  {scoreLoading ? <Loader2 className="animate-spin" /> : <Gauge />}
                  Score
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopy}>
                  <Copy />
                  Copy
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownload} disabled={pdfDownloading}>
                  {pdfDownloading ? <Loader2 className="animate-spin" /> : <Download />}
                  PDF
                </Button>
                <Button variant="outline" size="sm" onClick={startEdit}>
                  <Pencil />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 />
                  Delete
                </Button>
              </>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="min-h-[420px] text-sm leading-relaxed"
            />
          ) : (
            <div className="bg-muted/30 rounded-lg border p-4 text-sm leading-relaxed whitespace-pre-wrap">
              {letter.content}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete cover letter?"
        description="This permanently deletes this cover letter. This can't be undone."
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        onConfirm={handleDelete}
        isConfirming={isDeleting}
        destructive
      />
    </div>
  )
}
