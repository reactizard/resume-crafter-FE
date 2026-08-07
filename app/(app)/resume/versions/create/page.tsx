"use client"

import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Briefcase,
  ChevronDown,
  Download,
  FileText,
  FolderGit2,
  Gauge,
  GraduationCap,
  Languages,
  Link2,
  Loader2,
  type LucideIcon,
  Plus,
  RefreshCw,
  ScrollText,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  User,
  Wand2,
  Wrench,
} from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "@/services/api"
import { jobApplicationService, type JobApplication } from "@/services/job-application.service"
import { resumeService, type ResumeVersion } from "@/services/resume.service"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { ResumeMatchSheet } from "@/components/resume-match-sheet"
import { EnhanceableTextarea } from "./_components/enhanceable-textarea"
import { PdfSnapshot } from "./_components/pdf-snapshot"
import { DiffList } from "../[resumeId]/_components/diff-list"
import { diffResumeData, groupChanges } from "../[resumeId]/_components/resume-diff"
import { Stepper } from "./_components/stepper"
import { SuggestionGroup } from "./_components/suggestion-review"
import { TagInput } from "./_components/tag-input"
import {
  applyTailorSuggestion,
  buildTailorSuggestions,
  type TailorSuggestion,
} from "./_components/tailor-suggestions"
import { VersionPicker } from "./_components/version-picker"
import { TemplatePicker } from "./_components/template-picker"
import {
  DEFAULT_TEMPLATE_ID,
  RESUME_TEMPLATES,
  type ResumeTemplateId,
} from "./_components/templates"
import { getLinks, STANDALONE_LINK_KEYS } from "./_components/templates/utils"

type JsonPrimitive = string | number | boolean | null
type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
type JsonObject = { [key: string]: JsonValue }

type StructureResponse = {
  status: string
  data: JsonObject
  message?: string
  errors?: string[]
}

type StepId = 1 | 2 | 3

const STEPS = [
  { id: 1, label: "Upload" },
  { id: 2, label: "Edit" },
  { id: 3, label: "Template" },
]

const SUMMARY_KEY_SET = new Set(["summary", "overview", "objective", "profile", "about"])
// Skills render as a tag/chip editor rather than a line-per-item textarea.
const SKILL_KEY_SET = new Set(["skills", "skill"])

// Bullet lists (experience/project highlights) are edited one point per line
// with a leading "- " marker so points are easy to tell apart. The marker is
// display-only — stored values stay clean. A point boundary is a newline or a
// leading hyphen, so both the user and the backend read them the same way.
const BULLET_MARKER_RE = /^\s*[-–—•*]\s?/

function formatBulletsForDisplay(items: JsonValue[]): string {
  return items
    .map((item) => {
      const text = item == null ? "" : String(item)
      return text.trim() === "" ? "" : `- ${text}`
    })
    .join("\n")
}

// Raw parse (keeps blank lines) — used while typing so new lines and the cursor
// behave; markers are stripped so stored points never accumulate hyphens.
function parseBulletsRaw(text: string): string[] {
  return text.split("\n").map((line) => line.replace(BULLET_MARKER_RE, ""))
}

// Clean parse (trim + drop blanks) — used on blur to normalize stored points.
function parseBulletsClean(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(BULLET_MARKER_RE, "").trim())
    .filter(Boolean)
}

function toTitleCase(value: string) {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function isJsonObject(value: JsonValue): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function guessCandidateName(data: JsonObject): string {
  const lookup = new Map(Object.keys(data).map((key) => [key.toLowerCase(), key]))
  for (const candidate of ["name", "fullname", "fullName"]) {
    const actual = lookup.get(candidate.toLowerCase())
    if (actual && typeof data[actual] === "string") {
      const text = (data[actual] as string).trim()
      if (text) return text
    }
  }
  return ""
}

// Contact fields the Basics form owns. Name/email are read by exact key in the
// templates; phone/location are alias-aware but we still normalize to canonical.
const NAME_KEYS = ["name", "fullName", "fullname"]
const EMAIL_KEYS = ["email"]
const PHONE_KEYS = ["phone", "mobile", "tel"]
const LOCATION_KEYS = ["location", "address", "city"]

const BASICS_HANDLED_KEYS = new Set<string>([
  "name",
  "email",
  "phone",
  "location",
  "links",
  ...NAME_KEYS,
  ...EMAIL_KEYS,
  ...PHONE_KEYS,
  ...LOCATION_KEYS,
  ...STANDALONE_LINK_KEYS.map(([key]) => key),
])

// Fold alias keys (fullName, mobile, city, …) into the canonical key so the
// Basics form and templates have a single source of truth.
function migrateToCanonical(data: JsonObject, canonical: string, candidates: string[]) {
  const existing = typeof data[canonical] === "string" ? (data[canonical] as string).trim() : ""
  if (!existing) {
    for (const key of candidates) {
      if (key === canonical) continue
      const value = data[key]
      if (typeof value === "string" && value.trim()) {
        data[canonical] = value
        break
      }
    }
  }
  for (const key of candidates) {
    if (key !== canonical && key in data) delete data[key]
  }
}

// Normalize contact info from arbitrary parser output into canonical keys so the
// header always has editable, template-readable Name / Email / Phone / Location /
// links, regardless of how the AI keyed them.
function normalizeContactData(data: JsonObject): JsonObject {
  const next: JsonObject = structuredClone(data)

  migrateToCanonical(next, "name", NAME_KEYS)
  migrateToCanonical(next, "email", EMAIL_KEYS)
  migrateToCanonical(next, "phone", PHONE_KEYS)
  migrateToCanonical(next, "location", LOCATION_KEYS)

  const links = getLinks(data)
  if (links.length > 0) {
    next.links = links.map((entry) => ({ label: entry.label, url: entry.url }))
    for (const [key] of STANDALONE_LINK_KEYS) {
      if (key in next) delete next[key]
    }
  }

  return next
}

// Field shapes for the common repeatable sections, so "Add entry" produces the
// right blank fields even when the section starts empty (manual authoring).
const ENTRY_TEMPLATES: Record<string, JsonObject> = {
  experience: { role: "", company: "", location: "", dates: "", highlights: [] },
  projects: { name: "", dates: "", link: "", technologies: [], highlights: [] },
  education: { degree: "", field: "", school: "", location: "", dates: "" },
}

// Empty resume used when a user starts from scratch (no PDF upload).
const EMPTY_RESUME_SCAFFOLD: JsonObject = {
  name: "",
  email: "",
  phone: "",
  location: "",
  links: [],
  summary: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
}

// Clone an object's shape with all primitives blanked and arrays emptied.
function blankEntry(model: JsonValue): JsonObject {
  if (!isJsonObject(model)) return {}
  const out: JsonObject = {}
  for (const [key, val] of Object.entries(model)) {
    out[key] = Array.isArray(val) ? [] : isJsonObject(val) ? blankEntry(val) : ""
  }
  return out
}

function singularLabel(key: string, fallbackLabel: string): string {
  const overrides: Record<string, string> = {
    experience: "Experience",
    projects: "Project",
    education: "Education",
  }
  if (overrides[key]) return overrides[key]
  const title = toTitleCase(fallbackLabel)
  return title.endsWith("s") ? title.slice(0, -1) : title
}

const BASICS_SECTION_ID = "__basics__"

type EditSection = { id: string; label: string; kind: "basics" | "field" }

// Fixed running order for the core sections: Skills → Experience → Projects →
// Education. Anything not matched here (e.g. Summary, custom sections) is left
// wherever the parser placed it. Returns -1 for "unmanaged".
function managedSectionRank(id: string): number {
  const key = id.toLowerCase()
  if (/skill|tool/.test(key)) return 0
  if (/experience|employment/.test(key)) return 1
  if (/project/.test(key)) return 2
  if (/education|academic/.test(key)) return 3
  return -1
}

function buildEditSections(data: JsonObject): EditSection[] {
  const sections: EditSection[] = []

  for (const [key, value] of Object.entries(data)) {
    // Name/email/phone/location/links are edited in the Basics form — don't
    // also surface them (e.g. the `links` array) as their own sections.
    if (BASICS_HANDLED_KEYS.has(key)) continue
    const isContainer = typeof value === "object" && value !== null
    if (isContainer) {
      sections.push({ id: key, label: toTitleCase(key), kind: "field" })
    }
  }

  // Reorder only Skills/Experience/Projects/Education into the fixed sequence,
  // reusing the exact slots they already occupy so every other section (Summary
  // included) keeps its original position.
  const slots: number[] = []
  const managed: EditSection[] = []
  sections.forEach((section, index) => {
    if (managedSectionRank(section.id) >= 0) {
      slots.push(index)
      managed.push(section)
    }
  })
  managed.sort((a, b) => managedSectionRank(a.id) - managedSectionRank(b.id))
  slots.forEach((slot, i) => {
    sections[slot] = managed[i]
  })

  // Basics (contact) is always present so the user can add/fix name, email,
  // phone, location, and social links even when the parser omitted them.
  sections.unshift({ id: BASICS_SECTION_ID, label: "Basics", kind: "basics" })

  return sections
}

function getSectionIcon(id: string): LucideIcon {
  const key = id.toLowerCase()
  if (key === BASICS_SECTION_ID || /basic|personal|contact|info|detail/.test(key)) return User
  if (/summary|about|objective|overview|profile/.test(key)) return ScrollText
  if (/experience|work|employ|history/.test(key)) return Briefcase
  if (/education|school|academic|degree/.test(key)) return GraduationCap
  if (/skill|tech|competen/.test(key)) return Wrench
  if (/project/.test(key)) return FolderGit2
  if (/certificat|licens|award/.test(key)) return BadgeCheck
  if (/language/.test(key)) return Languages
  if (/link|social|website|url/.test(key)) return Link2
  return FileText
}

function getValueAtPath(root: JsonObject, path: (string | number)[]): JsonValue | undefined {
  let cursor: JsonValue | undefined = root
  for (const segment of path) {
    if (cursor == null) return undefined
    if (typeof segment === "number") {
      if (!Array.isArray(cursor)) return undefined
      cursor = cursor[segment]
    } else {
      if (typeof cursor !== "object" || Array.isArray(cursor)) return undefined
      cursor = (cursor as JsonObject)[segment]
    }
  }
  return cursor
}

function setValueAtPath(
  root: JsonObject,
  path: (string | number)[],
  nextValue: JsonValue
): JsonObject {
  if (path.length === 0) return root

  const clonedRoot: JsonObject = structuredClone(root)
  let cursor: JsonValue = clonedRoot

  for (let index = 0; index < path.length - 1; index += 1) {
    const segment = path[index]
    const nextSegment = path[index + 1]

    if (typeof segment === "number") {
      if (!Array.isArray(cursor)) return clonedRoot
      const current = cursor[segment]
      if (current === undefined) {
        cursor[segment] = typeof nextSegment === "number" ? [] : {}
      }
      cursor = cursor[segment]
      continue
    }

    if (!isJsonObject(cursor)) return clonedRoot
    const current = cursor[segment]
    if (current === undefined) {
      cursor[segment] = typeof nextSegment === "number" ? [] : {}
    }
    cursor = cursor[segment]
  }

  const last = path[path.length - 1]

  if (typeof last === "number") {
    if (!Array.isArray(cursor)) return clonedRoot
    cursor[last] = nextValue
  } else if (isJsonObject(cursor)) {
    cursor[last] = nextValue
  }

  return clonedRoot
}

async function processPdf(file: File): Promise<{ text: string; images: string[] }> {
  const arrayBuffer = await file.arrayBuffer()
  const pdfjs = await import("pdfjs-dist")

  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString()

  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise
  const pageTexts: string[] = []
  const pageImages: string[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber)

    const content = await page.getTextContent()
    const pageText = content.items
      .map((item) => {
        if (!("str" in item)) return ""
        const segment = item.str?.trim() ?? ""
        if (!segment) return ""
        return item.hasEOL ? `${segment}\n` : `${segment} `
      })
      .join("")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim()
    pageTexts.push(pageText)

    const viewport = page.getViewport({ scale: 1.5 })
    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext("2d")
    if (ctx) {
      await page.render({ canvasContext: ctx, viewport, canvas }).promise
      pageImages.push(canvas.toDataURL("image/jpeg", 0.85))
    }
  }

  return { text: pageTexts.join("\n"), images: pageImages }
}

function CreateResumeVersionContent() {
  const searchParams = useSearchParams()
  const resumeId = searchParams.get("resumeId")
  const sourceVersionId = searchParams.get("fromVersion")
  const jobApplicationId = searchParams.get("jobApplicationId")
  const isNewResume = !resumeId
  const isPrefill = Boolean(resumeId && sourceVersionId)

  const [isUploadingResume, setIsUploadingResume] = useState(false)
  const [title, setTitle] = useState("")
  const [changeSummary, setChangeSummary] = useState("")
  const [structuredResume, setStructuredResume] = useState<JsonObject | null>(null)
  const [sourceData, setSourceData] = useState<JsonObject | null>(null)
  const [sourceVersionNumber, setSourceVersionNumber] = useState<number | null>(null)
  const [isLoadingSource, setIsLoadingSource] = useState(isPrefill)
  // Base version being edited. Starts at the version passed in the URL, but the
  // user can switch it to any other version of the same resume (see the "Base
  // version" picker in the Edit step). Switching reloads that version fresh.
  const [versions, setVersions] = useState<ResumeVersion[]>([])
  const [baseVersionId, setBaseVersionId] = useState<string | null>(sourceVersionId)
  const [isSwitchingBase, setIsSwitchingBase] = useState(false)
  const [pendingBaseVersionId, setPendingBaseVersionId] = useState<string | null>(null)
  const [pdfPageImages, setPdfPageImages] = useState<string[] | null>(null)
  const [isRenderingSnapshot, setIsRenderingSnapshot] = useState(false)
  const [pdfDownloading, setPdfDownloading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  // Tailoring context: when arriving from a job application, we can AI-tailor
  // the resume to that role and analyze the match. Tailoring produces inline
  // per-change suggestions the user keeps or discards, rather than replacing
  // the resume outright.
  const [application, setApplication] = useState<JobApplication | null>(null)
  const [matchOpen, setMatchOpen] = useState(false)
  const [isTailoring, setIsTailoring] = useState(false)
  const [suggestions, setSuggestions] = useState<TailorSuggestion[]>([])
  const tailorCompany = application?.companyName ?? null
  // Confirm before overwriting an existing version in place (destructive).
  const [confirmUpdateOpen, setConfirmUpdateOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState<StepId>(1)
  const [maxVisitedStep, setMaxVisitedStep] = useState<StepId>(1)
  const [templateId, setTemplateId] = useState<ResumeTemplateId>(DEFAULT_TEMPLATE_ID)
  const [previewTab, setPreviewTab] = useState<"original" | "new" | "changes">("new")
  const [activeSectionId, setActiveSectionId] = useState<string>("")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()

  // Prefill mode: load the base version to edit into a new one (skips Upload).
  // Re-runs whenever the user switches the base version.
  useEffect(() => {
    if (!isPrefill || !resumeId || !baseVersionId) return
    let cancelled = false
    void (async () => {
      try {
        const version = await resumeService.getResumeVersion(resumeId, baseVersionId)
        if (cancelled) return
        const data = normalizeContactData(version.resumeData as JsonObject)
        setStructuredResume(data)
        setSourceData(data)
        setChangeSummary(version.changeSummary ?? "")
        setSourceVersionNumber(version.versionNumber)
        setCurrentStep(2)
        setMaxVisitedStep(3)
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : "Failed to load version."
        toast.error(message)
        router.push(`/resume/versions/${resumeId}`)
      } finally {
        if (!cancelled) {
          setIsLoadingSource(false)
          setIsSwitchingBase(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isPrefill, resumeId, baseVersionId, router])

  // Load all versions of this resume to populate the base-version picker.
  useEffect(() => {
    if (!isPrefill || !resumeId) return
    let cancelled = false
    void (async () => {
      try {
        const list = await resumeService.listResumeVersions(resumeId)
        if (!cancelled) setVersions(list)
      } catch {
        // Non-fatal — the picker just won't render; editing still works.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [isPrefill, resumeId])

  // Tailoring context: load the application so we can label + enable the
  // "Tailor for {company}" and "Analyze match" actions. Only relevant when
  // arriving from a job app.
  useEffect(() => {
    if (!jobApplicationId) return
    let cancelled = false
    void (async () => {
      try {
        const app = await jobApplicationService.getJobApplication(jobApplicationId)
        if (!cancelled) setApplication(app)
      } catch {
        // Non-fatal — the editor still works, just without the tailor action.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [jobApplicationId])

  const handleTailor = async () => {
    if (!jobApplicationId || !baseVersionId || !structuredResume) return
    setIsTailoring(true)
    try {
      const revised = await jobApplicationService.tailorResume(jobApplicationId, baseVersionId)
      // Don't overwrite the resume — surface the AI's changes as inline
      // suggestions the user keeps or discards per change.
      const built = buildTailorSuggestions(
        structuredResume as Record<string, unknown>,
        revised as Record<string, unknown>
      )
      setSuggestions(built)
      if (built.length === 0) {
        toast("No changes suggested.")
      } else {
        if (tailorCompany) setChangeSummary(`Tailored for ${tailorCompany}`)
        toast.success(
          `${built.length} suggestion${built.length === 1 ? "" : "s"} — review the highlighted changes across the sections.`
        )
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to tailor resume.")
    } finally {
      setIsTailoring(false)
    }
  }

  const keepSuggestion = (suggestion: TailorSuggestion) => {
    setStructuredResume((prev) =>
      prev ? (applyTailorSuggestion(prev as Record<string, unknown>, suggestion) as JsonObject) : prev
    )
    setSuggestions((list) => list.filter((s) => s.id !== suggestion.id))
  }

  const discardSuggestion = (suggestion: TailorSuggestion) => {
    setSuggestions((list) => list.filter((s) => s.id !== suggestion.id))
  }

  const discardAllSuggestions = () => setSuggestions([])

  const suggestionsForPath = (path: (string | number)[]) => {
    const key = JSON.stringify(path)
    return suggestions.filter((s) => JSON.stringify(s.path) === key)
  }

  const changeGroups = useMemo(
    () => (sourceData && structuredResume ? groupChanges(diffResumeData(sourceData, structuredResume)) : []),
    [sourceData, structuredResume]
  )

  // Versions for the base-version picker, newest first; the highest number is
  // the current "latest".
  const sortedVersions = useMemo(
    () => [...versions].sort((a, b) => b.versionNumber - a.versionNumber),
    [versions]
  )
  const latestVersionId = sortedVersions[0]?.id

  const switchBase = (nextId: string) => {
    // Drop pending suggestions; the loader effect resets the form to the newly
    // selected version.
    setSuggestions([])
    setIsSwitchingBase(true)
    setBaseVersionId(nextId)
  }

  const handleBaseVersionChange = (nextId: string) => {
    if (!nextId || nextId === baseVersionId) return
    // Confirm before throwing away in-progress edits or pending suggestions.
    if (changeGroups.length > 0 || suggestions.length > 0) {
      setPendingBaseVersionId(nextId)
    } else {
      switchBase(nextId)
    }
  }

  const editSteps = isPrefill
    ? [
        { id: 2, label: "Edit" },
        { id: 3, label: "Template" },
      ]
    : STEPS

  const editSections = useMemo(
    () => (structuredResume ? buildEditSections(structuredResume) : []),
    [structuredResume]
  )
  const activeSection =
    editSections.find((section) => section.id === activeSectionId) ?? editSections[0] ?? null

  const SelectedTemplate =
    RESUME_TEMPLATES.find((entry) => entry.id === templateId)?.Component ??
    RESUME_TEMPLATES[0].Component

  const goToStep = (id: number) => {
    if (id <= maxVisitedStep) setCurrentStep(id as StepId)
  }

  const advance = () => {
    const next = (currentStep + 1) as StepId
    if (next > 3) return
    setCurrentStep(next)
    setMaxVisitedStep((m) => (next > m ? next : m))
  }

  const handleDownloadPdf = async () => {
    if (!structuredResume) return
    setPdfDownloading(true)
    try {
      // Vector PDF via @react-pdf/renderer — selectable text + real multipage.
      // The PDF document is resolved from the selected template's registry entry
      // (falls back to the first template) so the download matches the preview.
      const entry =
        RESUME_TEMPLATES.find((t) => t.id === templateId) ?? RESUME_TEMPLATES[0]
      const [{ pdf }, PdfDocument] = await Promise.all([
        import("@react-pdf/renderer"),
        entry.loadPdf(),
      ])
      const blob = await pdf(<PdfDocument data={structuredResume} />).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${(title || "resume").replace(/\s+/g, "_")}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      toast.success("PDF downloaded")
    } catch (error) {
      console.error(error)
      toast.error("Failed to generate PDF")
    } finally {
      setPdfDownloading(false)
    }
  }

  const handleSave = async (mode: "new" | "update" = "new") => {
    if (!structuredResume) return
    if (isNewResume && title.trim().length === 0) {
      toast.error("Add a resume title before saving.")
      return
    }

    setIsSaving(true)
    try {
      // Editing an existing version with "update" selected overwrites it in place.
      if (isPrefill && mode === "update" && resumeId && baseVersionId) {
        await resumeService.updateResumeVersion(resumeId, baseVersionId, {
          resumeData: structuredResume as Record<string, unknown>,
          changeSummary: changeSummary.trim() || undefined,
        })
        toast.success("Version updated")
        setConfirmUpdateOpen(false)
        router.push(`/resume/versions/${resumeId}`)
        return
      }

      let targetResumeId = resumeId
      if (!targetResumeId) {
        const resume = await resumeService.createResume({ title: title.trim() })
        targetResumeId = resume.id
      }

      const created = await resumeService.createResumeVersion(targetResumeId, {
        resumeData: structuredResume as Record<string, unknown>,
        changeSummary: changeSummary.trim() || undefined,
      })

      // Tailored from a job application: point that application at the new
      // version and return to the role.
      if (jobApplicationId) {
        await jobApplicationService
          .updateJobApplication(jobApplicationId, { resumeVersionId: created.id })
          .catch(() => toast.error("Saved the version, but couldn't attach it to the application."))
        toast.success("New version saved and attached")
        router.push(`/applications/${jobApplicationId}`)
        return
      }

      toast.success(isNewResume ? "Resume created" : "New version saved")
      router.push(`/resume/versions/${targetResumeId}`)
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to save resume version."
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleGenerateChangeSummary = async () => {
    if (!resumeId || !baseVersionId || !structuredResume) return
    setIsSummarizing(true)
    try {
      const summary = await resumeService.generateChangeSummary(
        resumeId,
        baseVersionId,
        structuredResume as Record<string, unknown>
      )
      if (!summary.trim()) throw new Error("Empty summary response")
      setChangeSummary(summary.trim())
      toast.success("Change summary generated")
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Couldn't summarize changes — try again"
      toast.error(message)
    } finally {
      setIsSummarizing(false)
    }
  }

  const updateField = (path: (string | number)[], value: JsonValue) => {
    setStructuredResume((prev) => {
      if (!prev) return prev
      return setValueAtPath(prev, path, value)
    })
  }

  const renderNode = (
    label: string,
    value: JsonValue,
    path: (string | number)[],
    topLevel = false,
    hideOwnLabel = false
  ): React.ReactNode => {
    if (Array.isArray(value)) {
      const lastKey = path[path.length - 1]
      const hasObjectItem = value.some((item) => isJsonObject(item))
      const isKnownObjectArray = typeof lastKey === "string" && lastKey in ENTRY_TEMPLATES
      const asObjectArray = hasObjectItem || (value.length === 0 && isKnownObjectArray)

      if (!asObjectArray) {
        const textValue = (value as JsonPrimitive[])
          .map((item) => (item == null ? "" : String(item)))
          .join("\n")
        const rows = Math.max(3, Math.min(10, value.length + 1))
        // While typing, keep the raw lines (one array item per line) so spaces and
        // blank lines are preserved and the cursor stays put. Normalize (trim +
        // drop empty lines) only on blur, once the user is done editing.
        const handleArrayTextChange = (next: string) => {
          updateField(path, next.split("\n"))
        }
        const handleArrayTextBlur = (next: string) => {
          updateField(
            path,
            next
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
          )
        }

        if (lastKey === "highlights" && structuredResume) {
          const parentEntry = getValueAtPath(structuredResume, path.slice(0, -1))
          return (
            <div className="space-y-2" key={path.join(".")}>
              {!hideOwnLabel && <Label>{toTitleCase(label)}</Label>}
              <SuggestionGroup
                suggestions={suggestionsForPath(path)}
                onKeep={keepSuggestion}
                onDiscard={discardSuggestion}
              />
              <EnhanceableTextarea
                value={formatBulletsForDisplay(value)}
                onChange={(next) => updateField(path, parseBulletsRaw(next))}
                onBlur={(next) => updateField(path, parseBulletsClean(next))}
                kind="highlights"
                context={{ entry: parentEntry }}
                rows={rows}
              />
            </div>
          )
        }

        return (
          <div className="space-y-2" key={path.join(".")}>
            {!hideOwnLabel && <Label>{toTitleCase(label)}</Label>}
            <SuggestionGroup
              suggestions={suggestionsForPath(path)}
              onKeep={keepSuggestion}
              onDiscard={discardSuggestion}
            />
            {typeof lastKey === "string" && SKILL_KEY_SET.has(lastKey.toLowerCase()) ? (
              <div className="space-y-1.5">
                <TagInput
                  value={(value as JsonPrimitive[])
                    .map((item) => (item == null ? "" : String(item)))
                    .filter((item) => item.trim().length > 0)}
                  onChange={(next) => updateField(path, next)}
                />
                <p className="text-muted-foreground text-xs">
                  Press <kbd className="bg-muted rounded px-1 font-mono text-[10px]">Enter</kbd> or
                  comma to add · double-click a skill to edit · drag to reorder
                </p>
              </div>
            ) : (
              <Textarea
                value={textValue}
                rows={rows}
                onChange={(event) => handleArrayTextChange(event.target.value)}
                onBlur={(event) => handleArrayTextBlur(event.target.value)}
              />
            )}
          </div>
        )
      }

      const singular = singularLabel(typeof lastKey === "string" ? lastKey : "", label)
      const addEntry = () => {
        const template = typeof lastKey === "string" ? ENTRY_TEMPLATES[lastKey] : undefined
        const model = value.length > 0 ? value[value.length - 1] : template
        updateField(path, [...value, blankEntry(model ?? {})])
      }
      const removeEntry = (index: number) => {
        updateField(
          path,
          value.filter((_, i) => i !== index)
        )
      }

      return (
        <div className="space-y-3" key={path.join(".")}>
          {!hideOwnLabel && <Label>{toTitleCase(label)}</Label>}
          {value.length === 0 && (
            <p className="text-muted-foreground text-sm">No entries yet.</p>
          )}
          {value.map((item, index) => (
            <div key={`${path.join(".")}.${index}`} className="relative rounded-md border p-3 pt-9">
              <button
                type="button"
                onClick={() => removeEntry(index)}
                aria-label={`Remove ${singular.toLowerCase()} ${index + 1}`}
                title="Remove entry"
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive absolute top-2 right-2 inline-flex size-7 items-center justify-center rounded-md transition-colors"
              >
                <Trash2 className="size-3.5" />
              </button>
              {isJsonObject(item) ? (
                <div className="space-y-3">
                  {Object.entries(item).map(([childKey, childValue]) =>
                    renderNode(childKey, childValue, [...path, index, childKey])
                  )}
                </div>
              ) : (
                <Input
                  value={item == null ? "" : String(item)}
                  onChange={(event) => updateField([...path, index], event.target.value)}
                />
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addEntry}>
            <Plus />
            Add {singular}
          </Button>
        </div>
      )
    }

    if (isJsonObject(value)) {
      if (topLevel) {
        return (
          <Card key={path.join(".")}>
            <CardHeader>
              <CardTitle className="text-base">{toTitleCase(label)}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(value).map(([childKey, childValue]) =>
                renderNode(childKey, childValue, [...path, childKey])
              )}
            </CardContent>
          </Card>
        )
      }

      return (
        <div className="space-y-3 rounded-md border p-3" key={path.join(".")}>
          <Label>{toTitleCase(label)}</Label>
          {Object.entries(value).map(([childKey, childValue]) =>
            renderNode(childKey, childValue, [...path, childKey])
          )}
        </div>
      )
    }

    const primitiveValue = value == null ? "" : String(value)
    const isLongText = primitiveValue.length > 120 || primitiveValue.includes("\n")
    const lastKey = path[path.length - 1]
    const isSummary =
      typeof lastKey === "string" && SUMMARY_KEY_SET.has(lastKey) && structuredResume !== null

    if (isSummary && structuredResume) {
      return (
        <div className="space-y-2" key={path.join(".")}>
          <Label>{toTitleCase(label)}</Label>
          <SuggestionGroup
            suggestions={suggestionsForPath(path)}
            onKeep={keepSuggestion}
            onDiscard={discardSuggestion}
          />
          <EnhanceableTextarea
            value={primitiveValue}
            onChange={(next) => updateField(path, next)}
            kind="summary"
            context={{ resumeData: structuredResume }}
            rows={5}
          />
        </div>
      )
    }

    return (
      <div className="space-y-2" key={path.join(".")}>
        <Label>{toTitleCase(label)}</Label>
        {isLongText ? (
          <Textarea
            value={primitiveValue}
            rows={5}
            onChange={(event) => updateField(path, event.target.value)}
          />
        ) : (
          <Input
            value={primitiveValue}
            onChange={(event) => updateField(path, event.target.value)}
          />
        )}
      </div>
    )
  }

  const renderBasics = (): React.ReactNode => {
    if (!structuredResume) return null
    const data = structuredResume
    const stringAt = (key: string) => (typeof data[key] === "string" ? (data[key] as string) : "")
    const links = Array.isArray(data.links) ? (data.links as JsonValue[]) : []
    const extras = Object.entries(data).filter(
      ([key, value]) =>
        (typeof value !== "object" || value === null) && !BASICS_HANDLED_KEYS.has(key)
    )

    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="basics-name">Full Name</Label>
            <Input
              id="basics-name"
              value={stringAt("name")}
              placeholder="Jane Doe"
              onChange={(event) => updateField(["name"], event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="basics-email">Email</Label>
            <Input
              id="basics-email"
              type="email"
              value={stringAt("email")}
              placeholder="jane@example.com"
              onChange={(event) => updateField(["email"], event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="basics-phone">Phone</Label>
            <Input
              id="basics-phone"
              value={stringAt("phone")}
              placeholder="+1 555 000 1234"
              onChange={(event) => updateField(["phone"], event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="basics-location">Location</Label>
            <Input
              id="basics-location"
              value={stringAt("location")}
              placeholder="City, Country"
              onChange={(event) => updateField(["location"], event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Social Links</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => updateField(["links"], [...links, { label: "", url: "" }])}
            >
              <Plus />
              Add link
            </Button>
          </div>
          {links.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No links yet. Add LinkedIn, GitHub, a portfolio, etc.
            </p>
          ) : (
            <div className="space-y-2">
              {links.map((entry, index) => {
                const obj = isJsonObject(entry) ? entry : {}
                const label = typeof obj.label === "string" ? obj.label : ""
                const url =
                  typeof obj.url === "string" ? obj.url : typeof entry === "string" ? entry : ""
                return (
                  <div key={index} className="flex items-start gap-2">
                    <Input
                      className="sm:max-w-[160px]"
                      value={label}
                      placeholder="Label (e.g. LinkedIn)"
                      onChange={(event) => updateField(["links", index, "label"], event.target.value)}
                    />
                    <Input
                      className="flex-1"
                      value={url}
                      placeholder="https://..."
                      onChange={(event) => updateField(["links", index, "url"], event.target.value)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove link"
                      onClick={() =>
                        updateField(
                          ["links"],
                          links.filter((_, i) => i !== index)
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {extras.length > 0 && (
          <div className="space-y-4 border-t pt-4">
            {extras.map(([key, value]) => renderNode(key, value, [key]))}
          </div>
        )}
      </div>
    )
  }

  const renderSectionBody = (section: EditSection): React.ReactNode => {
    if (!structuredResume) return null

    if (section.kind === "basics") {
      return renderBasics()
    }

    const value = structuredResume[section.id]
    if (isJsonObject(value)) {
      return Object.entries(value).map(([childKey, childValue]) =>
        renderNode(childKey, childValue, [section.id, childKey])
      )
    }

    // Array (or fallback) section: hide the inner label since the panel header shows it.
    return renderNode(section.label, value, [section.id], false, true)
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleStartFromScratch = () => {
    setStructuredResume(structuredClone(EMPTY_RESUME_SCAFFOLD))
    setPdfPageImages(null)
    setPreviewTab("new")
    setActiveSectionId(BASICS_SECTION_ID)
    setCurrentStep(2)
    setMaxVisitedStep((m) => (m < 2 ? 2 : m))
  }

  const handleResumeUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF resume.")
      return
    }

    setIsUploadingResume(true)
    setIsRenderingSnapshot(true)
    setStructuredResume(null)
    setPdfPageImages(null)
    setCurrentStep(1)
    setMaxVisitedStep(1)
    setPreviewTab("new")

    try {
      const { text: unstructuredResumeData, images } = await processPdf(file)
      setPdfPageImages(images)
      setIsRenderingSnapshot(false)

      if (unstructuredResumeData.trim().length < 20) {
        toast.error("Uploaded resume has too little text to structure.")
        return
      }

      const response = await api<StructureResponse>("resumes/structure", {
        method: "POST",
        body: { unstructuredResumeData },
      })

      if (!response?.data || typeof response.data !== "object") {
        toast.error("Failed to structure resume data.")
        return
      }

      setStructuredResume(normalizeContactData(response.data))
      setTitle(
        (prev) =>
          prev || guessCandidateName(response.data) || file.name.replace(/\.pdf$/i, "")
      )
      toast.success("Resume structured from backend response.")
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not structure resume from uploaded PDF."
      toast.error(message)
      setPdfPageImages(null)
    } finally {
      setIsUploadingResume(false)
      setIsRenderingSnapshot(false)
      event.target.value = ""
    }
  }

  const canAdvanceFromStep1 = Boolean(structuredResume) && Boolean(pdfPageImages)
  const canAdvanceFromStep2 =
    Boolean(structuredResume) && (!isNewResume || title.trim().length > 0)

  if (isPrefill && isLoadingSource) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">Edit as New Version</h1>
          <Button variant="outline" asChild>
            <Link href={`/resume/versions/${resumeId}`}>Back to Resume</Link>
          </Button>
        </div>
        <div className="text-muted-foreground flex items-center justify-center gap-2 py-24 text-sm">
          <RefreshCw className="size-4 animate-spin" />
          Loading version…
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {isPrefill
              ? sourceVersionNumber
                ? `Edit Version v${sourceVersionNumber}`
                : "Edit Version"
              : isNewResume
                ? "Create Resume"
                : "New Version"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isPrefill
              ? "Tweak the fields, then save as a new version or update this one."
              : "Upload, edit, and pick a template — then save."}
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href={resumeId ? `/resume/versions/${resumeId}` : "/resume/versions"}>
            {resumeId ? "Back to Resume" : "Back to Versions"}
          </Link>
        </Button>
      </div>

      <Stepper
        steps={editSteps}
        current={currentStep}
        maxVisited={maxVisitedStep}
        onStepClick={goToStep}
      />

      {currentStep === 1 && (
        <div className="space-y-6">
          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium">Upload resume PDF</p>
                <p className="text-muted-foreground text-sm">
                  We extract the text and structure it via the backend.
                </p>
              </div>
              <div className="flex w-full justify-end sm:w-auto">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={handleResumeUpload}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleUploadClick}
                  disabled={isUploadingResume}
                >
                  {isUploadingResume ? "Uploading..." : "Upload Resume (PDF)"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <div className="bg-border h-px flex-1" />
            <span className="text-muted-foreground text-xs">or</span>
            <div className="bg-border h-px flex-1" />
          </div>

          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-4 pt-6 sm:flex-row sm:items-center">
              <div>
                <p className="font-medium">Start from scratch</p>
                <p className="text-muted-foreground text-sm">
                  Skip the upload and fill in your details manually.
                </p>
              </div>
              <div className="flex w-full justify-end sm:w-auto">
                <Button
                  type="button"
                  onClick={handleStartFromScratch}
                  disabled={isUploadingResume}
                >
                  Start from scratch
                  <ArrowRight />
                </Button>
              </div>
            </CardContent>
          </Card>

          {(isRenderingSnapshot || pdfPageImages) && (
            <Card>
              <CardHeader>
                <CardTitle>Original Resume</CardTitle>
                <CardDescription>What you uploaded — for reference.</CardDescription>
              </CardHeader>
              <CardContent>
                {isRenderingSnapshot && !pdfPageImages ? (
                  <p className="text-muted-foreground text-sm">Rendering preview…</p>
                ) : pdfPageImages ? (
                  <PdfSnapshot images={pdfPageImages} />
                ) : null}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end">
            <Button type="button" onClick={advance} disabled={!canAdvanceFromStep1}>
              Continue to Edit
              <ArrowRight />
            </Button>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Edit Extracted Information</h2>
            <p className="text-muted-foreground text-sm">
              Adjust the structured fields. Changes flow through to the template preview.
            </p>
          </div>

          {isPrefill && sortedVersions.length > 1 && (
            <div className="space-y-1.5">
              <Label>Base version</Label>
              <div className="flex items-center gap-2">
                <VersionPicker
                  versions={sortedVersions}
                  value={baseVersionId}
                  latestVersionId={latestVersionId}
                  disabled={isSwitchingBase}
                  onChange={handleBaseVersionChange}
                />
                {isSwitchingBase && (
                  <Loader2 className="text-muted-foreground size-4 animate-spin" />
                )}
              </div>
              <p className="text-muted-foreground text-xs">
                Start from any version — switching discards unsaved edits.
              </p>
            </div>
          )}

          {jobApplicationId && sourceVersionId && tailorCompany && structuredResume && (
            <div className="border-primary/30 bg-primary/5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
              <div className="flex items-start gap-3">
                <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <Wand2 className="size-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Tailor for {tailorCompany}</p>
                  <p className="text-muted-foreground text-xs">
                    {suggestions.length > 0
                      ? `${suggestions.length} suggestion${
                          suggestions.length === 1 ? "" : "s"
                        } pending — keep or discard each in the highlighted sections.`
                      : "Suggest changes across your summary, skills, experience, and projects. Keep or discard each inline, then save as a new version."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {application?.jobDescription?.trim() && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setMatchOpen(true)}
                    disabled={isTailoring}
                  >
                    <Gauge />
                    Analyze match
                  </Button>
                )}
                {suggestions.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={discardAllSuggestions}
                    disabled={isTailoring}
                  >
                    <Undo2 />
                    Discard all
                  </Button>
                )}
                <Button type="button" size="sm" onClick={handleTailor} disabled={isTailoring}>
                  {isTailoring ? <Loader2 className="animate-spin" /> : <Wand2 />}
                  {suggestions.length > 0 ? "Re-tailor" : "Tailor for this role"}
                </Button>
              </div>
            </div>
          )}

          {isNewResume ? (
            <div className="space-y-2">
              <Label htmlFor="resumeTitle">Resume Title</Label>
              <Input
                id="resumeTitle"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Frontend Engineer Resume"
                required
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="changeSummary">Change Summary</Label>
              <div className="relative">
                <Input
                  id="changeSummary"
                  value={changeSummary}
                  onChange={(event) => setChangeSummary(event.target.value)}
                  placeholder="What changed in this version? (optional)"
                  maxLength={150}
                  disabled={isSummarizing}
                  className={isPrefill ? "pr-10" : undefined}
                />
                {isPrefill && (
                  <button
                    type="button"
                    onClick={handleGenerateChangeSummary}
                    disabled={isSummarizing || !structuredResume}
                    title="Summarize changes with AI"
                    aria-label="Summarize changes with AI"
                    className="text-muted-foreground hover:bg-muted hover:text-foreground absolute top-1/2 right-1.5 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSummarizing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                  </button>
                )}
              </div>
              <p className="text-muted-foreground text-xs">
                {isPrefill
                  ? "Optional — write your own, tap the ✨ to summarize your edits, or leave blank."
                  : "Optional — leave blank and we'll summarize the changes for you."}
              </p>
            </div>
          )}

          {!structuredResume ? (
            <p className="text-muted-foreground text-sm">Upload a resume first.</p>
          ) : editSections.length === 0 ? (
            <p className="text-muted-foreground text-sm">No fields to edit.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-[220px_1fr]">
              <nav className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
                {editSections.map((section) => {
                  const Icon = getSectionIcon(section.id)
                  const isActive = section.id === activeSection?.id
                  // Summary suggestions surface inside the Basics section.
                  const pending =
                    section.kind === "basics"
                      ? suggestions.filter(
                          (s) =>
                            typeof s.path[0] === "string" &&
                            SUMMARY_KEY_SET.has((s.path[0] as string).toLowerCase())
                        ).length
                      : suggestions.filter((s) => s.path[0] === section.id).length
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSectionId(section.id)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors md:w-full",
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{section.label}</span>
                      {pending > 0 && (
                        <span className="bg-primary/15 text-primary ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-semibold">
                          {pending}
                        </span>
                      )}
                    </button>
                  )
                })}
              </nav>

              <div className="rounded-xl border">
                <div className="border-b px-5 py-3">
                  <h3 className="font-semibold">{activeSection?.label}</h3>
                </div>
                <div className="max-h-[600px] space-y-4 overflow-auto p-5">
                  {activeSection && renderSectionBody(activeSection)}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between gap-2">
            {isPrefill ? (
              <span />
            ) : (
              <Button type="button" variant="outline" onClick={() => goToStep(1)}>
                <ArrowLeft />
                Back
              </Button>
            )}
            <Button type="button" onClick={advance} disabled={!canAdvanceFromStep2}>
              Continue to Preview
              <ArrowRight />
            </Button>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ButtonGroup>
              {pdfPageImages && (
                <Button
                  type="button"
                  size="sm"
                  variant={previewTab === "original" ? "default" : "outline"}
                  onClick={() => setPreviewTab("original")}
                >
                  Original
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                variant={previewTab === "new" ? "default" : "outline"}
                onClick={() => setPreviewTab("new")}
              >
                New
              </Button>
              {sourceData && (
                <Button
                  type="button"
                  size="sm"
                  variant={previewTab === "changes" ? "default" : "outline"}
                  onClick={() => setPreviewTab("changes")}
                >
                  Changes
                </Button>
              )}
            </ButtonGroup>
            <TemplatePicker value={templateId} onChange={setTemplateId} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {previewTab === "original"
                  ? "Original"
                  : previewTab === "changes"
                    ? sourceVersionNumber
                      ? `Changes since v${sourceVersionNumber}`
                      : "Changes"
                    : "New"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!structuredResume ? (
                <p className="text-muted-foreground text-sm">No resume data yet.</p>
              ) : previewTab === "original" ? (
                <PdfSnapshot images={pdfPageImages ?? []} />
              ) : previewTab === "changes" ? (
                changeGroups.length > 0 ? (
                  <DiffList groups={changeGroups} />
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No changes yet — edit a field to see the difference.
                  </p>
                )
              ) : (
                <div className="max-h-[820px] overflow-auto rounded-md bg-[#f1f5f9] p-4 text-[#0f172a]">
                  <SelectedTemplate data={structuredResume} />
                </div>
              )}
            </CardContent>
          </Card>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleDownloadPdf}
            disabled={!structuredResume || pdfDownloading}
          >
            <Download />
            {pdfDownloading ? "Generating..." : "Download PDF"}
          </Button>

          <div className="flex justify-between gap-2">
            <Button type="button" variant="outline" onClick={() => goToStep(2)}>
              <ArrowLeft />
              Back to Edit
            </Button>
            {isPrefill ? (
              <ButtonGroup>
                <Button
                  type="button"
                  onClick={() => handleSave("new")}
                  disabled={!structuredResume || isSaving}
                >
                  <Save />
                  {isSaving ? "Saving..." : "Save as New Version"}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      aria-label="More save options"
                      disabled={!structuredResume || isSaving}
                    >
                      <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setConfirmUpdateOpen(true)}>
                      <RefreshCw />
                      Update this version
                      {sourceVersionNumber ? ` (v${sourceVersionNumber})` : ""}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </ButtonGroup>
            ) : (
              <Button
                type="button"
                onClick={() => handleSave("new")}
                disabled={
                  !structuredResume || isSaving || (isNewResume && title.trim().length === 0)
                }
              >
                <Save />
                {isSaving ? "Saving..." : isNewResume ? "Create Resume" : "Save Version"}
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmUpdateOpen}
        onOpenChange={setConfirmUpdateOpen}
        title={sourceVersionNumber ? `Update version v${sourceVersionNumber}?` : "Update this version?"}
        description="This overwrites the current version in place and can't be undone. To keep the original, use “Save as New Version” instead."
        confirmLabel={isSaving ? "Updating..." : "Update version"}
        onConfirm={() => handleSave("update")}
        isConfirming={isSaving}
        destructive
      />

      <ConfirmDialog
        open={pendingBaseVersionId != null}
        onOpenChange={(open) => !open && setPendingBaseVersionId(null)}
        title="Switch base version?"
        description="Your in-progress edits will be discarded and the selected version will be loaded fresh."
        confirmLabel="Switch version"
        onConfirm={() => {
          if (pendingBaseVersionId) switchBase(pendingBaseVersionId)
          setPendingBaseVersionId(null)
        }}
        destructive
      />

      {application && (
        <ResumeMatchSheet
          open={matchOpen}
          onOpenChange={setMatchOpen}
          application={application}
          resumeVersionId={baseVersionId}
          resumeData={structuredResume ?? undefined}
          onTailor={() => {
            setMatchOpen(false)
            handleTailor()
          }}
        />
      )}
    </div>
  )
}

export default function CreateResumeVersionPage() {
  return (
    <Suspense fallback={null}>
      <CreateResumeVersionContent />
    </Suspense>
  )
}
