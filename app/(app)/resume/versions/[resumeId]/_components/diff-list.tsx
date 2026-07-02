import { Minus, PencilLine, Plus } from "lucide-react"

import { cn } from "@/lib/utils"
import type { ChangeGroup, ChangeType } from "./resume-diff"

const TYPE_META: Record<
  ChangeType,
  { icon: typeof Plus; text: string; chip: string; verb: string }
> = {
  added: {
    icon: Plus,
    text: "text-emerald-600 dark:text-emerald-400",
    chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    verb: "Added",
  },
  removed: {
    icon: Minus,
    text: "text-red-600 dark:text-red-400",
    chip: "bg-red-500/10 text-red-600 dark:text-red-400",
    verb: "Removed",
  },
  changed: {
    icon: PencilLine,
    text: "text-amber-600 dark:text-amber-400",
    chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    verb: "Changed",
  },
}

export function DiffList({
  groups,
  showSummary = true,
}: {
  groups: ChangeGroup[]
  showSummary?: boolean
}) {
  const totalChanges = groups.reduce((sum, group) => sum + group.changes.length, 0)

  return (
    <div className="space-y-5">
      {showSummary && (
        <p className="text-muted-foreground text-xs">
          {totalChanges} change{totalChanges === 1 ? "" : "s"} across {groups.length} section
          {groups.length === 1 ? "" : "s"}
        </p>
      )}

      {groups.map((group) => (
        <div key={group.section}>
          <h3 className="mb-2 text-sm font-semibold">{group.section}</h3>
          <div className="space-y-1.5">
            {group.changes.map((change, index) => {
              const meta = TYPE_META[change.type]
              const Icon = meta.icon
              return (
                <div
                  key={`${change.label}-${index}`}
                  className="bg-card flex items-start gap-2.5 rounded-lg border p-2.5 text-sm"
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md",
                      meta.chip
                    )}
                  >
                    <Icon className="size-3" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {change.label && <p className="font-medium break-words">{change.label}</p>}
                    {change.type === "changed" && (change.before || change.after) ? (
                      <div className="mt-1 space-y-0.5 text-xs">
                        {change.before && (
                          <p className="text-muted-foreground line-through">{change.before}</p>
                        )}
                        {change.after && <p className={meta.text}>{change.after}</p>}
                      </div>
                    ) : change.after ? (
                      <p className={cn("mt-0.5 text-xs", meta.text)}>{change.after}</p>
                    ) : change.before ? (
                      <p className="text-muted-foreground mt-0.5 text-xs line-through">
                        {change.before}
                      </p>
                    ) : (
                      !change.label && <span className={cn("text-xs", meta.text)}>{meta.verb}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
