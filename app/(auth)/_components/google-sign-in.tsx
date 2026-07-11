"use client"

import { GoogleLogin } from "@react-oauth/google"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { authService } from "@/services/auth.service"

// Only render the Google button once a client ID is configured — otherwise the
// email/password form still works on its own before OAuth is set up.
const isConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)

export function GoogleSignIn({ disabled }: { disabled?: boolean }) {
  const router = useRouter()

  if (!isConfigured) return null

  const handleCredential = async (credential?: string) => {
    if (!credential) {
      toast.error("No credential returned from Google.")
      return
    }
    try {
      await authService.loginWithGoogle(credential)
      toast.success("Welcome!")
      router.push("/dashboard")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Google sign-in failed.")
    }
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="bg-border h-px flex-1" />
        <span className="text-muted-foreground text-xs">or</span>
        <span className="bg-border h-px flex-1" />
      </div>
      <div className={disabled ? "pointer-events-none opacity-60" : undefined}>
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={(res) => handleCredential(res.credential)}
            onError={() => toast.error("Google sign-in failed.")}
            useOneTap={false}
            width="352"
          />
        </div>
      </div>
    </div>
  )
}
