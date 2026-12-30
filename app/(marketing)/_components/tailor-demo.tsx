"use client"

import { RotateCcw } from "lucide-react"
import { useState } from "react"

import { SuggestionGroup } from "@/app/(app)/resume/versions/create/_components/suggestion-review"
import type { TailorSuggestion } from "@/app/(app)/resume/versions/create/_components/tailor-suggestions"

// Sample data. Each edit only rewords something the sample resume already says,
// which is the rule the real tailoring prompt follows.
const BULLETS: TailorSuggestion[] = [
  {
    id: "speed",
    path: ["experience", 0, "highlights"],
    kind: "replace",
    before: "Split the checkout bundle so it loads faster",
    after: "Sped up checkout by splitting its React bundle",
  },
  {
    id: "a11y",
    path: ["experience", 0, "highlights"],
    kind: "replace",
    before: "Fixed keyboard bugs in our shared components",
    after: "Made shared components work by keyboard",
  },
]

const BASE_SKILLS = ["React", "TypeScript", "CSS"]

const SKILLS: TailorSuggestion[] = [
  { id: "add-a11y", path: ["skills"], kind: "add", text: "Accessibility" },
  { id: "add-perf", path: ["skills"], kind: "add", text: "Web performance" },
  { id: "remove-jquery", path: ["skills"], kind: "remove", text: "jQuery" },
]

const TOTAL = BULLETS.length + SKILLS.length

type Decisions = Record<string, "kept" | "discarded">

export function TailorDemo() {
  const [decisions, setDecisions] = useState<Decisions>({})

  const decide = (decision: "kept" | "discarded") => (suggestion: TailorSuggestion) =>
    setDecisions((prev) => ({ ...prev, [suggestion.id]: decision }))
  const isPending = (suggestion: TailorSuggestion) => !decisions[suggestion.id]

  const bullets = BULLETS.flatMap((s) => {
    if (s.kind !== "replace" || isPending(s)) return []
    return [decisions[s.id] === "kept" ? s.after : s.before]
  })
  const skills = [
    ...BASE_SKILLS,
    ...SKILLS.flatMap((s) => {
      if (s.kind === "replace" || isPending(s)) return []
      // A kept addition and a discarded removal both leave the skill in place.
      return (s.kind === "add") === (decisions[s.id] === "kept") ? [s.text] : []
    }),
  ]
  const remaining = TOTAL - Object.keys(decisions).length

  return (
    <div className="bg-card text-card-foreground rounded-xl border p-4 shadow-xl sm:p-6">
      <div className="mb-5 border-b pb-4">
        <p className="text-lg font-semibold tracking-tight">Jane Miller</p>
        <p className="text-muted-foreground text-sm">
          Tailoring for Frontend Engineer at Northwind Labs
        </p>
      </div>

      <h3 className="mb-2 text-sm font-semibold">Experience</h3>
      <SuggestionGroup
        suggestions={BULLETS.filter(isPending)}
        onKeep={decide("kept")}
        onDiscard={decide("discarded")}
      />
      {bullets.length > 0 && (
        <ul className="mb-4 list-disc space-y-1 pl-5 text-sm">
          {bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      )}

      <h3 className="mt-5 mb-2 text-sm font-semibold">Skills</h3>
      <ul className="mb-3 flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <li
            key={skill}
            className="bg-secondary text-secondary-foreground rounded-md px-2 py-0.5 text-xs font-medium"
          >
            {skill}
          </li>
        ))}
      </ul>
      <SuggestionGroup
        suggestions={SKILLS.filter(isPending)}
        onKeep={decide("kept")}
        onDiscard={decide("discarded")}
      />

      <div className="text-muted-foreground mt-4 flex min-h-7 items-center justify-between gap-3 text-xs">
        <p aria-live="polite">
          {remaining === 0
            ? "All reviewed. This version is ready to save."
            : "Try it: keep or discard any line. Sample resume."}
        </p>
        {remaining < TOTAL && (
          <button
            type="button"
            onClick={() => setDecisions({})}
            className="hover:text-foreground flex shrink-0 items-center gap-1 py-1 hover:underline"
          >
            <RotateCcw className="size-3.5" />
            Start over
          </button>
        )}
      </div>
    </div>
  )
}
