"use client"

import { GripVertical, X } from "lucide-react"
import { type ClipboardEvent, type KeyboardEvent, useRef, useState } from "react"

import { cn } from "@/lib/utils"

// Pill/chip editor for short-token lists (skills). Type + Enter/comma to add,
// × or Backspace-on-empty to remove, paste a comma/newline list to add many.
// Pills can be dragged to reorder (desktop). Values are deduped
// case-insensitively.
export function TagInput({
  value,
  onChange,
  placeholder = "Add a skill…",
  disabled,
}: {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  disabled?: boolean
}) {
  const [draft, setDraft] = useState("")
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const dragIndex = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const reorder = (from: number, to: number) => {
    if (from === to) return
    const next = [...value]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onChange(next)
  }

  const endDrag = () => {
    dragIndex.current = null
    setOverIndex(null)
  }

  const add = (raw: string) => {
    const parts = raw
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
    if (parts.length === 0) {
      setDraft("")
      return
    }
    const next = [...value]
    for (const part of parts) {
      if (!next.some((tag) => tag.toLowerCase() === part.toLowerCase())) next.push(part)
    }
    onChange(next)
    setDraft("")
  }

  const removeAt = (index: number) => onChange(value.filter((_, i) => i !== index))

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault()
      add(draft)
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      removeAt(value.length - 1)
    }
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text")
    if (/[,\n]/.test(text)) {
      event.preventDefault()
      add(text)
    }
  }

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={cn(
        "border-input bg-background focus-within:border-ring focus-within:ring-ring/50 flex flex-wrap items-center gap-1.5 rounded-md border px-2 py-1.5 shadow-xs focus-within:ring-[3px]",
        disabled && "pointer-events-none opacity-50"
      )}
    >
      {value.map((tag, index) => (
        <span
          key={`${tag}-${index}`}
          draggable={!disabled}
          onDragStart={(event) => {
            dragIndex.current = index
            event.dataTransfer.effectAllowed = "move"
          }}
          onDragOver={(event) => {
            event.preventDefault()
            if (overIndex !== index) setOverIndex(index)
          }}
          onDrop={(event) => {
            event.preventDefault()
            if (dragIndex.current !== null) reorder(dragIndex.current, index)
            endDrag()
          }}
          onDragEnd={endDrag}
          className={cn(
            "bg-muted text-foreground inline-flex cursor-grab items-center gap-0.5 rounded-md py-0.5 pr-1 pl-1 text-sm active:cursor-grabbing",
            dragIndex.current === index && "opacity-50",
            overIndex === index && dragIndex.current !== index && "ring-primary/50 ring-2"
          )}
        >
          <GripVertical className="text-muted-foreground/60 size-3 shrink-0" />
          {tag}
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              removeAt(index)
            }}
            aria-label={`Remove ${tag}`}
            className="text-muted-foreground hover:text-foreground ml-0.5 inline-flex size-4 items-center justify-center rounded-sm"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onBlur={() => add(draft)}
        placeholder={value.length === 0 ? placeholder : ""}
        disabled={disabled}
        className="placeholder:text-muted-foreground min-w-[10ch] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none"
      />
    </div>
  )
}
