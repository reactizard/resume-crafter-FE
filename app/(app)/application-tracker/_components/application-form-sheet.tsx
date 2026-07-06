"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import { Briefcase, Building2, ExternalLink, FileText, Loader2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import {
  jobApplicationService,
  type JobApplication,
} from "@/services/job-application.service"
import type { ResumeVersion } from "@/services/resume.service"

export interface VersionGroup {
  resumeId: string
  resumeTitle: string
  versions: ResumeVersion[]
}

const JD_MAX = 10000
const NOTES_MAX = 4000

const SELECT_CLASS =
  "border-input bg-background text-foreground ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border pl-9 pr-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
      {children}
    </p>
  )
}

export function ApplicationFormSheet({
  open,
  onOpenChange,
  initial,
  versionGroups,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: JobApplication | null
  versionGroups: VersionGroup[]
  onSaved: () => void
}) {
  const [jobTitle, setJobTitle] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [resumeVersionId, setResumeVersionId] = useState("")
  const [jobDescription, setJobDescription] = useState("")
  const [notes, setNotes] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const isEdit = Boolean(initial)
  const hasVersions = versionGroups.length > 0

  useEffect(() => {
    if (!open) return
    setJobTitle(initial?.jobTitle ?? "")
    setCompanyName(initial?.companyName ?? "")
    setResumeVersionId(initial?.resumeVersionId ?? versionGroups[0]?.versions[0]?.id ?? "")
    setJobDescription(initial?.jobDescription ?? "")
    setNotes(initial?.notes ?? "")
  }, [open, initial, versionGroups])

  const selectedMeta = useMemo(() => {
    for (const group of versionGroups) {
      const version = group.versions.find((v) => v.id === resumeVersionId)
      if (version)
        return {
          resumeId: group.resumeId,
          resumeTitle: group.resumeTitle,
          versionNumber: version.versionNumber,
          updatedAt: version.updatedAt,
        }
    }
    return null
  }, [versionGroups, resumeVersionId])

  const canSave =
    jobTitle.trim().length > 0 &&
    companyName.trim().length > 0 &&
    resumeVersionId.length > 0 &&
    !isSaving

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    setIsSaving(true)
    try {
      const payload = {
        resumeVersionId,
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        jobDescription: jobDescription.trim(),
        notes: notes.trim(),
      }
      if (initial) {
        await jobApplicationService.updateJobApplication(initial.id, payload)
        toast.success("Application updated")
      } else {
        await jobApplicationService.createJobApplication(payload)
        toast.success("Application added")
      }
      onOpenChange(false)
      onSaved()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save application.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-md">
        <form onSubmit={handleSubmit} className="flex h-full flex-col">
          <SheetHeader className="border-b">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Briefcase className="size-5" />
              </div>
              <div>
                <SheetTitle>{isEdit ? "Edit application" : "Add application"}</SheetTitle>
                <SheetDescription>
                  Track a role and the resume version you used.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 space-y-6 overflow-y-auto p-4">
            {/* Role */}
            <div className="space-y-4">
              <SectionLabel>Role</SectionLabel>
              <div className="space-y-2">
                <Label htmlFor="jobTitle">Job title</Label>
                <div className="relative">
                  <Briefcase className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="jobTitle"
                    className="pl-9"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Frontend Engineer"
                    autoFocus
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="companyName">Company</Label>
                <div className="relative">
                  <Building2 className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="companyName"
                    className="pl-9"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Acme Inc"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Application */}
            <div className="space-y-4">
              <SectionLabel>Application</SectionLabel>
              <div className="space-y-2">
                <Label htmlFor="resumeVersion">Resume version used</Label>
                {hasVersions ? (
                  <>
                    <div className="relative">
                      <FileText className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <select
                        id="resumeVersion"
                        className={SELECT_CLASS}
                        value={resumeVersionId}
                        onChange={(e) => setResumeVersionId(e.target.value)}
                        required
                      >
                        {versionGroups.map((group) => (
                          <optgroup key={group.resumeId} label={group.resumeTitle}>
                            {group.versions.map((v) => (
                              <option key={v.id} value={v.id}>
                                v{v.versionNumber}
                                {v.changeSummary ? ` — ${v.changeSummary}` : ""}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                    {selectedMeta && (
                      <Link
                        href={`/resume/versions/${selectedMeta.resumeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs"
                      >
                        Attached: v{selectedMeta.versionNumber} · {selectedMeta.resumeTitle} · edited{" "}
                        {relativeTime(selectedMeta.updatedAt)}
                        <ExternalLink className="size-3" />
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="bg-muted/40 rounded-md border border-dashed p-3 text-sm">
                    <p className="text-muted-foreground">
                      You need a resume version to link an application.
                    </p>
                    <Link
                      href="/resume/versions/create"
                      className="text-primary mt-1 inline-block font-medium hover:underline"
                    >
                      Create a resume version →
                    </Link>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="jobDescription">Job description</Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {jobDescription.length}/{JD_MAX}
                  </span>
                </div>
                <Textarea
                  id="jobDescription"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={5}
                  maxLength={JD_MAX}
                  placeholder="Paste the job description (optional)"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="notes">Notes</Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {notes.length}/{NOTES_MAX}
                  </span>
                </div>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  maxLength={NOTES_MAX}
                  placeholder="Referral, recruiter, follow-up date… (optional)"
                />
              </div>
            </div>
          </div>

          <SheetFooter className="flex-row justify-end gap-2 border-t">
            <SheetClose asChild>
              <Button type="button" variant="outline" disabled={isSaving}>
                Cancel
              </Button>
            </SheetClose>
            <Button type="submit" disabled={!canSave}>
              {isSaving && <Loader2 className="animate-spin" />}
              {isEdit ? "Save changes" : "Add application"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

function relativeTime(value: string) {
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true })
  } catch {
    return ""
  }
}
