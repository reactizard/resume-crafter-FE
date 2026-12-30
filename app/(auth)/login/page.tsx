import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { GoogleSignIn } from "../_components/google-sign-in"

export default function LoginPage() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold">Welcome to Resume Crafter</CardTitle>
          <CardDescription>
            Sign in with Google. New here? Your account is created the first time.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <GoogleSignIn />
          <p className="text-muted-foreground text-center text-xs">
            By signing in, you agree to our{" "}
            <Link href="/privacy" className="underline underline-offset-4">
              privacy policy
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
