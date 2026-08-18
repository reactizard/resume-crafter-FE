"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { ChevronRight, Loader2, MapPin, MessagesSquare, NotebookTabs, Plus } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  jobApplicationService,
  type JobApplication,
  type LocationType,
} from "@/services/job-application.service"
import {
  DIFFICULTY_META,
  interviewService,
  type InterviewSet,
  type InterviewSetApplicationRef,
} from "@/services/interview.service"

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

function locationLabel(location: string | undefined, locationType: LocationType | null | undefined) {
  return [location, LOCATION_TYPE_LABELS[locationType ?? ""]].filter(Boolean).join(" · ")
}

interface RolePrep {
  jobApplicationId: string
  app: InterviewSetApplicationRef | null
  sets: InterviewSet[]
}

export default function InterviewPrepPage() {
  const router = useRouter()
  const [sets, setSets] = useState<InterviewSet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerApps, setPickerApps] = useState<JobApplication[] | null>(null)
  const [pickerLoading, setPickerLoading] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(false)
    try {
      setSets(await interviewService.listAll())
    } catch {
      setError(true)
      toast.error("Failed to load interview prep.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Group sets by role (newest first — listAll returns newest-first, so first
  // occurrence of each application id preserves that order).
  const groups = useMemo<RolePrep[]>(() => {
    const map = new Map<string, RolePrep>()
    for (const set of sets) {
      const existing = map.get(set.jobApplicationId)
      if (existing) {
        existing.sets.push(set)
      } else {
        map.set(set.jobApplicationId, {
          jobApplicationId: set.jobApplicationId,
          app: set.jobApplication ?? null,
          sets: [set],
        })
      }
    }
    return Array.from(map.values())
  }, [sets])

  const openPicker = async () => {
    setPickerOpen(true)
    if (pickerApps) return
    setPickerLoading(true)
    try {
      setPickerApps(await jobApplicationService.listJobApplications())
    } catch {
      toast.error("Failed to load applications.")
    } finally {
      setPickerLoading(false)
    }
  }

  const pickRole = (id: string) => {
    setPickerOpen(false)
    router.push(`/applications/${id}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Interview Prep</h1>
          <p className="text-muted-foreground text-sm">
            Roles you&apos;ve generated interview questions for.
          </p>
        </div>
        <Button onClick={openPicker}>
          <Plus />
          Prep a role
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-card flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">Couldn&apos;t load interview prep</p>
          <Button variant="outline" onClick={load}>
            Retry
          </Button>
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
            <MessagesSquare className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="font-medium">No interview prep yet</p>
            <p className="text-muted-foreground text-sm">
              Pick a role and generate likely interview questions to review before the call.
            </p>
          </div>
          <Button className="mt-2" onClick={openPicker}>
            <Plus />
            Prep a role
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => {
            const location = locationLabel(group.app?.location, group.app?.locationType)
            const header = (
              <div className="min-w-0 space-y-1">
                <p className="truncate font-medium">{group.app?.jobTitle ?? "Role"}</p>
                <p className="text-muted-foreground truncate text-sm">
                  {group.app?.companyName ?? ""}
                </p>
                {location && (
                  <p className="text-muted-foreground/80 flex items-center gap-1 truncate text-xs">
                    <MapPin className="size-3 shrink-0" />
                    {location}
                  </p>
                )}
              </div>
            )

            // One set → the whole card opens its questions. Multiple → list each
            // set so every one is reachable. Either way, a click shows questions.
            if (group.sets.length === 1) {
              const set = group.sets[0]
              return (
                <Link key={group.jobApplicationId} href={`/interview-sets/${set.id}`}>
                  <Card className="hover:border-primary/30 h-full transition-colors hover:shadow-md">
                    <CardContent className="flex h-full items-start justify-between gap-3">
                      {header}
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="text-primary flex items-center gap-1 text-xs font-medium">
                          <MessagesSquare className="size-3 shrink-0" />
                          {set.questions.length} question{set.questions.length === 1 ? "" : "s"}
                        </span>
                        <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              )
            }

            return (
              <Card key={group.jobApplicationId} className="h-full">
                <CardContent className="flex h-full flex-col gap-3">
                  {header}
                  <div className="space-y-1.5">
                    {group.sets.map((set) => (
                      <Link
                        key={set.id}
                        href={`/interview-sets/${set.id}`}
                        className="hover:border-primary/40 flex items-center justify-between gap-2 rounded-md border p-2 transition-colors"
                      >
                        <span className="flex items-center gap-1.5 truncate text-sm">
                          <MessagesSquare className="text-muted-foreground size-3.5 shrink-0" />
                          {DIFFICULTY_META[set.difficulty].label} · {set.questions.length} question
                          {set.questions.length === 1 ? "" : "s"}
                        </span>
                        <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <NotebookTabs className="size-3.5" />
        Manage all roles in the{" "}
        <Link href="/application-tracker" className="hover:text-foreground underline">
          Application Tracker
        </Link>
        .
      </p>

      <RolePickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        apps={pickerApps}
        isLoading={pickerLoading}
        onPick={pickRole}
      />
    </div>
  )
}

// Lightweight picker: choose any application to open and generate prep for.
function RolePickerDialog({
  open,
  onOpenChange,
  apps,
  isLoading,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  apps: JobApplication[] | null
  isLoading: boolean
  onPick: (id: string) => void
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-background fixed top-1/2 left-1/2 z-50 flex max-h-[80vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <Dialog.Title className="text-lg font-semibold">Prep a role</Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            Pick a job application to generate interview questions for.
          </Dialog.Description>

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="text-muted-foreground flex items-center justify-center gap-2 py-10 text-sm">
                <Loader2 className="size-4 animate-spin" />
                Loading roles…
              </div>
            ) : !apps || apps.length === 0 ? (
              <div className="text-muted-foreground space-y-2 py-8 text-center text-sm">
                <p>No job applications yet.</p>
                <Link
                  href="/application-tracker"
                  className="text-primary inline-block font-medium hover:underline"
                >
                  Add one in the tracker →
                </Link>
              </div>
            ) : (
              <ul className="space-y-1">
                {apps.map((app) => (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => onPick(app.id)}
                      className="hover:bg-muted/60 flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{app.jobTitle}</p>
                        <p className="text-muted-foreground truncate text-xs">{app.companyName}</p>
                      </div>
                      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <Dialog.Close asChild>
              <Button variant="outline" size="sm">
                Cancel
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
