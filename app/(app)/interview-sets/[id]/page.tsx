"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import { ArrowLeft, Check, ChevronDown, Copy, Trash2 } from "lucide-react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CATEGORY_ORDER,
  categoryLabel,
  DIFFICULTY_META,
  interviewService,
  type InterviewCategory,
  type InterviewQuestion,
  type InterviewSet,
} from "@/services/interview.service"

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-muted text-muted-foreground inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium">
      {children}
    </span>
  )
}

// A question keeps its position in the original array so "practiced" state
// (persisted to localStorage) stays stable across category grouping.
type IndexedQuestion = InterviewQuestion & { index: number }

export default function InterviewSetDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()

  const [set, setSet] = useState<InterviewSet | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [practiced, setPracticed] = useState<Set<number>>(new Set())

  const storageKey = id ? `interview-practiced:${id}` : ""

  useEffect(() => {
    if (!id) return
    setIsLoading(true)
    setNotFound(false)
    void (async () => {
      try {
        const data = await interviewService.getInterviewSet(id)
        setSet(data)
      } catch {
        setNotFound(true)
      } finally {
        setIsLoading(false)
      }
    })()
  }, [id])

  // Load/persist the client-only "practiced" toggles.
  useEffect(() => {
    if (!storageKey) return
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) setPracticed(new Set(JSON.parse(raw) as number[]))
    } catch {
      /* ignore malformed storage */
    }
  }, [storageKey])

  const togglePracticed = useCallback(
    (index: number) => {
      setPracticed((prev) => {
        const next = new Set(prev)
        if (next.has(index)) next.delete(index)
        else next.add(index)
        if (storageKey) {
          try {
            localStorage.setItem(storageKey, JSON.stringify([...next]))
          } catch {
            /* ignore quota errors */
          }
        }
        return next
      })
    },
    [storageKey]
  )

  const grouped = useMemo(() => {
    if (!set) return []
    const byCategory = new Map<InterviewCategory, IndexedQuestion[]>()
    set.questions.forEach((q, index) => {
      const list = byCategory.get(q.category) ?? []
      list.push({ ...q, index })
      byCategory.set(q.category, list)
    })
    return CATEGORY_ORDER.filter((c) => byCategory.has(c)).map((category) => ({
      category,
      questions: byCategory.get(category)!,
    }))
  }, [set])

  const handleCopy = (question: string) => {
    navigator.clipboard.writeText(question)
    toast.success("Question copied")
  }

  const handleDelete = async () => {
    if (!set) return
    setIsDeleting(true)
    try {
      await interviewService.deleteInterviewSet(set.id)
      toast.success("Interview set deleted")
      router.push(`/applications/${set.jobApplicationId}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete.")
      setIsDeleting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  if (notFound || !set) {
    return (
      <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
        <p className="font-medium">Interview set not found</p>
        <p className="text-muted-foreground text-sm">
          It may have been deleted, or the link is wrong.
        </p>
        <Button asChild variant="outline" className="mt-2">
          <Link href="/application-tracker">Back to applications</Link>
        </Button>
      </div>
    )
  }

  const app = set.jobApplication
  const practicedCount = practiced.size

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <Button variant="ghost" size="sm" className="-ml-2 h-8" asChild>
          <Link href={`/applications/${set.jobApplicationId}`}>
            <ArrowLeft />
            {app ? `${app.jobTitle} @ ${app.companyName}` : "Back to application"}
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">Interview prep</h1>
            <div className="flex flex-wrap items-center gap-2">
              <Chip>{DIFFICULTY_META[set.difficulty].label}</Chip>
              <Chip>
                {set.focusCategories.length}{" "}
                {set.focusCategories.length === 1 ? "category" : "categories"}
              </Chip>
              <Chip>{set.questions.length} questions</Chip>
              <span className="text-muted-foreground text-xs">
                Generated {relativeTime(set.createdAt)}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 />
            Delete
          </Button>
        </div>
        {set.focusTopics.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-muted-foreground text-xs">Focus:</span>
            {set.focusTopics.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        )}
        {practicedCount > 0 && (
          <p className="text-muted-foreground text-xs">
            {practicedCount} of {set.questions.length} marked practiced
          </p>
        )}
      </div>

      <div className="space-y-4">
        {grouped.map(({ category, questions }) => (
          <details
            key={category}
            open
            className="bg-card group rounded-xl border [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-2 p-4 select-none">
              <span className="font-medium">
                {categoryLabel(category)}
                <span className="text-muted-foreground ml-2 text-sm font-normal">
                  {questions.length}
                </span>
              </span>
              <ChevronDown className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-3 border-t p-4">
              {questions.map((q) => {
                const isPracticed = practiced.has(q.index)
                return (
                  <div
                    key={q.index}
                    className={
                      "rounded-lg border p-4 transition-colors " +
                      (isPracticed ? "border-primary/40 bg-primary/5" : "bg-background")
                    }
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <Chip>{categoryLabel(q.category)}</Chip>
                      <Chip>{DIFFICULTY_META[q.difficulty].label}</Chip>
                    </div>
                    <p className="text-base leading-snug font-semibold">{q.question}</p>
                    {q.expectedTopics.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {q.expectedTopics.map((t) => (
                          <span
                            key={t}
                            className="border-border text-muted-foreground inline-flex items-center rounded-md border px-1.5 py-0.5 text-xs"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {q.whyAsked && (
                      <p className="text-muted-foreground mt-3 text-sm italic">{q.whyAsked}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button
                        variant={isPracticed ? "default" : "outline"}
                        size="sm"
                        onClick={() => togglePracticed(q.index)}
                      >
                        <Check />
                        {isPracticed ? "Practiced" : "Mark practiced"}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleCopy(q.question)}>
                        <Copy />
                        Copy question
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </details>
        ))}
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete interview set?"
        description="This permanently deletes this set of questions. This can't be undone."
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        onConfirm={handleDelete}
        isConfirming={isDeleting}
        destructive
      />
    </div>
  )
}
