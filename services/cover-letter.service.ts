import { api } from "./api"

export interface CoverLetter {
  id: string
  userId: string
  jobTitle: string
  companyName: string
  content: string
  jobDescription?: string
  createdAt: string
  updatedAt: string
}

interface ListEnvelope<T> {
  status: string
  results: number
  data: T[]
}

export const coverLetterService = {
  listCoverLetters: async (): Promise<CoverLetter[]> => {
    const response = await api<ListEnvelope<CoverLetter>>("cover-letters", { method: "GET" })
    return response.data ?? []
  },
}
