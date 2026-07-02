export type SkillGroups = Record<string, string | string[]>

export type SkillGroup = { category: string; items: string[] }

export type LinkEntry = { label: string; url: string }

export type ExperienceEntry = {
  role?: string
  company?: string
  location?: string
  dates?: string
  highlights?: string[]
}

export type EducationEntry = {
  degree?: string
  field?: string
  school?: string
  location?: string
  dates?: string
}

export type ProjectEntry = {
  name?: string
  dates?: string
  link?: string
  technologies?: string[]
  highlights?: string[]
}

export type ResumeData = {
  name?: string
  email?: string
  phone?: string
  location?: string
  links?: LinkEntry[]
  summary?: string | string[]
  skills?: string | string[] | SkillGroups
  experience?: ExperienceEntry[]
  projects?: ProjectEntry[]
  education?: EducationEntry[]
  [key: string]: unknown
}

const SUMMARY_KEYS = ["summary", "overview", "objective", "profile", "about"] as const
const PHONE_KEYS = ["phone", "mobile", "tel"] as const
const LOCATION_KEYS = ["location", "address", "city"] as const
const LINK_DOMAIN_LABELS: Array<[RegExp, string]> = [
  [/linkedin\.com/i, "LinkedIn"],
  [/github\.com/i, "GitHub"],
  [/twitter\.com|x\.com/i, "Twitter"],
  [/medium\.com/i, "Medium"],
  [/dev\.to/i, "Dev.to"],
  [/stackoverflow\.com/i, "Stack Overflow"],
]
export const STANDALONE_LINK_KEYS: Array<[string, string]> = [
  ["linkedin", "LinkedIn"],
  ["github", "GitHub"],
  ["portfolio", "Portfolio"],
  ["website", "Website"],
  ["personalsite", "Website"],
  ["personal_site", "Website"],
  ["twitter", "Twitter"],
  ["x", "Twitter"],
]

export const KNOWN_KEYS = new Set([
  "name",
  "email",
  "phone",
  "location",
  "links",
  "skills",
  "experience",
  "education",
  "projects",
  ...SUMMARY_KEYS,
  ...PHONE_KEYS,
  ...LOCATION_KEYS,
  ...STANDALONE_LINK_KEYS.map(([key]) => key),
])

function trimString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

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

export function getPhone(data: Record<string, unknown>): string {
  for (const key of PHONE_KEYS) {
    const value = trimString(data[key])
    if (value) return value
  }
  return ""
}

export function getLocation(data: Record<string, unknown>): string {
  for (const key of LOCATION_KEYS) {
    const value = trimString(data[key])
    if (value) return value
  }
  return ""
}

function labelForUrl(url: string, fallback: string): string {
  for (const [pattern, label] of LINK_DOMAIN_LABELS) {
    if (pattern.test(url)) return label
  }
  return fallback
}

export function getLinks(data: Record<string, unknown>): LinkEntry[] {
  const out: LinkEntry[] = []
  const seen = new Set<string>()

  const push = (url: string, label: string) => {
    const u = url.trim()
    if (!u || seen.has(u)) return
    seen.add(u)
    out.push({ url: u, label: label || labelForUrl(u, "Link") })
  }

  const linksValue = data.links
  if (Array.isArray(linksValue)) {
    for (const entry of linksValue) {
      if (!entry) continue
      if (typeof entry === "string") {
        push(entry, labelForUrl(entry, "Link"))
        continue
      }
      if (typeof entry === "object") {
        const url = trimString((entry as { url?: unknown }).url)
        const label = trimString((entry as { label?: unknown }).label)
        if (url) push(url, label || labelForUrl(url, "Link"))
      }
    }
  }

  for (const [key, defaultLabel] of STANDALONE_LINK_KEYS) {
    const raw = data[key]
    if (typeof raw === "string") {
      const value = raw.trim()
      if (!value) continue
      // Treat as a URL if it looks like one; otherwise still surface the handle.
      const url = /^https?:\/\//i.test(value) ? value : value.includes(".") ? `https://${value}` : value
      push(url, defaultLabel)
    }
  }

  return out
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

export function toSkillGroups(value: unknown): SkillGroup[] {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    return Object.entries(value as SkillGroups)
      .map(([category, raw]) => ({ category: category.trim(), items: toSkillList(raw) }))
      .filter((group) => group.items.length > 0)
  }
  const flat = toSkillList(value)
  return flat.length > 0 ? [{ category: "", items: flat }] : []
}

export function toProjects(value: unknown): ProjectEntry[] {
  if (!Array.isArray(value)) return []
  return value
    .map((entry): ProjectEntry | null => {
      if (!entry || typeof entry !== "object") return null
      const e = entry as Record<string, unknown>
      const technologies = Array.isArray(e.technologies)
        ? (e.technologies as unknown[]).map((t) => trimString(t)).filter(Boolean)
        : []
      const highlights = Array.isArray(e.highlights)
        ? (e.highlights as unknown[]).map((h) => trimString(h)).filter(Boolean)
        : []
      const project: ProjectEntry = {
        name: trimString(e.name) || undefined,
        dates: trimString(e.dates) || undefined,
        link: trimString(e.link) || undefined,
        technologies: technologies.length > 0 ? technologies : undefined,
        highlights: highlights.length > 0 ? highlights : undefined,
      }
      const isEmptyProject =
        !project.name && !project.dates && !project.link && !project.technologies && !project.highlights
      return isEmptyProject ? null : project
    })
    .filter((p): p is ProjectEntry => p !== null)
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
