"use client"

import { pdf } from "@react-pdf/renderer"
import { formatDistanceToNow, parseISO } from "date-fns"
import { ArrowLeft, Download, Gauge, Loader2, PenLine, Save, Sparkles, Trash2 } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { CoverLetterDocument } from "@/app/(app)/cover-letter/_components/pdf-layout"
import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  coverLetterService,
  type CoverLetter,
  type CoverLetterTone,
} from "@/services/cover-letter.service"
import { jobApplicationService, type JobApplication } from "@/services/job-application.service"

const TONES: { value: CoverLetterTone; label: string }[] = [
  { value: "PROFESSIONAL", label: "Professional" },
  { value: "CONVERSATIONAL", label: "Conversational" },
  { value: "ENTHUSIASTIC", label: "Enthusiastic" },
  { value: "CONCISE", label: "Concise" },
]

const TONE_LABELS: Record<string, string> = Object.fromEntries(TONES.map((t) => [t.value, t.label]))

const INSTRUCTIONS_MAX = 800

type View = "choose" | "generate" | "editor"

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

function resumeName(app: JobApplication | null): string {
  const name = app?.resumeVersion?.resumeData?.name
  return typeof name === "string" ? name : ""
}

export function GenerateCoverLetterSheet({
  open,
  onOpenChange,
  jobApplicationId,
  onChanged,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  jobApplicationId: string
  onChanged?: () => void
}) {
  const [loading, setLoading] = useState(true)
  const [app, setApp] = useState<JobApplication | null>(null)
  const [letter, setLetter] = useState<CoverLetter | null>(null)
  const [content, setContent] = useState("")
  const [tone, setTone] = useState<CoverLetterTone>("PROFESSIONAL")
  const [customInstructions, setCustomInstructions] = useState("")
  const [view, setView] = useState<View>("choose")

  const [isPending, setIsPending] = useState(false) // AI generation
  const [isSaving, setIsSaving] = useState(false)
  const [scoreData, setScoreData] = useState<{ overallScore: number } | null>(null)
  const [scoreLoading, setScoreLoading] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [confirmRegen, setConfirmRegen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    if (!open || !jobApplicationId) return
    setLoading(true)
    setApp(null)
    setLetter(null)
    setContent("")
    setTone("PROFESSIONAL")
    setCustomInstructions("")
    setView("choose")
    setScoreData(null)
    setIsPending(false)
    setIsSaving(false)
    let cancelled = false
    void (async () => {
      try {
        const [letters, application] = await Promise.all([
          coverLetterService.listCoverLettersForApplication(jobApplicationId).catch(() => []),
          jobApplicationService.getJobApplication(jobApplicationId).catch(() => null),
        ])
        if (cancelled) return
        setApp(application)
        const existing = letters[0] ?? null
        if (existing) {
          setLetter(existing)
          setContent(existing.content)
          setTone(existing.tone)
          setCustomInstructions(existing.customInstructions ?? "")
          setView("editor")
        } else {
          setView("choose")
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, jobApplicationId])

  const dirty = letter ? content !== letter.content : content.trim().length > 0
  const applicantName = resumeName(app)
  const company = app?.companyName ?? letter?.jobApplication?.companyName ?? ""
  const jobTitle = app?.jobTitle ?? letter?.jobApplication?.jobTitle ?? ""
  const busy = isPending || isSaving

  const guardedOpenChange = (next: boolean) => {
    if (busy) return
    onOpenChange(next)
  }

  const runGenerate = async () => {
    setConfirmRegen(false)
    setIsPending(true)
    try {
      const next = await coverLetterService.generateForApplication(jobApplicationId, {
        tone,
        customInstructions: customInstructions.trim() || undefined,
      })
      setLetter(next)
      setContent(next.content)
      setScoreData(null)
      setView("editor")
      toast.success("Cover letter ready")
      onChanged?.()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate cover letter.")
    } finally {
      setIsPending(false)
    }
  }

  const handleSave = async () => {
    if (!dirty || isSaving) return
    setIsSaving(true)
    try {
      const next = letter
        ? await coverLetterService.updateCoverLetter(letter.id, { content })
        : await coverLetterService.generateForApplication(jobApplicationId, {
            content,
            tone,
          })
      setLetter(next)
      setContent(next.content)
      setScoreData(null)
      setView("editor")
      toast.success("Cover letter saved")
      onChanged?.()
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
      const result = await coverLetterService.scoreCoverLetterById(letter.id)
      setScoreData({ overallScore: result.overallScore })
    } catch {
      toast.error("Could not score this cover letter.")
    } finally {
      setScoreLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!content.trim()) return
    setPdfLoading(true)
    try {
      const blob = await pdf(
        <CoverLetterDocument
          data={{ name: applicantName, company, jobTitle: jobTitle || undefined, body: content }}
        />
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      const safeName = (applicantName || "Cover").replace(/\s+/g, "_")
      const safeCompany = (company || "Letter").replace(/\s+/g, "_")
      link.href = url
      link.download = `${safeName}_Cover_Letter_${safeCompany}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success("PDF downloaded")
    } catch {
      toast.error("Failed to generate PDF")
    } finally {
      setPdfLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!letter) return
    setIsDeleting(true)
    try {
      await coverLetterService.deleteCoverLetter(letter.id)
      toast.success("Cover letter deleted")
      onChanged?.()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
      setIsDeleting(false)
    }
  }

  const title =
    view === "editor"
      ? "Cover letter"
      : view === "generate"
        ? letter
          ? "Regenerate with AI"
          : "Generate with AI"
        : "New cover letter"

  return (
    <Sheet open={open} onOpenChange={guardedOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-3xl">
        <SheetHeader className="border-b">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {jobTitle
              ? `${jobTitle}${company ? ` · ${company}` : ""}`
              : "Cover letter for this role"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col overflow-y-auto p-4 md:p-5">
          {loading ? (
            <div className="text-muted-foreground flex items-center gap-2 py-8 text-sm">
              <Loader2 className="size-4 animate-spin" />
              Loading…
            </div>
          ) : view === "choose" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setView("generate")}
                className="hover:border-primary hover:bg-primary/5 flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors"
              >
                <Sparkles className="text-primary size-5" />
                <span className="font-medium">Generate with AI</span>
                <span className="text-muted-foreground text-sm">
                  Draft a tailored letter from the job description and your resume.
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setContent("")
                  setView("editor")
                }}
                className="hover:border-primary hover:bg-primary/5 flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-colors"
              >
                <PenLine className="text-primary size-5" />
                <span className="font-medium">Write it yourself</span>
                <span className="text-muted-foreground text-sm">
                  Start from a blank editor and write your own letter.
                </span>
              </button>
            </div>
          ) : view === "generate" ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Tone</Label>
                <div className="grid grid-cols-2 gap-2">
                  {TONES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setTone(t.value)}
                      aria-pressed={tone === t.value}
                      className={cn(
                        "rounded-md border px-3 py-2 text-sm transition-colors",
                        tone === t.value
                          ? "border-primary bg-primary/5 font-medium"
                          : "hover:bg-muted/50"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cl-instructions">
                    Extra instructions{" "}
                    <span className="text-muted-foreground font-normal">(optional)</span>
                  </Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {customInstructions.length}/{INSTRUCTIONS_MAX}
                  </span>
                </div>
                <Textarea
                  id="cl-instructions"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  maxLength={INSTRUCTIONS_MAX}
                  rows={3}
                  placeholder="e.g. Emphasize my leadership experience; keep it under 250 words"
                />
              </div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {letter ? (
                  <>
                    <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
                      {TONE_LABELS[letter.tone] ?? letter.tone}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {dirty ? "Unsaved changes" : `Updated ${relativeTime(letter.updatedAt)}`}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground text-xs">Draft — not saved yet</span>
                )}
                {(scoreData || scoreLoading) && (
                  <span className="ml-auto inline-flex items-center gap-1.5">
                    {scoreLoading ? (
                      <Loader2 className="text-muted-foreground size-4 animate-spin" />
                    ) : (
                      <AnimatedCircularProgressBar
                        value={scoreData?.overallScore ?? 0}
                        gaugePrimaryColor="var(--color-primary)"
                        gaugeSecondaryColor="var(--color-muted)"
                        className="size-9 [&>span]:text-[11px]"
                      />
                    )}
                    <span className="text-muted-foreground text-xs">Score</span>
                  </span>
                )}
              </div>
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write your cover letter here…"
                className="min-h-[340px] flex-1 resize-none text-sm leading-relaxed"
              />
            </div>
          )}
        </div>

        <SheetFooter className="border-t">
          {view === "generate" ? (
            <>
              {isPending && (
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Loader2 className="size-4 animate-spin" />
                  Drafting your letter — usually 10–20 seconds…
                </p>
              )}
              <div className="flex justify-end gap-2">
                {!isPending && (
                  <Button variant="ghost" onClick={() => setView(letter ? "editor" : "choose")}>
                    <ArrowLeft />
                    Back
                  </Button>
                )}
                <Button
                  onClick={() => (letter ? setConfirmRegen(true) : runGenerate())}
                  disabled={isPending}
                >
                  {isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
                  {isPending ? "Generating…" : letter ? "Regenerate" : "Generate"}
                </Button>
              </div>
            </>
          ) : view === "editor" ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {letter && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteOpen(true)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setView("generate")}>
                  <Sparkles />
                  {letter ? "Regenerate" : "Use AI"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleScore}
                  disabled={!letter || dirty || scoreLoading}
                  title={dirty ? "Save first to score" : undefined}
                >
                  {scoreLoading ? <Loader2 className="animate-spin" /> : <Gauge />}
                  Score
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  disabled={!content.trim() || pdfLoading}
                >
                  {pdfLoading ? <Loader2 className="animate-spin" /> : <Download />}
                  Download
                </Button>
                <Button size="sm" onClick={handleSave} disabled={!dirty || isSaving}>
                  {isSaving ? <Loader2 className="animate-spin" /> : <Save />}
                  Save
                </Button>
              </div>
            </div>
          ) : null}
        </SheetFooter>
      </SheetContent>

      <ConfirmDialog
        open={confirmRegen}
        onOpenChange={setConfirmRegen}
        title="Replace this cover letter?"
        description="Regenerating overwrites the current cover letter for this role, including any edits you've made on it."
        confirmLabel="Regenerate"
        onConfirm={runGenerate}
        destructive
      />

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
    </Sheet>
  )
}
