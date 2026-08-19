"use client"

import { CheckCircle2, Lightbulb, Loader2, RefreshCw, Sparkles, XCircle } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  jobApplicationService,
  type JobApplication,
  type ResumeMatchResult,
} from "@/services/job-application.service"

const BREAKDOWN_LABELS: { key: keyof ResumeMatchResult["breakdown"]; label: string }[] = [
  { key: "skillsMatch", label: "Skills" },
  { key: "experienceMatch", label: "Experience" },
  { key: "keywordMatch", label: "Keywords" },
]

// Analyzes how well a resume matches the application's job description, then
// offers to tailor it. Result is ephemeral — re-computed each time the sheet
// opens. By default it scores the application's attached version; pass
// `resumeData` to score live, unsaved editor content instead, or
// `resumeVersionId` to score a specific version. Pass `initialResult` to show
// an already-computed analysis instead of running a fresh one on open.
export function ResumeMatchSheet({
  open,
  onOpenChange,
  application,
  resumeVersionId,
  resumeData,
  initialResult,
  onTailor,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  application: JobApplication | null
  resumeVersionId?: string | null
  resumeData?: Record<string, unknown> | null
  initialResult?: ResumeMatchResult | null
  onTailor: () => void
}) {
  const [result, setResult] = useState<ResumeMatchResult | null>(initialResult ?? null)
  const [isPending, setIsPending] = useState(false)

  const analyze = useCallback(async () => {
    if (!application) return
    setIsPending(true)
    try {
      const res = await jobApplicationService.analyzeResumeMatch(
        application.id,
        resumeVersionId ?? application.resumeVersionId,
        resumeData
      )
      setResult(res)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not analyze the match.")
    } finally {
      setIsPending(false)
    }
  }, [application, resumeVersionId, resumeData])

  // Show a supplied result if the caller already analyzed; otherwise run a fresh
  // analysis whenever the sheet opens for an application.
  useEffect(() => {
    if (!open || !application) return
    if (initialResult) {
      setResult(initialResult)
      return
    }
    setResult(null)
    analyze()
  }, [open, application, analyze, initialResult])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
        <SheetHeader className="border-b">
          <SheetTitle>Resume match</SheetTitle>
          <SheetDescription>
            How well your resume fits{" "}
            {application ? `${application.jobTitle} @ ${application.companyName}` : "this role"}.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6">
          {isPending && !result ? (
            <div className="text-muted-foreground flex flex-col items-center gap-3 py-16 text-center">
              <Loader2 className="size-6 animate-spin" />
              <p className="text-sm">Analyzing the match — usually 5–15 seconds…</p>
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* Score + breakdown */}
              <div className="flex items-center gap-5">
                <AnimatedCircularProgressBar
                  value={result.overallScore}
                  gaugePrimaryColor="var(--color-primary)"
                  gaugeSecondaryColor="var(--color-muted)"
                  className="size-24 text-xl"
                />
                <div className="flex-1 space-y-2">
                  {BREAKDOWN_LABELS.map(({ key, label }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{label}</span>
                        <span className="font-medium tabular-nums">{result.breakdown[key]}</span>
                      </div>
                      <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                        <div
                          className="bg-primary h-full rounded-full transition-all"
                          style={{ width: `${result.breakdown[key]}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Matched keywords */}
              {result.matchedKeywords.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <CheckCircle2 className="size-4 text-green-600 dark:text-green-500" />
                    Matched keywords
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.matchedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950 dark:text-green-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing keywords */}
              {result.missingKeywords.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <XCircle className="size-4 text-red-600 dark:text-red-500" />
                    Missing keywords
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.missingKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700 dark:bg-red-950 dark:text-red-300"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Suggestions */}
              {result.suggestions.length > 0 && (
                <div className="space-y-2">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <Lightbulb className="size-4 text-amber-500" />
                    Suggestions
                  </p>
                  <ul className="space-y-2">
                    {result.suggestions.map((s, i) => (
                      <li
                        key={i}
                        className="text-muted-foreground bg-muted/40 rounded-md border p-3 text-sm"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="text-muted-foreground flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm">Couldn&apos;t analyze the match.</p>
              <Button variant="outline" size="sm" onClick={analyze}>
                <RefreshCw />
                Try again
              </Button>
            </div>
          )}
        </div>

        <SheetFooter className="flex-row justify-between border-t">
          <Button variant="outline" size="sm" onClick={analyze} disabled={isPending}>
            {isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
            Re-analyze
          </Button>
          <Button size="sm" onClick={onTailor}>
            <Sparkles />
            Tailor resume
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
