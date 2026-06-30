// Structured, client-side diff between two versions' free-form `resumeData`.
// No backend involved — we already hold every version's full data. Everything
// is defensive so renamed/missing/retyped keys degrade instead of throwing.

type AnyData = Record<string, unknown>

export type ChangeType = "added" | "removed" | "changed"

export interface Change {
  section: string
  type: ChangeType
  /** Short identifier for what changed (entry label or sub-field name). */
  label: string
  before?: string
  after?: string
}

const SKILL_KEYS = new Set(["skills", "skill", "technologies", "tech"])

function isObject(value: unknown): value is AnyData {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function eq(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
}

function isEmpty(value: unknown): boolean {
  if (value == null || value === "") return true
  if (Array.isArray(value)) return value.length === 0
  if (isObject(value)) return Object.keys(value).length === 0
  return false
}

function preview(value: unknown): string {
  if (value == null) return ""
  const text =
    typeof value === "string"
      ? value
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value)
  const trimmed = text.trim()
  return trimmed.length > 140 ? `${trimmed.slice(0, 140)}…` : trimmed
}

function titleCase(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean)
  if (typeof value === "string") {
    return value
      .split(/[,\n;]/)
      .map((item) => item.trim())
      .filter(Boolean)
  }
  return []
}

/** Read the first matching key (case-insensitive) as a non-empty string. */
function readString(entry: AnyData, keys: string[]): string {
  const lookup = new Map(Object.keys(entry).map((key) => [key.toLowerCase(), key]))
  for (const key of keys) {
    const actual = lookup.get(key.toLowerCase())
    if (actual !== undefined && typeof entry[actual] === "string") {
      const text = (entry[actual] as string).trim()
      if (text) return text
    }
  }
  return ""
}

/** A human-friendly label identifying an object-array entry. */
function labelForEntry(entry: unknown): string {
  if (!isObject(entry)) return preview(entry) || "Item"

  const role = readString(entry, ["role", "title", "position", "jobTitle"])
  const org = readString(entry, ["company", "organization", "employer"])
  const name = readString(entry, ["name", "project", "projectName"])
  const degree = readString(entry, ["degree", "qualification"])
  const school = readString(entry, ["school", "institution", "university"])

  if (role && org) return `${role} · ${org}`
  if (role) return role
  if (name) return name
  if (degree && school) return `${degree} · ${school}`
  if (degree || school) return degree || school

  for (const value of Object.values(entry)) {
    if (typeof value === "string" && value.trim()) return preview(value)
  }
  return "Item"
}

function diffStringList(section: string, before: string[], after: string[]): Change[] {
  const beforeSet = new Set(before)
  const afterSet = new Set(after)
  const changes: Change[] = []

  for (const item of after) {
    if (!beforeSet.has(item)) changes.push({ section, type: "added", label: item })
  }
  for (const item of before) {
    if (!afterSet.has(item)) changes.push({ section, type: "removed", label: item })
  }
  return changes
}

function diffObjectArray(section: string, before: unknown[], after: unknown[]): Change[] {
  const beforeMap = new Map<string, unknown>()
  before.forEach((entry) => beforeMap.set(labelForEntry(entry), entry))
  const afterMap = new Map<string, unknown>()
  after.forEach((entry) => afterMap.set(labelForEntry(entry), entry))

  const changes: Change[] = []
  for (const [label, entry] of afterMap) {
    if (!beforeMap.has(label)) changes.push({ section, type: "added", label })
    else if (!eq(beforeMap.get(label), entry)) changes.push({ section, type: "changed", label })
  }
  for (const [label] of beforeMap) {
    if (!afterMap.has(label)) changes.push({ section, type: "removed", label })
  }
  return changes
}

function diffScalar(section: string, label: string, before: unknown, after: unknown): Change[] {
  const beforeEmpty = isEmpty(before)
  const afterEmpty = isEmpty(after)
  if (beforeEmpty && afterEmpty) return []
  if (beforeEmpty) return [{ section, type: "added", label, after: preview(after) }]
  if (afterEmpty) return [{ section, type: "removed", label, before: preview(before) }]
  return [{ section, type: "changed", label, before: preview(before), after: preview(after) }]
}

function diffObject(section: string, before: AnyData, after: AnyData): Change[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
  const changes: Change[] = []
  for (const key of keys) {
    if (eq(before[key], after[key])) continue
    changes.push(...diffScalar(section, titleCase(key), before[key], after[key]))
  }
  return changes
}

export function diffResumeData(base: unknown, target: unknown): Change[] {
  const before = isObject(base) ? base : {}
  const after = isObject(target) ? target : {}
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
  const changes: Change[] = []

  for (const key of keys) {
    const beforeValue = before[key]
    const afterValue = after[key]
    if (eq(beforeValue, afterValue)) continue

    const section = titleCase(key)

    if (SKILL_KEYS.has(key.toLowerCase())) {
      changes.push(...diffStringList(section, toStringList(beforeValue), toStringList(afterValue)))
      continue
    }

    const beforeArr = Array.isArray(beforeValue) ? beforeValue : []
    const afterArr = Array.isArray(afterValue) ? afterValue : []

    if (Array.isArray(beforeValue) || Array.isArray(afterValue)) {
      const hasObjects = beforeArr.some(isObject) || afterArr.some(isObject)
      if (hasObjects) {
        changes.push(...diffObjectArray(section, beforeArr, afterArr))
      } else {
        changes.push(
          ...diffStringList(section, beforeArr.map(String), afterArr.map(String))
        )
      }
      continue
    }

    if (isObject(beforeValue) || isObject(afterValue)) {
      changes.push(
        ...diffObject(section, isObject(beforeValue) ? beforeValue : {}, isObject(afterValue) ? afterValue : {})
      )
      continue
    }

    changes.push(...diffScalar(section, "", beforeValue, afterValue))
  }

  return changes
}

export interface ChangeGroup {
  section: string
  changes: Change[]
}

export function groupChanges(changes: Change[]): ChangeGroup[] {
  const order: string[] = []
  const map = new Map<string, Change[]>()
  for (const change of changes) {
    if (!map.has(change.section)) {
      map.set(change.section, [])
      order.push(change.section)
    }
    map.get(change.section)!.push(change)
  }
  return order.map((section) => ({ section, changes: map.get(section)! }))
}
