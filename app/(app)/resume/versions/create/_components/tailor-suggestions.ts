// Turns an AI-tailored resume into per-change suggestions the user can keep or
// discard inline (GitHub-diff style). Phase 1 covers Summary (whole rewrite) and
// Skills (per-item add/remove for flat skill lists). Everything is defensive so
// odd shapes degrade to "no suggestion" instead of throwing.

type AnyData = Record<string, unknown>

export interface AddRemoveSuggestion {
  id: string
  // The resumeData key this change belongs to (e.g. "skills").
  sectionId: string
  kind: "add" | "remove"
  text: string
}

export interface ReplaceSuggestion {
  id: string
  sectionId: string
  kind: "replace"
  before: string
  after: string
}

export type TailorSuggestion = AddRemoveSuggestion | ReplaceSuggestion

const SUMMARY_KEYS = ["summary", "overview", "objective", "profile", "about"]
const SKILL_KEYS = ["skills", "skill", "technologies", "tech"]

function norm(value: string): string {
  return value.trim().toLowerCase()
}

function findKey(data: AnyData, keys: string[]): string | null {
  const lookup = new Map(Object.keys(data).map((key) => [key.toLowerCase(), key]))
  for (const key of keys) {
    const actual = lookup.get(key)
    if (actual) return actual
  }
  return null
}

// Skills we can diff per item: a string array or a delimited string. Grouped
// skills (array of objects) aren't handled in Phase 1.
function isFlatSkills(value: unknown): boolean {
  if (Array.isArray(value)) return value.every((item) => typeof item !== "object" || item === null)
  return typeof value === "string"
}

function asList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (typeof value === "string") {
    return value
      .split(/[\n,;]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

export function buildTailorSuggestions(base: AnyData, revised: AnyData): TailorSuggestion[] {
  const out: TailorSuggestion[] = []
  let counter = 0
  const nextId = (prefix: string) => `${prefix}-${counter++}`

  // Summary — one whole-rewrite suggestion.
  const summaryKey = findKey(base, SUMMARY_KEYS) ?? findKey(revised, SUMMARY_KEYS)
  if (summaryKey) {
    const before = typeof base[summaryKey] === "string" ? (base[summaryKey] as string).trim() : ""
    const after =
      typeof revised[summaryKey] === "string" ? (revised[summaryKey] as string).trim() : ""
    if (after && after !== before) {
      out.push({ id: nextId("summary"), sectionId: summaryKey, kind: "replace", before, after })
    }
  }

  // Skills — per-item add/remove (flat lists only).
  const skillsKey = findKey(base, SKILL_KEYS) ?? findKey(revised, SKILL_KEYS)
  if (skillsKey && isFlatSkills(base[skillsKey]) && isFlatSkills(revised[skillsKey])) {
    const before = asList(base[skillsKey])
    const after = asList(revised[skillsKey])
    const beforeSet = new Set(before.map(norm))
    const afterSet = new Set(after.map(norm))

    for (const item of after) {
      if (!beforeSet.has(norm(item))) {
        out.push({ id: nextId("skill-add"), sectionId: skillsKey, kind: "add", text: item })
      }
    }
    for (const item of before) {
      if (!afterSet.has(norm(item))) {
        out.push({ id: nextId("skill-remove"), sectionId: skillsKey, kind: "remove", text: item })
      }
    }
  }

  return out
}

// Returns a new resumeData with the suggestion applied. Preserves the section's
// storage shape (array stays array, delimited string stays string).
export function applyTailorSuggestion(data: AnyData, suggestion: TailorSuggestion): AnyData {
  const next: AnyData = structuredClone(data)

  if (suggestion.kind === "replace") {
    next[suggestion.sectionId] = suggestion.after
    return next
  }

  const current = next[suggestion.sectionId]

  if (Array.isArray(current)) {
    if (suggestion.kind === "add") {
      next[suggestion.sectionId] = [...current.map(String), suggestion.text]
    } else {
      next[suggestion.sectionId] = current
        .map(String)
        .filter((item) => norm(item) !== norm(suggestion.text))
    }
  } else if (typeof current === "string") {
    const list = asList(current)
    const updated =
      suggestion.kind === "add"
        ? [...list, suggestion.text]
        : list.filter((item) => norm(item) !== norm(suggestion.text))
    next[suggestion.sectionId] = updated.join("\n")
  } else if (current == null && suggestion.kind === "add") {
    next[suggestion.sectionId] = [suggestion.text]
  }

  return next
}
