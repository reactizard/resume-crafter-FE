"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { Loader2, Pencil, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { resumeService, type Resume } from "@/services/resume.service"

// A resume is just a title — its content lives in versions. So both creating
// and renaming one are a single-field step. Pass `resume` to rename it in
// place; omit it to create a new resume and land on its page.
export function ResumeFormDialog({
  open,
  onOpenChange,
  resume,
  onRenamed,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  resume?: Resume | null
  onRenamed?: (resume: Resume) => void
}) {
  const router = useRouter()
  const isRename = Boolean(resume)
  const [title, setTitle] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Sync the field with the target each time the dialog opens.
  useEffect(() => {
    if (open) setTitle(resume?.title ?? "")
  }, [open, resume])

  const handleOpenChange = (next: boolean) => {
    if (isSubmitting) return
    onOpenChange(next)
  }

  const trimmed = title.trim()
  const dirty = !isRename || trimmed !== resume?.title
  const canSubmit = trimmed.length > 0 && dirty && !isSubmitting

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canSubmit) return
    setIsSubmitting(true)
    try {
      if (isRename && resume) {
        const updated = await resumeService.updateResume(resume.id, { title: trimmed })
        toast.success("Resume renamed")
        onRenamed?.(updated)
        onOpenChange(false)
      } else {
        const created = await resumeService.createResume({ title: trimmed })
        toast.success(`“${created.title}” created`)
        // Navigation unmounts the dialog — leave isSubmitting on until then.
        router.push(`/resume/versions/${created.id}`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong.")
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-background fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <Dialog.Title className="text-lg font-semibold">
            {isRename ? "Rename resume" : "New resume"}
          </Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            {isRename
              ? "Update the name of this resume. Its versions are unaffected."
              : "Give your resume a name. You’ll add its first version next."}
          </Dialog.Description>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resume-title">Title</Label>
              <Input
                id="resume-title"
                autoFocus
                placeholder="e.g. Frontend Engineer Resume"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={isSubmitting}
                maxLength={200}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline" size="sm" disabled={isSubmitting}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" size="sm" disabled={!canSubmit}>
                {isSubmitting ? (
                  <Loader2 className="animate-spin" />
                ) : isRename ? (
                  <Pencil />
                ) : (
                  <Plus />
                )}
                {isSubmitting
                  ? isRename
                    ? "Saving..."
                    : "Creating..."
                  : isRename
                    ? "Save"
                    : "Create resume"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
