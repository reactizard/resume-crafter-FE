import { api } from "./api"
import type { ResumeVersion } from "./resume.service"

export type LocationType = "ONSITE" | "REMOTE" | "HYBRID"

export interface JobApplication {
  id: string
  userId: string
  resumeVersionId: string | null
  jobTitle: string
  companyName: string
  location: string
  locationType: LocationType | null
  jobDescription: string
  notes: string
  createdAt: string
  updatedAt: string
  // Populated only by GET /:id (detail), not by the list endpoint.
  resumeVersion?: ResumeVersion | null
}

export interface CreateJobApplicationPayload {
  resumeVersionId: string
  jobTitle: string
  companyName: string
  location?: string
  locationType?: LocationType | null
  jobDescription?: string
  notes?: string
}

export type UpdateJobApplicationPayload = Partial<CreateJobApplicationPayload>

interface ListEnvelope<T> {
  status: string
  results: number
  data: T[]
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
}
