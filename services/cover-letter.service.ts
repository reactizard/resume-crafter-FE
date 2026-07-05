import { api } from "./api"

export interface CoverLetter {
  id: string
  userId: string
  jobTitle: string
  companyName: string
  content: string
  resumeData?: Record<string, unknown>
  jobDescription?: string
  customInstructions?: string
  createdAt: string
  updatedAt: string
}

export interface CoverLetterScore {
  overallScore: number
  breakdown?: unknown
  feedback?: unknown
}

export interface CreateCoverLetterPayload {
  jobTitle: string
  companyName: string
  jobDescription: string
  resumeData: Record<string, unknown>
  customInstructions?: string
}

export interface UpdateCoverLetterPayload {
  content?: string
  jobTitle?: string
  companyName?: string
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

  getCoverLetter: async (id: string): Promise<CoverLetter> => {
    const response = await api<Envelope<CoverLetter>>(`cover-letters/${id}`, { method: "GET" })
    return response.data
  },

  createCoverLetter: async (payload: CreateCoverLetterPayload): Promise<CoverLetter> => {
    const response = await api<Envelope<CoverLetter>>("cover-letters", {
      method: "POST",
      body: payload,
    })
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
