"use client"

import { ChevronDown, Loader2, MessagesSquare, Sparkles } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { ResumeVersionPicker } from "@/components/resume-version-picker"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { interviewService, type InterviewQuestion } from "@/services/interview.service"
import type { ResumeVersion } from "@/services/resume.service"

export default function InterviewPrepPage() {
  const [version, setVersion] = useState<ResumeVersion | null>(null)
  const [jobDescription, setJobDescription] = useState("")
  const [questions, setQuestions] = useState<InterviewQuestion[] | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [openKey, setOpenKey] = useState<string | null>(null)

  const grouped = useMemo(() => {
    if (!questions) return []
    const map = new Map<string, InterviewQuestion[]>()
    for (const q of questions) {
      const list = map.get(q.category) ?? []
      list.push(q)
      map.set(q.category, list)
    }
    return Array.from(map, ([category, items]) => ({ category, items }))
  }, [questions])

  const handleGenerate = async () => {
    if (!version || isGenerating) return
    setIsGenerating(true)
    setOpenKey(null)
    try {
      const data = await interviewService.generateInterviewQuestions({
        resumeData: version.resumeData,
        jobDescription: jobDescription.trim() || undefined,
      })
      setQuestions(data)
      if (data.length === 0) toast.message("No questions were generated. Try again.")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate questions.")
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Interview Prep</h1>
        <p className="text-muted-foreground text-sm">
          Generate likely interview questions and talking points from your resume.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inputs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ResumeVersionPicker onSelect={setVersion} />
          <div className="space-y-2">
            <Label htmlFor="jd">Job description (optional)</Label>
            <Textarea
              id="jd"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={5}
              placeholder="Paste a job description to tailor the questions…"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleGenerate} disabled={!version || isGenerating}>
              {isGenerating ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {isGenerating
                ? "Generating…"
                : questions
                  ? "Regenerate questions"
                  : "Generate questions"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {questions && questions.length === 0 && (
        <div className="bg-card flex flex-col items-center gap-2 rounded-xl border border-dashed py-12 text-center">
          <MessagesSquare className="text-muted-foreground size-6" />
          <p className="text-muted-foreground text-sm">No questions yet — try generating again.</p>
        </div>
      )}

      {grouped.map(({ category, items }) => (
        <div key={category} className="space-y-2">
          <h2 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
            {category}
          </h2>
          <div className="space-y-2">
            {items.map((q, i) => {
              const key = `${category}-${i}`
              const isOpen = openKey === key
              return (
                <Card key={key} className="overflow-hidden py-0">
                  <button
                    type="button"
                    onClick={() => setOpenKey(isOpen ? null : key)}
                    className="hover:bg-muted/50 flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <span className="text-sm font-medium">{q.question}</span>
                    <ChevronDown
                      className={cn(
                        "text-muted-foreground size-4 shrink-0 transition-transform",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && q.talkingPoints.length > 0 && (
                    <div className="border-t px-4 py-3">
                      <ul className="space-y-1.5">
                        {q.talkingPoints.map((point, pi) => (
                          <li key={pi} className="text-muted-foreground flex gap-2 text-sm">
                            <span className="bg-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
