"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { Copy, Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { resumeService } from "@/services/resume.service"

const SUMMARY_MAX = 150

export function CloneVersionButton({
  resumeId,
  versionId,
  versionNumber,
  onCloned,
  className,
}: {
  resumeId: string
  versionId: string
  versionNumber: number
  onCloned: () => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState("")
  const [isCloning, setIsCloning] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isCloning) return
    if (!next) setNote("")
    setOpen(next)
  }

  const handleClone = async (event: React.FormEvent) => {
    event.preventDefault()
    if (isCloning) return
    setIsCloning(true)
    try {
      await resumeService.cloneResumeVersion(resumeId, versionId, note)
      toast.success(`Duplicated v${versionNumber}`)
      setNote("")
      setOpen(false)
      onCloned()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to duplicate version.")
    } finally {
      setIsCloning(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <button
        type="button"
        aria-label={`Duplicate version ${versionNumber}`}
        title="Duplicate version"
        onClick={(event) => {
          // The card is a link — don't navigate when opening the dialog.
          event.preventDefault()
          event.stopPropagation()
          setOpen(true)
        }}
        className={cn(
          "text-foreground/70 bg-background ring-border hover:bg-muted hover:text-foreground inline-flex size-8 items-center justify-center rounded-md shadow-sm ring-1 transition-all hover:scale-105 hover:shadow-md",
          className
        )}
      >
        <Copy className="size-4" />
      </button>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          onClick={(event) => event.stopPropagation()}
          className="bg-background fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <Dialog.Title className="text-lg font-semibold">Duplicate v{versionNumber}?</Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            Creates a new version with the same content. Add an optional note to label it in the
            timeline.
          </Dialog.Description>
          <form onSubmit={handleClone} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="clone-note">
                Note <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                id="clone-note"
                autoFocus
                placeholder={`Cloned from v${versionNumber}`}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={SUMMARY_MAX}
                disabled={isCloning}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline" size="sm" disabled={isCloning}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" size="sm" disabled={isCloning}>
                {isCloning ? <Loader2 className="animate-spin" /> : <Copy />}
                {isCloning ? "Duplicating..." : "Duplicate"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
