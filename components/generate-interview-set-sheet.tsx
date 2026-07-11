"use client"

import { Check, Loader2, Sparkles, X } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  DEFAULT_CATEGORIES,
  DEFAULT_COUNT,
  DIFFICULTY_META,
  DIFFICULTY_ORDER,
  interviewService,
  MAX_COUNT,
  MAX_FOCUS_TOPICS,
  MAX_TOPIC_LENGTH,
  MIN_COUNT,
  type InterviewCategory,
  type InterviewDifficulty,
  type InterviewSet,
} from "@/services/interview.service"

export function GenerateInterviewSetSheet({
  open,
  onOpenChange,
  jobApplicationId,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  jobApplicationId: string
  onCreated: (set: InterviewSet) => void
}) {
  const [categories, setCategories] = useState<InterviewCategory[]>(DEFAULT_CATEGORIES)
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>("MID")
  const [topics, setTopics] = useState<string[]>([])
  const [topicDraft, setTopicDraft] = useState("")
  const [count, setCount] = useState(DEFAULT_COUNT)
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    if (!open) return
    setCategories(DEFAULT_CATEGORIES)
    setDifficulty("MID")
    setTopics([])
    setTopicDraft("")
    setCount(DEFAULT_COUNT)
    setIsPending(false)
  }, [open])

  const toggleCategory = (category: InterviewCategory) => {
    setCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    )
  }

  const addTopic = () => {
    const value = topicDraft.trim().slice(0, MAX_TOPIC_LENGTH)
    if (!value) return
    if (topics.length >= MAX_FOCUS_TOPICS) return
    if (topics.some((t) => t.toLowerCase() === value.toLowerCase())) {
      setTopicDraft("")
      return
    }
    setTopics((prev) => [...prev, value])
    setTopicDraft("")
  }

  const removeTopic = (topic: string) => setTopics((prev) => prev.filter((t) => t !== topic))

  const handleTopicKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault()
      addTopic()
    } else if (e.key === "Backspace" && !topicDraft && topics.length) {
      setTopics((prev) => prev.slice(0, -1))
    }
  }

  const canGenerate =
    categories.length > 0 && count >= MIN_COUNT && count <= MAX_COUNT && !isPending

  const handleGenerate = async () => {
    if (!canGenerate) return
    setIsPending(true)
    try {
      const set = await interviewService.generateForApplication(jobApplicationId, {
        focusCategories: categories,
        difficulty,
        count,
        ...(topics.length ? { focusTopics: topics } : {}),
      })
      toast.success("Interview set ready")
      onCreated(set)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate interview set.")
      setIsPending(false)
    }
  }

  return (
    <Sheet
      open={open}
      // Block closing (Escape / overlay / X) while a generation is in flight.
      onOpenChange={(next) => {
        if (isPending) return
        onOpenChange(next)
      }}
    >
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle>Generate interview set</SheetTitle>
          <SheetDescription>
            Questions are drawn from this application&apos;s job description and your resume.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-5">
          {/* Focus categories */}
          <div className="space-y-2">
            <Label>Focus areas</Label>
            <div className="grid gap-2">
              {CATEGORY_ORDER.map((category) => {
                const selected = categories.includes(category)
                const meta = CATEGORY_META[category]
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => toggleCategory(category)}
                    aria-pressed={selected}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors",
                      selected ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
                        selected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-input"
                      )}
                    >
                      {selected && <Check className="size-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{meta.label}</span>
                      <span className="text-muted-foreground block text-xs">
                        {meta.description}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
            {categories.length === 0 && (
              <p className="text-destructive text-xs">Pick at least one focus area.</p>
            )}
          </div>

          {/* Difficulty */}
          <div className="space-y-2">
            <Label>Difficulty</Label>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTY_ORDER.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  aria-pressed={difficulty === d}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm transition-colors",
                    difficulty === d
                      ? "border-primary bg-primary/5 font-medium"
                      : "hover:bg-muted/50"
                  )}
                >
                  {DIFFICULTY_META[d].label}
                </button>
              ))}
            </div>
          </div>

          {/* Focus topics */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="topic-input">
                Focus topics <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <span className="text-muted-foreground text-xs tabular-nums">
                {topics.length}/{MAX_FOCUS_TOPICS}
              </span>
            </div>
            <div className="border-input flex flex-wrap gap-1.5 rounded-md border p-2">
              {topics.map((t) => (
                <span
                  key={t}
                  className="bg-muted inline-flex items-center gap-1 rounded-full py-0.5 pr-1 pl-2 text-xs"
                >
                  {t}
                  <button
                    type="button"
                    onClick={() => removeTopic(t)}
                    aria-label={`Remove ${t}`}
                    className="hover:bg-background/80 rounded-full p-0.5"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                id="topic-input"
                value={topicDraft}
                onChange={(e) => setTopicDraft(e.target.value.slice(0, MAX_TOPIC_LENGTH))}
                onKeyDown={handleTopicKeyDown}
                onBlur={addTopic}
                disabled={topics.length >= MAX_FOCUS_TOPICS}
                placeholder={topics.length >= MAX_FOCUS_TOPICS ? "Max reached" : "e.g. GraphQL"}
                className="placeholder:text-muted-foreground min-w-[120px] flex-1 bg-transparent text-sm outline-none disabled:opacity-50"
              />
            </div>
            <p className="text-muted-foreground text-xs">
              Press Enter to add. Steers questions toward specific skills.
            </p>
          </div>

          {/* Count */}
          <div className="space-y-2">
            <Label htmlFor="count-input">Number of questions</Label>
            <Input
              id="count-input"
              type="number"
              min={MIN_COUNT}
              max={MAX_COUNT}
              value={count}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10)
                if (Number.isNaN(n)) return setCount(MIN_COUNT)
                setCount(Math.min(MAX_COUNT, Math.max(MIN_COUNT, n)))
              }}
              className="w-24"
            />
            <p className="text-muted-foreground text-xs">
              Between {MIN_COUNT} and {MAX_COUNT}.
            </p>
          </div>
        </div>

        <SheetFooter className="border-t">
          {isPending && (
            <p className="text-muted-foreground flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" />
              Drafting your questions — usually 10–20 seconds…
            </p>
          )}
          <Button onClick={handleGenerate} disabled={!canGenerate}>
            {isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {isPending ? "Generating…" : "Generate"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
