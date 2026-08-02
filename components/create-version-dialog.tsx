"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { ChevronRight, FileStack, Plus } from "lucide-react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import type { VersionGroup } from "@/lib/resume-versions"

// Picks an existing resume (folder) to base a new version on, then opens the
// editor prefilled from that resume's latest version — "create a version over
// there" — with the job application context so the new version auto-attaches.
// When the user has no resumes yet, falls back to starting one from scratch (the
// only path that legitimately creates a new resume folder).
export function CreateVersionDialog({
  open,
  onOpenChange,
  jobApplicationId,
  groups,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  jobApplicationId: string
  groups: VersionGroup[]
}) {
  const router = useRouter()
  const hasGroups = groups.length > 0

  const pickResume = (group: VersionGroup) => {
    onOpenChange(false)
    // Land on the resume's version list — the user manages/creates versions there.
    // router.push(`/resume/versions/${group.resumeId}`)
    const latest = group.versions[0]
    if (!latest) return
    onOpenChange(false)
    router.push(
      `/resume/versions/create?resumeId=${group.resumeId}&fromVersion=${latest.id}&jobApplicationId=${jobApplicationId}`
    )
  }

  const startFromScratch = () => {
    onOpenChange(false)
    router.push(`/resume/versions/create?jobApplicationId=${jobApplicationId}`)
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-1/2 left-1/2 z-50 flex max-h-[80vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border p-6 shadow-lg">
          <Dialog.Title className="text-lg font-semibold">Create a new version</Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            Pick a resume to base a new, tailored version on for this role.
          </Dialog.Description>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
            {hasGroups ? (
              <ul className="space-y-1">
                {groups.map((group) => {
                  const latest = group.versions[0]
                  return (
                    <li key={group.resumeId}>
                      <button
                        type="button"
                        onClick={() => pickResume(group)}
                        className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileStack className="text-muted-foreground size-4 shrink-0" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{group.resumeTitle}</p>
                            <p className="text-muted-foreground truncate text-xs">
                              {group.versions.length} version
                              {group.versions.length === 1 ? "" : "s"}
                              {latest ? ` · latest v${latest.versionNumber}` : ""}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="bg-muted/40 rounded-md border border-dashed p-4 text-center text-sm">
                <p className="text-muted-foreground">You don&apos;t have any resumes yet.</p>
                <p className="text-muted-foreground mt-1">Start one from scratch for this role.</p>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <Button type="button" variant="outline" size="sm" onClick={startFromScratch}>
              <Plus />
              {hasGroups ? "New resume" : "Start from scratch"}
            </Button>
            <Dialog.Close asChild>
              <Button type="button" variant="ghost" size="sm">
                Cancel
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
