// app/cover-letter/page.tsx
"use client"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { BorderBeam } from "@/components/ui/border-beam"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import {
  coverLetterService,
  type CoverLetter,
  type CoverLetterTone,
} from "@/services/cover-letter.service"
import { jobApplicationService, type JobApplication } from "@/services/job-application.service"
import { pdf } from "@react-pdf/renderer"
import { Copy, Download, ExternalLink, FileText, Pencil, Save, X } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { CoverLetterDocument } from "./_components/pdf-layout"

const TONES: { value: CoverLetterTone; label: string }[] = [
  { value: "PROFESSIONAL", label: "Professional" },
  { value: "CONVERSATIONAL", label: "Conversational" },
  { value: "ENTHUSIASTIC", label: "Enthusiastic" },
  { value: "CONCISE", label: "Concise" },
]

const SELECT_CLASS =
  "border-input bg-background text-foreground ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"

function resumeName(app: JobApplication | null): string {
  const name = app?.resumeVersion?.resumeData?.name
  return typeof name === "string" ? name : ""
}

export default function CoverLetterGenerator() {
  const [apps, setApps] = useState<JobApplication[]>([])
  const [appsLoading, setAppsLoading] = useState(true)
  const [appId, setAppId] = useState("")
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const [tone, setTone] = useState<CoverLetterTone>("PROFESSIONAL")
  const [customInstructions, setCustomInstructions] = useState("")

  const [letter, setLetter] = useState("")
  const [generated, setGenerated] = useState<CoverLetter | null>(null)
  const [editedLetter, setEditedLetter] = useState("")
  const [loading, setLoading] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [scoreData, setScoreData] = useState<{ overallScore: number } | null>(null)
  const [scoreLoading, setScoreLoading] = useState(false)
  const [pdfDownloading, setPdfDownloading] = useState(false)

  // Load applications and preselect the one passed via ?applicationId= (the
  // Application Tracker deep-links here), falling back to the most recent.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await jobApplicationService.listJobApplications()
        if (cancelled) return
        setApps(list)
        const preselect =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("applicationId")
            : null
        const initial = (preselect && list.find((a) => a.id === preselect)?.id) || list[0]?.id || ""
        setAppId(initial)
      } catch {
        if (!cancelled) toast.error("Failed to load job applications.")
      } finally {
        if (!cancelled) setAppsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Fetch the full application (with its resume version) so we can show the
  // read-only context and use the applicant's name in the PDF.
  useEffect(() => {
    if (!appId) {
      setSelectedApp(null)
      return
    }
    let cancelled = false
    setDetailLoading(true)
    void (async () => {
      try {
        const detail = await jobApplicationService.getJobApplication(appId)
        if (!cancelled) setSelectedApp(detail)
      } catch {
        if (!cancelled) toast.error("Failed to load application details.")
      } finally {
        if (!cancelled) setDetailLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [appId])

  const fetchScore = async (id: string) => {
    setScoreLoading(true)
    setScoreData(null)
    try {
      const result = await coverLetterService.scoreCoverLetterById(id)
      setScoreData({ overallScore: result.overallScore })
    } catch {
      setScoreData(null)
      toast.error("Could not load cover letter score")
    } finally {
      setScoreLoading(false)
    }
  }

  const generateLetter = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!appId) {
      toast.error("Select a job application to base the letter on.")
      return
    }
    setLoading(true)
    setGenerated(null)
    setScoreData(null)
    try {
      const record = await coverLetterService.generateForApplication(appId, {
        tone,
        customInstructions: customInstructions.trim() || undefined,
      })
      if (!record.content) throw new Error("No cover letter returned")
      setLetter(record.content)
      setGenerated(record)
      fetchScore(record.id)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to generate cover letter. Please try again."
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(letter)
    toast.success("Copied to clipboard!")
  }

  const handleEdit = () => {
    setEditedLetter(letter)
    setIsEditMode(true)
  }

  // Edits persist to the backend (the letter is already saved) so the stored
  // copy and its score stay in sync with what's on screen.
  const handleSave = async () => {
    if (!generated) return
    const nextLetter = editedLetter
    try {
      const updated = await coverLetterService.updateCoverLetter(generated.id, {
        content: nextLetter,
      })
      setLetter(updated.content)
      setGenerated(updated)
      setIsEditMode(false)
      toast.success("Cover letter saved!")
      fetchScore(updated.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save changes.")
    }
  }

  const handleCancel = () => {
    setIsEditMode(false)
    setEditedLetter("")
  }

  const applicantName = resumeName(selectedApp) || resumeName(null)
  const company = selectedApp?.companyName || generated?.jobApplication?.companyName || ""
  const jobTitle = selectedApp?.jobTitle || generated?.jobApplication?.jobTitle || ""

  const downloadCoverLetterPDF = async () => {
    if (!letter) return
    setPdfDownloading(true)
    try {
      const blob = await pdf(
        <CoverLetterDocument
          data={{ name: applicantName, company, jobTitle: jobTitle || undefined, body: letter }}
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
    } catch (e) {
      console.error("PDF generation failed:", e)
      toast.error("Failed to generate PDF")
    } finally {
      setPdfDownloading(false)
    }
  }

  const hasApps = apps.length > 0

  return (
    <>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-foreground mb-2 text-2xl font-bold">Smart Cover Letter Generator</h1>
          <p className="text-muted-foreground">
            Pick a job application — the letter is written from its description and your resume.
          </p>
          {generated?.id && (
            <Link
              href={`/cover-letter/${generated.id}`}
              className="text-primary mt-2 inline-flex items-center gap-1 text-sm font-medium hover:underline"
            >
              <ExternalLink className="size-3.5" />
              Saved to your library — open it
            </Link>
          )}
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/cover-letter/library">Saved cover letters</Link>
        </Button>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Inputs</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={generateLetter} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="application">Job application</Label>
                {appsLoading ? (
                  <div className="bg-muted/40 h-9 w-full animate-pulse rounded-md border" />
                ) : hasApps ? (
                  <select
                    id="application"
                    className={SELECT_CLASS}
                    value={appId}
                    onChange={(e) => setAppId(e.target.value)}
                    required
                  >
                    {apps.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.jobTitle} — {a.companyName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="bg-muted/40 rounded-md border border-dashed p-3 text-sm">
                    <p className="text-muted-foreground">
                      Cover letters are generated from a job application.
                    </p>
                    <Link
                      href="/application-tracker"
                      className="text-primary mt-1 inline-block font-medium hover:underline"
                    >
                      Add a job application →
                    </Link>
                  </div>
                )}
              </div>

              {hasApps && (
                <div className="bg-muted/30 space-y-2 rounded-lg border p-3 text-sm">
                  {detailLoading ? (
                    <p className="text-muted-foreground text-xs">Loading application…</p>
                  ) : selectedApp ? (
                    <>
                      <div className="flex items-center gap-2">
                        <FileText className="text-muted-foreground size-4 shrink-0" />
                        <span className="font-medium">
                          {selectedApp.jobTitle} · {selectedApp.companyName}
                        </span>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {selectedApp.resumeVersion
                          ? `Resume: v${selectedApp.resumeVersion.versionNumber}${
                              applicantName ? ` · ${applicantName}` : ""
                            }`
                          : "No resume version linked to this application."}
                      </p>
                      {selectedApp.jobDescription ? (
                        <p className="text-muted-foreground line-clamp-3 text-xs whitespace-pre-wrap">
                          {selectedApp.jobDescription}
                        </p>
                      ) : (
                        <p className="text-muted-foreground text-xs italic">
                          This application has no job description saved.
                        </p>
                      )}
                    </>
                  ) : null}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="tone">Tone</Label>
                <select
                  id="tone"
                  value={tone}
                  onChange={(e) => setTone(e.target.value as CoverLetterTone)}
                  className={SELECT_CLASS}
                >
                  {TONES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="customInstructions">
                  Extra instructions{" "}
                  <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                <textarea
                  id="customInstructions"
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  rows={3}
                  maxLength={800}
                  className="border-input bg-background text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-[84px] w-full rounded-md border px-3 py-2 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                  placeholder="e.g. Emphasize my leadership experience; keep it under 250 words"
                />
              </div>

              <Button type="submit" disabled={loading || !appId} className="w-full">
                {loading ? "Generating..." : "Generate Cover Letter"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Preview */}
        <div className="relative h-full perspective-[1000px]">
          <div
            className={cn(
              "relative h-full transition-transform duration-500 transform-3d",
              isEditMode ? "transform-[rotateY(180deg)]" : ""
            )}
          >
            {/* Preview Face */}
            <div className="absolute inset-0 backface-hidden">
              <Card className="relative flex h-full flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2">
                    <span>Generated Letter</span>
                    {letter && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex">
                            <AnimatedCircularProgressBar
                              value={scoreData?.overallScore ?? 0}
                              gaugePrimaryColor="green"
                              gaugeSecondaryColor="rgba(0, 0, 0, 0.1)"
                              className="size-8 shrink-0 [&>span]:text-[12px]"
                            />
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {scoreLoading
                            ? "Getting score…"
                            : scoreData != null
                              ? `Score: ${scoreData.overallScore}`
                              : "Score"}
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </CardTitle>

                  <ButtonGroup>
                    {letter && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleEdit}
                            aria-label="Edit letter"
                          >
                            <Pencil />
                            <span className="sr-only">Edit</span>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit the letter</TooltipContent>
                      </Tooltip>
                    )}
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={copyToClipboard}
                          aria-label="Copy to clipboard"
                          disabled={!letter}
                        >
                          <Copy />
                          <span className="sr-only">Copy to clipboard</span>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Copy to clipboard</TooltipContent>
                    </Tooltip>
                  </ButtonGroup>
                </CardHeader>
                <CardContent className="flex-1 space-y-4 overflow-y-auto">
                  {letter ? (
                    <div className="space-y-4">
                      <div
                        id="cover-letter-preview"
                        className="bg-muted/30 rounded-lg border p-4 text-sm leading-relaxed font-normal whitespace-pre-wrap"
                      >
                        {letter}
                      </div>
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm italic">
                      Pick a job application and click Generate to create your cover letter.
                    </p>
                  )}
                </CardContent>
                <CardFooter className="flex justify-end">
                  <Button
                    onClick={downloadCoverLetterPDF}
                    variant={letter ? "default" : "outline"}
                    disabled={!letter || pdfDownloading}
                  >
                    <Download />
                    {pdfDownloading ? "Generating…" : "Download"}
                  </Button>
                </CardFooter>
                <BorderBeam
                  duration={6}
                  size={400}
                  className="from-transparent via-red-500 to-transparent"
                  style={{ display: letter ? "block" : "none" }}
                />
                <BorderBeam
                  duration={6}
                  delay={3}
                  size={400}
                  className="from-transparent via-blue-500 to-transparent"
                  style={{ display: letter ? "block" : "none" }}
                />
              </Card>
            </div>

            {/* Edit Face */}
            <div className="absolute inset-0 transform-[rotateY(180deg)] backface-hidden">
              <Card className="flex h-full min-h-0 flex-col">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Edit Letter</CardTitle>
                  <ButtonGroup>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleCancel}
                          aria-label="Cancel"
                        >
                          <X />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Cancel</TooltipContent>
                    </Tooltip>
                  </ButtonGroup>
                </CardHeader>
                <CardContent className="flex min-h-0 flex-1 flex-col">
                  <Textarea
                    value={editedLetter}
                    onChange={(e) => setEditedLetter(e.target.value)}
                    className={cn(
                      "bg-muted/20 min-h-0 flex-1 resize-none text-sm leading-relaxed font-normal"
                    )}
                    placeholder="Edit your cover letter here..."
                  />
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                  <Button variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                  <Button onClick={handleSave} disabled={editedLetter === letter}>
                    <Save />
                    Save
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
