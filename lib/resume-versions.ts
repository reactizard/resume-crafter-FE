import { resumeService, type ResumeVersion } from "@/services/resume.service"

export interface VersionGroup {
  resumeId: string
  resumeTitle: string
  versions: ResumeVersion[]
}

export interface VersionMeta {
  resumeId: string
  resumeTitle: string
  versionNumber: number
}

// Loads every resume + its versions and shapes them for two uses:
// - `groups`: grouped by resume (newest version first) for a picker.
// - `versionMap`: versionId -> its resume/version, for labelling an attached
//   version by title elsewhere.
// Shared by the application tracker and the application detail page.
export async function loadResumeVersionData(): Promise<{
  groups: VersionGroup[]
  versionMap: Map<string, VersionMeta>
}> {
  const resumes = await resumeService.listResumes()
  const versionArrays = await Promise.all(
    resumes.map((r) => resumeService.listResumeVersions(r.id).catch(() => []))
  )

  const groups: VersionGroup[] = resumes
    .map((r, i) => ({
      resumeId: r.id,
      resumeTitle: r.title,
      versions: [...versionArrays[i]].sort((a, b) => b.versionNumber - a.versionNumber),
    }))
    .filter((g) => g.versions.length > 0)

  const versionMap = new Map<string, VersionMeta>()
  resumes.forEach((r, i) =>
    versionArrays[i].forEach((v) =>
      versionMap.set(v.id, { resumeId: r.id, resumeTitle: r.title, versionNumber: v.versionNumber })
    )
  )

  return { groups, versionMap }
}
