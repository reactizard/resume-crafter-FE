"use client"

import { Check, Sparkles, X } from "lucide-react"

import { cn } from "@/lib/utils"
import type { TailorSuggestion } from "./tailor-suggestions"

// Small check / ✕ accept-reject controls, GitHub-suggestion style.
function Actions({
  onKeep,
  onDiscard,
  className,
}: {
  onKeep: () => void
  onDiscard: () => void
  className?: string
}) {
  return (
    <div className={cn("flex shrink-0 items-center gap-0.5", className)}>
      <button
        type="button"
        aria-label="Keep suggestion"
        title="Keep"
        onClick={onKeep}
        className="text-muted-foreground flex size-7 items-center justify-center rounded-md transition-colors hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400"
      >
        <Check className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Discard suggestion"
        title="Discard"
        onClick={onDiscard}
        className="text-muted-foreground flex size-7 items-center justify-center rounded-md transition-colors hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
      >
        <X className="size-4" />
      </button>
    </div>
  )
}

// A single diff line: colored left accent + tint + +/− gutter marker.
function DiffLine({
  sign,
  children,
  tone,
  strike,
}: {
  sign: "+" | "−"
  children: React.ReactNode
  tone: "add" | "remove"
  strike?: boolean
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-2 rounded-sm border-l-2 px-2 py-1 text-sm",
        tone === "add"
          ? "border-emerald-500 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300"
          : "border-red-500 bg-red-500/5 text-red-700 dark:text-red-300"
      )}
    >
      <span className="shrink-0 font-mono text-xs leading-5 opacity-70">{sign}</span>
      <span className={cn("min-w-0 flex-1 break-words", strike && "line-through")}>{children}</span>
    </div>
  )
}

function SuggestionItem({
  suggestion,
  onKeep,
  onDiscard,
}: {
  suggestion: TailorSuggestion
  onKeep: () => void
  onDiscard: () => void
}) {
  // Summary rewrite: old (−) stacked over new (+), actions in a footer.
  if (suggestion.kind === "replace") {
    return (
      <div className="bg-card space-y-1.5 rounded-md border p-2">
        <DiffLine sign="−" tone="remove" strike>
          {suggestion.before}
        </DiffLine>
        <DiffLine sign="+" tone="add">
          {suggestion.after}
        </DiffLine>
        <div className="flex justify-end pt-0.5">
          <Actions onKeep={onKeep} onDiscard={onDiscard} />
        </div>
      </div>
    )
  }

  // Skill add / remove: one diff line with inline actions.
  const isAdd = suggestion.kind === "add"
  return (
    <div className="flex items-center gap-1">
      <div className="min-w-0 flex-1">
        <DiffLine sign={isAdd ? "+" : "−"} tone={isAdd ? "add" : "remove"} strike={!isAdd}>
          {suggestion.text}
        </DiffLine>
      </div>
      <Actions onKeep={onKeep} onDiscard={onDiscard} />
    </div>
  )
}

// A boxed group of suggestions for one field, with keep-all / discard-all.
export function SuggestionGroup({
  suggestions,
  onKeep,
  onDiscard,
}: {
  suggestions: TailorSuggestion[]
  onKeep: (suggestion: TailorSuggestion) => void
  onDiscard: (suggestion: TailorSuggestion) => void
}) {
  if (suggestions.length === 0) return null

  return (
    <div className="mb-3 overflow-hidden rounded-lg border">
      <div className="bg-muted/30 flex items-center justify-between gap-2 border-b px-3 py-2">
        <p className="flex items-center gap-1.5 text-xs font-medium">
          <Sparkles className="text-primary size-3.5" />
          AI suggestions
          <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-[11px] font-semibold tabular-nums">
            {suggestions.length}
          </span>
        </p>
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => suggestions.forEach(onKeep)}
            className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Keep all
          </button>
          <button
            type="button"
            onClick={() => suggestions.forEach(onDiscard)}
            className="text-muted-foreground hover:text-foreground hover:underline"
          >
            Discard all
          </button>
        </div>
      </div>
      <div className="space-y-1.5 p-2">
        {suggestions.map((suggestion) => (
          <SuggestionItem
            key={suggestion.id}
            suggestion={suggestion}
            onKeep={() => onKeep(suggestion)}
            onDiscard={() => onDiscard(suggestion)}
          />
        ))}
      </div>
    </div>
  )
}
