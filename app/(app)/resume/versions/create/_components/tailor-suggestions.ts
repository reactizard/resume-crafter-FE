// Turns an AI-tailored resume into per-change suggestions the user can keep or
// discard inline (GitHub-diff style). Covers:
//  - Summary: one whole-rewrite suggestion.
//  - Skills: per-item add/remove (flat skill lists).
//  - Experience / Projects (any object array with a bullet list): per-bullet
//    add / remove / reword, matched entry-by-entry.
// Every suggestion carries a `path` into resumeData so it can be applied
// precisely. Everything is defensive so odd shapes degrade to "no suggestion".

type AnyData = Record<string, unknown>
type Path = (string | number)[]

export interface AddRemoveSuggestion {
  id: string
  // Path to the array this item belongs to (e.g. ["skills"] or
  // ["experience", 2, "highlights"]).
  path: Path
  kind: "add" | "remove"
  text: string
}

export interface ReplaceSuggestion {
  id: string
  // Path to the scalar field (summary) or the array (a reworded bullet).
  path: Path
  kind: "replace"
  before: string
  after: string
}

export type TailorSuggestion = AddRemoveSuggestion | ReplaceSuggestion

const SUMMARY_KEYS = ["summary", "overview", "objective", "profile", "about"]
const SKILL_KEYS = ["skills", "skill", "technologies", "tech"]
const HIGHLIGHT_RE = /highlight|bullet|point|responsibilit|achievement/i
// Pairing thresholds (Jaccard over word tokens).
const ENTRY_MATCH_THRESHOLD = 0.4
const BULLET_MATCH_THRESHOLD = 0.35

function norm(value: string): string {
  return value.trim().toLowerCase()
}

function isObject(value: unknown): value is AnyData {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function findKey(data: AnyData, keys: string[]): string | null {
  const lookup = new Map(Object.keys(data).map((key) => [key.toLowerCase(), key]))
  for (const key of keys) {
    const actual = lookup.get(key)
    if (actual) return actual
  }
  return null
}

function readString(entry: AnyData, keys: string[]): string {
  const lookup = new Map(Object.keys(entry).map((key) => [key.toLowerCase(), key]))
  for (const key of keys) {
    const actual = lookup.get(key)
    if (actual && typeof entry[actual] === "string") {
      const text = (entry[actual] as string).trim()
      if (text) return text
    }
  }
  return ""
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (typeof value === "string") {
    return value
      .split(/[\n;]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

// Flat skills we can diff per item: a string array or a delimited string.
function isFlatSkills(value: unknown): boolean {
  if (Array.isArray(value)) return value.every((item) => typeof item !== "object" || item === null)
  return typeof value === "string"
}

function tokens(value: string): string[] {
  return norm(value)
    .split(/\W+/)
    .filter((word) => word.length > 2)
}

// Jaccard similarity over word tokens — cheap and good enough to pair reworded
// lines / renamed entries.
function similarity(a: string, b: string): number {
  const ta = new Set(tokens(a))
  const tb = new Set(tokens(b))
  if (ta.size === 0 || tb.size === 0) return 0
  let inter = 0
  for (const t of ta) if (tb.has(t)) inter++
  const union = new Set([...ta, ...tb]).size
  return union === 0 ? 0 : inter / union
}

function getAtPath(root: AnyData, path: Path): unknown {
  let cursor: unknown = root
  for (const segment of path) {
    if (cursor == null || typeof cursor !== "object") return undefined
    cursor = (cursor as Record<string | number, unknown>)[segment]
  }
  return cursor
}

function setAtPath(root: AnyData, path: Path, value: unknown): void {
  let cursor: Record<string | number, unknown> = root
  for (let i = 0; i < path.length - 1; i++) {
    cursor = cursor[path[i]] as Record<string | number, unknown>
  }
  cursor[path[path.length - 1]] = value
}

function entryLabel(entry: unknown): string {
  if (!isObject(entry)) return typeof entry === "string" ? entry : ""
  const role = readString(entry, ["role", "title", "position", "jobtitle"])
  const org = readString(entry, ["company", "organization", "employer"])
  const name = readString(entry, ["name", "project", "projectname"])
  const degree = readString(entry, ["degree", "qualification"])
  const school = readString(entry, ["school", "institution", "university"])
  if (role && org) return `${role} ${org}`
  if (role) return role
  if (name) return name
  if (degree || school) return `${degree} ${school}`.trim()
  for (const value of Object.values(entry)) {
    if (typeof value === "string" && value.trim()) return value.trim()
  }
  return ""
}

// The bullet-list field within an entry: prefer a highlight/bullet-named array,
// else the first array-of-strings field.
function findHighlightsKey(entry: AnyData): string | null {
  const keys = Object.keys(entry)
  for (const key of keys) {
    if (HIGHLIGHT_RE.test(key) && Array.isArray(entry[key])) return key
  }
  for (const key of keys) {
    const value = entry[key]
    if (Array.isArray(value) && value.every((item) => typeof item !== "object")) return key
  }
  return null
}

// Pair each base entry to its revised counterpart: exact label, then best
// similarity above threshold. Unmatched entries are left alone.
function matchEntries(
  base: unknown[],
  revised: unknown[]
): { baseIndex: number; baseEntry: AnyData; revisedEntry: AnyData }[] {
  const revisedLabels = revised.map(entryLabel)
  const usedRevised = new Set<number>()
  const pairs: { baseIndex: number; baseEntry: AnyData; revisedEntry: AnyData }[] = []

  base.forEach((baseEntry, baseIndex) => {
    if (!isObject(baseEntry)) return
    const label = entryLabel(baseEntry)
    if (!label) return

    let matchIndex = -1
    // Exact label match first.
    for (let j = 0; j < revised.length; j++) {
      if (usedRevised.has(j) || !isObject(revised[j])) continue
      if (revisedLabels[j] && norm(revisedLabels[j]) === norm(label)) {
        matchIndex = j
        break
      }
    }
    // Otherwise best similarity above threshold.
    if (matchIndex < 0) {
      let best = 0
      for (let j = 0; j < revised.length; j++) {
        if (usedRevised.has(j) || !isObject(revised[j])) continue
        const score = similarity(label, revisedLabels[j])
        if (score > best) {
          best = score
          matchIndex = j
        }
      }
      if (best < ENTRY_MATCH_THRESHOLD) matchIndex = -1
    }

    if (matchIndex >= 0) {
      usedRevised.add(matchIndex)
      pairs.push({ baseIndex, baseEntry, revisedEntry: revised[matchIndex] as AnyData })
    }
  })

  return pairs
}

function diffBullets(
  path: Path,
  before: string[],
  after: string[],
  nextId: (prefix: string) => string
): TailorSuggestion[] {
  const beforeUsed = new Array(before.length).fill(false)
  const afterUsed = new Array(after.length).fill(false)
  const replaceOf = new Map<number, number>() // afterIndex -> beforeIndex

  // 1. Exact (unchanged) bullets.
  for (let a = 0; a < after.length; a++) {
    for (let b = 0; b < before.length; b++) {
      if (!beforeUsed[b] && !afterUsed[a] && norm(before[b]) === norm(after[a])) {
        beforeUsed[b] = true
        afterUsed[a] = true
        break
      }
    }
  }

  // 2. Pair remaining by similarity -> reword (replace).
  for (let a = 0; a < after.length; a++) {
    if (afterUsed[a]) continue
    let best = 0
    let bestB = -1
    for (let b = 0; b < before.length; b++) {
      if (beforeUsed[b]) continue
      const score = similarity(before[b], after[a])
      if (score > best) {
        best = score
        bestB = b
      }
    }
    if (bestB >= 0 && best >= BULLET_MATCH_THRESHOLD) {
      afterUsed[a] = true
      beforeUsed[bestB] = true
      replaceOf.set(a, bestB)
    }
  }

  const out: TailorSuggestion[] = []
  // 3. Emit replaces + adds in revised order.
  for (let a = 0; a < after.length; a++) {
    if (replaceOf.has(a)) {
      const b = replaceOf.get(a)!
      out.push({ id: nextId("bullet-rep"), path, kind: "replace", before: before[b], after: after[a] })
    } else if (!afterUsed[a]) {
      out.push({ id: nextId("bullet-add"), path, kind: "add", text: after[a] })
    }
  }
  // 4. Removes in base order.
  for (let b = 0; b < before.length; b++) {
    if (!beforeUsed[b]) out.push({ id: nextId("bullet-rem"), path, kind: "remove", text: before[b] })
  }

  return out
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
      out.push({ id: nextId("summary"), path: [summaryKey], kind: "replace", before, after })
    }
  }

  // Skills — per-item add/remove (flat lists only).
  const skillsKey = findKey(base, SKILL_KEYS) ?? findKey(revised, SKILL_KEYS)
  if (skillsKey && isFlatSkills(base[skillsKey]) && isFlatSkills(revised[skillsKey])) {
    const before = asStringArray(base[skillsKey])
    const after = asStringArray(revised[skillsKey])
    const beforeSet = new Set(before.map(norm))
    const afterSet = new Set(after.map(norm))
    for (const item of after) {
      if (!beforeSet.has(norm(item))) {
        out.push({ id: nextId("skill-add"), path: [skillsKey], kind: "add", text: item })
      }
    }
    for (const item of before) {
      if (!afterSet.has(norm(item))) {
        out.push({ id: nextId("skill-rem"), path: [skillsKey], kind: "remove", text: item })
      }
    }
  }

  // Experience / Projects (and any object array with a bullet list) — per-bullet
  // changes inside matched entries.
  for (const key of Object.keys(base)) {
    if (key === summaryKey || key === skillsKey) continue
    const baseArr = base[key]
    const revisedArr = revised[key]
    if (!Array.isArray(baseArr) || !Array.isArray(revisedArr)) continue
    if (!baseArr.some(isObject) && !revisedArr.some(isObject)) continue

    for (const { baseIndex, baseEntry, revisedEntry } of matchEntries(baseArr, revisedArr)) {
      const baseKey = findHighlightsKey(baseEntry)
      const revisedKey = findHighlightsKey(revisedEntry)
      if (!baseKey && !revisedKey) continue

      const beforeBullets = asStringArray(baseKey ? baseEntry[baseKey] : undefined)
      const afterBullets = asStringArray(revisedKey ? revisedEntry[revisedKey] : undefined)
      const applyKey = baseKey ?? revisedKey ?? "highlights"
      out.push(...diffBullets([key, baseIndex, applyKey], beforeBullets, afterBullets, nextId))
    }
  }

  return out
}

// Returns a new resumeData with the suggestion applied at its path. Preserves
// storage shape (array stays array, delimited string stays string).
export function applyTailorSuggestion(data: AnyData, suggestion: TailorSuggestion): AnyData {
  const next: AnyData = structuredClone(data)
  const target = getAtPath(next, suggestion.path)

  if (suggestion.kind === "replace") {
    if (Array.isArray(target)) {
      // Reworded bullet — replace the first item matching `before`.
      let done = false
      const updated = target.map((item) => {
        if (!done && norm(String(item)) === norm(suggestion.before)) {
          done = true
          return suggestion.after
        }
        return item
      })
      setAtPath(next, suggestion.path, updated)
    } else {
      // Scalar field (summary).
      setAtPath(next, suggestion.path, suggestion.after)
    }
    return next
  }

  if (Array.isArray(target)) {
    if (suggestion.kind === "add") {
      setAtPath(next, suggestion.path, [...target, suggestion.text])
    } else {
      let removed = false
      const updated = target.filter((item) => {
        if (!removed && norm(String(item)) === norm(suggestion.text)) {
          removed = true
          return false
        }
        return true
      })
      setAtPath(next, suggestion.path, updated)
    }
  } else if (typeof target === "string") {
    const list = asStringArray(target)
    const updated =
      suggestion.kind === "add"
        ? [...list, suggestion.text]
        : list.filter((item) => norm(item) !== norm(suggestion.text))
    setAtPath(next, suggestion.path, updated.join("\n"))
  } else if (target == null && suggestion.kind === "add") {
    setAtPath(next, suggestion.path, [suggestion.text])
  }

  return next
}
