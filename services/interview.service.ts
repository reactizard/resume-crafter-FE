import { api } from "./api"

export interface InterviewQuestion {
  category: string
  question: string
  talkingPoints: string[]
}

export interface GenerateInterviewQuestionsPayload {
  resumeData: Record<string, unknown>
  jobDescription?: string
}

export const interviewService = {
  generateInterviewQuestions: async (
    payload: GenerateInterviewQuestionsPayload
  ): Promise<InterviewQuestion[]> => {
    const response = await api<{ status: string; data: { questions: InterviewQuestion[] } }>(
      "interview/questions",
      { method: "POST", body: payload }
    )
    return response.data.questions ?? []
  },
}
