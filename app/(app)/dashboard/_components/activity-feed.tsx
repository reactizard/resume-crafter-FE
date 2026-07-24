"use client"

import { formatDistanceToNow } from "date-fns"
import { FileStack, GitCommitVertical, NotebookTabs, type LucideIcon } from "lucide-react"
import Link from "next/link"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export interface FeedItem {
  id: string
  kind: "version" | "cover-letter" | "application"
  title: string
  subtitle: string
  createdAt: Date
  href: string
}

const KIND_ICON: Record<FeedItem["kind"], LucideIcon> = {
  version: GitCommitVertical,
  "cover-letter": FileStack,
  application: NotebookTabs,
}

export function ActivityFeed({ items }: { items: FeedItem[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">Nothing here yet.</p>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => {
              const Icon = KIND_ICON[item.kind]
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="hover:bg-muted/60 -mx-2 flex items-start gap-3 rounded-lg px-2 py-2 transition-colors"
                  >
                    <div className="bg-primary/10 text-primary mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md">
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="text-muted-foreground truncate text-xs">{item.subtitle}</p>
                    </div>
                    <span className="text-muted-foreground shrink-0 text-xs whitespace-nowrap">
                      {formatDistanceToNow(item.createdAt, { addSuffix: true })}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
