import { api } from "./api"

export interface Resume {
  id: string
  userId: string
  title: string
  createdAt: string
  updatedAt: string
  _count?: { versions: number }
}

export interface ResumeVersion {
  id: string
  userId: string
  resumeId: string
  versionNumber: number
  resumeData: Record<string, unknown>
  changeSummary: string
  createdAt: string
  updatedAt: string
}

interface ListEnvelope<T> {
  status: string
  results: number
  data: T[]
}

interface CreateResumeEnvelope {
  status: string
  data: { resume: Resume }
}

interface VersionEnvelope {
  status: string
  data: ResumeVersion
}

export interface CreateResumePayload {
  title: string
}

export interface CreateResumeVersionPayload {
  resumeData: Record<string, unknown>
  changeSummary?: string
}

export const resumeService = {
  listResumes: async (): Promise<Resume[]> => {
    const response = await api<ListEnvelope<Resume>>("resumes", { method: "GET" })
    return response.data ?? []
  },

  createResume: async (payload: CreateResumePayload): Promise<Resume> => {
    const response = await api<CreateResumeEnvelope>("resumes", {
      method: "POST",
      body: payload,
    })
    return response.data.resume
  },

  // Renames a resume. Only the title is editable — content lives in versions.
  updateResume: async (resumeId: string, payload: { title: string }): Promise<Resume> => {
    const response = await api<{ status: string; data: Resume }>(`resumes/${resumeId}`, {
      method: "PATCH",
      body: payload,
    })
    return response.data
  },

  // Deletes a resume and, via DB cascade, all of its versions. Job
  // applications that used those versions are kept but lose their resume link.
  deleteResume: async (resumeId: string): Promise<void> => {
    await api(`resumes/${resumeId}`, { method: "DELETE" })
  },

  listResumeVersions: async (resumeId: string): Promise<ResumeVersion[]> => {
    const response = await api<ListEnvelope<ResumeVersion>>(`resumes/${resumeId}/versions`, {
      method: "GET",
    })
    return response.data ?? []
  },

  createResumeVersion: async (
    resumeId: string,
    payload: CreateResumeVersionPayload
  ): Promise<ResumeVersion> => {
    const response = await api<VersionEnvelope>(`resumes/${resumeId}/versions`, {
      method: "POST",
      body: payload,
    })
    return response.data
  },

  getResumeVersion: async (resumeId: string, versionId: string): Promise<ResumeVersion> => {
    const response = await api<VersionEnvelope>(
      `resumes/${resumeId}/versions/${versionId}`,
      { method: "GET" }
    )
    return response.data
  },

  // Update a version in place (same versionNumber). At least one field required.
  updateResumeVersion: async (
    resumeId: string,
    versionId: string,
    payload: { resumeData?: Record<string, unknown>; changeSummary?: string }
  ): Promise<ResumeVersion> => {
    const response = await api<VersionEnvelope>(`resumes/${resumeId}/versions/${versionId}`, {
      method: "PATCH",
      body: payload,
    })
    return response.data
  },

  deleteResumeVersion: async (resumeId: string, versionId: string): Promise<void> => {
    await api(`resumes/${resumeId}/versions/${versionId}`, { method: "DELETE" })
  },

  // Duplicates a version's data into a brand-new version in the same resume
  // (next version number). An empty changeSummary lets the backend default it
  // to "Cloned from vN".
  cloneResumeVersion: async (
    resumeId: string,
    versionId: string,
    changeSummary?: string
  ): Promise<ResumeVersion> => {
    const response = await api<VersionEnvelope>(
      `resumes/${resumeId}/versions/${versionId}/clone`,
      { method: "POST", body: { changeSummary: changeSummary?.trim() ?? "" } }
    )
    return response.data
  },

  // Generate an AI change summary comparing the base version (`versionId`) against
  // the edited `resumeData`. Returns a concise one-line summary.
  generateChangeSummary: async (
    resumeId: string,
    versionId: string,
    resumeData: Record<string, unknown>
  ): Promise<string> => {
    const response = await api<{ status: string; data: { changeSummary: string } }>(
      `resumes/${resumeId}/versions/${versionId}/change-summary`,
      { method: "POST", body: { resumeData } }
    )
    return response.data.changeSummary
  },
}
