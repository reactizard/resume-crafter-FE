import { api } from "./api"
import type { ResumeVersion } from "./resume.service"

export type LocationType = "ONSITE" | "REMOTE" | "HYBRID"

// Known job-posting sources, mirroring the backend's JOB_SOURCES. The backend
// derives the stored `source` name from a posting URL; this is the canonical
// option set for the tracker's source filter (custom hosts a user has saved are
// unioned in at render time). Expand as more boards are supported.
export const JOB_SOURCES = ["LinkedIn", "Glassdoor", "Indeed"] as const

export type ApplicationStatus =
  | "SAVED"
  | "READY_TO_APPLY"
  | "APPLIED"
  | "INTERVIEWING"
  | "OFFER"
  | "HIRED"
  | "REJECTED"
  | "WITHDRAWN"

// Ordered pipeline + display metadata. `dot`/`badge` are Tailwind classes so
// the same palette is reused by the tracker badge and the inline picker.
// `description` is the plain-English meaning of each stage.
export const APPLICATION_STATUSES: {
  value: ApplicationStatus
  label: string
  description: string
  badge: string
  dot: string
}[] = [
  {
    value: "SAVED",
    label: "Saved",
    description: "Job imported from LinkedIn/Indeed",
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    dot: "bg-slate-400",
  },
  {
    value: "READY_TO_APPLY",
    label: "Ready to apply",
    description: "Resume & cover letter prepared",
    badge: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
    dot: "bg-violet-500",
  },
  {
    value: "APPLIED",
    label: "Applied",
    description: "Application submitted",
    badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  {
    value: "INTERVIEWING",
    label: "Interviewing",
    description: "One or more interview rounds",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  {
    value: "OFFER",
    label: "Offer",
    description: "Offer received",
    badge: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    dot: "bg-teal-500",
  },
  {
    value: "HIRED",
    label: "Hired",
    description: "Accepted the offer and joined",
    badge: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    dot: "bg-green-500",
  },
  {
    value: "REJECTED",
    label: "Rejected",
    description: "Company rejected application",
    badge: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    dot: "bg-red-500",
  },
  {
    value: "WITHDRAWN",
    label: "Withdrawn",
    description: "You decided not to continue",
    badge: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
    dot: "bg-zinc-400",
  },
]

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; description: string; badge: string; dot: string }
> = Object.fromEntries(
  APPLICATION_STATUSES.map((s) => [
    s.value,
    { label: s.label, description: s.description, badge: s.badge, dot: s.dot },
  ])
) as Record<
  ApplicationStatus,
  { label: string; description: string; badge: string; dot: string }
>

export interface JobApplication {
  id: string
  userId: string
  resumeVersionId: string | null
  jobTitle: string
  companyName: string
  location: string
  locationType: LocationType | null
  status: ApplicationStatus
  source: string
  sourceUrl: string | null
  jobDescription: string
  notes: string
  createdAt: string
  updatedAt: string
  // Populated only by GET /:id (detail), not by the list endpoint.
  resumeVersion?: ResumeVersion | null
}

export interface CreateJobApplicationPayload {
  resumeVersionId?: string | null
  jobTitle: string
  companyName: string
  location?: string
  locationType?: LocationType | null
  status?: ApplicationStatus
  sourceUrl?: string | null
  jobDescription?: string
  notes?: string
}

export type UpdateJobApplicationPayload = Partial<CreateJobApplicationPayload>

export interface ResumeMatchResult {
  overallScore: number
  breakdown: {
    skillsMatch: number
    experienceMatch: number
    keywordMatch: number
  }
  matchedKeywords: string[]
  missingKeywords: string[]
  suggestions: string[]
}

interface ListEnvelope<T> {
  status: string
  results: number
  data: T[]
}

interface PaginatedEnvelope<T> extends ListEnvelope<T> {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedJobApplications {
  data: JobApplication[]
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface JobApplicationFilters {
  search?: string
  status?: ApplicationStatus
  // Multiple sources are OR'd together server-side.
  sources?: string[]
  locationType?: LocationType
}

interface Envelope<T> {
  status: string
  data: T
}

export const jobApplicationService = {
  listJobApplications: async (): Promise<JobApplication[]> => {
    const response = await api<ListEnvelope<JobApplication>>("job-applications", { method: "GET" })
    return response.data ?? []
  },

  // Page-based list for the tracker. Passing page/limit opts into the
  // paginated backend response (the no-arg list above stays a full fetch).
  // Optional search + filters narrow the results server-side (across all pages).
  listJobApplicationsPage: async ({
    page,
    limit,
    search,
    status,
    sources,
    locationType,
  }: {
    page: number
    limit: number
  } & JobApplicationFilters): Promise<PaginatedJobApplications> => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (search) query.set("search", search)
    if (status) query.set("status", status)
    if (sources && sources.length) query.set("source", sources.join(","))
    if (locationType) query.set("locationType", locationType)
    const response = await api<PaginatedEnvelope<JobApplication>>(
      `job-applications?${query.toString()}`,
      { method: "GET" }
    )
    return {
      data: response.data ?? [],
      page: response.page,
      limit: response.limit,
      total: response.total,
      totalPages: response.totalPages,
    }
  },

  // Distinct source names the user has, for the tracker's source filter.
  listJobApplicationSources: async (): Promise<string[]> => {
    const response = await api<ListEnvelope<string>>("job-applications/sources", {
      method: "GET",
    })
    return response.data ?? []
  },

  getJobApplication: async (id: string): Promise<JobApplication> => {
    const response = await api<Envelope<JobApplication>>(`job-applications/${id}`, {
      method: "GET",
    })
    return response.data
  },

  createJobApplication: async (payload: CreateJobApplicationPayload): Promise<JobApplication> => {
    const response = await api<Envelope<JobApplication>>("job-applications", {
      method: "POST",
      body: payload,
    })
    return response.data
  },

  updateJobApplication: async (
    id: string,
    payload: UpdateJobApplicationPayload
  ): Promise<JobApplication> => {
    const response = await api<Envelope<JobApplication>>(`job-applications/${id}`, {
      method: "PATCH",
      body: payload,
    })
    return response.data
  },

  deleteJobApplication: async (id: string): Promise<void> => {
    await api(`job-applications/${id}`, { method: "DELETE" })
  },

  // Reads a previously stored analysis without triggering a new one — returns
  // null when nothing is stored yet. Lets a page show an existing score on load
  // without spending an AI call.
  getStoredResumeMatch: async (
    appId: string,
    resumeVersionId?: string | null
  ): Promise<ResumeMatchResult | null> => {
    const query = resumeVersionId ? `?resumeVersionId=${resumeVersionId}` : ""
    const response = await api<Envelope<ResumeMatchResult | null>>(
      `job-applications/${appId}/resume-match${query}`,
      { method: "GET" }
    )
    return response.data ?? null
  },

  // Ephemeral resume-vs-JD match analysis (score + gaps). Defaults to the
  // version attached to the application when resumeVersionId is omitted. Pass
  // `resumeData` to score live, unsaved editor content instead of a stored
  // version (it takes precedence server-side).
  analyzeResumeMatch: async (
    appId: string,
    resumeVersionId?: string | null,
    resumeData?: Record<string, unknown> | null
  ): Promise<ResumeMatchResult> => {
    const response = await api<Envelope<ResumeMatchResult>>(
      `job-applications/${appId}/resume-match`,
      {
        method: "POST",
        body: {
          resumeVersionId: resumeVersionId ?? undefined,
          resumeData: resumeData ?? undefined,
        },
      }
    )
    return response.data
  },

  // Returns a revised resumeData tailored to the application's JD. The caller
  // persists it as a new version via resumeService.createResumeVersion.
  tailorResume: async (
    appId: string,
    resumeVersionId?: string | null,
    customInstructions?: string
  ): Promise<Record<string, unknown>> => {
    const response = await api<Envelope<Record<string, unknown>>>(
      `job-applications/${appId}/tailor-resume`,
      {
        method: "POST",
        body: { resumeVersionId: resumeVersionId ?? undefined, customInstructions },
      }
    )
    return response.data
  },
}
