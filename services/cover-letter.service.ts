import { api } from "./api"
import type { LocationType } from "./job-application.service"
import type { ResumeVersion } from "./resume.service"

export type CoverLetterTone = "PROFESSIONAL" | "CONVERSATIONAL" | "ENTHUSIASTIC" | "CONCISE"

// The parent application data the backend joins onto every cover letter so
// the client can label it and render the applicant's name in the PDF. The
// CoverLetter row no longer stores job title / company / resume itself.
export interface CoverLetterApplicationRef {
  jobTitle: string
  companyName: string
  location?: string
  locationType?: LocationType | null
  jobDescription?: string
  resumeVersion?: Pick<ResumeVersion, "resumeData"> | null
}

export interface CoverLetter {
  id: string
  userId: string
  jobApplicationId: string
  content: string
  tone: CoverLetterTone
  customInstructions: string
  createdAt: string
  updatedAt: string
  jobApplication?: CoverLetterApplicationRef | null
}

export interface CoverLetterScore {
  overallScore: number
  breakdown?: unknown
  feedback?: unknown
}

// A cover letter is always created in the context of a job application, which
// already holds the JD, company, job title, and resume version. When `content`
// is provided the letter is saved verbatim (user-written); otherwise the
// backend generates it with AI.
export interface GenerateCoverLetterPayload {
  tone?: CoverLetterTone
  customInstructions?: string
  content?: string
}

export interface UpdateCoverLetterPayload {
  content?: string
  tone?: CoverLetterTone
  customInstructions?: string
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

export const coverLetterService = {
  listCoverLetters: async (): Promise<CoverLetter[]> => {
    const response = await api<ListEnvelope<CoverLetter>>("cover-letters", { method: "GET" })
    return response.data ?? []
  },

  listCoverLettersForApplication: async (jobApplicationId: string): Promise<CoverLetter[]> => {
    const response = await api<ListEnvelope<CoverLetter>>(
      `job-applications/${jobApplicationId}/cover-letters`,
      { method: "GET" }
    )
    return response.data ?? []
  },

  getCoverLetter: async (id: string): Promise<CoverLetter> => {
    const response = await api<Envelope<CoverLetter>>(`cover-letters/${id}`, { method: "GET" })
    return response.data
  },

  generateForApplication: async (
    jobApplicationId: string,
    payload: GenerateCoverLetterPayload
  ): Promise<CoverLetter> => {
    const response = await api<Envelope<CoverLetter>>(
      `job-applications/${jobApplicationId}/cover-letters`,
      { method: "POST", body: payload }
    )
    return response.data
  },

  updateCoverLetter: async (
    id: string,
    payload: UpdateCoverLetterPayload
  ): Promise<CoverLetter> => {
    const response = await api<Envelope<CoverLetter>>(`cover-letters/${id}`, {
      method: "PATCH",
      body: payload,
    })
    return response.data
  },

  deleteCoverLetter: async (id: string): Promise<void> => {
    await api(`cover-letters/${id}`, { method: "DELETE" })
  },

  scoreCoverLetterById: async (id: string): Promise<CoverLetterScore> => {
    const response = await api<Envelope<CoverLetterScore>>(`cover-letters/${id}/score`, {
      method: "GET",
    })
    return response.data
  },
}
