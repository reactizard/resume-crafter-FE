"use client"

import { ChevronRight, MapPin, MessagesSquare, NotebookTabs, Plus } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  jobApplicationService,
  type JobApplication,
  type LocationType,
} from "@/services/job-application.service"

const LOCATION_TYPE_LABELS: Record<string, string> = {
  ONSITE: "On-site",
  REMOTE: "Remote",
  HYBRID: "Hybrid",
}

function locationLabel(location: string, locationType: LocationType | null) {
  return [location, LOCATION_TYPE_LABELS[locationType ?? ""]].filter(Boolean).join(" · ")
}

export default function InterviewPrepPage() {
  const [apps, setApps] = useState<JobApplication[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(false)
    try {
      setApps(await jobApplicationService.listJobApplications())
    } catch {
      setError(true)
      toast.error("Failed to load applications.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Interview Prep</h1>
        <p className="text-muted-foreground text-sm">
          Pick a role to generate and review likely interview questions.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <div className="bg-card flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <p className="font-medium">Couldn&apos;t load applications</p>
          <Button variant="outline" onClick={load}>
            Retry
          </Button>
        </div>
      ) : apps.length === 0 ? (
        <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <div className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-full">
            <MessagesSquare className="size-6" />
          </div>
          <div className="space-y-1">
            <p className="font-medium">No applications yet</p>
            <p className="text-muted-foreground text-sm">
              Interview prep is generated per role. Add a job application to get started.
            </p>
          </div>
          <Button asChild className="mt-2">
            <Link href="/application-tracker">
              <Plus />
              Add a job application
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => {
            const location = locationLabel(app.location, app.locationType)
            return (
              <Link key={app.id} href={`/applications/${app.id}`}>
                <Card className="hover:border-primary/30 h-full transition-colors hover:shadow-md">
                  <CardContent className="flex h-full items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-medium">{app.jobTitle}</p>
                      <p className="text-muted-foreground truncate text-sm">{app.companyName}</p>
                      {location && (
                        <p className="text-muted-foreground/80 flex items-center gap-1 truncate text-xs">
                          <MapPin className="size-3 shrink-0" />
                          {location}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="text-muted-foreground size-4 shrink-0" />
                  </CardContent>
                </Card>
              </Link>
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
    </div>
  )
}
