import { api } from "./api"

export interface ResumeReviewResult {
  overallScore: number
  breakdown?: Record<string, number>
  matchedKeywords: string[]
  missingKeywords: string[]
  suggestions: string[]
}

export interface ReviewResumePayload {
  resumeData: Record<string, unknown>
  jobDescription: string
}

export const resumeReviewService = {
  reviewResume: async (payload: ReviewResumePayload): Promise<ResumeReviewResult> => {
    const response = await api<{ status: string; data: ResumeReviewResult }>("resumes/review", {
      method: "POST",
      body: payload,
    })
    return response.data
  },
}
