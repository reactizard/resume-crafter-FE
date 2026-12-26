"use client"

import { Loader2, Mail } from "lucide-react"
import { type ComponentProps, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { useCurrentUser } from "@/components/user-provider"
import { authService, type User } from "@/services/auth.service"

// Input that resists browser autofill: it loads read-only, so autofill skips it
// on page load, and unlocks on focus.
function ManualInput(props: ComponentProps<typeof Input>) {
  const [locked, setLocked] = useState(true)
  return (
    <Input
      {...props}
      readOnly={locked || props.readOnly}
      onFocus={(e) => {
        setLocked(false)
        props.onFocus?.(e)
      }}
      autoComplete="off"
      data-1p-ignore="true"
      data-lpignore="true"
    />
  )
}

export default function AccountPage() {
  const { user, setUser, isLoading } = useCurrentUser()

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-muted-foreground text-sm">Manage your profile.</p>
      </div>

      {isLoading && !user ? (
        <Skeleton className="h-56 rounded-xl" />
      ) : !user ? (
        <Card>
          <CardContent className="text-muted-foreground py-10 text-center text-sm">
            Couldn&apos;t load your account. Please refresh and try again.
          </CardContent>
        </Card>
      ) : (
        // Keyed by id so fields re-seed if the signed-in user ever changes.
        <ProfileCard key={`profile-${user.id}`} user={user} onUpdated={setUser} />
      )}
    </div>
  )
}

function ProfileCard({ user, onUpdated }: { user: User; onUpdated: (user: User) => void }) {
  const [name, setName] = useState(user.name)
  const [isSaving, setIsSaving] = useState(false)

  const trimmed = name.trim()
  const canSave = trimmed !== user.name && trimmed.length >= 2 && !isSaving

  const handleSave = async () => {
    if (!canSave) return
    setIsSaving(true)
    try {
      const updated = await authService.updateProfile({ name: trimmed })
      onUpdated(updated)
      toast.success("Profile updated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Your name is shown across the app.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="account-name">Full name</Label>
          <ManualInput
            id="account-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            disabled={isSaving}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-muted-foreground">Email</Label>
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Mail className="size-4 shrink-0" />
            <span className="truncate">{user.email}</span>
          </div>
          <p className="text-muted-foreground/80 text-xs">
            Email is tied to your account and can&apos;t be changed.
          </p>
        </div>
      </CardContent>
      <CardFooter className="justify-end border-t pt-6">
        <Button onClick={handleSave} disabled={!canSave}>
          {isSaving && <Loader2 className="animate-spin" />}
          Save changes
        </Button>
      </CardFooter>
    </Card>
  )
}
