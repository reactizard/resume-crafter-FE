"use client"

import * as Dialog from "@radix-ui/react-dialog"
import { Loader2, Plus } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { resumeService } from "@/services/resume.service"

// A resume is just a title — its content lives in versions. So creating one is
// a single-field step: name it, then land on its page to add the first version.
export function CreateResumeDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [title, setTitle] = useState("")
  const [isCreating, setIsCreating] = useState(false)

  const handleOpenChange = (next: boolean) => {
    if (isCreating) return
    if (!next) setTitle("")
    onOpenChange(next)
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || isCreating) return
    setIsCreating(true)
    try {
      const resume = await resumeService.createResume({ title: trimmed })
      toast.success(`“${resume.title}” created`)
      router.push(`/resume/versions/${resume.id}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create resume.")
      setIsCreating(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="bg-background fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <Dialog.Title className="text-lg font-semibold">New resume</Dialog.Title>
          <Dialog.Description className="text-muted-foreground mt-1 text-sm">
            Give your resume a name. You’ll add its first version next.
          </Dialog.Description>
          <form onSubmit={handleCreate} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resume-title">Title</Label>
              <Input
                id="resume-title"
                autoFocus
                placeholder="e.g. Frontend Engineer Resume"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={isCreating}
                maxLength={100}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline" size="sm" disabled={isCreating}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="submit" size="sm" disabled={!title.trim() || isCreating}>
                {isCreating ? <Loader2 className="animate-spin" /> : <Plus />}
                {isCreating ? "Creating..." : "Create resume"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
