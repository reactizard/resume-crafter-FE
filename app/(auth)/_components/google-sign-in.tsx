"use client"

import { GoogleLogin } from "@react-oauth/google"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { authService } from "@/services/auth.service"

const isConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID)

export function GoogleSignIn() {
  const router = useRouter()

  if (!isConfigured) {
    return (
      <p className="text-muted-foreground text-center text-sm">
        Sign-in isn&apos;t available: NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set.
      </p>
    )
  }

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
    // Google's button is a light-scheme iframe. Without this, browsers paint an
    // opaque white box behind it on a dark page.
    <div className="flex justify-center [color-scheme:light]">
      <GoogleLogin
        onSuccess={(res) => handleCredential(res.credential)}
        onError={() => toast.error("Google sign-in failed.")}
        useOneTap={false}
        width="320"
      />
    </div>
  )
}
