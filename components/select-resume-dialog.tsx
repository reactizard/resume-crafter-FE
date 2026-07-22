"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { FileText, Loader2 } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import type { VersionGroup } from "@/lib/resume-versions"
import { jobApplicationService, type JobApplication } from "@/services/job-application.service"

const SELECT_CLASS =
  "border-input bg-background text-foreground ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border pl-9 pr-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50"

// Focused picker to attach/change/remove the resume version linked to a job
// application. Persists via PATCH and calls onChanged (a reload) on success.
export function SelectResumeDialog({
  open,
  onOpenChange,
  application,
  groups,
  onChanged,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  application: JobApplication | null
  groups: VersionGroup[]
  onChanged?: () => void
}) {
  const [selected, setSelected] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (open) setSelected(application?.resumeVersionId ?? "")
  }, [open, application])

  const hasGroups = groups.length > 0
  const currentId = application?.resumeVersionId ?? ""
  const isAttached = currentId.length > 0

  const handleOpenChange = (next: boolean) => {
    if (isSaving) return
    onOpenChange(next)
  }

  const persist = async (versionId: string) => {
    if (!application || isSaving) return
    setIsSaving(true)
    try {
      await jobApplicationService.updateJobApplication(application.id, {
        resumeVersionId: versionId || null,
      })
      toast.success(versionId ? "Resume attached" : "Resume removed")
      onChanged?.()
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update resume.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-background fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <Dialog.Title className="text-lg font-semibold">
            {isAttached ? "Change resume" : "Select resume"}
          </Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            Attach the resume version you&apos;re tailoring for this role.
          </Dialog.Description>

          <div className="mt-4 space-y-2">
            <Label htmlFor="attach-resume">Resume version</Label>
            {hasGroups ? (
              <div className="relative">
                <FileText className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                <select
                  id="attach-resume"
                  className={SELECT_CLASS}
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  disabled={isSaving}
                >
                  <option value="">— None —</option>
                  {groups.map((group) => (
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
            ) : (
              <div className="bg-muted/40 rounded-md border border-dashed p-3 text-sm">
                <p className="text-muted-foreground">You don&apos;t have any resume versions yet.</p>
                <Link
                  href="/resume/versions/create"
                  className="text-primary mt-1 inline-block font-medium hover:underline"
                >
                  Create a resume version →
                </Link>
              </div>
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-2">
            <div>
              {isAttached && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive"
                  disabled={isSaving}
                  onClick={() => persist("")}
                >
                  Remove
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline" size="sm" disabled={isSaving}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                type="button"
                size="sm"
                disabled={!hasGroups || isSaving || selected === currentId || !selected}
                onClick={() => persist(selected)}
              >
                {isSaving && <Loader2 className="animate-spin" />}
                {isAttached ? "Save" : "Attach"}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
