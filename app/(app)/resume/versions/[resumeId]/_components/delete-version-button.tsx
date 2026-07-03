"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { Loader2, Trash2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { resumeService } from "@/services/resume.service"

export function DeleteVersionButton({
  resumeId,
  versionId,
  versionNumber,
  onDeleted,
  className,
}: {
  resumeId: string
  versionId: string
  versionNumber: number
  onDeleted: () => void
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await resumeService.deleteResumeVersion(resumeId, versionId)
      toast.success(`Version ${versionNumber} deleted`)
      setOpen(false)
      onDeleted()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to delete version."
      toast.error(message)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <button
        type="button"
        aria-label={`Delete version ${versionNumber}`}
        title="Delete version"
        onClick={(event) => {
          // The card is a link — don't navigate when opening the confirm.
          event.preventDefault()
          event.stopPropagation()
          setOpen(true)
        }}
        className={cn(
          "text-destructive bg-destructive/10 ring-destructive/25 hover:bg-destructive inline-flex size-8 items-center justify-center rounded-md shadow-sm ring-1 transition-all hover:scale-105 hover:text-white hover:shadow-md",
          className
        )}
      >
        <Trash2 className="size-4" />
      </button>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content
          onClick={(event) => event.stopPropagation()}
          className="bg-background fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
        >
          <Dialog.Title className="text-lg font-semibold">
            Delete version {versionNumber}?
          </Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            This permanently removes version {versionNumber}. This action cannot be undone.
          </Dialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button variant="outline" size="sm" disabled={isDeleting}>
                Cancel
              </Button>
            </Dialog.Close>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {isDeleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
