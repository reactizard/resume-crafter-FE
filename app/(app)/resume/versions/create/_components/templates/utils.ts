export type ExperienceEntry = {
  role?: string
  company?: string
  dates?: string
  highlights?: string[]
}

export type EducationEntry = {
  degree?: string
  field?: string
  school?: string
  dates?: string
}

export type ResumeData = {
  name?: string
  email?: string
  summary?: string | string[]
  skills?: string | string[]
  experience?: ExperienceEntry[]
  education?: EducationEntry[]
  [key: string]: unknown
}

const SUMMARY_KEYS = ["summary", "overview", "objective", "profile", "about"] as const

export const KNOWN_KEYS = new Set([
  "name",
  "email",
  "skills",
  "experience",
  "education",
  ...SUMMARY_KEYS,
])

export function getSummaryText(data: Record<string, unknown>): string {
  for (const key of SUMMARY_KEYS) {
    const value = data[key]
    if (typeof value === "string" && value.trim()) return value.trim()
    if (Array.isArray(value)) {
      const joined = value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
        .join("\n\n")
      if (joined) return joined
    }
  }
  return ""
}

export function toSkillList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => (item == null ? "" : String(item)).trim()).filter(Boolean)
  }
  if (typeof value === "string") {
    return value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

export function isEmpty(value: unknown): boolean {
  if (value == null) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === "object") return Object.keys(value as object).length === 0
  return false
}

export function renderExtraValue(value: unknown): string {
  if (value == null) return ""
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value)
  }
  if (Array.isArray(value) && value.every((v) => typeof v !== "object" || v === null)) {
    return value.map((v) => (v == null ? "" : String(v))).join(", ")
  }
  return JSON.stringify(value)
}

export function toTitle(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}
