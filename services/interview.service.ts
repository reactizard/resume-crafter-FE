import { api } from "./api"
import type { LocationType } from "./job-application.service"

export type InterviewCategory =
  | "RESUME"
  | "TECHNICAL"
  | "BEHAVIORAL"
  | "JOB_SPECIFIC"
  | "GAP_ANALYSIS"
  | "SYSTEM_DESIGN"

export type InterviewDifficulty = "JUNIOR" | "MID" | "SENIOR"

export interface InterviewQuestion {
  question: string
  category: InterviewCategory
  difficulty: InterviewDifficulty
  expectedTopics: string[]
  whyAsked: string
}

// The parent application summary the backend inlines on create + get.
export interface InterviewSetApplicationRef {
  id: string
  jobTitle: string
  companyName: string
  location?: string
  locationType?: LocationType | null
  jobDescription?: string
}

export interface InterviewSet {
  id: string
  userId: string
  jobApplicationId: string
  focusCategories: InterviewCategory[]
  focusTopics: string[]
  difficulty: InterviewDifficulty
  count: number
  questions: InterviewQuestion[]
  createdAt: string
  updatedAt: string
  jobApplication?: InterviewSetApplicationRef | null
}

export interface GenerateInterviewSetPayload {
  focusCategories?: InterviewCategory[]
  focusTopics?: string[]
  difficulty?: InterviewDifficulty
  count?: number
}

// Verbatim UI copy for each category (label + one-line description).
export const CATEGORY_META: Record<InterviewCategory, { label: string; description: string }> = {
  RESUME: {
    label: "Resume deep-dive",
    description: "Probes the projects and claims on your resume.",
  },
  TECHNICAL: {
    label: "Technical",
    description: "Core technical and coding fundamentals for the role.",
  },
  BEHAVIORAL: {
    label: "Behavioral",
    description: "Teamwork, conflict, and ownership — classic STAR prompts.",
  },
  JOB_SPECIFIC: {
    label: "Job-specific",
    description: "Tailored to this job description's requirements.",
  },
  GAP_ANALYSIS: {
    label: "Gap analysis",
    description: "Where your resume falls short of the job description.",
  },
  SYSTEM_DESIGN: {
    label: "System design",
    description: "Architecture and scaling — for senior / staff prep.",
  },
}

export const CATEGORY_ORDER: InterviewCategory[] = [
  "RESUME",
  "TECHNICAL",
  "BEHAVIORAL",
  "JOB_SPECIFIC",
  "GAP_ANALYSIS",
  "SYSTEM_DESIGN",
]

// Server default: everything except System Design.
export const DEFAULT_CATEGORIES: InterviewCategory[] = CATEGORY_ORDER.filter(
  (c) => c !== "SYSTEM_DESIGN"
)

export const DIFFICULTY_META: Record<InterviewDifficulty, { label: string }> = {
  JUNIOR: { label: "Junior" },
  MID: { label: "Mid" },
  SENIOR: { label: "Senior" },
}

export const DIFFICULTY_ORDER: InterviewDifficulty[] = ["JUNIOR", "MID", "SENIOR"]

export const MAX_FOCUS_TOPICS = 5
export const MAX_TOPIC_LENGTH = 40
export const MIN_COUNT = 1
export const MAX_COUNT = 15
export const DEFAULT_COUNT = 8

export function categoryLabel(category: InterviewCategory): string {
  return CATEGORY_META[category]?.label ?? category
}

interface ListEnvelope<T> {
  status: string
  results: number
  data: T[]
}

interface Envelope<T> {
  status: string
  data: T
}

export const interviewService = {
  // Every interview set the user has (with parent application summary), for the
  // Interview Prep overview grouped by role.
  listAll: async (): Promise<InterviewSet[]> => {
    const response = await api<ListEnvelope<InterviewSet>>("interview-sets", { method: "GET" })
    return response.data ?? []
  },

  listForApplication: async (jobApplicationId: string): Promise<InterviewSet[]> => {
    const response = await api<ListEnvelope<InterviewSet>>(
      `job-applications/${jobApplicationId}/interview-sets`,
      { method: "GET" }
    )
    return response.data ?? []
  },

  getInterviewSet: async (id: string): Promise<InterviewSet> => {
    const response = await api<Envelope<InterviewSet>>(`interview-sets/${id}`, { method: "GET" })
    return response.data
  },

  generateForApplication: async (
    jobApplicationId: string,
    payload: GenerateInterviewSetPayload
  ): Promise<InterviewSet> => {
    const response = await api<Envelope<InterviewSet>>(
      `job-applications/${jobApplicationId}/interview-sets`,
      { method: "POST", body: payload }
    )
    return response.data
  },

  deleteInterviewSet: async (id: string): Promise<void> => {
    await api(`interview-sets/${id}`, { method: "DELETE" })
  },
}
