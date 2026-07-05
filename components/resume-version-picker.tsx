"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Label } from "@/components/ui/label"
import { resumeService, type Resume, type ResumeVersion } from "@/services/resume.service"

const SELECT_CLASS =
  "border-input bg-background text-foreground ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"

export function ResumeVersionPicker({
  onSelect,
}: {
  onSelect: (version: ResumeVersion | null) => void
}) {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [resumeId, setResumeId] = useState("")
  const [versions, setVersions] = useState<ResumeVersion[]>([])
  const [versionId, setVersionId] = useState("")
  const [loadingResumes, setLoadingResumes] = useState(true)
  const [loadingVersions, setLoadingVersions] = useState(false)

  // Keep the latest onSelect without retriggering the version-loading effect.
  const onSelectRef = useRef(onSelect)
  useEffect(() => {
    onSelectRef.current = onSelect
  })

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const list = await resumeService.listResumes()
        if (cancelled) return
        setResumes(list)
        if (list.length) setResumeId(list[0].id)
      } catch {
        if (!cancelled) toast.error("Failed to load resumes.")
      } finally {
        if (!cancelled) setLoadingResumes(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!resumeId) {
      setVersions([])
      setVersionId("")
      onSelectRef.current(null)
      return
    }
    let cancelled = false
    setLoadingVersions(true)
    void (async () => {
      try {
        const list = await resumeService.listResumeVersions(resumeId)
        if (cancelled) return
        const sorted = [...list].sort((a, b) => b.versionNumber - a.versionNumber)
        setVersions(sorted)
        const first = sorted[0] ?? null
        setVersionId(first?.id ?? "")
        onSelectRef.current(first)
      } catch {
        if (!cancelled) toast.error("Failed to load versions.")
      } finally {
        if (!cancelled) setLoadingVersions(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [resumeId])

  const handleVersionChange = (id: string) => {
    setVersionId(id)
    onSelectRef.current(versions.find((v) => v.id === id) ?? null)
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="rvp-resume">Resume</Label>
        <select
          id="rvp-resume"
          className={SELECT_CLASS}
          value={resumeId}
          disabled={loadingResumes || resumes.length === 0}
          onChange={(e) => setResumeId(e.target.value)}
        >
          {resumes.length === 0 && <option value="">No resumes yet</option>}
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="rvp-version">Version</Label>
        <select
          id="rvp-version"
          className={SELECT_CLASS}
          value={versionId}
          disabled={loadingVersions || versions.length === 0}
          onChange={(e) => handleVersionChange(e.target.value)}
        >
          {versions.length === 0 && <option value="">No versions</option>}
          {versions.map((v) => (
            <option key={v.id} value={v.id}>
              v{v.versionNumber}
              {v.changeSummary ? ` — ${v.changeSummary}` : ""}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
