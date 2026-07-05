"use client"

import { Check, Lightbulb, Loader2, Sparkles, X } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { AnimatedCircularProgressBar } from "@/components/ui/animated-circular-progress-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ResumeVersionPicker } from "@/components/resume-version-picker"
import { Textarea } from "@/components/ui/textarea"
import { resumeReviewService, type ResumeReviewResult } from "@/services/resume-review.service"
import type { ResumeVersion } from "@/services/resume.service"

function toTitle(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function ResumeReviewPage() {
  const [version, setVersion] = useState<ResumeVersion | null>(null)
  const [jobDescription, setJobDescription] = useState("")
  const [result, setResult] = useState<ResumeReviewResult | null>(null)
  const [isReviewing, setIsReviewing] = useState(false)

  const canReview = Boolean(version) && jobDescription.trim().length > 0 && !isReviewing

  const handleReview = async () => {
    if (!version || !canReview) return
    setIsReviewing(true)
    try {
      const data = await resumeReviewService.reviewResume({
        resumeData: version.resumeData,
        jobDescription: jobDescription.trim(),
      })
      setResult(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to review resume.")
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Resume Review</h1>
        <p className="text-muted-foreground text-sm">
          Score a resume version against a job description and see what to improve.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inputs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ResumeVersionPicker onSelect={setVersion} />
          <div className="space-y-2">
            <Label htmlFor="jd">Job description</Label>
            <Textarea
              id="jd"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={7}
              placeholder="Paste the job description you're targeting…"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleReview} disabled={!canReview}>
              {isReviewing ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {isReviewing ? "Reviewing…" : "Review resume"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {result && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base">Match score</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <AnimatedCircularProgressBar
                value={result.overallScore}
                gaugePrimaryColor="var(--color-primary)"
                gaugeSecondaryColor="var(--color-muted)"
                className="size-32 [&>span]:text-2xl"
              />
              {result.breakdown && Object.keys(result.breakdown).length > 0 && (
                <div className="w-full space-y-2">
                  {Object.entries(result.breakdown).map(([key, val]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{toTitle(key)}</span>
                        <span className="tabular-nums">{Math.round(val)}</span>
                      </div>
                      <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                        <div
                          className="bg-primary h-full rounded-full"
                          style={{ width: `${Math.max(0, Math.min(100, val))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Keywords</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Matched ({result.matchedKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.matchedKeywords.length === 0 ? (
                      <span className="text-muted-foreground text-sm">None</span>
                    ) : (
                      result.matchedKeywords.map((k) => (
                        <span
                          key={k}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                        >
                          <Check className="size-3" />
                          {k}
                        </span>
                      ))
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                    Missing ({result.missingKeywords.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.missingKeywords.length === 0 ? (
                      <span className="text-muted-foreground text-sm">None</span>
                    ) : (
                      result.missingKeywords.map((k) => (
                        <span
                          key={k}
                          className="text-destructive inline-flex items-center gap-1 rounded-md bg-red-500/10 px-2 py-0.5 text-xs font-medium"
                        >
                          <X className="size-3" />
                          {k}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {result.suggestions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Suggestions</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {result.suggestions.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Lightbulb className="text-primary mt-0.5 size-4 shrink-0" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
