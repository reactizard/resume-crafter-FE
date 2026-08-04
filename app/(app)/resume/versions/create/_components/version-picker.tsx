"use client"

import { Check, ChevronsUpDown, Search } from "lucide-react"
import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { ResumeVersion } from "@/services/resume.service"

// Cap rendered rows so a resume with hundreds of versions stays fast — the user
// narrows the list by typing instead of scrolling thousands of DOM nodes.
const MAX_RESULTS = 50

function versionLabel(version: ResumeVersion, isLatest: boolean) {
  return `v${version.versionNumber}${isLatest ? " · latest" : ""}`
}

// Searchable version picker (combobox): type "v12" or part of a change summary
// to filter. Scales to long version histories where a plain <select> wouldn't.
export function VersionPicker({
  versions,
  value,
  latestVersionId,
  disabled,
  onChange,
}: {
  versions: ResumeVersion[]
  value: string | null
  latestVersionId?: string
  disabled?: boolean
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const selected = versions.find((version) => version.id === value) ?? null

  const filtered = useMemo(() => {
    const raw = query.trim().toLowerCase()
    if (!raw) return versions
    const numeric = raw.replace(/^v/, "")
    return versions.filter((version) => {
      const number = String(version.versionNumber)
      const summary = (version.changeSummary ?? "").toLowerCase()
      return number.includes(numeric) || `v${number}`.includes(raw) || summary.includes(raw)
    })
  }, [versions, query])

  const shown = filtered.slice(0, MAX_RESULTS)
  const overflow = filtered.length - shown.length

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) setQuery("")
  }

  const pick = (id: string) => {
    handleOpenChange(false)
    onChange(id)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="h-9 w-[260px] justify-between font-normal"
        >
          <span className="truncate">
            {selected
              ? `${versionLabel(selected, selected.id === latestVersionId)}${
                  selected.changeSummary ? ` — ${selected.changeSummary}` : ""
                }`
              : "Select a version"}
          </span>
          <ChevronsUpDown className="text-muted-foreground ml-2 size-4 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[320px] p-0">
        <div className="relative border-b">
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search versions… (e.g. v12)"
            className="h-9 border-0 pl-8 shadow-none focus-visible:ring-0"
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {shown.length === 0 ? (
            <p className="text-muted-foreground px-2 py-6 text-center text-sm">No versions found.</p>
          ) : (
            shown.map((version) => {
              const isSelected = version.id === value
              return (
                <button
                  key={version.id}
                  type="button"
                  onClick={() => pick(version.id)}
                  className={cn(
                    "hover:bg-muted flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors",
                    isSelected && "bg-muted"
                  )}
                >
                  <Check
                    className={cn(
                      "mt-0.5 size-4 shrink-0",
                      isSelected ? "opacity-100" : "opacity-0"
                    )}
                  />
                  <span className="min-w-0">
                    <span className="font-medium">
                      {versionLabel(version, version.id === latestVersionId)}
                    </span>
                    {version.changeSummary && (
                      <span className="text-muted-foreground block truncate text-xs">
                        {version.changeSummary}
                      </span>
                    )}
                  </span>
                </button>
              )
            })
          )}
          {overflow > 0 && (
            <p className="text-muted-foreground px-2 py-2 text-center text-xs">
              +{overflow} more — refine your search
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
