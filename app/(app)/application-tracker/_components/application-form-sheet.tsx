"use client"

import { formatDistanceToNow, parseISO } from "date-fns"
import {
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  Globe,
  Link2,
  Loader2,
  ListChecks,
  MapPin,
} from "lucide-react"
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
  APPLICATION_STATUSES,
  jobApplicationService,
  type ApplicationStatus,
  type JobApplication,
  type LocationType,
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
  const [location, setLocation] = useState("")
  const [locationType, setLocationType] = useState<LocationType | "">("")
  const [status, setStatus] = useState<ApplicationStatus>("SAVED")
  const [sourceUrl, setSourceUrl] = useState("")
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
    setLocation(initial?.location ?? "")
    setLocationType(initial?.locationType ?? "")
    setStatus(initial?.status ?? "SAVED")
    setSourceUrl(initial?.sourceUrl ?? "")
    // No resume is attached by default — a role can be wishlisted first and get
    // a version later.
    setResumeVersionId(initial?.resumeVersionId ?? "")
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
    jobTitle.trim().length > 0 && companyName.trim().length > 0 && !isSaving

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSave) return
    setIsSaving(true)
    try {
      const base = {
        jobTitle: jobTitle.trim(),
        companyName: companyName.trim(),
        location: location.trim(),
        status,
        sourceUrl: sourceUrl.trim() || null,
        jobDescription: jobDescription.trim(),
        notes: notes.trim(),
      }
      if (initial) {
        // Update allows clearing the work type / resume back to null.
        await jobApplicationService.updateJobApplication(initial.id, {
          ...base,
          locationType: locationType || null,
          resumeVersionId: resumeVersionId || null,
        })
        toast.success("Application updated")
      } else {
        // Create only includes the optional relations when actually set.
        await jobApplicationService.createJobApplication({
          ...base,
          ...(locationType ? { locationType } : {}),
          ...(resumeVersionId ? { resumeVersionId } : {}),
        })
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
      <SheetContent className="w-full gap-0 p-0 sm:max-w-3xl">
        <form onSubmit={handleSubmit} className="flex h-full flex-col">
          <SheetHeader className="border-b">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                <Briefcase className="size-5" />
              </div>
              <div>
                <SheetTitle>{isEdit ? "Edit application" : "Add application"}</SheetTitle>
                <SheetDescription>Track a role through your application pipeline.</SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-4 md:p-5">
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {/* Row 1: Job title | Company */}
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

              {/* Row 2: Location | Work type */}
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <div className="relative">
                  <MapPin className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="location"
                    className="pl-9"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Berlin, Germany"
                    maxLength={200}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="locationType">Work type</Label>
                <div className="relative">
                  <Globe className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <select
                    id="locationType"
                    className={SELECT_CLASS}
                    value={locationType}
                    onChange={(e) => setLocationType(e.target.value as LocationType | "")}
                  >
                    <option value="">Not specified</option>
                    <option value="ONSITE">On-site</option>
                    <option value="REMOTE">Remote</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
              </div>

              {/* Row 3: Status | Source URL */}
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <div className="relative">
                  <ListChecks className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <select
                    id="status"
                    className={SELECT_CLASS}
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                  >
                    {APPLICATION_STATUSES.map((s) => (
                      <option key={s.value} value={s.value} title={s.description}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sourceUrl">Job posting link</Label>
                <div className="relative">
                  <Link2 className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                  <Input
                    id="sourceUrl"
                    type="url"
                    className="pl-9"
                    value={sourceUrl}
                    onChange={(e) => setSourceUrl(e.target.value)}
                    placeholder="https://linkedin.com/jobs/…"
                    maxLength={2000}
                  />
                </div>
              </div>

              {/* Resume version — full width, optional */}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="resumeVersion">
                  Resume version{" "}
                  <span className="text-muted-foreground font-normal">(optional)</span>
                </Label>
                {hasVersions ? (
                  <>
                    <div className="relative">
                      <FileText className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                      <select
                        id="resumeVersion"
                        className={SELECT_CLASS}
                        value={resumeVersionId}
                        onChange={(e) => setResumeVersionId(e.target.value)}
                      >
                        <option value="">— None (attach later) —</option>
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
                        Attached: v{selectedMeta.versionNumber} · {selectedMeta.resumeTitle} ·
                        edited {relativeTime(selectedMeta.updatedAt)}
                        <ExternalLink className="size-3" />
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="bg-muted/40 rounded-md border border-dashed p-3 text-sm">
                    <p className="text-muted-foreground">
                      No resume versions yet — you can attach one later once you have one.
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
              {/* Job description — full width */}
              <div className="space-y-2 sm:col-span-2">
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
                  maxLength={JD_MAX}
                  placeholder="Paste the job description (optional)"
                  className="max-h-[55vh] min-h-[320px] resize-y overflow-y-auto leading-relaxed"
                />
              </div>

              {/* Notes — full width, below the job description */}
              <div className="space-y-2 sm:col-span-2">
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
