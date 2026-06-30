// Helpers for reading the arbitrary `resumeData` JSON on a resume version.
// The structure endpoint returns a free-form object, so everything here is
// defensive: missing/renamed keys degrade gracefully rather than throw.

type AnyData = Record<string, unknown>

const SUMMARY_KEYS = ["summary", "overview", "objective", "profile", "about"]
const EXPERIENCE_KEYS = ["experience", "experiences", "workExperience", "work", "employment"]
const PROJECT_KEYS = ["projects", "project"]
const EDUCATION_KEYS = ["education", "educations"]
const SKILL_KEYS = ["skills", "skill"]
const NAME_KEYS = ["name", "fullName", "fullname"]

function isObject(value: unknown): value is AnyData {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

/** Case-insensitively read the first matching key from an object. */
function pick(data: unknown, keys: string[]): unknown {
  if (!isObject(data)) return undefined
  const lookup = new Map(Object.keys(data).map((key) => [key.toLowerCase(), key]))
  for (const key of keys) {
    const actual = lookup.get(key.toLowerCase())
    if (actual !== undefined) return data[actual]
  }
  return undefined
}

function toArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

/** Skills can arrive as an array or a comma/newline-delimited string. */
function toSkillList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === "string") {
    return value
      .split(/[,\n;]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

function toText(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export interface ResumeStats {
  name: string
  roles: number
  skills: number
  projects: number
  education: number
  summary: string
}

export function readStats(data: unknown): ResumeStats {
  return {
    name: toText(pick(data, NAME_KEYS)),
    roles: toArray(pick(data, EXPERIENCE_KEYS)).length,
    skills: toSkillList(pick(data, SKILL_KEYS)).length,
    projects: toArray(pick(data, PROJECT_KEYS)).length,
    education: toArray(pick(data, EDUCATION_KEYS)).length,
    summary: toText(pick(data, SUMMARY_KEYS)),
  }
}

export interface ContentChip {
  key: "roles" | "skills" | "projects" | "education"
  label: string
}

export function deriveChips(stats: ResumeStats): ContentChip[] {
  const chips: ContentChip[] = []
  const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`

  if (stats.roles) chips.push({ key: "roles", label: plural(stats.roles, "role") })
  if (stats.skills) chips.push({ key: "skills", label: plural(stats.skills, "skill") })
  if (stats.projects) chips.push({ key: "projects", label: plural(stats.projects, "project") })
  if (stats.education) chips.push({ key: "education", label: plural(stats.education, "school") })

  return chips
}

/**
 * Derive a short, human-readable change summary by comparing a version's data
 * with the previous (older) version. Returns "Initial version" when there is
 * no predecessor. Used only when the saved `changeSummary` is empty.
 */
export function deriveChangeSummary(current: unknown, previous: unknown | null): string {
  if (previous == null) return "Initial version"

  const cur = readStats(current)
  const prev = readStats(previous)
  const parts: string[] = []

  const countDelta = (label: string, currentCount: number, previousCount: number) => {
    const delta = currentCount - previousCount
    if (delta > 0) parts.push(`+${delta} ${label}${delta === 1 ? "" : "s"}`)
    else if (delta < 0) parts.push(`−${Math.abs(delta)} ${label}${Math.abs(delta) === 1 ? "" : "s"}`)
  }

  if (cur.summary !== prev.summary) parts.push("updated summary")
  countDelta("role", cur.roles, prev.roles)
  countDelta("skill", cur.skills, prev.skills)
  countDelta("project", cur.projects, prev.projects)
  countDelta("school", cur.education, prev.education)

  if (parts.length === 0) {
    // Counts matched but the underlying content may still differ.
    const changed = JSON.stringify(current ?? null) !== JSON.stringify(previous ?? null)
    return changed ? "Minor edits" : "No changes"
  }

  const text = parts.join(" · ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}
