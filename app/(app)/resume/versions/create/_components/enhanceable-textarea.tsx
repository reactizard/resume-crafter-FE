"use client"

import { Loader2, Sparkles, Undo2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "@/services/api"

type EnhanceKind = "summary" | "highlights"

type EnhanceResponse = {
  status?: string
  data?: { enhanced?: string }
}

export function EnhanceableTextarea({
  value,
  onChange,
  onBlur,
  kind,
  context,
  rows,
  placeholder,
  disabled,
  className,
}: {
  value: string
  onChange: (next: string) => void
  onBlur?: (value: string) => void
  kind: EnhanceKind
  context: unknown
  rows?: number
  placeholder?: string
  disabled?: boolean
  className?: string
}) {
  const [previousValue, setPreviousValue] = useState<string | null>(null)
  const [isEnhancing, setIsEnhancing] = useState(false)

  const canEnhance = !disabled && !isEnhancing && value.trim().length > 0
  const canUndo = !disabled && !isEnhancing && previousValue !== null

  const handleTextareaChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (previousValue !== null) setPreviousValue(null)
    onChange(event.target.value)
  }

  const handleEnhance = async () => {
    if (!canEnhance) return
    setIsEnhancing(true)
    try {
      const response = await api<EnhanceResponse>("resumes/enhance-text", {
        method: "POST",
        body: { text: value, kind, context },
      })
      const enhanced = response?.data?.enhanced
      if (typeof enhanced !== "string" || enhanced.length === 0) {
        throw new Error("Empty enhancement response")
      }
      setPreviousValue(value)
      onChange(enhanced)
      toast.success("Enhanced with AI")
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Couldn't enhance — try again"
      toast.error(message)
    } finally {
      setIsEnhancing(false)
    }
  }

  const handleUndo = () => {
    if (!canUndo || previousValue === null) return
    onChange(previousValue)
    setPreviousValue(null)
  }

  return (
    <div className={cn("relative", className)}>
      <Textarea
        value={value}
        onChange={handleTextareaChange}
        onBlur={() => onBlur?.(value)}
        rows={rows}
        placeholder={placeholder}
        disabled={disabled || isEnhancing}
        className="pr-20"
      />
      <div className="absolute top-1.5 right-1.5 flex gap-1">
        {previousValue !== null && (
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo enhancement"
            aria-label="Undo enhancement"
            className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-7 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Undo2 className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={handleEnhance}
          disabled={!canEnhance}
          title={value.trim().length === 0 ? "Add text to enhance" : "Enhance with AI"}
          aria-label="Enhance with AI"
          className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-7 items-center justify-center rounded-md disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isEnhancing ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Sparkles className="size-3.5" />
          )}
        </button>
      </div>
    </div>
  )
}
