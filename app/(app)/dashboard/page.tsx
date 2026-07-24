"use client"

import { differenceInCalendarWeeks, parseISO, startOfWeek, subWeeks } from "date-fns"
import { FilePlus2, PenLine } from "lucide-react"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { coverLetterService, type CoverLetter } from "@/services/cover-letter.service"
import {
  jobApplicationService,
  STATUS_META,
  type JobApplication,
} from "@/services/job-application.service"
import { resumeService, type Resume, type ResumeVersion } from "@/services/resume.service"
import { ActivityChart, type ActivityWeek } from "./_components/activity-chart"
import { ActivityFeed, type FeedItem } from "./_components/activity-feed"
import { CompletenessMeter } from "./_components/completeness-meter"
import { StatTiles } from "./_components/stat-tiles"

const WEEKS = 12

type VersionWithResume = ResumeVersion & { resumeTitle: string }

export default function DashboardPage() {
  const [resumes, setResumes] = useState<Resume[]>([])
  const [versions, setVersions] = useState<VersionWithResume[]>([])
  const [coverLetters, setCoverLetters] = useState<CoverLetter[]>([])
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(false)
    try {
      const [resumeList, coverLetterList, applicationList] = await Promise.all([
        resumeService.listResumes(),
        coverLetterService.listCoverLetters().catch(() => [] as CoverLetter[]),
        // Full list feeds the tile count, the activity chart, and the feed.
        jobApplicationService.listJobApplications().catch(() => [] as JobApplication[]),
      ])
      const versionArrays = await Promise.all(
        resumeList.map((r) => resumeService.listResumeVersions(r.id).catch(() => []))
      )
      const merged = resumeList.flatMap((r, index) =>
        versionArrays[index].map((v) => ({ ...v, resumeTitle: r.title }))
      )
      setResumes(resumeList)
      setVersions(merged)
      setCoverLetters(coverLetterList)
      setApplications(applicationList)
    } catch {
      setError(true)
      toast.error("Failed to load dashboard data.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const weeks = useMemo<ActivityWeek[]>(() => {
    const end = startOfWeek(new Date(), { weekStartsOn: 1 })
    const buckets: ActivityWeek[] = Array.from({ length: WEEKS }, (_, i) => ({
      start: subWeeks(end, WEEKS - 1 - i),
      versions: 0,
      coverLetters: 0,
      applications: 0,
    }))
    const indexOf = (dateStr: string) =>
      differenceInCalendarWeeks(parseISO(dateStr), buckets[0].start, { weekStartsOn: 1 })
    for (const v of versions) {
      const i = indexOf(v.createdAt)
      if (i >= 0 && i < WEEKS) buckets[i].versions += 1
    }
    for (const c of coverLetters) {
      const i = indexOf(c.createdAt)
      if (i >= 0 && i < WEEKS) buckets[i].coverLetters += 1
    }
    for (const a of applications) {
      const i = indexOf(a.createdAt)
      if (i >= 0 && i < WEEKS) buckets[i].applications += 1
    }
    return buckets
  }, [versions, coverLetters, applications])

  const feedItems = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [
      ...versions.map((v) => ({
        id: `v-${v.id}`,
        kind: "version" as const,
        title: v.changeSummary?.trim() || `Version v${v.versionNumber}`,
        subtitle: `${v.resumeTitle} · v${v.versionNumber}`,
        createdAt: new Date(v.createdAt),
        href: `/resume/versions/${v.resumeId}`,
      })),
      ...coverLetters.map((c) => ({
        id: `c-${c.id}`,
        kind: "cover-letter" as const,
        title: c.jobApplication
          ? `${c.jobApplication.jobTitle} @ ${c.jobApplication.companyName}`
          : "Cover letter",
        subtitle: "Cover letter",
        createdAt: new Date(c.createdAt),
        href: `/applications/${c.jobApplicationId}`,
      })),
      ...applications.map((a) => ({
        id: `a-${a.id}`,
        kind: "application" as const,
        title: `${a.jobTitle} @ ${a.companyName}`,
        subtitle: `Application · ${STATUS_META[a.status].label}`,
        createdAt: new Date(a.createdAt),
        href: `/applications/${a.id}`,
      })),
    ]
    return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 8)
  }, [versions, coverLetters, applications])

  const lastActive = useMemo(() => {
    const times = [
      ...resumes.map((r) => new Date(r.updatedAt).getTime()),
      ...versions.map((v) => new Date(v.updatedAt).getTime()),
      ...coverLetters.map((c) => new Date(c.updatedAt).getTime()),
      ...applications.map((a) => new Date(a.updatedAt).getTime()),
    ].filter((t) => !Number.isNaN(t))
    return times.length ? new Date(Math.max(...times)) : null
  }, [resumes, versions, coverLetters, applications])

  const latestVersion = useMemo(() => {
    return [...versions].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )[0]
  }, [versions])

  if (isLoading) return <DashboardSkeleton />

  if (!error && resumes.length === 0 && coverLetters.length === 0 && applications.length === 0) {
    return <DashboardEmptyState />
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm">Your resume &amp; cover letter activity.</p>
      </div>

      <StatTiles
        resumeCount={resumes.length}
        versionCount={versions.length}
        coverLetterCount={coverLetters.length}
        applicationCount={applications.length}
        lastActive={lastActive}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ActivityChart weeks={weeks} />
        </div>
        {latestVersion ? (
          <CompletenessMeter
            resumeTitle={latestVersion.resumeTitle}
            resumeData={latestVersion.resumeData}
            href={`/resume/versions/${latestVersion.resumeId}`}
          />
        ) : (
          <StartResumeCard />
        )}
      </div>

      <ActivityFeed items={feedItems} />
    </div>
  )
}

function StartResumeCard() {
  return (
    <div className="bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
      <p className="text-sm font-medium">No resume yet</p>
      <p className="text-muted-foreground text-xs">Create one to track its completeness here.</p>
      <Button asChild size="sm" className="mt-1">
        <Link href="/resume/versions/create">
          <FilePlus2 />
          New resume
        </Link>
      </Button>
    </div>
  )
}

function DashboardEmptyState() {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome 👋</h1>
        <p className="text-muted-foreground text-sm">
          Get started by creating a resume or writing a cover letter.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="bg-card flex flex-col items-start gap-3 rounded-xl border p-6">
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-lg">
            <FilePlus2 className="size-5" />
          </div>
          <div>
            <p className="font-medium">Create your first resume</p>
            <p className="text-muted-foreground text-sm">
              Upload a PDF or start from scratch, then track versions over time.
            </p>
          </div>
          <Button asChild className="mt-1">
            <Link href="/resume/versions/create">Create resume</Link>
          </Button>
        </div>
        <div className="bg-card flex flex-col items-start gap-3 rounded-xl border p-6">
          <div className="bg-primary/10 text-primary flex size-11 items-center justify-center rounded-lg">
            <PenLine className="size-5" />
          </div>
          <div>
            <p className="font-medium">Write a cover letter</p>
            <p className="text-muted-foreground text-sm">
              Generate a tailored cover letter from one of your applications.
            </p>
          </div>
          <Button asChild variant="outline" className="mt-1">
            <Link href="/application-tracker">Write cover letter</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-72 rounded-xl lg:col-span-2" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  )
}
